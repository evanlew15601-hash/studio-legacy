import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { downloadSave } from "@/game/persistence";
import { GENRES, type Genre, type ScopeTier, type StaffRole, type Project, type Platform } from "@/game/types";
import { FEATURE_CATALOG, baseFeaturesFor, researchableFeaturesFor, getPlatformConfig, platformsAvailableInEra } from "@/game/data";
import { expectedWeeklyUnits } from "@/game/systems";
import { Checkbox } from "@/components/ui/checkbox";

const STAGE_LABELS: Record<string, string> = {
  concept: "Concept",
  prototype: "Prototype",
  preprod: "Pre-production",
  production: "Production",
  polish: "Polish",
  cert: "Certification",
  launched: "Launched",
  postlaunch: "Post-launch",
  cancelled: "Cancelled",
};

function formatDelta(value: number) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}`;
}

function formatStageProgress(value: number) {
  return `${Math.round(value * 100)}%`;
}

function platformMultiplierForProject(p: Project) {
  if (!p.selectedPlatforms?.length) return 1;
  let platformMultiplier = 0;
  for (const platform of p.selectedPlatforms) {
    const config = getPlatformConfig(platform);
    let platformFit = 0.5;
    if (p.genre === "rpg" || p.genre === "strategy") platformFit += config.demographics.hardcore * 0.3;
    if (p.genre === "puzzle" || p.genre === "sim") platformFit += config.demographics.casual * 0.3;
    if (p.genre === "narrative" || p.genre === "horror") platformFit += config.demographics.indie * 0.2;
    platformFit = Math.min(1, Math.max(0.1, platformFit));
    platformMultiplier += (config.installBase / 200) * platformFit;
  }
  return Math.max(0.5, platformMultiplier);
}

function platformContributionDetails(p: Project) {
  if (!p.selectedPlatforms?.length) return [];
  return p.selectedPlatforms.map((platform) => {
    const config = getPlatformConfig(platform);
    let platformFit = 0.5;
    if (p.genre === "rpg" || p.genre === "strategy") platformFit += config.demographics.hardcore * 0.3;
    if (p.genre === "puzzle" || p.genre === "sim") platformFit += config.demographics.casual * 0.3;
    if (p.genre === "narrative" || p.genre === "horror") platformFit += config.demographics.indie * 0.2;
    platformFit = Math.min(1, Math.max(0.1, platformFit));
    return {
      platform,
      name: config.name,
      fit: platformFit,
      contribution: (config.installBase / 200) * platformFit,
    };
  });
}

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({ meta: [
    { title: "GameDev Studio Simulator" },
    { name: "description", content: "Text-based deep simulation of running a game development company across decades." },
  ]}),
});

function Index() {
  const { state, hydrate } = useGame();
  useEffect(() => { hydrate(); }, [hydrate]);

  if (!state) return <Landing />;
  return <Dashboard />;
}

function Landing() {
  const loadFromJson = useGame((s) => s.loadFromJson);
  const fileRef = useRef<HTMLInputElement>(null);
  function onFile(f: File | null) {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => loadFromJson(String(r.result));
    r.readAsText(f);
  }
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="max-w-xl w-full p-8 text-center space-y-4">
        <h1 className="text-3xl font-bold">GameDev Studio Simulator</h1>
        <p className="text-sm text-muted-foreground">
          Run a game studio for decades. Hire and burn out staff, ship games (or don't),
          weather console generations and the rise of live-service. Stay small or chase AAA.
        </p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
          <Link to="/new-game">
            <Button size="lg" className="w-full sm:w-auto">New Studio</Button>
          </Link>
          <Button size="lg" variant="outline" onClick={() => fileRef.current?.click()}>
            Import Save
          </Button>
          <input ref={fileRef} type="file" accept="application/json" hidden
            onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
        </div>
      </Card>
    </div>
  );
}

function Dashboard() {
  const state = useGame((s) => s.state)!;
  const advanceWeek = useGame((s) => s.advanceWeek);
  const reset = useGame((s) => s.reset);
  const loadFromJson = useGame((s) => s.loadFromJson);
  const fileRef = useRef<HTMLInputElement>(null);

  const year = state.startYear + Math.floor(state.week / 52);
  const wk = (state.week % 52) + 1;

  function onFile(f: File | null) {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => loadFromJson(String(r.result));
    r.readAsText(f);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center gap-3 justify-between">
          <div className="flex items-center gap-3">
            <h1 className="font-bold">{state.player.name}</h1>
            <Badge variant="outline" className="uppercase">{state.player.tier}</Badge>
            <Badge variant="secondary">{state.market.era}</Badge>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Year {year} · Week {wk}</span>
            <span>·</span>
            <span>${Math.round(state.player.cash).toLocaleString()}</span>
            <span>·</span>
            <span>Energy {state.player.energy}/{state.player.energyMax}</span>
            <span>·</span>
            <span>Rep {Math.round(state.player.reputation)}</span>
          </div>
          <div className="flex items-center gap-2">
            {state.gameOver ? (
              <Badge variant="destructive">GAME OVER</Badge>
            ) : (
              <>
                <Button size="sm" onClick={() => advanceWeek(1)}>Advance Week</Button>
                <Button size="sm" variant="outline" onClick={() => advanceWeek(4)}>+4w</Button>
                <Button size="sm" variant="outline" onClick={() => advanceWeek(13)}>+Quarter</Button>
              </>
            )}
            <Button size="sm" variant="ghost" onClick={() => downloadSave(state)}>Export</Button>
            <Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()}>Import</Button>
            <Button size="sm" variant="ghost" onClick={() => { if (confirm("Abandon this studio?")) reset(); }}>Reset</Button>
            <input ref={fileRef} type="file" accept="application/json" hidden
              onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
          </div>
        </div>
      </header>

      {state.gameOver && (
        <div className="bg-destructive/10 border-b border-destructive/30 text-destructive-foreground px-4 py-2 text-sm text-center">
          {state.gameOver.reason} — week {state.gameOver.week}.
          <Button variant="link" size="sm" className="ml-2" onClick={() => reset()}>Start over</Button>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-4">
        <Tabs defaultValue="studio">
          <TabsList>
            <TabsTrigger value="studio">Studio</TabsTrigger>
            <TabsTrigger value="projects">Projects</TabsTrigger>
            <TabsTrigger value="staff">Staff</TabsTrigger>
            <TabsTrigger value="market">Market</TabsTrigger>
            <TabsTrigger value="publishers">Publishers</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          <TabsContent value="studio"><StudioTab /></TabsContent>
          <TabsContent value="projects"><ProjectsTab /></TabsContent>
          <TabsContent value="staff"><StaffTab /></TabsContent>
          <TabsContent value="market"><MarketTab /></TabsContent>
          <TabsContent value="publishers"><PublishersTab /></TabsContent>
          <TabsContent value="history"><HistoryTab /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

// ---------- Studio tab ----------

function StudioTab() {
  const state = useGame((s) => s.state)!;
  const p = state.player;
  const active = state.projects.filter(x => x.ownerStudioId === p.id && x.stage !== "launched" && x.stage !== "postlaunch" && x.stage !== "cancelled");
  const shipped = state.projects.filter(x => p.shippedProjectIds.includes(x.id));
  const tags = Object.entries(p.identityVector).filter(([,v]) => v > 0).sort((a,b) => b[1]-a[1]).slice(0,5);
  const burn = state.staff.reduce((a,s)=>a+s.salary,0) + p.weeklyOverhead;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
      <Card className="p-4">
        <div className="text-xs text-muted-foreground">Cash</div>
        <div className="text-2xl font-bold">${Math.round(p.cash).toLocaleString()}</div>
        <div className="text-xs text-muted-foreground mt-1">Burn ${burn.toLocaleString()}/wk</div>
      </Card>
      <Card className="p-4">
        <div className="text-xs text-muted-foreground">Reputation</div>
        <div className="text-2xl font-bold">{Math.round(p.reputation)}</div>
        <Progress value={p.reputation} className="mt-2" />
      </Card>
      <Card className="p-4">
        <div className="text-xs text-muted-foreground">Staff</div>
        <div className="text-2xl font-bold">{state.staff.length}</div>
        <div className="text-xs text-muted-foreground mt-1">{state.staff.filter(s=>s.assignedProjectId).length} assigned</div>
      </Card>
      <Card className="p-4">
        <div className="text-xs text-muted-foreground">Projects</div>
        <div className="text-2xl font-bold">{active.length} <span className="text-sm text-muted-foreground">/ {shipped.length} shipped</span></div>
      </Card>

      <Card className="p-4 md:col-span-2">
        <div className="text-xs uppercase text-muted-foreground mb-2">Creative identity</div>
        {tags.length ? (
          <div className="flex flex-wrap gap-2">
            {tags.map(([t,v]) => <Badge key={t} variant="secondary">{t} · {v}</Badge>)}
          </div>
        ) : <p className="text-sm text-muted-foreground">No identity yet — ship a few games to build one.</p>}
      </Card>

      <Card className="p-4 md:col-span-2">
        <div className="text-xs uppercase text-muted-foreground mb-2">Recent events</div>
        <ul className="text-sm space-y-1">
          {state.pendingEvents.slice(0, 5).map(e => (
            <li key={e.id}><span className="text-muted-foreground">w{e.week}</span> · <strong>{e.title}</strong> — <span className="text-muted-foreground">{e.body}</span></li>
          ))}
          {state.pendingEvents.length === 0 && <li className="text-muted-foreground">No events yet.</li>}
        </ul>
      </Card>
    </div>
  );
}

// ---------- Projects tab ----------

function ProjectsTab() {
  const state = useGame((s) => s.state)!;
  const cancelProject = useGame((s) => s.cancelProject);
  const spendOnMarketing = useGame((s) => s.spendOnMarketing);

  const mine = state.projects.filter(p => p.ownerStudioId === state.player.id);
  const totalTeam = state.staff.filter((staff) => staff.assignedProjectId).length;

  return (
    <div className="mt-3 space-y-3">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{mine.length} project(s) · {totalTeam}/{state.staff.length} staff assigned</p>
        <NewProjectDialog />
      </div>
      {mine.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">No projects yet — start one.</Card>
      ) : (
        <div className="space-y-3">
          {mine.map((p) => {
            const team = state.staff.filter((s) => s.assignedProjectId === p.id);
            const kept = p.plannedFeatures.filter((f) => !p.cutFeatureIds.includes(f.id));
            const researched = kept.filter((f) => f.researched);
            const pending = kept.filter((f) => !f.researched);
            const report = p.lastWeekReport;
            const canManageFeatures = p.stage !== "launched" && p.stage !== "postlaunch" && p.stage !== "cancelled";
            const canCancel = canManageFeatures;
            const canMarket = p.stage !== "cancelled";

            return (
              <Card key={p.id} className="p-4 space-y-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{p.title}</h3>
                      <Badge variant="outline">{p.genre}</Badge>
                      <Badge variant="outline">{p.scope}</Badge>
                      <Badge variant="secondary">{STAGE_LABELS[p.stage] ?? p.stage}</Badge>
                      {p.publisherId && <Badge variant="secondary">Publisher-backed</Badge>}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Stage progress</span>
                        <span>{formatStageProgress(p.stageProgress)}</span>
                      </div>
                      <Progress value={p.stageProgress * 100} className="h-2.5" />
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>{team.length} staff assigned</span>
                      <span>{researched.length}/{kept.length} features ready</span>
                      <span>Marketing ${p.marketingSpend.toLocaleString()}</span>
                      <span>Budget ${Math.round(p.budget).toLocaleString()}</span>
                      <span>Projected review {report?.projectedReview ?? p.reviewScore ?? "—"}</span>
                      <span>Sales {p.unitsSold.toLocaleString()}</span>
                      <span>Platforms {p.selectedPlatforms.map((pl) => getPlatformConfig(pl).name).join(", ")}</span>
                      <span>Reach x{platformMultiplierForProject(p).toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    {canManageFeatures && <FeaturesDialog projectId={p.id} />}
                    {canManageFeatures && <PlatformDialog projectId={p.id} />}
                    {canMarket && <ReleaseDialog projectId={p.id} />}
                    {canMarket && (
                      <div className="flex flex-wrap gap-1">
                        {[5000, 20000, 50000].map((amount) => (
                          <Button
                            key={amount}
                            size="sm"
                            variant="outline"
                            disabled={state.player.cash < amount}
                            onClick={() => spendOnMarketing(p.id, amount)}
                          >
                            Market ${Math.round(amount / 1000)}k
                          </Button>
                        ))}
                      </div>
                    )}
                    {canCancel && (
                      <Button size="sm" variant="ghost" onClick={() => { if (confirm(`Cancel ${p.title}?`)) cancelProject(p.id); }}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 xl:grid-cols-4">
                  <div className="rounded-md border border-border p-3">
                    <div className="text-[11px] uppercase text-muted-foreground">This week</div>
                    {report ? (
                      <div className="mt-2 space-y-1 text-sm">
                        <div className="flex justify-between"><span className="text-muted-foreground">Staff work</span><span>{report.staffContribution.toFixed(1)}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Progress gained</span><span>{formatDelta(report.progressDelta * 100)}%</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Quality gained</span><span>{formatDelta(report.stageQualityGain)}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Work target</span><span>{report.workTarget}</span></div>
                        {report.blockedReason && <div className="text-xs text-destructive pt-1">{report.blockedReason}</div>}
                      </div>
                    ) : <p className="mt-2 text-sm text-muted-foreground">Advance at least one week to see telemetry.</p>}
                  </div>

                  <div className="rounded-md border border-border p-3">
                    <div className="text-[11px] uppercase text-muted-foreground">Feature load</div>
                    <div className="mt-2 space-y-1 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">Planned</span><span>{kept.length}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Researched</span><span>{researched.length}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Pending research</span><span>{pending.length}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Complexity load</span><span>{report?.complexityLoad ?? kept.reduce((sum, feature) => sum + feature.complexity, 0)}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Complexity multiplier</span><span>{report?.complexityMultiplier ?? "—"}</span></div>
                    </div>
                  </div>

                  <div className="rounded-md border border-border p-3">
                    <div className="text-[11px] uppercase text-muted-foreground">Research + quality</div>
                    {report ? (
                      <div className="mt-2 space-y-1 text-sm">
                        <div className="flex justify-between"><span className="text-muted-foreground">Research progress</span><span>{formatDelta(report.researchProgressDelta * 100)}%</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Stage quality</span><span>{report.stageQualityAfter.toFixed(1)}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground">Projected review</span><span>{report.projectedReview ?? "—"}</span></div>
                        {report.researchCompleted.length > 0 && (
                          <div className="pt-1 text-xs text-muted-foreground">Completed: {report.researchCompleted.join(", ")}</div>
                        )}
                      </div>
                    ) : <p className="mt-2 text-sm text-muted-foreground">No weekly report yet.</p>}
                  </div>

                  <div className="rounded-md border border-border p-3">
                    <div className="text-[11px] uppercase text-muted-foreground">Release state</div>
                    <div className="mt-2 space-y-1 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">Review</span><span>{p.reviewScore ?? "—"}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Units sold</span><span>{p.unitsSold.toLocaleString()}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Weeks since launch</span><span>{p.weeksSinceLaunch}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Market spend</span><span>${p.marketingSpend.toLocaleString()}</span></div>
                    </div>
                  </div>
                </div>

                <Accordion type="single" collapsible>
                  <AccordionItem value={`history-${p.id}`}>
                    <AccordionTrigger>Weekly progress breakdown</AccordionTrigger>
                    <AccordionContent>
                      {p.weeklyReports.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No weekly history yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {p.weeklyReports.slice(0, 8).map((week) => (
                            <div key={`${p.id}-${week.week}`} className="grid grid-cols-1 gap-2 rounded border border-border p-3 text-xs md:grid-cols-6">
                              <div>
                                <div className="text-muted-foreground">Week</div>
                                <div className="font-medium">w{week.week}</div>
                              </div>
                              <div>
                                <div className="text-muted-foreground">Staff / work</div>
                                <div className="font-medium">{week.staffContribution.toFixed(1)} / {week.workTarget}</div>
                              </div>
                              <div>
                                <div className="text-muted-foreground">Progress</div>
                                <div className="font-medium">{formatDelta(week.progressDelta * 100)}%</div>
                              </div>
                              <div>
                                <div className="text-muted-foreground">Features</div>
                                <div className="font-medium">{week.researchedFeatures}/{week.activeFeatures} ready</div>
                              </div>
                              <div>
                                <div className="text-muted-foreground">Quality / review</div>
                                <div className="font-medium">{week.stageQualityAfter.toFixed(1)} · {week.projectedReview ?? "—"}</div>
                              </div>
                              <div>
                                <div className="text-muted-foreground">Research / block</div>
                                <div className="font-medium">{week.blockedReason ?? `${formatDelta(week.researchProgressDelta * 100)}%`}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FeaturesDialog({ projectId }: { projectId: string }) {
  const state = useGame((s) => s.state)!;
  const cutFeature = useGame((s) => s.cutFeature);
  const researchFeature = useGame((s) => s.researchFeature);
  const [open, setOpen] = useState(false);
  const p = state.projects.find(x => x.id === projectId);
  if (!p) return null;
  const research = researchableFeaturesFor(p.genre, state.market.era as any, p.plannedFeatures.map(f => f.catalogId));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">Features</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{p.title} — features</DialogTitle>
          <DialogDescription>Manage project features, cut scope, and research upgrades.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-semibold mb-2">Planned ({p.plannedFeatures.length})</h4>
            <ul className="text-sm space-y-1 max-h-64 overflow-auto">
              {p.plannedFeatures.map(f => {
                const cut = p.cutFeatureIds.includes(f.id);
                return (
                  <li key={f.id} className={`flex justify-between items-center gap-2 border-b border-border py-1 ${cut ? "opacity-50 line-through" : ""}`}>
                    <span className="flex-1">
                      <strong>{f.name}</strong>
                      <span className="text-xs text-muted-foreground ml-2">cx{f.complexity} · +{f.qualityBonus}q</span>
                      {!f.researched && <span className="text-xs text-muted-foreground ml-2">researching {Math.round(f.researchProgress*100)}%</span>}
                    </span>
                    {!cut && <Button size="sm" variant="ghost" onClick={() => cutFeature(p.id, f.id)}>Cut</Button>}
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-2">Research new feature</h4>
            <p className="text-xs text-muted-foreground mb-2">Costs cash up front, then researches over weeks while in production/polish. Adds work but improves review.</p>
            <ul className="text-sm space-y-1 max-h-64 overflow-auto">
              {research.map(def => (
                <li key={def.id} className="flex justify-between items-center gap-2 border-b border-border py-1">
                  <span className="flex-1">
                    <strong>{def.name}</strong>
                    <span className="text-xs text-muted-foreground ml-2">cx{def.complexity} · +{def.qualityBonus}q · ${def.researchCost.toLocaleString()} · {def.researchWeeks}w</span>
                  </span>
                  <Button size="sm" variant="outline" disabled={state.player.cash < def.researchCost} onClick={() => researchFeature(p.id, def.id)}>Research</Button>
                </li>
              ))}
              {research.length === 0 && <li className="text-muted-foreground text-xs">No features available to research right now.</li>}
            </ul>
          </div>
        </div>
        <DialogFooter><Button onClick={() => setOpen(false)}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Release & Marketing dialog ----------

function projectTrajectory(state: any, p: Project, opts: { releaseAtWeek: number; weeklyMarketing: number; weeks: number; preLaunchExtraSpend: number }): { week: number; units: number; cumMarketing: number }[] {
  // Simulate forward without RNG using expectedWeeklyUnits.
  const series: { week: number; units: number; cumMarketing: number }[] = [];
  // Build a virtual project mirror so we can mutate weeksSinceLaunch & marketingSpend.
  const sim: Project = JSON.parse(JSON.stringify(p));
  // Apply pre-launch spend
  sim.marketingSpend += opts.preLaunchExtraSpend;
  sim.preLaunchHype = Math.min(100, sim.preLaunchHype + opts.preLaunchExtraSpend / 4000);
  let cumMarketing = sim.marketingSpend;
  for (let i = 0; i < opts.weeks; i++) {
    const absWeek = opts.releaseAtWeek + i;
    sim.weeksSinceLaunch = i;
    // Drip marketing each week
    cumMarketing += opts.weeklyMarketing;
    sim.marketingSpend = cumMarketing;
    const units = Math.round(expectedWeeklyUnits(state, sim, i));
    series.push({ week: absWeek, units, cumMarketing });
  }
  return series;
}

function ReleaseDialog({ projectId }: { projectId: string }) {
  const state = useGame((s) => s.state)!;
  const scheduleRelease = useGame((s) => s.scheduleRelease);
  const setMarketingPlan = useGame((s) => s.setMarketingPlan);
  const spendOnMarketing = useGame((s) => s.spendOnMarketing);
  const [open, setOpen] = useState(false);
  const p = state.projects.find(x => x.id === projectId);

  const launched = p && (p.stage === "launched" || p.stage === "postlaunch");
  const earliest = state.week + 1;
  const defaultWeek = p?.scheduledReleaseWeek ?? Math.max(earliest, state.week + 8);
  const [releaseWeek, setReleaseWeek] = useState<number>(defaultWeek);
  const [weeklyMarketing, setWeeklyMarketing] = useState<number>(8000);
  const [preLaunchSpend, setPreLaunchSpend] = useState<number>(20000);
  const [weeksToPreview, setWeeksToPreview] = useState<number>(26);

  useEffect(() => {
    if (open && p) setReleaseWeek(p.scheduledReleaseWeek ?? Math.max(earliest, state.week + 8));
  }, [open, p, earliest, state.week]);

  if (!p) return null;

  const trajectory = projectTrajectory(state, p, {
    releaseAtWeek: launched ? state.week : releaseWeek,
    weeklyMarketing,
    weeks: weeksToPreview,
    preLaunchExtraSpend: launched ? 0 : preLaunchSpend,
  });
  const totalUnits = trajectory.reduce((a, x) => a + x.units, 0);
  const peak = Math.max(1, ...trajectory.map(x => x.units));
  const price = p.scope === "small" ? 15 : p.scope === "medium" ? 30 : p.scope === "large" ? 50 : 60;
  const totalRevenue = totalUnits * price;
  const totalMarketing = (launched ? 0 : preLaunchSpend) + weeklyMarketing * weeksToPreview;
  const platformReach = platformMultiplierForProject(p);
  const platformDetails = platformContributionDetails(p);

  function commit() {
    if (!p) return;
    const proj = p;
    if (!launched) {
      scheduleRelease(proj.id, releaseWeek);
      if (preLaunchSpend > 0) spendOnMarketing(proj.id, preLaunchSpend);
    }
    const startAt = launched ? state.week + 1 : releaseWeek;
    const plan: { week: number; amount: number }[] = [];
    if (weeklyMarketing > 0) {
      for (let i = 0; i < weeksToPreview; i++) plan.push({ week: startAt + i, amount: weeklyMarketing });
    }
    setMarketingPlan(proj.id, plan);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="default">Release & Marketing</Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{p.title} — Release & Marketing</DialogTitle>
          <DialogDescription>Plan the launch week and marketing spend for the project.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!launched && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Launch at week (now: {state.week})</Label>
                <Input type="number" min={earliest} value={releaseWeek}
                  onChange={(e) => setReleaseWeek(Math.max(earliest, Number(e.target.value) || earliest))} />
                <p className="text-[11px] text-muted-foreground mt-1">
                  In {Math.max(0, releaseWeek - state.week)} weeks. Holding past cert lets staff polish further.
                </p>
              </div>
              <div>
                <Label className="text-xs">Pre-launch hype campaign ($)</Label>
                <Input type="number" min={0} step={5000} value={preLaunchSpend}
                  onChange={(e) => setPreLaunchSpend(Math.max(0, Number(e.target.value) || 0))} />
                <p className="text-[11px] text-muted-foreground mt-1">Spent immediately. Builds anticipation (currently {Math.round(p.preLaunchHype)}/100).</p>
              </div>
              <div>
                <Label className="text-xs">Weekly marketing drip ($/wk)</Label>
                <Input type="number" min={0} step={1000} value={weeklyMarketing}
                  onChange={(e) => setWeeklyMarketing(Math.max(0, Number(e.target.value) || 0))} />
                <p className="text-[11px] text-muted-foreground mt-1">Auto-deducted each week of the campaign window.</p>
              </div>
            </div>
          )}
          {launched && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Weekly marketing drip ($/wk)</Label>
                <Input type="number" min={0} step={1000} value={weeklyMarketing}
                  onChange={(e) => setWeeklyMarketing(Math.max(0, Number(e.target.value) || 0))} />
              </div>
              <div className="text-xs text-muted-foreground self-end">
                Already launched — schedule a sustaining campaign for the long tail.
              </div>
            </div>
          )}

          <div>
            <Label className="text-xs">Preview window: {weeksToPreview} weeks</Label>
            <input type="range" min={4} max={52} value={weeksToPreview}
              onChange={(e) => setWeeksToPreview(Number(e.target.value))}
              className="w-full" />
          </div>

          <div className="rounded border border-border p-3">
            <div className="text-[11px] uppercase text-muted-foreground mb-2">Projected sales trajectory (deterministic)</div>
            <div className="flex items-end gap-[2px] h-32">
              {trajectory.map((pt, i) => (
                <div key={i} title={`w${pt.week}: ${pt.units.toLocaleString()} units`}
                  className="flex-1 bg-primary/70 hover:bg-primary rounded-sm"
                  style={{ height: `${Math.max(2, (pt.units / peak) * 100)}%` }} />
              ))}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-3 text-xs">
              <div><div className="text-muted-foreground">Peak week</div><div className="font-medium">{peak.toLocaleString()} units</div></div>
              <div><div className="text-muted-foreground">Total ({weeksToPreview}w)</div><div className="font-medium">{totalUnits.toLocaleString()} units</div></div>
              <div><div className="text-muted-foreground">Est. revenue</div><div className="font-medium">${totalRevenue.toLocaleString()}</div></div>
              <div><div className="text-muted-foreground">Marketing cost</div><div className="font-medium">${totalMarketing.toLocaleString()}</div></div>
              <div><div className="text-muted-foreground">Platform reach</div><div className="font-medium">x{platformReach.toFixed(2)}</div></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs">
              {platformDetails.map((detail) => (
                <div key={detail.platform} className="rounded border border-border p-2">
                  <div className="font-medium">{detail.name}</div>
                  <div className="text-muted-foreground">Fit {detail.fit.toFixed(2)}</div>
                  <div className="text-muted-foreground">Reach {detail.contribution.toFixed(2)}</div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">
              Net (preview) ${(totalRevenue - totalMarketing).toLocaleString()}. Real launch adds ±20% RNG, publisher cut, and word-of-mouth from final review.
            </p>
          </div>

          {p.marketingPlan.length > 0 && (
            <div className="text-xs text-muted-foreground">
              Existing plan: {p.marketingPlan.filter(e => !e.spent).length} weeks pending,
              {" "}{p.marketingPlan.filter(e => e.spent).length} spent. Saving will replace future entries.
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          {!launched && p.scheduledReleaseWeek != null && (
            <Button variant="ghost" onClick={() => { scheduleRelease(p.id, null); setOpen(false); }}>
              Clear schedule
            </Button>
          )}
          <Button onClick={commit}
            disabled={!launched && (preLaunchSpend > state.player.cash)}>
            {launched ? "Save plan" : "Schedule launch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NewProjectDialog() {
  const startProject = useGame((s) => s.startProject);
  const state = useGame((s) => s.state);
  const energy = state?.player.energy ?? 0;
  const cash = state?.player.cash ?? 0;
  const era = (state?.market.era ?? "16bit") as any;
  const [open, setOpen] = useState(false);
  const [genre, setGenre] = useState<Genre>("rpg");
  const [scope, setScope] = useState<ScopeTier>("small");
  const [title, setTitle] = useState<string>("");
  const [extras, setExtras] = useState<Set<string>>(new Set());
  const [platforms, setPlatforms] = useState<Platform[]>([]);

  const availablePlatforms = platformsAvailableInEra(era as any);
  const baseDefs = baseFeaturesFor(genre, scope, era);
  const extraDefs = researchableFeaturesFor(genre, era, baseDefs.map(d => d.id));
  const upfrontTotal = Array.from(extras).reduce((a, id) => {
    const d = FEATURE_CATALOG.find(f => f.id === id); return a + Math.round((d?.researchCost ?? 0) * 0.5);
  }, 0);

  function toggle(id: string) {
    const n = new Set(extras);
    if (n.has(id)) n.delete(id); else n.add(id);
    setExtras(n);
  }

  function togglePlatform(platform: Platform, checked: boolean) {
    setPlatforms((prev) => {
      if (checked) {
        return prev.includes(platform) ? prev : [...prev, platform];
      }
      return prev.filter((item) => item !== platform);
    });
  }

  useEffect(() => {
    if (!open) return;
    if (availablePlatforms.length === 0) {
      setPlatforms([]);
      return;
    }
    setPlatforms((current) => {
      const valid = current.filter((platform) => availablePlatforms.includes(platform));
      if (valid.length > 0) return valid;
      return availablePlatforms.includes("pc") ? ["pc"] : [availablePlatforms[0]];
    });
  }, [open, availablePlatforms]);

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setExtras(new Set()); }}>
      <DialogTrigger asChild>
        <Button disabled={energy < 2}>+ New Project (2 energy)</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Start a new project</DialogTitle>
          <DialogDescription>Configure your next game with genre, scope, platforms, and optional features.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Title (leave blank for a random one)</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Neon Citadel" maxLength={60} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Genre</Label>
              <Select value={genre} onValueChange={(v) => { setGenre(v as Genre); setExtras(new Set()); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{GENRES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Scope</Label>
              <Select value={scope} onValueChange={(v) => { setScope(v as ScopeTier); setExtras(new Set()); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["small","medium","large","epic"] as ScopeTier[]).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label className="text-xs uppercase text-muted-foreground">Target platforms</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              {availablePlatforms.map((platform) => {
                const config = getPlatformConfig(platform);
                return (
                  <label key={platform} className="flex items-start gap-3 rounded border border-border p-3 cursor-pointer hover:bg-muted">
                    <Checkbox checked={platforms.includes(platform)} onCheckedChange={(checked) => togglePlatform(platform, Boolean(checked))} />
                    <div>
                      <div className="font-medium">{config.name}</div>
                      <div className="text-xs text-muted-foreground">Dev cost x{config.devCost.toFixed(1)}, cert {config.certificationDays}d</div>
                    </div>
                  </label>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground mt-2">Select at least one platform to target. Platform choice influences development and sales.</p>
          </div>
          <div>
            <Label className="text-xs uppercase text-muted-foreground">Base features (auto-included)</Label>
            <ul className="text-xs mt-1 space-y-0.5 border border-border rounded p-2 max-h-32 overflow-auto">
              {baseDefs.map(d => (
                <li key={d.id}><strong>{d.name}</strong> <span className="text-muted-foreground">cx{d.complexity} · +{d.qualityBonus}q</span></li>
              ))}
            </ul>
          </div>
          <div>
            <Label className="text-xs uppercase text-muted-foreground">Optional features (50% off if committed upfront)</Label>
            <ul className="text-xs mt-1 space-y-0.5 border border-border rounded p-2 max-h-40 overflow-auto">
              {extraDefs.map(d => {
                const upfront = Math.round(d.researchCost * 0.5);
                return (
                  <li key={d.id} className="flex items-center gap-2 py-0.5">
                    <Checkbox id={`f_${d.id}`} checked={extras.has(d.id)} onCheckedChange={() => toggle(d.id)} />
                    <label htmlFor={`f_${d.id}`} className="flex-1 cursor-pointer">
                      <strong>{d.name}</strong>
                      <span className="text-muted-foreground ml-2">cx{d.complexity} · +{d.qualityBonus}q · ${upfront.toLocaleString()}</span>
                    </label>
                  </li>
                );
              })}
              {extraDefs.length === 0 && <li className="text-muted-foreground">None available for this genre/era.</li>}
            </ul>
            <p className="text-xs text-muted-foreground mt-1">Upfront cost: ${upfrontTotal.toLocaleString()} (cash ${Math.round(cash).toLocaleString()})</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button disabled={upfrontTotal > cash || platforms.length === 0} onClick={() => { startProject(null as any, { title: title.trim() || undefined, genre, scope, extraFeatureIds: Array.from(extras), platforms }); setOpen(false); setExtras(new Set()); setTitle(""); setPlatforms([]); }}>
            Start
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PlatformDialog({ projectId }: { projectId: string }) {
  const state = useGame((s) => s.state)!;
  const selectPlatforms = useGame((s) => s.selectPlatforms);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Platform[]>([]);
  const p = state.projects.find(x => x.id === projectId);
  const available = platformsAvailableInEra(state.market.era as any);

  useEffect(() => {
    if (!open || !p) return;
    const valid = p.selectedPlatforms?.filter((platform) => available.includes(platform)) ?? [];
    setSelected(valid.length > 0 ? valid : available.includes("pc") ? ["pc"] : available.slice(0, 1));
  }, [open, p, available]);

  function toggle(platform: Platform, enabled: boolean) {
    setSelected((prev) => {
      if (enabled) {
        return prev.includes(platform) ? prev : [...prev, platform];
      }
      return prev.filter((item) => item !== platform);
    });
  }

  if (!p) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">Platforms</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{p.title} — Platforms</DialogTitle>
          <DialogDescription>Choose which platforms this project will ship on and adjust certification costs.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Choose which platforms your project will target. This affects development cost, certification, and sales reach.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {available.map((platform) => {
              const config = getPlatformConfig(platform);
              return (
                <label key={platform} className="flex items-start gap-3 rounded border border-border p-3 cursor-pointer hover:bg-muted">
                  <Checkbox checked={selected.includes(platform)} onCheckedChange={(checked) => toggle(platform, Boolean(checked))} />
                  <div>
                    <div className="font-medium">{config.name}</div>
                    <div className="text-xs text-muted-foreground">Dev cost x{config.devCost.toFixed(1)}, cert {config.certificationDays}d</div>
                  </div>
                </label>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">At least one platform is required.</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button disabled={selected.length === 0} onClick={() => { selectPlatforms(projectId, selected); setOpen(false); }}>
            Save platforms
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Staff tab ----------

function StaffTab() {
  const state = useGame((s) => s.state)!;
  const assignStaff = useGame((s) => s.assignStaff);
  const fireStaff = useGame((s) => s.fireStaff);
  const hireStaff = useGame((s) => s.hireStaff);

  const myProjects = state.projects.filter(p => p.ownerStudioId === state.player.id && p.stage !== "launched" && p.stage !== "postlaunch" && p.stage !== "cancelled");

  return (
    <div className="mt-3 space-y-3">
      <div className="flex justify-end gap-2">
        {(["junior","mid","senior","lead"] as StaffRole[]).map(role =>
          <Button key={role} size="sm" variant="outline" onClick={() => hireStaff(role)} disabled={state.player.energy < 1}>+ Hire {role}</Button>
        )}
      </div>
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Specialty</TableHead>
              <TableHead>Skills (D/P/A/W/Au/Pr)</TableHead>
              <TableHead>Mood</TableHead>
              <TableHead>Burnout</TableHead>
              <TableHead>$/wk</TableHead>
              <TableHead>Assignment</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {state.staff.map(s => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">{s.name}</TableCell>
                <TableCell><Badge variant="outline">{s.role}</Badge></TableCell>
                <TableCell>{s.goal}</TableCell>
                <TableCell className="text-xs font-mono">
                  {s.skills.design}/{s.skills.prog}/{s.skills.art}/{s.skills.writing}/{s.skills.audio}/{s.skills.prod}
                </TableCell>
                <TableCell>{Math.round(s.mood)}</TableCell>
                <TableCell><span className={s.burnout > 70 ? "text-destructive" : ""}>{Math.round(s.burnout)}</span></TableCell>
                <TableCell>${s.salary.toLocaleString()}</TableCell>
                <TableCell>
                  <Select value={s.assignedProjectId ?? "none"} onValueChange={(v) => assignStaff(s.id, v === "none" ? null : v)}>
                    <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">— Idle —</SelectItem>
                      {myProjects.map(p => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell><Button size="sm" variant="ghost" onClick={() => { if (confirm("Fire " + s.name + "?")) fireStaff(s.id); }}>Fire</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

// ---------- Market tab ----------

function MarketTab() {
  const state = useGame((s) => s.state)!;
  const rivals = state.aiStudios.filter(a => a.alive).sort((a,b) => b.reputation - a.reputation);
  const recentRivalGames = state.projects
    .filter(p => p.ownerStudioId !== state.player.id && p.stage === "launched")
    .sort((a,b) => b.weeksSinceLaunch - a.weeksSinceLaunch).slice(0, 10);

  return (
    <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
      <Card className="p-4">
        <h3 className="font-semibold mb-2">Genre demand · {state.market.era}</h3>
        <div className="space-y-1.5">
          {Object.entries(state.market.genreDemand).map(([g, v]) => (
            <div key={g} className="flex items-center gap-2 text-sm">
              <span className="w-28 text-muted-foreground">{g}</span>
              <div className="flex-1 h-2 bg-muted rounded">
                <div className="h-2 bg-primary rounded" style={{ width: `${Math.min(100, v * 50)}%` }} />
              </div>
              <span className="w-10 text-right text-xs text-muted-foreground">{v.toFixed(2)}x</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold mb-2">Rival studios ({rivals.length})</h3>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Studio</TableHead><TableHead>Rep</TableHead><TableHead>Staff</TableHead><TableHead>Genre</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rivals.slice(0, 10).map(a => (
              <TableRow key={a.id}>
                <TableCell>{a.name}</TableCell>
                <TableCell>{Math.round(a.reputation)}</TableCell>
                <TableCell>{a.staffCount}</TableCell>
                <TableCell><Badge variant="outline">{a.prefersGenre}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Card className="p-4 lg:col-span-2">
        <h3 className="font-semibold mb-2">Recent rival releases</h3>
        {recentRivalGames.length ? (
          <ul className="text-sm space-y-1">
            {recentRivalGames.map(p => {
              const studio = state.aiStudios.find(a => a.id === p.ownerStudioId);
              return <li key={p.id}><strong>{p.title}</strong> ({p.genre}) by {studio?.name ?? "—"}</li>;
            })}
          </ul>
        ) : <p className="text-sm text-muted-foreground">No rival releases yet.</p>}
      </Card>
    </div>
  );
}

// ---------- Publishers tab ----------

function PublishersTab() {
  const state = useGame((s) => s.state)!;
  return (
    <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
      <Card className="p-4">
        <h3 className="font-semibold mb-2">Active contracts ({state.contracts.length})</h3>
        {state.contracts.length === 0 && <p className="text-sm text-muted-foreground">No publisher contracts. Build a reputation and they'll find you.</p>}
        <div className="space-y-2">
          {state.contracts.map(c => {
            const pub = state.publishers.find(p => p.id === c.publisherId);
            const proj = state.projects.find(p => p.id === c.projectId);
            return (
              <div key={c.id} className="border border-border rounded p-3">
                <div className="flex justify-between"><strong>{pub?.name}</strong><span className="text-xs text-muted-foreground">{proj?.title}</span></div>
                <div className="text-xs text-muted-foreground mt-1">Advance ${c.advance.toLocaleString()} · IP share {Math.round(c.ipShare*100)}%</div>
                <ul className="mt-2 text-xs space-y-0.5">
                  {c.milestones.map((m,i) => (
                    <li key={i} className={m.paid ? "text-muted-foreground line-through" : ""}>
                      ${m.payment.toLocaleString()} at {m.atStage}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Card>
      <Card className="p-4">
        <h3 className="font-semibold mb-2">Publishers in market</h3>
        <Table>
          <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Rep</TableHead><TableHead>Relationship</TableHead></TableRow></TableHeader>
          <TableBody>
            {state.publishers.map(p => (
              <TableRow key={p.id}>
                <TableCell>{p.name}</TableCell>
                <TableCell>{p.reputation}</TableCell>
                <TableCell>{p.relationship}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}

// ---------- History tab ----------

function HistoryTab() {
  const state = useGame((s) => s.state)!;
  return (
    <Card className="mt-3 p-0">
      <Table>
        <TableHeader>
          <TableRow><TableHead className="w-20">Week</TableHead><TableHead className="w-28">Kind</TableHead><TableHead>Event</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {state.log.map((e, i) => (
            <TableRow key={i}>
              <TableCell className="text-muted-foreground">w{e.week}</TableCell>
              <TableCell><Badge variant="outline">{e.kind}</Badge></TableCell>
              <TableCell>{e.text}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
