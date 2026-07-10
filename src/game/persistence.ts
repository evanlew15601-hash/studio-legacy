// Save/load with versioned migrations.
import { GameState } from "./types";
import { ARCHETYPE_QUALITY_FLOOR, ARCHETYPE_CONSISTENCY } from "./data";

const KEY = "gdsim:save";
export const CURRENT_SCHEMA = 13;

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
    const { ARCHETYPE_QUALITY_FLOOR, ARCHETYPE_CONSISTENCY } = require("./data");
    for (const ai of state.aiStudios ?? []) {
      const arch = ai.archetype ?? (ai.tier === "aaa" ? "aaa-blockbuster" : ai.tier === "aa" ? "aa-workhorse" : "boutique-indie");
      if (typeof ai.qualityFloor !== "number") {
        const band = ARCHETYPE_QUALITY_FLOOR[arch] ?? [30, 45];
        ai.qualityFloor = Math.round((band[0] + band[1]) / 2);
      }
      if (typeof ai.consistency !== "number") {
        ai.consistency = ARCHETYPE_CONSISTENCY[arch] ?? 0.5;
      }
    }
    state.schemaVersion = 13;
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
