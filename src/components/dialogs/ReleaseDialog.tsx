import { useEffect, useMemo, useState } from "react";
import { useGame } from "@/game/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { expectedWeeklyUnits, releasePlanEffects } from "@/game/systems";
import {
  getPlatformConfig, channelsForEra, preReleaseForEra, editionsForEra, postLaunchForEra,
  PRICING_OPTIONS, RELEASE_CHANNELS, PRE_RELEASE_OPTIONS, EDITION_OPTIONS, POST_LAUNCH_OPTIONS,
} from "@/game/data";
import type { Project, ReleasePlan, TechEra } from "@/game/types";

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

function trajectory(
  state: any, p: Project,
  opts: { releaseAtWeek: number; weekly: number; weeks: number; preLaunch: number; plan: ReleasePlan },
) {
  const series: { week: number; units: number }[] = [];
  const sim: Project = JSON.parse(JSON.stringify(p));
  sim.releasePlan = opts.plan;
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

const DEFAULT_PLAN: ReleasePlan = {
  channels: [], preRelease: "none", pricing: "standard", edition: "standard", postLaunch: "none",
};

export function ReleaseDialog({ projectId }: { projectId: string }) {
  const state = useGame((s) => s.state)!;
  const project = state.projects.find((p) => p.id === projectId);
  const scheduleRelease = useGame((s) => s.scheduleRelease);
  const setMarketingPlan = useGame((s) => s.setMarketingPlan);
  const setReleasePlan = useGame((s) => s.setReleasePlan);
  const spendOnMarketing = useGame((s) => s.spendOnMarketing);

  const [open, setOpen] = useState(false);
  const launched = project && (project.stage === "launched" || project.stage === "postlaunch");
  const earliest = state.week + 1;
  const [releaseWeek, setReleaseWeek] = useState<number>(earliest + 7);
  const [weekly, setWeekly] = useState<number>(8000);
  const [preLaunch, setPreLaunch] = useState<number>(20000);
  const [weeks, setWeeks] = useState<number>(26);
  const [plan, setPlan] = useState<ReleasePlan>(DEFAULT_PLAN);

  // Initialize once per open. Don't depend on `project`/`state.week` (changes every tick → resets user input).
  useEffect(() => {
    if (!open || !project) return;
    setReleaseWeek(project.scheduledReleaseWeek ?? Math.max(earliest, state.week + 8));
    setPlan(project.releasePlan ? { ...project.releasePlan, channels: [...project.releasePlan.channels] } : { ...DEFAULT_PLAN });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const era = (state.market.era ?? "arcade-home") as TechEra;
  const channels = useMemo(() => channelsForEra(era), [era]);
  const preOpts = useMemo(() => preReleaseForEra(era), [era]);
  const editionOpts = useMemo(() => editionsForEra(era), [era]);
  const postOpts = useMemo(() => postLaunchForEra(era), [era]);

  const traj = useMemo(() => {
    if (!project) return [];
    return trajectory(state, project, {
      releaseAtWeek: launched ? state.week : releaseWeek,
      weekly, weeks, preLaunch: launched ? 0 : preLaunch, plan,
    });
  }, [project, state, launched, releaseWeek, weekly, weeks, preLaunch, plan]);

  if (!project) return null;
  const saved = project.releasePlan ?? DEFAULT_PLAN;
  const peak = Math.max(1, ...traj.map((x) => x.units));
  const total = traj.reduce((a, x) => a + x.units, 0);
  const eff = releasePlanEffects({ ...project, releasePlan: plan } as Project);
  const basePrice = project.scope === "small" ? 15 : project.scope === "medium" ? 30 : project.scope === "large" ? 50 : 60;
  const price = Math.round(basePrice * eff.priceMult);
  const totalRev = total * price;

  // One-off cost of everything not already committed.
  const newChannels = plan.channels.filter((c) => !saved.channels.includes(c));
  let planCost = newChannels.reduce((a, id) => a + (RELEASE_CHANNELS.find((c) => c.id === id)?.cost ?? 0), 0);
  if (plan.preRelease !== saved.preRelease) planCost += PRE_RELEASE_OPTIONS.find((o) => o.id === plan.preRelease)?.cost ?? 0;
  if (plan.edition !== saved.edition) planCost += EDITION_OPTIONS.find((o) => o.id === plan.edition)?.cost ?? 0;
  const supportWeekly = POST_LAUNCH_OPTIONS.find((o) => o.id === plan.postLaunch)?.weeklyCost ?? 0;

  const totalMkt = (launched ? 0 : preLaunch) + weekly * weeks + planCost + supportWeekly * Math.min(weeks, 52);
  const reach = platformReach(project);

  // Release-window competition: other games (player or rival) launching within ±1w.
  const targetWeek = launched ? state.week - project.weeksSinceLaunch : releaseWeek;
  const competitors = state.projects.filter((o) => {
    if (o.id === project.id) return false;
    if (o.scheduledReleaseWeek != null && (o.stage !== "launched" && o.stage !== "postlaunch")) {
      return Math.abs(o.scheduledReleaseWeek - targetWeek) <= 1;
    }
    if (o.stage !== "launched" && o.stage !== "postlaunch") return false;
    const otherLaunch = state.week - o.weeksSinceLaunch;
    return Math.abs(otherLaunch - targetWeek) <= 1;
  });

  const affordable = planCost + (launched ? 0 : preLaunch) <= state.player.cash;

  function toggleChannel(id: string) {
    setPlan((p) => ({
      ...p,
      channels: p.channels.includes(id) ? p.channels.filter((c) => c !== id) : [...p.channels, id],
    }));
  }

  function commit() {
    setReleasePlan(project!.id, plan);
    if (!launched) {
      scheduleRelease(project!.id, releaseWeek);
      if (preLaunch > 0) spendOnMarketing(project!.id, preLaunch);
    }
    const start = launched ? state.week + 1 : releaseWeek;
    const p: { week: number; amount: number }[] = [];
    if (weekly > 0) for (let i = 0; i < weeks; i++) p.push({ week: start + i, amount: weekly });
    setMarketingPlan(project!.id, p);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm">Release & Marketing</Button></DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{project.title} — Release & Marketing</DialogTitle>
          <DialogDescription>Plan the pre-release program, launch SKU, campaign channels and post-launch support.</DialogDescription>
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
          {project.exclusivityPlatform && (
            <div className="rounded border border-emerald-500/50 bg-emerald-500/10 p-2.5 text-xs">
              <div className="font-medium text-emerald-400 mb-1">
                Exclusivity deal active · {state.platformHolders.find(h => h.platforms.includes(project.exclusivityPlatform!))?.name ?? project.exclusivityPlatform}
              </div>
              <div className="text-muted-foreground">
                Platform relationship grants a sales boost on this platform. Make sure the release plan matches the deal expectations.
              </div>
            </div>
          )}

          {project.publisherId && (
            <div className="rounded border border-blue-500/50 bg-blue-500/10 p-2.5 text-xs">
              <div className="font-medium text-blue-400 mb-1">
                Publisher contract · {state.publishers.find(p => p.id === project.publisherId)?.name ?? "Publisher"}
              </div>
              {(() => {
                const contract = state.contracts.find(c => c.projectId === project.id);
                if (!contract) return <div className="text-muted-foreground">No active contract details.</div>;
                return (
                  <div className="space-y-1 text-muted-foreground">
                    <div>Mood: {Math.round(contract.mood)}/100 · Recoupment: ${Math.round(contract.recoupment).toLocaleString()} / ${contract.advance.toLocaleString()} advance</div>
                    <div>Milestones: {contract.milestones.map(m => `${m.atStage} ${m.paid ? "✓" : "○"}`).join(" · ")}</div>
                    <div>IP share: {Math.round(contract.ipShare * 100)}% · Marketing commit: ${contract.marketingCommit.toLocaleString()}</div>
                  </div>
                );
              })()}
            </div>
          )}

          <div className="rounded border border-border p-3 min-w-0">
            <Section title="Pre-release program" hint="Era-appropriate ways to put the game in front of players before launch.">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {preOpts.map((o) => (
                  <OptionTile key={o.id} selected={plan.preRelease === o.id} onClick={() => setPlan((p) => ({ ...p, preRelease: o.id }))}
                    title={o.name} blurb={o.blurb}
                    meta={`${o.cost > 0 ? `$${(o.cost / 1000).toFixed(0)}k · ` : ""}hype +${o.hype}${o.reviewMod ? ` · review ${o.reviewMod > 0 ? "+" : ""}${o.reviewMod}` : ""}`}
                    owned={saved.preRelease === o.id} />
                ))}
              </div>
            </Section>
          )}

          <Section title="Campaign channels" hint={`Available in the ${era} era. Each is a one-off buy.`}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {channels.map((c) => (
                <OptionTile key={c.id} selected={plan.channels.includes(c.id)} onClick={() => toggleChannel(c.id)}
                  title={c.name} blurb={c.blurb}
                  meta={`$${(c.cost / 1000).toFixed(0)}k · reach +${Math.round(c.reach * 100)}% · hype +${c.hype}`}
                  owned={saved.channels.includes(c.id)} />
              ))}
            </div>
          </Section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Section title="Pricing" hint={`Base $${basePrice} for ${project.scope} scope.`}>
              <div className="space-y-1.5">
                {PRICING_OPTIONS.map((o) => (
                  <OptionTile key={o.id} selected={plan.pricing === o.id} onClick={() => setPlan((p) => ({ ...p, pricing: o.id }))}
                    title={o.name} blurb={o.blurb}
                    meta={`$${Math.round(basePrice * o.priceMult)} · units x${o.unitsMult.toFixed(2)}`} />
                ))}
              </div>
            </Section>
            <Section title="Edition" hint="Extra SKUs raise revenue per copy.">
              <div className="space-y-1.5">
                {editionOpts.map((o) => (
                  <OptionTile key={o.id} selected={plan.edition === o.id} onClick={() => setPlan((p) => ({ ...p, edition: o.id }))}
                    title={o.name} blurb={o.blurb}
                    meta={`${o.cost > 0 ? `$${(o.cost / 1000).toFixed(0)}k · ` : ""}price x${o.priceMult.toFixed(2)}`}
                    owned={saved.edition === o.id} />
                ))}
              </div>
            </Section>
          </div>

          <Section title="Post-launch support" hint="Commitment runs for the first year after launch.">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {postOpts.map((o) => (
                <OptionTile key={o.id} selected={plan.postLaunch === o.id} onClick={() => setPlan((p) => ({ ...p, postLaunch: o.id }))}
                  title={o.name} blurb={o.blurb}
                  meta={`${o.weeklyCost > 0 ? `$${(o.weeklyCost / 1000).toFixed(0)}k/wk · ` : ""}tail x${o.tailMult.toFixed(2)}`} />
              ))}
            </div>
          </Section>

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
              <div><div className="text-muted-foreground">Spend</div><div className="font-medium">${totalMkt.toLocaleString()}</div></div>
              <div><div className="text-muted-foreground">Reach</div><div className="font-medium">x{(reach * eff.marketingReach).toFixed(2)}</div></div>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">
              Net (preview) ${(totalRev - totalMkt).toLocaleString()} at ${price}/copy
              {eff.reviewMod !== 0 && ` · review ${eff.reviewMod > 0 ? "+" : ""}${eff.reviewMod}`}
              {planCost > 0 && ` · $${planCost.toLocaleString()} due now`}. Real launch adds ±20% RNG.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          {!launched && project.scheduledReleaseWeek != null && (
            <Button variant="ghost" onClick={() => { scheduleRelease(project.id, null); setOpen(false); }}>Clear schedule</Button>
          )}
          <Button onClick={commit} disabled={!affordable}>
            {launched ? "Save plan" : "Schedule launch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="rounded border border-border p-2.5 space-y-2 min-w-0">
      <div>
        <div className="text-[10px] uppercase text-muted-foreground">{title}</div>
        {hint && <div className="text-[11px] text-muted-foreground/80">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

function OptionTile({
  title, blurb, meta, selected, owned, onClick,
}: {
  title: string; blurb: string; meta: string; selected: boolean; owned?: boolean; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick}
      className={`text-left rounded border p-2 transition-colors min-w-0 ${
        selected ? "border-primary bg-primary/10" : "border-border hover:bg-muted/40"
      }`}>
      <div className="flex items-baseline gap-1.5 min-w-0">
        <span className="text-xs font-medium truncate">{title}</span>
        {owned && <span className="text-[9px] uppercase text-emerald-500 shrink-0">paid</span>}
      </div>
      <div className="text-[11px] text-muted-foreground line-clamp-2">{blurb}</div>
      <div className="text-[10px] font-mono text-muted-foreground mt-0.5">{meta}</div>
    </button>
  );
}
