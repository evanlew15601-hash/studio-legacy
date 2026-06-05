// Save/load with versioned migrations.
import { GameState } from "./types";

const KEY = "gdsim:save";
export const CURRENT_SCHEMA = 8;

export function migrate(state: any): GameState {
  if (!state) throw new Error("No save.");
  if (state.schemaVersion === 6) {
    state.weeklyHistory = [];
    state.schemaVersion = 7;
  }
  if (state.schemaVersion === 7) {
    // v7 -> v8: fictional consoles + earlier eras. Platform IDs are stable so
    // existing saves keep their selections, but the world simulation log + live
    // console roster are new and start empty.
    state.worldEvents = [];
    state.liveConsoles = [];
    state.schemaVersion = 8;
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
