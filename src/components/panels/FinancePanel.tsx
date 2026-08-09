import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { FinanceCharts } from "./Charts";
import { LOAN_OFFERS, canTakeLoan, computeLoanTerms } from "@/game/commands";

export function FinancePanel() {
  const state = useGame((s) => s.state)!;
  const p = state.player;
  const salaryBurn = state.staff.reduce((a, s) => a + s.salary, 0);
  const burn = salaryBurn + p.weeklyOverhead;
  const runway = burn > 0 ? Math.floor(p.cash / burn) : 999;
  const myProjects = state.projects.filter((x) => x.ownerStudioId === p.id);
  const totalMarketingScheduled = myProjects.reduce((a, x) => a + x.marketingPlan.filter((e) => !e.spent).reduce((b, e) => b + e.amount, 0), 0);

  return (
    <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-4 min-w-0">
      <Stat label="Cash" value={`$${Math.round(p.cash).toLocaleString()}`} />
      <Stat label="Weekly burn" value={`$${burn.toLocaleString()}`} sub={`Salaries $${salaryBurn.toLocaleString()} · Overhead $${p.weeklyOverhead.toLocaleString()}`} />
      <Stat label="Runway" value={runway === 999 ? "unlimited" : `${runway} weeks`} />
      <Stat label="Marketing committed" value={`$${totalMarketingScheduled.toLocaleString()}`} sub="Across all upcoming weeks" />

      <FinanceCharts />



      <Card className="p-0 min-w-0 overflow-x-auto md:col-span-2 xl:col-span-4">
        <div className="p-3 border-b border-border"><h3 className="font-semibold text-sm">Projects — financial</h3></div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead className="text-right">Budget</TableHead>
              <TableHead className="text-right">Marketing</TableHead>
              <TableHead className="text-right">Units</TableHead>
              <TableHead className="text-right">Pending mkt $</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {myProjects.map((proj) => {
              const pending = proj.marketingPlan.filter((e) => !e.spent).reduce((b, e) => b + e.amount, 0);
              return (
                <TableRow key={proj.id}>
                  <TableCell className="font-medium truncate max-w-[12rem]">{proj.title}</TableCell>
                  <TableCell className="text-xs">{proj.stage}</TableCell>
                  <TableCell className="text-right font-mono text-xs">${Math.round(proj.budget).toLocaleString()}</TableCell>
                  <TableCell className="text-right font-mono text-xs">${proj.marketingSpend.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{proj.unitsSold.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-mono text-xs">${pending.toLocaleString()}</TableCell>
                </TableRow>
              );
            })}
            {myProjects.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-6">No projects.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Card className="p-4 md:col-span-2 xl:col-span-4 min-w-0">
        <h3 className="font-semibold text-sm mb-2">Publisher contracts</h3>
        {state.contracts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active contracts.</p>
        ) : (
          <ul className="space-y-2">
            {state.contracts.map((c) => {
              const pub = state.publishers.find((x) => x.id === c.publisherId);
              const proj = state.projects.find((x) => x.id === c.projectId);
              return (
                <li key={c.id} className="border border-border rounded p-3 min-w-0">
                  <div className="flex justify-between gap-2 min-w-0">
                    <strong className="truncate">{pub?.name}</strong>
                    <span className="text-xs text-muted-foreground truncate">{proj?.title}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Advance ${c.advance.toLocaleString()} · IP share {Math.round(c.ipShare * 100)}%</div>
                  <ul className="mt-2 text-xs space-y-0.5">
                    {c.milestones.map((m, i) => (
                      <li key={i} className={m.paid ? "text-muted-foreground line-through" : ""}>
                        ${m.payment.toLocaleString()} at {m.atStage}
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <LoansCard />
    </div>
  );
}

function LoansCard() {
  const state = useGame((s) => s.state)!;
  const takeLoan = useGame((s) => s.takeLoan);
  const repayLoanEarly = useGame((s) => s.repayLoanEarly);
  const loans = state.loans ?? [];
  const active = loans.filter((l) => l.status === "active");
  const outstanding = active.reduce((a, l) => a + l.remainingBalance, 0);
  const weeklyDebt = active.reduce((a, l) => a + l.weeklyPayment, 0);

  return (
    <Card className="p-4 md:col-span-2 xl:col-span-4 min-w-0 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-sm">Loans &amp; credit</h3>
        <div className="text-xs text-muted-foreground">
          Outstanding <span className="font-mono">${outstanding.toLocaleString()}</span> · Weekly debt service <span className="font-mono">${weeklyDebt.toLocaleString()}</span>
        </div>
      </div>

      <div className="grid gap-2 grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
        {LOAN_OFFERS.map((offer) => {
          const terms = computeLoanTerms(offer);
          const check = canTakeLoan(state, offer);
          return (
            <div key={offer.id} className="rounded border border-border p-3 min-w-0 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="font-medium text-sm truncate">{offer.label}</div>
                <Badge variant="outline" className="text-[10px] shrink-0">{Math.round(offer.interestRate * 100)}% int.</Badge>
              </div>
              <div className="text-[11px] text-muted-foreground truncate">{offer.lenderName}</div>
              <div className="text-xs font-mono">+${offer.principal.toLocaleString()}</div>
              <div className="text-[11px] text-muted-foreground">
                ${terms.weeklyPayment.toLocaleString()}/wk × {offer.termWeeks}w
              </div>
              <Button size="sm" className="mt-auto" disabled={!check.ok} onClick={() => takeLoan(offer.id)}>
                {check.ok ? "Take loan" : (check.reason ?? "Unavailable")}
              </Button>
            </div>
          );
        })}
      </div>

      {loans.length > 0 && (
        <div className="space-y-2">
          <div className="text-[10px] uppercase text-muted-foreground">Active &amp; historical loans</div>
          <ul className="space-y-1.5">
            {loans.slice().reverse().map((l) => {
              const paidFraction = l.principal > 0 ? Math.max(0, Math.min(1, 1 - l.remainingBalance / (l.principal * (1 + l.interestRate)))) : 1;
              const missed = l.missedPayments > 0;
              return (
                <li key={l.id} className="rounded border border-border p-2.5 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium truncate">{l.lenderName}</span>
                    <Badge variant={l.status === "defaulted" ? "destructive" : l.status === "paid" ? "secondary" : "outline"} className="text-[10px] shrink-0">
                      {l.status}
                    </Badge>
                    {missed && l.status === "active" && (
                      <Badge variant="destructive" className="text-[10px] shrink-0">{l.missedPayments} missed</Badge>
                    )}
                    <span className="ml-auto font-mono text-[11px] shrink-0">
                      ${l.remainingBalance.toLocaleString()} / ${Math.round(l.principal * (1 + l.interestRate)).toLocaleString()}
                    </span>
                  </div>
                  <Progress value={paidFraction * 100} className="h-1" />
                  <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                    <span>${l.weeklyPayment.toLocaleString()}/wk · {l.weeksRemaining}w left</span>
                    {l.status === "active" && (
                      <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]"
                        disabled={state.player.cash < Math.ceil(l.remainingBalance * 1.03)}
                        onClick={() => { if (confirm(`Pay off early for $${Math.ceil(l.remainingBalance * 1.03).toLocaleString()} (3% penalty)?`)) repayLoanEarly(l.id); }}>
                        Pay off ${Math.ceil(l.remainingBalance * 1.03 / 1000)}k
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <Card className="p-4 min-w-0">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-xl font-semibold mt-1 truncate">{value}</div>
      {sub != null && <div className="text-xs text-muted-foreground mt-1 break-words">{sub}</div>}
    </Card>
  );
}
