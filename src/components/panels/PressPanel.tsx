import { useMemo } from "react";
import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CONSOLE_TIMELINE } from "@/game/data";
import type { GameState } from "@/game/types";

export type PressKind = "industry" | "review" | "award" | "chart" | "release" | "hardware" | "studio" | "production";

export interface PressItem {
  id: string;
  week: number;
  year: number;
  kind: PressKind;
  outlet: string;
  headline: string;
  body: string;
  isPlayer?: boolean;
}

const OUTLETS_BY_KIND: Record<PressKind, string[]> = {
  industry: ["Trade Wire", "Industry Daily", "Market Watch"],
  review:   ["The Critic", "PlayPress", "Pixel Review"],
  award:    ["Awards Desk", "Industry Daily"],
  chart:    ["Sales Tracker", "Market Watch"],
  release:  ["Release Radar", "PlayPress"],
  hardware: ["Hardware Beat", "Tech Wire"],
  studio:   ["Studio Pulse", "Trade Wire"],
  production: ["Dev Diary", "Studio Pulse"],
};

function pickOutlet(kind: PressKind, salt: number) {
  const opts = OUTLETS_BY_KIND[kind];
  return opts[Math.abs(salt) % opts.length];
}

function yearOf(state: GameState, week: number) {
  return state.startYear + Math.floor(week / 52);
}

/**
 * Pure derivation — recomputes on every render so headlines appear in the same
 * tick the underlying weekly/annual systems produce them. Pass lookbackWeeks=0
 * to include the entire campaign history. Always emits at least one item so
 * the ticker is never blank.
 */
export function deriveHeadlines(state: GameState, lookbackWeeks = 24): PressItem[] {
  const items: PressItem[] = [];
  const since = lookbackWeeks > 0 ? state.week - lookbackWeeks : -Infinity;
  const playerId = state.player.id;
  const studioName = (id: string) =>
    id === playerId ? state.player.name : state.aiStudios.find((a) => a.id === id)?.name ?? "Unknown Studio";

  // 0) Studio founding — always present, anchors empty feeds on week 1.
  {
    const fw = state.player.founded;
    items.push({
      id: `fd-${playerId}`,
      week: fw,
      year: yearOf(state, fw),
      kind: "studio",
      outlet: pickOutlet("studio", fw),
      headline: `${state.player.name} opens its doors`,
      body: `A new ${state.player.tier} studio (origin: ${state.player.origin}) joins the industry.`,
      isPlayer: true,
    });
  }

  // 1) World events (era shifts, console launches, crashes) — fire weekly via industryMilestoneSystem.
  for (const w of state.worldEvents) {
    if (w.week < since) continue;
    const kind: PressKind = w.kind === "console-launch" || w.kind === "console-discontinue" ? "hardware" : "industry";
    items.push({
      id: `we-${w.id}`,
      week: w.week,
      year: w.year,
      kind,
      outlet: pickOutlet(kind, w.week),
      headline: w.title,
      body: w.body,
    });
  }


  // 2) Awards
  for (const a of state.awards) {
    if (a.week < since) continue;
    const label = a.category === "goty" ? "Game of the Year" : a.category === "commercial" ? "Commercial Hit" : "Breakout of the Year";
    items.push({
      id: `aw-${a.id}`,
      week: a.week,
      year: a.year,
      kind: "award",
      outlet: pickOutlet("award", a.week + 1),
      headline: `${a.title} wins ${label}`,
      body: `${a.studioName} takes home the ${label} award${a.reviewScore ? ` (review ${a.reviewScore})` : ""}${a.units ? ` on ${a.units.toLocaleString()} units` : ""}.`,
      isPlayer: a.isPlayer,
    });
  }

  // 3) Recent launches (player + rivals) with reviews
  for (const p of state.projects) {
    if (p.stage !== "launched" && p.stage !== "postlaunch") continue;
    if (p.reviewScore == null) continue;
    const launchWeek = state.week - p.weeksSinceLaunch;
    if (launchWeek < since) continue;
    const isPlayer = p.ownerStudioId === playerId;
    const verdict =
      p.reviewScore >= 90 ? "Masterpiece" :
      p.reviewScore >= 80 ? "Highly recommended" :
      p.reviewScore >= 70 ? "A solid release" :
      p.reviewScore >= 60 ? "Decent, with caveats" :
      p.reviewScore >= 45 ? "Disappointing" :
      "A misfire";
    items.push({
      id: `rv-${p.id}`,
      week: launchWeek,
      year: yearOf(state, launchWeek),
      kind: "review",
      outlet: pickOutlet("review", launchWeek + p.id.length),
      headline: `${verdict}: ${p.title} — ${p.reviewScore}/100`,
      body: `${studioName(p.ownerStudioId)} ships ${p.title} (${p.genre}, ${p.scope}). Critics: ${p.reviewScore}/100.`,
      isPlayer,
    });
  }

  // 4a) Production diary events on player projects (good/bad only — skip 'mixed' noise)
  for (const p of state.projects) {
    if (p.ownerStudioId !== playerId) continue;
    for (const ev of p.productionEvents) {
      if (ev.week < since) continue;
      if (ev.severity === "mixed") continue;
      items.push({
        id: `pev-${ev.id}`,
        week: ev.week,
        year: yearOf(state, ev.week),
        kind: "production",
        outlet: pickOutlet("production", ev.week + p.id.length),
        headline: ev.title,
        body: ev.body,
        isPlayer: true,
      });
    }
  }

  // 4) Chart leader callouts (most recent 4 weekly charts)
  const lastCharts = state.charts.slice(-4);
  for (const c of lastCharts) {
    const top = c.entries[0];
    if (!top) continue;
    items.push({
      id: `ch-${c.week}`,
      week: c.week,
      year: c.year,
      kind: "chart",
      outlet: pickOutlet("chart", c.week),
      headline: `${top.title} tops the weekly sales chart`,
      body: `${top.studioName} leads with ${top.weeklyUnits.toLocaleString()} units this week (${top.totalUnits.toLocaleString()} lifetime).`,
      isPlayer: top.isPlayer,
    });
  }

  // 5) Log highlights — covers per-tick events the systems above don't model directly
  //    (player ships, hires, era transitions, generic events, rival news, bankruptcies).
  const LOG_KIND_MAP: Partial<Record<typeof state.log[number]["kind"], { kind: PressKind; headline: string }>> = {
    rival:     { kind: "studio",   headline: "Rival studio update" },
    bankrupt:  { kind: "studio",   headline: "Studio shuts its doors" },
    ship:      { kind: "release",  headline: "New release ships" },
    era:       { kind: "industry", headline: "The industry enters a new era" },
    event:     { kind: "industry", headline: "Industry happening" },
    publisher: { kind: "studio",   headline: "Publisher activity" },
  };
  for (let i = 0; i < state.log.length; i++) {
    const l = state.log[i];
    if (l.week < since) continue;
    const map = LOG_KIND_MAP[l.kind];
    if (!map) continue;
    items.push({
      id: `lg-${l.week}-${l.kind}-${i}`,
      week: l.week,
      year: yearOf(state, l.week),
      kind: map.kind,
      outlet: pickOutlet(map.kind, l.week + i),
      headline: map.headline,
      body: l.text,
    });
  }

  // 6) Fallback backdrop — guarantees the ticker has at least one *current* item
  //    even on a brand-new studio with no events yet.
  if (items.length <= 1) {
    items.push({
      id: `era-${state.market.era}-${state.week}`,
      week: state.week,
      year: yearOf(state, state.week),
      kind: "industry",
      outlet: pickOutlet("industry", state.week),
      headline: `Industry watch: the ${state.market.era.replace("-", " ")} era`,
      body: `The market is shaped by ${state.aiStudios.filter((a) => a.alive).length + 1} active studios. ${state.liveConsoles.length} platforms are on shelves.`,
    });
  }


  // Dedupe by id, sort newest first
  const seen = new Set<string>();
  return items
    .filter((it) => (seen.has(it.id) ? false : (seen.add(it.id), true)))
    .sort((a, b) => b.week - a.week || a.kind.localeCompare(b.kind));
}

const KIND_LABEL: Record<PressKind, string> = {
  industry: "Industry", review: "Review", award: "Awards",
  chart: "Charts", release: "Release", hardware: "Hardware", studio: "Studios", production: "Dev Diary",
};

export function PressPanel() {
  const state = useGame((s) => s.state)!;
  const items = useMemo(() => deriveHeadlines(state, 52), [state]);

  const grouped = items.reduce<Record<number, PressItem[]>>((acc, it) => {
    (acc[it.year] ??= []).push(it);
    return acc;
  }, {});
  const years = Object.keys(grouped).map(Number).sort((a, b) => b - a);

  const liveHw = state.liveConsoles
    .map((id) => CONSOLE_TIMELINE.find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => !!c);

  return (
    <div className="grid gap-3 grid-cols-1 xl:grid-cols-3 min-w-0">
      <Card className="p-4 xl:col-span-2 min-w-0">
        <div className="flex items-baseline justify-between mb-3">
          <h3 className="font-semibold text-sm">Trade press · last 52 weeks</h3>
          <span className="text-xs text-muted-foreground">{items.length} headlines</span>
        </div>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No news yet. Advance time to see the industry react.</p>
        ) : (
          <div className="space-y-5">
            {years.map((y) => (
              <section key={y}>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">{y}</div>
                <ul className="space-y-2">
                  {grouped[y].map((it) => (
                    <li key={it.id} className={`border-l-2 pl-3 py-1 ${it.isPlayer ? "border-primary" : "border-border"}`}>
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <Badge variant="outline" className="text-[9px] uppercase tracking-wider">{KIND_LABEL[it.kind]}</Badge>
                        <span className="text-xs text-muted-foreground">{it.outlet}</span>
                        <span className="text-[10px] text-muted-foreground font-mono ml-auto">w{it.week}</span>
                      </div>
                      <div className={`text-sm mt-0.5 ${it.isPlayer ? "font-semibold" : "font-medium"}`}>{it.headline}</div>
                      <div className="text-xs text-muted-foreground break-words">{it.body}</div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Card>

      <div className="space-y-3 min-w-0">
        <Card className="p-4 min-w-0">
          <h3 className="font-semibold text-sm mb-2">Current era</h3>
          <div className="text-2xl font-semibold capitalize">{state.market.era.replace("-", " ")}</div>
          <div className="text-xs text-muted-foreground mt-1">Year {yearOf(state, state.week)} · Week {state.week}</div>
        </Card>

        <Card className="p-4 min-w-0">
          <h3 className="font-semibold text-sm mb-2">Hardware on shelves</h3>
          {liveHw.length === 0 ? (
            <p className="text-sm text-muted-foreground">No platforms in market yet.</p>
          ) : (
            <ul className="text-sm space-y-1.5">
              {liveHw.slice(-8).map((c) => (
                <li key={c.id} className="min-w-0">
                  <div className="font-medium truncate">{c.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{c.manufacturer} · {c.platform} · {c.launchYear}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4 min-w-0">
          <h3 className="font-semibold text-sm mb-2">Studios in business</h3>
          <div className="text-2xl font-semibold">{state.aiStudios.filter((a) => a.alive).length + 1}</div>
          <div className="text-xs text-muted-foreground mt-1">Including {state.player.name}</div>
        </Card>
      </div>
    </div>
  );
}
