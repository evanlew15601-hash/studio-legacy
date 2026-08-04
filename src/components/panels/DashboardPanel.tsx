import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Link } from "@tanstack/react-router";
import { GoalsWidget } from "./GoalsWidget";
import { deriveHeadlines } from "./PressPanel";
import { CONSOLE_TIMELINE } from "@/game/data";


export function DashboardPanel() {
  const state = useGame((s) => s.state)!;
  const acceptOffer = useGame((s) => s.acceptPublisherOffer);
  const rejectOffer = useGame((s) => s.rejectPublisherOffer);
  const acceptPlatformOffer = useGame((s) => s.acceptPlatformOffer);
  const rejectPlatformOffer = useGame((s) => s.rejectPlatformOffer);
  const p = state.player;
  const active = state.projects.filter((x) => x.ownerStudioId === p.id && x.stage !== "launched" && x.stage !== "postlaunch" && x.stage !== "cancelled");
  const shipped = state.projects.filter((x) => p.shippedProjectIds.includes(x.id));
  const burn = state.staff.reduce((a, s) => a + s.salary, 0) + p.weeklyOverhead;
  const tags = Object.entries(p.identityVector).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const recentLog = state.log.slice(0, 10);
  const offers = state.publisherOffers;

  const ownedFranchises = state.franchises.filter((f) => f.ownerStudioId === p.id);
  const totalFanbase = ownedFranchises.reduce((a, f) => a + f.fanbase, 0);
  const avgFanbase = ownedFranchises.length ? Math.round(totalFanbase / ownedFranchises.length) : 0;
  const topFr = ownedFranchises.slice().sort((a, b) => b.fanbase - a.fanbase)[0];

  return (
    <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-4 min-w-0">
      <KpiCard label="Cash" value={`$${Math.round(p.cash).toLocaleString()}`} sub={`Burn $${burn.toLocaleString()}/wk`} />
      <KpiCard label="Reputation" value={Math.round(p.reputation)} sub={<Progress value={p.reputation} className="mt-1.5 h-1.5" />} />
      <KpiCard
        label="Prestige"
        value={Math.round(p.prestigeScore)}
        sub={<Progress value={p.prestigeScore / 10} className="mt-1.5 h-1.5" />}
      />
      <KpiCard label="Projects" value={`${active.length}`} sub={`${shipped.length} shipped`} />

      <Card className="p-4 md:col-span-2 min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Franchise IP</div>
        {ownedFranchises.length ? (
          <div>
            <div className="text-2xl font-semibold">{ownedFranchises.length}</div>
            <div className="text-xs text-muted-foreground">{avgFanbase} avg fanbase · top {topFr?.name}</div>
          </div>
        ) : <p className="text-sm text-muted-foreground">No franchises yet. Ship a hit to build one.</p>}
      </Card>

      <Card className="p-4 md:col-span-2 min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Active projects</div>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active projects. <Link to="/projects" className="underline">Start one →</Link></p>
        ) : (
          <ul className="text-sm divide-y divide-border">
            {active.slice(0, 6).map((proj) => (
              <li key={proj.id} className="py-2 flex items-center gap-3 min-w-0">
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{proj.title}</div>
                  <div className="text-xs text-muted-foreground truncate">{proj.genre} · {proj.scope} · {proj.stage}</div>
                </div>
                <div className="w-32 shrink-0">
                  <Progress value={proj.stageProgress * 100} className="h-1.5" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="md:col-span-2 min-w-0">
        <GoalsWidget />
      </div>

      <Card className="p-4 md:col-span-4 min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Identity</div>
        {tags.length ? (
          <div className="flex flex-wrap gap-1.5">
            {tags.map(([t, v]) => <Badge key={t} variant="secondary">{t} · {v}</Badge>)}
          </div>
        ) : <p className="text-sm text-muted-foreground">Ship a few games to build identity.</p>}
      </Card>

      <Card className="p-4 md:col-span-2 min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Industry pulse · {state.market.era}</div>
        {state.liveConsoles.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hardware on sale yet.</p>
        ) : (
          <ul className="text-sm space-y-1">
            {state.liveConsoles.slice(-6).map((cid) => {
              const c = CONSOLE_TIMELINE.find((x) => x.id === cid);
              if (!c) return null;
              return (
                <li key={cid} className="flex items-baseline gap-2 min-w-0">
                  <span className="font-medium truncate">{c.name}</span>
                  <span className="text-xs text-muted-foreground truncate">{c.manufacturer} · {c.platform} · {c.launchYear}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="p-4 md:col-span-2 min-w-0">
        <div className="flex items-baseline justify-between mb-2">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Platform relations</div>
          <Link to="/platforms" className="text-[10px] text-muted-foreground hover:text-foreground underline">Manage kits →</Link>
        </div>
        <ul className="text-sm space-y-1">
          {state.platformHolders.slice(0, 6).map((h) => (
            <li key={h.id} className="flex items-center gap-2 min-w-0">
              <span className="font-medium truncate">{h.name}</span>
              <span className="text-xs text-muted-foreground ml-auto">{h.devKitOwned ? "Kit" : "No kit"}</span>
              <span className="text-xs font-mono text-muted-foreground shrink-0">{Math.round(h.relationship)}/100</span>
            </li>
          ))}
        </ul>
        {state.platformOffers.length > 0 && (
          <div className="mt-2 text-xs text-muted-foreground">
            {state.platformOffers.length} active offer{state.platformOffers.length > 1 ? "s" : ""} pending
          </div>
        )}
      </Card>

      <Card className="p-4 md:col-span-2 min-w-0">
        <div className="flex items-baseline justify-between mb-2">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Top of the charts</div>
          <Link to="/market" className="text-[10px] text-muted-foreground hover:text-foreground underline">All charts →</Link>
        </div>
        {(() => {
          const chart = state.charts[state.charts.length - 1];
          if (!chart || chart.entries.length === 0) {
            return <p className="text-sm text-muted-foreground">No games on sale yet.</p>;
          }
          return (
            <ol className="text-sm space-y-1">
              {chart.entries.slice(0, 5).map((e, i) => (
                <li key={e.projectId} className={`flex items-baseline gap-2 min-w-0 ${e.isPlayer ? "text-foreground" : ""}`}>
                  <span className="font-mono text-xs text-muted-foreground shrink-0 w-5 text-right">{i + 1}.</span>
                  <span className={`truncate ${e.isPlayer ? "font-semibold" : "font-medium"}`}>{e.title}</span>
                  {e.isPlayer && <Badge variant="secondary" className="text-[9px] shrink-0">you</Badge>}
                  <span className="ml-auto text-xs text-muted-foreground font-mono shrink-0">{e.weeklyUnits.toLocaleString()}</span>
                </li>
              ))}
            </ol>
          );
        })()}
      </Card>


      <Card className="p-4 md:col-span-2 min-w-0">
        <div className="flex items-baseline justify-between mb-2">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Trade press</div>
          <Link to="/press" className="text-[10px] text-muted-foreground hover:text-foreground underline">All headlines →</Link>
        </div>
        {(() => {
          const items = deriveHeadlines(state, 24).slice(0, 6);
          if (items.length === 0) {
            return <p className="text-sm text-muted-foreground">The industry is quiet — advance time.</p>;
          }
          return (
            <ul className="text-sm space-y-1.5 max-h-56 overflow-auto">
              {items.map((it) => (
                <li key={it.id} className={`min-w-0 border-l-2 pl-2 py-0.5 ${it.isPlayer ? "border-primary" : "border-border"}`}>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[9px] uppercase tracking-wider text-muted-foreground shrink-0">{it.outlet}</span>
                    <span className="text-muted-foreground font-mono text-[10px] shrink-0 ml-auto">{it.year}</span>
                  </div>
                  <div className={`truncate ${it.isPlayer ? "font-semibold" : "font-medium"}`}>{it.headline}</div>
                </li>
              ))}
            </ul>
          );
        })()}
      </Card>



      {offers.length > 0 && (
        <Card className="p-4 md:col-span-4 min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Publisher offers ({offers.length})</div>
          <ul className="text-sm divide-y divide-border">
            {offers.map((o) => {
              const pub = state.publishers.find((x) => x.id === o.publisherId);
              const proj = state.projects.find((x) => x.id === o.projectId);
              if (!pub || !proj) return null;
              return (
                <li key={o.id} className="py-2 flex flex-wrap items-center gap-2 min-w-0">
                  <div className="flex-1 min-w-[14rem]">
                    <div className="font-medium truncate">{pub.name} → {proj.title}</div>
                    <div className="text-xs text-muted-foreground">
                      ${o.advance.toLocaleString()} advance · {Math.round(o.ipShare * 100)}% IP · ${o.marketingCommit.toLocaleString()} mkt
                      {o.exclusivity ? " · exclusive" : ""} · expires w{o.expiresWeek}
                    </div>
                  </div>
                  <Button size="sm" onClick={() => acceptOffer(o.id)}>Sign</Button>
                  <Button size="sm" variant="outline" onClick={() => rejectOffer(o.id)}>Decline</Button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {state.platformOffers.length > 0 && (
        <Card className="p-4 md:col-span-4 min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Platform offers ({state.platformOffers.length})</div>
          <ul className="text-sm divide-y divide-border">
            {state.platformOffers.map((o) => {
              const holder = state.platformHolders.find((x) => x.id === o.holderId);
              const proj = state.projects.find((x) => x.id === o.projectId);
              if (!holder || !proj) return null;
              return (
                <li key={o.id} className="py-2 flex flex-wrap items-center gap-2 min-w-0">
                  <div className="flex-1 min-w-[14rem]">
                    <div className="font-medium truncate">{holder.name} → {proj.title}</div>
                    <div className="text-xs text-muted-foreground">
                      ${o.cashAdvance.toLocaleString()} advance · ${o.marketingCommit.toLocaleString()} mkt · {o.kind.replace("-", " ")} · expires w{o.expiresWeek}
                    </div>
                  </div>
                  <Button size="sm" onClick={() => acceptPlatformOffer(o.id)}>Sign</Button>
                  <Button size="sm" variant="outline" onClick={() => rejectPlatformOffer(o.id)}>Decline</Button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Card className="p-4 md:col-span-4 min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Recent activity</div>
        <ul className="text-sm space-y-1 max-h-64 overflow-auto">
          {recentLog.length === 0 && <li className="text-muted-foreground">No activity yet.</li>}
          {recentLog.map((e, i) => (
            <li key={i} className="flex gap-2 min-w-0">
              <span className="text-muted-foreground shrink-0 font-mono text-xs w-10">w{e.week}</span>
              <Badge variant="outline" className="text-[10px] shrink-0">{e.kind}</Badge>
              <span className="break-words">{e.text}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function KpiCard({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <Card className="p-4 min-w-0">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold mt-1 truncate">{value}</div>
      {sub != null && <div className="text-xs text-muted-foreground mt-1 truncate">{sub}</div>}
    </Card>
  );
}
