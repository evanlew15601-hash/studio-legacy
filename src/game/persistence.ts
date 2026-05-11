// Save/load with versioned migrations.
import { GameState } from "./types";

const KEY = "gdsim:save";
export const CURRENT_SCHEMA = 1;

type Migration = (s: any) => any;
const MIGRATIONS: Record<number, Migration> = {
  // Future: 1: (s) => ({ ...s, schemaVersion: 2, ... })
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
