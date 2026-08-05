import { useState } from "react";
import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import type { DLCKind, ScopeTier } from "@/game/types";
import { dlcDevPlan, postLaunchContentAvailability } from "@/game/commands";

export function FranchisesPanel() {
  const state = useGame((s) => s.state)!;
  const startSequel = useGame((s) => s.startSequel);
  const renameFranchise = useGame((s) => s.renameFranchise);
  const startDLC = useGame((s) => s.startDLC);
  const cancelDLC = useGame((s) => s.cancelDLC);

  const ownedFranchises = state.franchises.filter((f) => f.ownerStudioId === state.player.id);
  const shippedProjects = state.projects.filter(
    (p) => p.ownerStudioId === state.player.id && (p.stage === "launched" || p.stage === "postlaunch"),
  );

  return (
    <div className="space-y-3 min-w-0">
      <Card className="p-0 min-w-0 overflow-x-auto">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold text-sm">Franchises ({ownedFranchises.length})</h3>
          <span className="text-[11px] text-muted-foreground">
            Form by shipping a game with review ≥ 65. Sequels inherit fanbase.
          </span>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Franchise</TableHead>
              <TableHead>Genre</TableHead>
              <TableHead className="text-right">#</TableHead>
              <TableHead>Fanbase</TableHead>
              <TableHead>Fatigue</TableHead>
              <TableHead className="text-right">Last release</TableHead>
              <TableHead>Sequel</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ownedFranchises.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-6">
                  No franchises yet. Ship a game with score ≥ 65 to form one.
                </TableCell>
              </TableRow>
            )}
            {ownedFranchises.map((f) => (
              <FranchiseRow
                key={f.id}
                franchise={f}
                onRename={(name) => renameFranchise(f.id, name)}
                onStartSequel={(scope) => startSequel(f.id, { scope })}
                weeksSince={f.lastReleaseWeek != null ? state.week - f.lastReleaseWeek : null}
              />
            ))}
          </TableBody>
        </Table>
      </Card>

      <Card className="p-0 min-w-0 overflow-x-auto">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold text-sm">Post-launch content</h3>
          <span className="text-[11px] text-muted-foreground">Patches, DLC, and expansions extend the sales tail.</span>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Game</TableHead>
              <TableHead>Weeks since launch</TableHead>
              <TableHead>Bugs</TableHead>
              <TableHead>Active DLC</TableHead>
              <TableHead>Released content</TableHead>
              <TableHead>New project</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shippedProjects.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-6">
                  Ship a game first.
                </TableCell>
              </TableRow>
            )}
            {shippedProjects.map((p) => {
              const inDev = p.dlcs.find((d) => d.status === "in-dev");
              const released = p.dlcs.filter((d) => d.status === "released");
              return (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    <div className="truncate max-w-[14rem]">{p.title}</div>
                    <div className="text-[10px] text-muted-foreground">
                      {p.genre} · {p.scope} · score {p.reviewScore ?? "?"}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs font-mono">{p.weeksSinceLaunch}w</TableCell>
                  <TableCell className="text-xs font-mono">
                    {Math.round(p.bugCount)}
                    {p.bugSeverity.critical >= 1 && (
                      <Badge variant="destructive" className="ml-1 text-[10px]">
                        {Math.round(p.bugSeverity.critical)} crit
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    {inDev ? (
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <Badge variant="secondary" className="text-[10px]">{inDev.kind}</Badge>
                          <span className="truncate max-w-[10rem]">{inDev.name}</span>
                        </div>
                        <Progress
                          value={100 * (1 - inDev.devWeeksRemaining / inDev.totalDevWeeks)}
                          className="h-1"
                        />
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                          <span>{Math.ceil(inDev.devWeeksRemaining)}w left</span>
                          <button
                            className="underline hover:text-foreground"
                            onClick={() => cancelDLC(p.id, inDev.id)}
                          >
                            cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    {released.length === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {released.map((d) => (
                          <Badge key={d.id} variant="outline" className="text-[10px]">
                            {d.kind}: {d.name}
                            {d.kind !== "patch" && ` · ${d.unitsSold.toLocaleString()} sold · $${Math.round(d.revenue).toLocaleString()}`}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    {inDev ? (
                      <span className="text-[11px] text-muted-foreground">busy</span>
                    ) : (
                      <DLCStartControls
                        onStart={(kind, name) => startDLC(p.id, kind, name)}
                        scope={p.scope}
                        year={state.startYear + Math.floor(state.week / 52)}
                        platforms={p.selectedPlatforms}
                      />
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

function FranchiseRow({
  franchise, onRename, onStartSequel, weeksSince,
}: {
  franchise: any;
  onRename: (n: string) => void;
  onStartSequel: (scope: ScopeTier) => void;
  weeksSince: number | null;
}) {
  const [name, setName] = useState(franchise.name);
  const [scope, setScope] = useState<ScopeTier>("medium");
  return (
    <TableRow>
      <TableCell className="min-w-[12rem]">
        <div className="flex items-center gap-1">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name !== franchise.name && onRename(name)}
            className="h-7 text-sm"
          />
        </div>
      </TableCell>
      <TableCell className="text-xs">{franchise.genre}</TableCell>
      <TableCell className="text-right font-mono text-xs">{franchise.installmentProjectIds.length}</TableCell>
      <TableCell className="w-[8rem]">
        <Progress value={franchise.fanbase} className="h-1.5" />
        <div className="text-[10px] text-muted-foreground mt-0.5">{Math.round(franchise.fanbase)}/100</div>
      </TableCell>
      <TableCell className="w-[8rem]">
        <Progress value={franchise.fatigue} className="h-1.5" />
        <div className="text-[10px] text-muted-foreground mt-0.5">{Math.round(franchise.fatigue)}/100</div>
      </TableCell>
      <TableCell className="text-right text-xs font-mono">
        {weeksSince == null ? "—" : `${weeksSince}w ago`}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1">
          <select
            className="h-7 rounded border border-border bg-background text-xs px-1"
            value={scope}
            onChange={(e) => setScope(e.target.value as ScopeTier)}
          >
            <option value="small">small</option>
            <option value="medium">medium</option>
            <option value="large">large</option>
            <option value="epic">epic</option>
          </select>
          <Button size="sm" onClick={() => onStartSequel(scope)}>Sequel</Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

function DLCStartControls({
  onStart, scope, year, platforms,
}: { onStart: (kind: DLCKind, name: string) => void; scope: ScopeTier; year: number; platforms: import("@/game/types").Platform[] }) {
  const [kind, setKind] = useState<DLCKind>("dlc");
  const [name, setName] = useState("");
  const availability = postLaunchContentAvailability(year, platforms);
  const availableKinds = (["patch", "dlc", "expansion"] as DLCKind[]).filter((value) => availability[value]);
  const selectedKind = availableKinds.includes(kind) ? kind : availableKinds[0];
  if (!selectedKind) return <span className="text-[11px] text-muted-foreground">No post-launch distribution available in {year}.</span>;
  const plan = dlcDevPlan(selectedKind, scope, year);
  const upfront = Math.round(plan.weeklyCost * 2);
  return (
    <div className="flex items-center gap-1 flex-wrap min-w-[18rem]">
      <select
        className="h-7 rounded border border-border bg-background text-xs px-1"
        value={selectedKind}
        onChange={(e) => setKind(e.target.value as DLCKind)}
      >
        {availability.patch && <option value="patch">{availability.patchLabel} ({dlcDevPlan("patch", scope, year).weeks}w)</option>}
        {availability.dlc && <option value="dlc">DLC · ${dlcDevPlan("dlc", scope, year).unitPrice} ({dlcDevPlan("dlc", scope, year).weeks}w)</option>}
        {availability.expansion && <option value="expansion">Expansion · ${dlcDevPlan("expansion", scope, year).unitPrice} ({dlcDevPlan("expansion", scope, year).weeks}w)</option>}
      </select>
      <Input
        placeholder="title"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="h-7 text-xs w-28"
      />
      <Button size="sm" onClick={() => { onStart(selectedKind, name); setName(""); }}>
        Start (${upfront.toLocaleString()})
      </Button>
      <span className="basis-full text-[10px] text-muted-foreground">
        {selectedKind === "patch" ? availability.patchNote : selectedKind === "dlc" ? "Small paid digital add-on; shorter sales tail and lower attach rate." : "Large retail add-on; higher price and a longer sales tail."}
      </span>
    </div>
  );
}
