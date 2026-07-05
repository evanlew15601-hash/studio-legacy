import { useState } from "react";
import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { NewProjectDialog } from "@/components/dialogs/NewProjectDialog";
import { FeaturesDialog } from "@/components/dialogs/FeaturesDialog";
import { PlatformDialog } from "@/components/dialogs/PlatformDialog";
import { ReleaseDialog } from "@/components/dialogs/ReleaseDialog";
import { getPlatformConfig, STAGE_DISCIPLINE_WEIGHT } from "@/game/data";
import type { Discipline, Project, Staff } from "@/game/types";

const DISC_LABEL: Record<Discipline, string> = {
  design: "Design", prog: "Prog", art: "Art", writing: "Writing", audio: "Audio",
  prod: "Prod", qa: "QA", marketing: "Mkt", leadership: "Lead", hardware: "HW",
};

function topDiscipline(st: Staff): Discipline {
  let best: Discipline = "design"; let val = -1;
  for (const k of Object.keys(st.skills) as Discipline[]) {
    if (st.skills[k] > val) { val = st.skills[k]; best = k; }
  }
  return best;
}


const STAGE_LABELS: Record<string, string> = {
  concept: "Concept", prototype: "Prototype", preprod: "Pre-prod", production: "Production",
  alpha: "Alpha", beta: "Beta", polish: "Polish", cert: "Cert", launched: "Launched", postlaunch: "Post-launch", cancelled: "Cancelled",
};

export function ProjectsPanel() {
  const state = useGame((s) => s.state)!;
  const cancelProject = useGame((s) => s.cancelProject);
  const spendOnMarketing = useGame((s) => s.spendOnMarketing);
  const assignStaff = useGame((s) => s.assignStaff);
  const mine = state.projects.filter((p) => p.ownerStudioId === state.player.id);
  const [selectedId, setSelectedId] = useState<string | null>(mine[0]?.id ?? null);
  const selected = mine.find((p) => p.id === selectedId) ?? mine[0];


  return (
    <div className="grid gap-3 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_22rem] min-w-0">
      {/* Project list */}
      <Card className="min-w-0 overflow-hidden p-0">
        <div className="flex items-center justify-between p-3 border-b border-border">
          <div className="text-sm text-muted-foreground">{mine.length} project(s)</div>
          <NewProjectDialog />
        </div>
        {mine.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No projects yet — start one.</div>
        ) : (
          <ul className="divide-y divide-border max-h-[60dvh] overflow-auto">
            {mine.map((p) => {
              const isSel = selected?.id === p.id;
              const team = state.staff.filter((s) => s.assignedProjectId === p.id).length;
              return (
                <li key={p.id}>
                  <button onClick={() => setSelectedId(p.id)}
                    className={`w-full text-left p-3 hover:bg-muted/40 transition-colors min-w-0 ${isSel ? "bg-muted/60" : ""}`}>
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{p.title}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {p.genre} · {p.scope} · {team} staff · {STAGE_LABELS[p.stage] ?? p.stage}
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0">{Math.round(p.stageProgress * 100)}%</Badge>
                    </div>
                    <Progress value={p.stageProgress * 100} className="h-1 mt-2" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Inspector */}
      <Card className="min-w-0 p-4 space-y-3">
        {!selected ? (
          <p className="text-sm text-muted-foreground">Select a project.</p>
        ) : (
          <>
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-semibold truncate">{selected.title}</h2>
                <Badge variant="outline">{selected.genre}</Badge>
                <Badge variant="outline">{selected.scope}</Badge>
                <Badge variant="secondary">{STAGE_LABELS[selected.stage] ?? selected.stage}</Badge>
              </div>
              <Progress value={selected.stageProgress * 100} className="h-1.5" />
            </div>

            {selected.lastWeekReport && (
              <div className="rounded border border-border p-2.5 text-xs space-y-1">
                <div className="text-[10px] uppercase text-muted-foreground">This week</div>
                <Row k="Staff work" v={selected.lastWeekReport.staffContribution.toFixed(1)} />
                <Row k="Progress" v={`+${(selected.lastWeekReport.progressDelta * 100).toFixed(1)}%`} />
                <Row k="Quality" v={`+${selected.lastWeekReport.stageQualityGain.toFixed(1)}`} />
                <Row k="Projected review" v={String(selected.lastWeekReport.projectedReview ?? "—")} />
                {selected.lastWeekReport.blockedReason && <div className="text-destructive text-[11px]">{selected.lastWeekReport.blockedReason}</div>}
              </div>
            )}

            <div className="text-xs space-y-1">
              <Row k="Budget" v={`$${Math.round(selected.budget).toLocaleString()}`} />
              <Row k="Marketing" v={`$${selected.marketingSpend.toLocaleString()}`} />
              <Row k="Units sold" v={selected.unitsSold.toLocaleString()} />
              <Row k="Review" v={selected.reviewScore != null ? String(selected.reviewScore) : "—"} />
              <Row k="Platforms" v={selected.selectedPlatforms.map((pl) => getPlatformConfig(pl).name).join(", ") || "—"} />
              <Row k="Features" v={`${selected.plannedFeatures.filter((f) => f.researched && !selected.cutFeatureIds.includes(f.id)).length}/${selected.plannedFeatures.filter((f) => !selected.cutFeatureIds.includes(f.id)).length} ready`} />
            </div>

            <TeamCoverage
              project={selected}
              team={state.staff.filter((s) => s.assignedProjectId === selected.id)}
              idle={state.staff.filter((s) => s.assignedProjectId == null)}
              canAssign={selected.stage !== "cancelled" && selected.stage !== "launched" && selected.stage !== "postlaunch"}
              onAssign={(sid) => assignStaff(sid, selected.id)}
              onUnassign={(sid) => assignStaff(sid, null)}
            />



            {selected.productionEvents.length > 0 && (
              <div className="rounded border border-border p-2.5 space-y-1.5">
                <div className="text-[10px] uppercase text-muted-foreground">Production diary</div>
                {selected.productionEvents.slice(-4).reverse().map((ev) => (
                  <div key={ev.id} className="text-xs">
                    <div className="flex items-baseline gap-1.5">
                      <span className={`inline-block h-1.5 w-1.5 rounded-full shrink-0 ${
                        ev.severity === "good" ? "bg-emerald-500" : ev.severity === "bad" ? "bg-destructive" : "bg-amber-500"
                      }`} />
                      <span className="font-medium truncate">{ev.title}</span>
                      <span className="text-[10px] text-muted-foreground font-mono ml-auto shrink-0">w{ev.week}</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground pl-3">{ev.body}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {selected.stage !== "cancelled" && selected.stage !== "launched" && selected.stage !== "postlaunch" && (
                <>
                  <FeaturesDialog projectId={selected.id} />
                  <PlatformDialog projectId={selected.id} />
                </>
              )}
              {selected.stage !== "cancelled" && <ReleaseDialog projectId={selected.id} />}
            </div>
            {selected.stage !== "cancelled" && (
              <div className="flex flex-wrap gap-1.5">
                {[5000, 20000, 50000].map((amt) => (
                  <Button key={amt} size="sm" variant="outline"
                    disabled={state.player.cash < amt}
                    onClick={() => spendOnMarketing(selected.id, amt)}>
                    Market ${Math.round(amt / 1000)}k
                  </Button>
                ))}
              </div>
            )}
            {selected.stage !== "launched" && selected.stage !== "postlaunch" && selected.stage !== "cancelled" && (
              <Button size="sm" variant="ghost" className="w-full" onClick={() => { if (confirm(`Cancel ${selected.title}?`)) cancelProject(selected.id); }}>
                Cancel project
              </Button>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-2 min-w-0">
      <span className="text-muted-foreground shrink-0">{k}</span>
      <span className="truncate text-right">{v}</span>
    </div>
  );
}

function TeamCoverage({
  project, team, idle, canAssign, onAssign, onUnassign,
}: {
  project: Project;
  team: Staff[];
  idle: Staff[];
  canAssign: boolean;
  onAssign: (staffId: string) => void;
  onUnassign: (staffId: string) => void;
}) {
  const stageWeights = (STAGE_DISCIPLINE_WEIGHT[project.stage] ?? {}) as Partial<Record<Discipline, number>>;
  const relevant = (Object.entries(stageWeights) as [Discipline, number][])
    .filter(([, w]) => (w ?? 0) > 0)
    .sort((a, b) => b[1] - a[1]);

  // Coverage per discipline: average skill of assigned staff weighted by team size expectation.
  const expectedTeam = project.scope === "small" ? 3 : project.scope === "medium" ? 6 : project.scope === "large" ? 10 : 16;
  const coverage = relevant.map(([d, w]) => {
    const sumSkill = team.reduce((a, st) => a + st.skills[d], 0);
    // Need ~ w * expectedTeam * 60 skill points to be "fully covered"
    const need = Math.max(1, w * expectedTeam * 60);
    const pct = Math.min(100, Math.round((sumSkill / need) * 100));
    return { d, w, pct, sumSkill };
  });

  // Recommendations: top idle staff for the weakest 2 disciplines
  const weakest = coverage.filter((c) => c.pct < 70).slice(0, 2).map((c) => c.d);
  const recs = weakest.flatMap((d) =>
    idle
      .filter((st) => st.skills[d] >= 25)
      .sort((a, b) => b.skills[d] - a.skills[d])
      .slice(0, 2)
      .map((st) => ({ st, d }))
  );

  return (
    <div className="rounded border border-border p-2.5 space-y-2">
      <div className="flex items-baseline justify-between">
        <div className="text-[10px] uppercase text-muted-foreground">Team &amp; coverage</div>
        <div className="text-[10px] text-muted-foreground">{team.length}/{expectedTeam} target</div>
      </div>

      {coverage.length > 0 && (
        <div className="space-y-1">
          {coverage.map(({ d, pct }) => (
            <div key={d} className="flex items-center gap-2 text-[11px]">
              <span className="w-14 shrink-0 text-muted-foreground">{DISC_LABEL[d]}</span>
              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full ${pct >= 80 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-destructive"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="w-8 shrink-0 text-right font-mono text-muted-foreground">{pct}%</span>
            </div>
          ))}
        </div>
      )}

      {team.length === 0 ? (
        <div className="text-[11px] text-destructive">No staff assigned — project is blocked.</div>
      ) : (
        <ul className="space-y-1">
          {team.map((st) => {
            const d = topDiscipline(st);
            return (
              <li key={st.id} className="flex items-center gap-2 text-xs min-w-0">
                <span className="truncate flex-1">{st.name}</span>
                <Badge variant="outline" className="text-[9px] shrink-0">{st.role}</Badge>
                <span className="text-[10px] text-muted-foreground font-mono shrink-0">{DISC_LABEL[d]} {st.skills[d]}</span>
                {canAssign && (
                  <Button size="sm" variant="ghost" className="h-6 px-1.5 text-[10px]" onClick={() => onUnassign(st.id)}>
                    Remove
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {canAssign && recs.length > 0 && (
        <div className="pt-1 border-t border-border/60 space-y-1">
          <div className="text-[10px] uppercase text-muted-foreground">Suggested picks</div>
          {recs.map(({ st, d }) => (
            <div key={st.id + d} className="flex items-center gap-2 text-xs min-w-0">
              <span className="truncate flex-1">{st.name}</span>
              <span className="text-[10px] text-muted-foreground font-mono shrink-0">{DISC_LABEL[d]} {st.skills[d]}</span>
              <Button size="sm" variant="outline" className="h-6 px-1.5 text-[10px]" onClick={() => onAssign(st.id)}>
                Assign
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

