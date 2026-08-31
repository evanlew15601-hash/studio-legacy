// ================================================================================================
// Industry archive & pre-history.
// ------------------------------------------------------------------------------------------------
// The world is supposed to feel *lived-in* the moment you found your studio. When a player starts
// in the modern era, the previous four decades still happened: canonical studios shipped canonical
// games, awards were handed out, storefronts rose and fell, and some studios died along the way.
// This module generates that back-catalogue deterministically from the save seed, and records new
// year-end entries as the simulation runs.
// ================================================================================================

import { makeRngCtx, type RngCtx } from "./rng";
import type { ArchiveYear, HistoricalGame, TechEra, Genre } from "./types";
import {
  HANDCRAFTED_STUDIOS, WORLD_LORE_EVENTS, ERA_TIMELINE, GAME_TITLE_LEFT, GAME_TITLE_RIGHT,
  ARCHETYPE_QUALITY_CEILING, ARCHETYPE_QUALITY_FLOOR, ARCHETYPE_PREFERRED_GENRES,
  CANONICAL_GAMES, CANONICAL_CLOSURES,
  generateEraStudioName,
} from "./data";


export function eraForYear(year: number): TechEra {
  let era = ERA_TIMELINE[0].era;
  for (const e of ERA_TIMELINE) if (year >= e.startYear) era = e.era;
  return era;
}

function historicTitle(rng: RngCtx, seriesIndex = 0): string {
  const base = `${rng.pick(GAME_TITLE_LEFT)} ${rng.pick(GAME_TITLE_RIGHT)}`;
  if (seriesIndex >= 2) return `${base} ${["II", "III", "IV", "V"][Math.min(3, seriesIndex - 2)]}`;
  return base;
}

function unitsForScore(rng: RngCtx, score: number, year: number, tier: string): number {
  const eraScale = year < 1990 ? 0.35 : year < 1996 ? 0.6 : year < 2005 ? 1 : year < 2012 ? 1.6 : 2.4;
  const tierScale = tier === "aaa" ? 6 : tier === "aa" ? 2.2 : 1;
  const base = 90_000 * eraScale * tierScale * Math.pow(score / 60, 2.2);
  return Math.round(base * (0.7 + rng.next() * 0.8));
}

/**
 * Generate the industry's back-catalogue for every year strictly before `startYear`.
 * Also returns, per handcrafted studio id, the notable games it is remembered for — these get
 * attached to the live rival studios so their dossiers read like a real career.
 */
export function generatePreHistory(seed: string, startYear: number): {
  archive: ArchiveYear[];
  notableByStudio: Record<string, HistoricalGame[]>;
  defunct: { name: string; foundedYear: number; closedYear: number; note: string }[];
} {
  const archive: ArchiveYear[] = [];
  const notableByStudio: Record<string, HistoricalGame[]> = {};
  const defunct: { name: string; foundedYear: number; closedYear: number; note: string }[] = [];
  const firstYear = ERA_TIMELINE[0].startYear;
  if (startYear <= firstYear) return { archive, notableByStudio, defunct };

  const seriesCount: Record<string, number> = {};

  // Canonical ghosts first — the closures the whole industry remembers, with their real stories.
  for (const c of CANONICAL_CLOSURES) {
    if (c.closedYear >= startYear) continue;
    defunct.push({ name: c.name, foundedYear: c.foundedYear, closedYear: c.closedYear, note: c.note });
  }

  // Then a handful of procedural studios that existed only in the past — the industry has ghosts.
  const ghostRng = makeRngCtx(seed, 99_000);
  const ghostCount = Math.min(6, Math.max(2, Math.floor((startYear - firstYear) / 7)));
  for (let i = 0; i < ghostCount; i++) {
    const founded = ghostRng.int(firstYear, Math.max(firstYear + 1, startYear - 6));
    const closed = ghostRng.int(founded + 3, Math.min(startYear - 1, founded + 16));
    defunct.push({
      name: generateEraStudioName(ghostRng, eraForYear(founded)),
      foundedYear: founded,
      closedYear: closed,
      note: ghostRng.pick([
        "Folded after a cancelled flagship project.",
        "Absorbed by a publisher and quietly wound down.",
        "Lost its funding when the market turned.",
        "Split in two after a boardroom fight; neither half survived.",
        "Shipped one classic, then never shipped again.",
      ]),
    });
  }


  for (let year = firstYear; year < startYear; year++) {
    const rng = makeRngCtx(seed, 50_000 + year);
    const era = eraForYear(year);
    const active = HANDCRAFTED_STUDIOS.filter((h) => h.foundedYear <= year);
    if (active.length === 0) continue;

    const pickGame = (bias: "critical" | "commercial"): HistoricalGame => {
      const pool = active.filter((h) => (bias === "commercial" ? h.tier !== "indie" : true));
      const def = rng.pick(pool.length ? pool : active);
      const [ceilLo, ceilHi] = ARCHETYPE_QUALITY_CEILING[def.archetype];
      const [floorLo] = ARCHETYPE_QUALITY_FLOOR[def.archetype];
      const top = Math.max(def.qualityCeiling, ceilLo);
      const score = bias === "critical"
        ? Math.round(Math.min(99, top - rng.int(0, 6)))
        : Math.round(Math.max(floorLo, Math.min(top, (top + ceilHi) / 2 - rng.int(4, 18))));
      const key = `${def.id}_${bias}`;
      seriesCount[key] = (seriesCount[key] ?? 0) + 1;
      const genre = rng.pick(ARCHETYPE_PREFERRED_GENRES[def.archetype] ?? [def.prefersGenre]) as Genre;
      const game: HistoricalGame = {
        year,
        title: historicTitle(rng, seriesCount[key]),
        studioName: def.name,
        handcraftedId: def.id,
        genre,
        score,
        units: unitsForScore(rng, score, year, def.tier),
      };
      return game;
    };

    const canonGoty = CANONICAL_GAMES.find((c) => c.year === year && c.slot === "goty");
    const canonCommercial = CANONICAL_GAMES.find((c) => c.year === year && c.slot === "commercial");
    const asHistorical = (c: typeof CANONICAL_GAMES[number]): HistoricalGame => ({
      year: c.year, title: c.title, studioName: c.studioName, handcraftedId: c.handcraftedId,
      genre: c.genre, score: c.score, units: c.units,
    });

    const goty = canonGoty ? asHistorical(canonGoty) : pickGame("critical");
    let commercial = canonCommercial ? asHistorical(canonCommercial) : pickGame("commercial");
    if (!canonCommercial && commercial.title === goty.title) commercial = pickGame("commercial");
    // The year's critical darling always out-reviews the year's biggest seller.
    if (!canonCommercial && commercial.score >= goty.score) commercial.score = Math.max(35, goty.score - rng.int(2, 12));
    if (!canonCommercial && commercial.units <= goty.units) commercial.units = Math.round(goty.units * (1.2 + rng.next()));

    const lore = WORLD_LORE_EVENTS.filter((e) => e.year === year);
    const founded = HANDCRAFTED_STUDIOS.filter((h) => h.foundedYear === year).map((h) => h.name);
    const closed = defunct.filter((d) => d.closedYear === year).map((d) => d.name);
    const canonNote = [canonGoty?.note, canonCommercial?.note].filter(Boolean).join(" ") || null;

    archive.push({
      year,
      era,
      synthetic: true,
      goty,
      commercial,
      headlines: lore.map((l) => l.title),
      loreBodies: lore.map((l) => l.body),
      studiosFounded: founded,
      studiosClosed: closed,
      note: canonNote,
      playerNote: null,
      playerBestScore: null,
      playerUnits: 0,
      playerCash: null,
    });


    for (const g of [goty, commercial]) {
      if (!g.handcraftedId) continue;
      (notableByStudio[g.handcraftedId] ??= []).push(g);
    }
  }

  // Keep dossiers readable: at most the five best-remembered games per studio.
  for (const key of Object.keys(notableByStudio)) {
    notableByStudio[key] = notableByStudio[key].sort((a, b) => b.score - a.score).slice(0, 5);
  }

  return { archive, notableByStudio, defunct };
}
