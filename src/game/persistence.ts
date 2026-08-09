// Save/load with versioned migrations.
import { GameState } from "./types";
import { generatePreHistory } from "./history";
import { ARCHETYPE_QUALITY_FLOOR, ARCHETYPE_CONSISTENCY, ARCHETYPE_QUALITY_CEILING, defaultReleasePlan, defaultPlatformHolders } from "./data";

const KEY = "gdsim:save";
export const CURRENT_SCHEMA = 18;

export function migrate(state: any): GameState {
  if (!state) throw new Error("No save.");
  if (state.schemaVersion === 6) { state.weeklyHistory = []; state.schemaVersion = 7; }
  if (state.schemaVersion === 7) { state.worldEvents = []; state.liveConsoles = []; state.schemaVersion = 8; }
  if (state.schemaVersion === 8) { state.charts = []; state.awards = []; state.schemaVersion = 9; }
  if (state.schemaVersion === 9) {
    for (const p of state.projects ?? []) if (!Array.isArray(p.productionEvents)) p.productionEvents = [];
    state.schemaVersion = 10;
  }
  if (state.schemaVersion === 10) {
    if (!Array.isArray(state.loans)) state.loans = [];
    state.schemaVersion = 11;
  }
  if (state.schemaVersion === 11) {
    // Backfill qualityCeiling / archetype on existing AI studios so old saves still cap reviews.
    for (const ai of state.aiStudios ?? []) {
      if (typeof ai.qualityCeiling !== "number") {
        ai.qualityCeiling = ai.tier === "aaa" ? 80 : ai.tier === "aa" ? 76 : 70;
      }
      if (!ai.archetype) {
        ai.archetype = ai.tier === "aaa" ? "aaa-blockbuster" : ai.tier === "aa" ? "aa-workhorse" : "boutique-indie";
      }
    }
    state.schemaVersion = 12;
  }
  if (state.schemaVersion === 12) {
    // Backfill qualityFloor + consistency so v12 saves get variety in AI reviews.
    const floors = ARCHETYPE_QUALITY_FLOOR as Record<string, [number, number]>;
    const cons = ARCHETYPE_CONSISTENCY as Record<string, number>;
    for (const ai of state.aiStudios ?? []) {
      const arch: string = ai.archetype ?? (ai.tier === "aaa" ? "aaa-blockbuster" : ai.tier === "aa" ? "aa-workhorse" : "boutique-indie");
      if (typeof ai.qualityFloor !== "number") {
        const band = floors[arch] ?? [30, 45];
        ai.qualityFloor = Math.round((band[0] + band[1]) / 2);
      }
      if (typeof ai.consistency !== "number") {
        ai.consistency = cons[arch] ?? 0.5;
      }
    }
    state.schemaVersion = 13;
  }
  if (state.schemaVersion === 13) {
    // Rivals are no longer capped at 82 — widen existing ceilings to the new archetype bands,
    // and give every project a default (empty) release plan.
    const ceils = ARCHETYPE_QUALITY_CEILING as Record<string, [number, number]>;
    for (const ai of state.aiStudios ?? []) {
      const arch: string = ai.archetype ?? "boutique-indie";
      const band = ceils[arch] ?? [62, 84];
      const mid = Math.round((band[0] + band[1]) / 2);
      if (typeof ai.qualityCeiling !== "number" || ai.qualityCeiling < band[0]) ai.qualityCeiling = mid;
    }
    for (const p of state.projects ?? []) if (!p.releasePlan) p.releasePlan = defaultReleasePlan();
    state.schemaVersion = 14;
  }
  if (state.schemaVersion === 14) {
    // Platform holders & dev kit system introduced in v15.
    if (!Array.isArray(state.platformHolders)) state.platformHolders = defaultPlatformHolders();
    if (!Array.isArray(state.platformOffers)) state.platformOffers = [];
    if (!Array.isArray(state.player?.devKits)) state.player.devKits = ["pc"];
    for (const p of state.projects ?? []) {
      if (!p.exclusivityPlatform) p.exclusivityPlatform = null;
      if (typeof p.platformHypeBoost !== "number") p.platformHypeBoost = 0;
    }
    for (const h of state.platformHolders ?? []) {
      if (typeof h.marketShare !== "number") h.marketShare = 10;
      if (typeof h.relationship !== "number") h.relationship = 30;
      if (typeof h.devKitOwned !== "boolean") h.devKitOwned = h.id === "pixelworks";
      if (!h.archetype) h.archetype = h.id === "pixelworks" ? "open-standard" : h.id === "pocket" ? "mobile-ecosystem" : h.id === "veil" ? "niche-innovator" : "premium-box";
    }
    state.schemaVersion = 15;
  }
  if (state.schemaVersion === 15) {
    if (typeof state.player?.prestigeScore !== "number") state.player.prestigeScore = 0;
    state.schemaVersion = 16;
  }
  if (state.schemaVersion === 16) {
    for (const p of state.projects ?? []) {
      for (const dlc of p.dlcs ?? []) {
        if (typeof dlc.unitsSold !== "number") dlc.unitsSold = 0;
        if (typeof dlc.unitPrice !== "number") dlc.unitPrice = dlc.kind === "expansion" ? 25 : dlc.kind === "dlc" ? 10 : 0;
      }
    }
    state.schemaVersion = 17;
  }
  if (state.schemaVersion === 17) {
    // v18 introduces the industry archive, defunct-studio ledger, and rival reactivity fields.
    const startYear = state.startYear ?? 1984;
    const pre = generatePreHistory(state.seed ?? "legacy", startYear);
    if (!Array.isArray(state.archive)) state.archive = pre.archive;
    if (!Array.isArray(state.defunctStudios)) state.defunctStudios = pre.defunct;
    for (const ai of state.aiStudios ?? []) {
      if (typeof ai.foundedYear !== "number") {
        ai.foundedYear = startYear + Math.floor((ai.foundedWeek ?? 0) / 52);
      }
      if (typeof ai.form !== "number") ai.form = 0;
      if (typeof ai.rivalry !== "number") ai.rivalry = 0;
      if (!Array.isArray(ai.notableGames)) ai.notableGames = ai.handcraftedId ? (pre.notableByStudio[ai.handcraftedId] ?? []) : [];
    }
    state.schemaVersion = 18;
  }
  if (state.schemaVersion !== CURRENT_SCHEMA) {
    throw new Error("Save schema out of date — please start a new studio.");
  }
  return state as GameState;
}

export function saveLocal(state: GameState) {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota */ }
}

export function loadLocal(): GameState | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try { return migrate(JSON.parse(raw)); } catch { localStorage.removeItem(KEY); return null; }
}

export function clearLocal() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(KEY);
}

export function exportSave(state: GameState): string {
  return JSON.stringify(state, null, 2);
}

export function importSave(json: string): GameState {
  return migrate(JSON.parse(json));
}

export function downloadSave(state: GameState) {
  if (typeof window === "undefined") return;
  const blob = new Blob([exportSave(state)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${state.player.name.replace(/\W+/g, "_")}_w${state.week}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
