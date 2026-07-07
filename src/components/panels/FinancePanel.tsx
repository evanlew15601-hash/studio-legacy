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
      <Stat label="Runway" value={runway === 999 ? "∞" : `${runway} weeks`} />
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
    </div>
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
