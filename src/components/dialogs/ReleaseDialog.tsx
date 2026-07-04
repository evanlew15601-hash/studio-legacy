import { useEffect, useMemo, useState } from "react";
import { useGame } from "@/game/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { expectedWeeklyUnits } from "@/game/systems";
import { getPlatformConfig } from "@/game/data";
import type { Project } from "@/game/types";

function platformReach(p: Project) {
  if (!p.selectedPlatforms?.length) return 1;
  let m = 0;
  for (const platform of p.selectedPlatforms) {
    const c = getPlatformConfig(platform);
    let fit = 0.5;
    if (p.genre === "rpg" || p.genre === "strategy") fit += c.demographics.hardcore * 0.3;
    if (p.genre === "puzzle" || p.genre === "sim") fit += c.demographics.casual * 0.3;
    if (p.genre === "narrative" || p.genre === "horror") fit += c.demographics.indie * 0.2;
    fit = Math.min(1, Math.max(0.1, fit));
    m += (c.installBase / 200) * fit;
  }
  return Math.max(0.5, m);
}

function trajectory(state: any, p: Project, opts: { releaseAtWeek: number; weekly: number; weeks: number; preLaunch: number }) {
  const series: { week: number; units: number }[] = [];
  const sim: Project = JSON.parse(JSON.stringify(p));
  sim.marketingSpend += opts.preLaunch;
  sim.preLaunchHype = Math.min(100, sim.preLaunchHype + opts.preLaunch / 4000);
  let cum = sim.marketingSpend;
  for (let i = 0; i < opts.weeks; i++) {
    sim.weeksSinceLaunch = i;
    cum += opts.weekly;
    sim.marketingSpend = cum;
    series.push({ week: opts.releaseAtWeek + i, units: Math.round(expectedWeeklyUnits(state, sim, i)) });
  }
  return series;
}

export function ReleaseDialog({ projectId }: { projectId: string }) {
  const state = useGame((s) => s.state)!;
  const project = state.projects.find((p) => p.id === projectId);
  const scheduleRelease = useGame((s) => s.scheduleRelease);
  const setMarketingPlan = useGame((s) => s.setMarketingPlan);
  const spendOnMarketing = useGame((s) => s.spendOnMarketing);

  const [open, setOpen] = useState(false);
  const launched = project && (project.stage === "launched" || project.stage === "postlaunch");
  const earliest = state.week + 1;
  const [releaseWeek, setReleaseWeek] = useState<number>(earliest + 7);
  const [weekly, setWeekly] = useState<number>(8000);
  const [preLaunch, setPreLaunch] = useState<number>(20000);
  const [weeks, setWeeks] = useState<number>(26);

  // Initialize once per open. Don't depend on `project`/`state.week` (changes every tick → resets user input).
  useEffect(() => {
    if (!open || !project) return;
    setReleaseWeek(project.scheduledReleaseWeek ?? Math.max(earliest, state.week + 8));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const traj = useMemo(() => {
    if (!project) return [];
    return trajectory(state, project, {
      releaseAtWeek: launched ? state.week : releaseWeek,
      weekly, weeks, preLaunch: launched ? 0 : preLaunch,
    });
  }, [project, state, launched, releaseWeek, weekly, weeks, preLaunch]);

  if (!project) return null;
  const peak = Math.max(1, ...traj.map((x) => x.units));
  const total = traj.reduce((a, x) => a + x.units, 0);
  const price = project.scope === "small" ? 15 : project.scope === "medium" ? 30 : project.scope === "large" ? 50 : 60;
  const totalRev = total * price;
  const totalMkt = (launched ? 0 : preLaunch) + weekly * weeks;
  const reach = platformReach(project);

  // Release-window competition: other games (player or rival) launching within ±1w.
  const targetWeek = launched ? state.week - project.weeksSinceLaunch : releaseWeek;
  const competitors = state.projects.filter((o) => {
    if (o.id === project.id) return false;
    // Rival scheduled but not yet launched
    if (o.scheduledReleaseWeek != null && (o.stage !== "launched" && o.stage !== "postlaunch")) {
      return Math.abs(o.scheduledReleaseWeek - targetWeek) <= 1;
    }
    if (o.stage !== "launched" && o.stage !== "postlaunch") return false;
    const otherLaunch = state.week - o.weeksSinceLaunch;
    return Math.abs(otherLaunch - targetWeek) <= 1;
  });

  function commit() {
    if (!launched) {
      scheduleRelease(project!.id, releaseWeek);
      if (preLaunch > 0) spendOnMarketing(project!.id, preLaunch);
    }
    const start = launched ? state.week + 1 : releaseWeek;
    const plan: { week: number; amount: number }[] = [];
    if (weekly > 0) for (let i = 0; i < weeks; i++) plan.push({ week: start + i, amount: weekly });
    setMarketingPlan(project!.id, plan);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm">Release & Marketing</Button></DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{project.title} — Release & Marketing</DialogTitle>
          <DialogDescription>Plan launch week and marketing spend.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 min-w-0">
          {!launched && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="min-w-0">
                <Label className="text-xs">Launch at week (now: {state.week})</Label>
                <Input type="number" min={earliest} value={releaseWeek}
                  onChange={(e) => setReleaseWeek(Math.max(earliest, Number(e.target.value) || earliest))} />
                <p className="text-[11px] text-muted-foreground mt-1">In {Math.max(0, releaseWeek - state.week)}w.</p>
              </div>
              <div className="min-w-0">
                <Label className="text-xs">Pre-launch hype ($)</Label>
                <Input type="number" min={0} step={5000} value={preLaunch}
                  onChange={(e) => setPreLaunch(Math.max(0, Number(e.target.value) || 0))} />
                <p className="text-[11px] text-muted-foreground mt-1">Hype now: {Math.round(project.preLaunchHype)}/100</p>
              </div>
              <div className="min-w-0">
                <Label className="text-xs">Weekly drip ($/wk)</Label>
                <Input type="number" min={0} step={1000} value={weekly}
                  onChange={(e) => setWeekly(Math.max(0, Number(e.target.value) || 0))} />
              </div>
            </div>
          )}
          {launched && (
            <div>
              <Label className="text-xs">Weekly drip ($/wk)</Label>
              <Input type="number" min={0} step={1000} value={weekly}
                onChange={(e) => setWeekly(Math.max(0, Number(e.target.value) || 0))} />
            </div>
          )}
          <div>
            <Label className="text-xs">Preview window: {weeks}w</Label>
            <input type="range" min={4} max={52} value={weeks} onChange={(e) => setWeeks(Number(e.target.value))} className="w-full" />
          </div>

          {!launched && competitors.length > 0 && (
            <div className="rounded border border-amber-500/50 bg-amber-500/10 p-2.5 text-xs">
              <div className="font-medium text-amber-400 mb-1">
                Crowded release window ({competitors.length} other {competitors.length === 1 ? "release" : "releases"} in ±1w)
              </div>
              <ul className="space-y-0.5 text-muted-foreground">
                {competitors.slice(0, 4).map((c) => {
                  const cWeek = c.scheduledReleaseWeek != null && (c.stage !== "launched" && c.stage !== "postlaunch")
                    ? c.scheduledReleaseWeek
                    : state.week - c.weeksSinceLaunch;
                  const studio = c.ownerStudioId === state.player.id
                    ? state.player.name
                    : state.aiStudios.find((a) => a.id === c.ownerStudioId)?.name ?? "Unknown";
                  return <li key={c.id}>· <span className="text-foreground">{c.title}</span> — {studio} ({c.genre}, w{cWeek})</li>;
                })}
              </ul>
              <div className="text-[11px] mt-1.5 text-muted-foreground">Opening week sales take a ~15% hit per competing release. Consider moving the window.</div>
            </div>
          )}


          <div className="rounded border border-border p-3 min-w-0">
            <div className="text-[11px] uppercase text-muted-foreground mb-2">Projected sales trajectory</div>
            <div className="flex items-end gap-px h-28">
              {traj.map((pt, i) => (
                <div key={i} title={`w${pt.week}: ${pt.units.toLocaleString()}`}
                  className="flex-1 bg-primary/70 hover:bg-primary rounded-sm min-w-0"
                  style={{ height: `${Math.max(2, (pt.units / peak) * 100)}%` }} />
              ))}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-3 text-xs">
              <div><div className="text-muted-foreground">Peak</div><div className="font-medium">{peak.toLocaleString()}</div></div>
              <div><div className="text-muted-foreground">Total</div><div className="font-medium">{total.toLocaleString()}</div></div>
              <div><div className="text-muted-foreground">Revenue</div><div className="font-medium">${totalRev.toLocaleString()}</div></div>
              <div><div className="text-muted-foreground">Marketing</div><div className="font-medium">${totalMkt.toLocaleString()}</div></div>
              <div><div className="text-muted-foreground">Reach</div><div className="font-medium">x{reach.toFixed(2)}</div></div>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">
              Net (preview) ${(totalRev - totalMkt).toLocaleString()}. Real launch adds ±20% RNG.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          {!launched && project.scheduledReleaseWeek != null && (
            <Button variant="ghost" onClick={() => { scheduleRelease(project.id, null); setOpen(false); }}>Clear schedule</Button>
          )}
          <Button onClick={commit} disabled={!launched && preLaunch > state.player.cash}>
            {launched ? "Save plan" : "Schedule launch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
