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
