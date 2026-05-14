// Save/load with versioned migrations.
import { GameState } from "./types";

const KEY = "gdsim:save";
export const CURRENT_SCHEMA = 4;

type Migration = (s: any) => any;
const MIGRATIONS: Record<number, Migration> = {
  // v1 -> v2: features:number + cutFeatures:number → plannedFeatures[] + cutFeatureIds[]
  1: (s: any) => {
    for (const p of s.projects ?? []) {
      if (Array.isArray(p.plannedFeatures)) continue;
      const n = Math.max(1, Number(p.features ?? 4));
      p.plannedFeatures = Array.from({ length: n }, (_, i) => ({
        id: `feat_legacy_${p.id}_${i}`,
        catalogId: "core_loop",
        name: `Legacy feature ${i + 1}`,
        complexity: 2,
        qualityBonus: 4,
        researched: true,
        researchProgress: 1,
        researchWeeks: 0,
        researchCost: 0,
      }));
      p.cutFeatureIds = [];
      delete p.features; delete p.cutFeatures;
    }
    s.schemaVersion = 2;
    return s;
  },
  2: (s: any) => {
    for (const p of s.projects ?? []) {
      p.lastWeekReport ??= null;
      p.weeklyReports ??= [];
    }
    s.schemaVersion = 3;
    return s;
  },
  3: (s: any) => {
    for (const p of s.projects ?? []) {
      p.scheduledReleaseWeek ??= null;
      p.marketingPlan ??= [];
      p.preLaunchHype ??= 0;
    }
    s.schemaVersion = 4;
    return s;
  },
};

export function migrate(state: any): GameState {
  let s = state;
  while (s.schemaVersion < CURRENT_SCHEMA) {
    const m = MIGRATIONS[s.schemaVersion];
    if (!m) { s.schemaVersion = CURRENT_SCHEMA; break; }
    s = m(s);
  }
  return s as GameState;
}

export function saveLocal(state: GameState) {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* quota */ }
}

export function loadLocal(): GameState | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try { return migrate(JSON.parse(raw)); } catch { return null; }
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
