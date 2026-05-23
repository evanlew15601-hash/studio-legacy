import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { licensableEnginesForEra, PROPRIETARY_BUILD_TIERS } from "@/game/data";
import { engineUpgradeCost } from "@/game/commands";
import type { TechEra } from "@/game/types";

export function EnginesPanel() {
  const state = useGame((s) => s.state)!;
  const license = useGame((s) => s.licenseEngine);
  const build = useGame((s) => s.buildProprietaryEngine);
  const upgrade = useGame((s) => s.upgradeEngine);
  const era = state.market.era as TechEra;
  const licensable = licensableEnginesForEra(era);

  return (
    <div className="grid gap-3 grid-cols-1 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] min-w-0">
      <Card className="p-0 min-w-0 overflow-x-auto">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold text-sm">Owned engines</h3>
          <span className="text-xs text-muted-foreground">{state.engines.filter(e => !e.retired).length}</span>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Engine</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Cap</TableHead>
              <TableHead className="text-right">Stab</TableHead>
              <TableHead className="text-right">Tool</TableHead>
              <TableHead className="text-right">Mat</TableHead>
              <TableHead className="text-right">Maint/wk</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {state.engines.map((e) => {
              const inUse = state.projects.filter(p => p.engineId === e.id && p.stage !== "cancelled").length;
              return (
                <TableRow key={e.id}>
                  <TableCell className="font-medium">
                    <div className="truncate max-w-[14rem]">{e.name}</div>
                    <div className="text-[10px] text-muted-foreground">{e.license} · {inUse} project(s){e.royaltyPct > 0 ? ` · ${Math.round(e.royaltyPct*100)}% royalty` : ""}</div>
                  </TableCell>
                  <TableCell className="text-xs">
                    {e.status === "ready" ? <Badge variant="outline" className="text-[10px]">ready</Badge> :
                     e.status === "building" ? <Badge variant="secondary" className="text-[10px]">building {e.buildWeeksRemaining}w</Badge> :
                     <Badge variant="secondary" className="text-[10px]">{e.upgrade?.kind} {e.upgrade?.weeksRemaining}w</Badge>}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">{Math.round(e.capability)}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{Math.round(e.stability)}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{Math.round(e.tooling)}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{Math.round(e.maturity)}</TableCell>
                  <TableCell className="text-right font-mono text-xs">${e.weeklyMaintenance.toLocaleString()}</TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      <Button size="sm" variant="outline" disabled={e.status !== "ready" || state.player.cash < engineUpgradeCost("capability", e)}
                        onClick={() => upgrade(e.id, "capability")}>+Cap (${engineUpgradeCost("capability", e).toLocaleString()})</Button>
                      <Button size="sm" variant="outline" disabled={e.status !== "ready" || state.player.cash < engineUpgradeCost("stability", e)}
                        onClick={() => upgrade(e.id, "stability")}>+Stab (${engineUpgradeCost("stability", e).toLocaleString()})</Button>
                      <Button size="sm" variant="outline" disabled={e.status !== "ready" || state.player.cash < engineUpgradeCost("tooling", e)}
                        onClick={() => upgrade(e.id, "tooling")}>+Tool (${engineUpgradeCost("tooling", e).toLocaleString()})</Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
            {state.engines.length === 0 && (
              <TableRow><TableCell colSpan={8} className="text-center text-sm text-muted-foreground py-6">No engines yet.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <div className="space-y-3 min-w-0">
        <Card className="p-0 min-w-0 overflow-x-auto">
          <div className="p-3 border-b border-border"><h3 className="font-semibold text-sm">License engine ({era})</h3></div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="text-right">Cap/Stab/Tool</TableHead>
                <TableHead className="text-right">Fee</TableHead>
                <TableHead className="text-right">Royalty</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {licensable.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium text-xs">{t.name}</TableCell>
                  <TableCell className="text-right font-mono text-[11px]">{t.capability}/{t.stability}/{t.tooling}</TableCell>
                  <TableCell className="text-right font-mono text-xs">${t.licenseFee.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{Math.round(t.royaltyPct*100)}%</TableCell>
                  <TableCell>
                    <Button size="sm" disabled={state.player.cash < t.licenseFee} onClick={() => license(t.id)}>License</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card className="p-0 min-w-0 overflow-x-auto">
          <div className="p-3 border-b border-border"><h3 className="font-semibold text-sm">Build proprietary engine</h3></div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tier</TableHead>
                <TableHead className="text-right">Cap/Stab/Tool</TableHead>
                <TableHead className="text-right">Cost</TableHead>
                <TableHead className="text-right">Weeks</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {PROPRIETARY_BUILD_TIERS.map((t) => {
                const upfront = Math.round(t.cost * 0.2);
                return (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium text-xs">{t.label}</TableCell>
                    <TableCell className="text-right font-mono text-[11px]">{t.capability}/{t.stability}/{t.tooling}</TableCell>
                    <TableCell className="text-right font-mono text-xs">${t.cost.toLocaleString()}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{t.weeks}</TableCell>
                    <TableCell>
                      <Button size="sm" disabled={state.player.cash < upfront} onClick={() => build(t.id)}>Start (${upfront.toLocaleString()})</Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <div className="p-2 text-[11px] text-muted-foreground">Build advances ~1 week per tick while you have at least one idle engineer. Pay 20% upfront, the rest amortizes during construction.</div>
        </Card>
      </div>
    </div>
  );
}
