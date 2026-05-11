import seedrandom from "seedrandom";

// Deterministic RNG keyed by (seed, counter). Counter lives on GameState
// so save/load reproduces exactly.
export function rng(seed: string, counter: number): () => number {
  return seedrandom(`${seed}::${counter}`);
}

export interface RngCtx {
  next: () => number;
  int: (min: number, max: number) => number;
  pick: <T>(arr: readonly T[]) => T;
  chance: (p: number) => boolean;
  gauss: (mean: number, sd: number) => number;
}

export function makeRngCtx(seed: string, counter: number): RngCtx {
  const r = rng(seed, counter);
  return {
    next: r,
    int: (min, max) => Math.floor(r() * (max - min + 1)) + min,
    pick: (arr) => arr[Math.floor(r() * arr.length)],
    chance: (p) => r() < p,
    gauss: (mean, sd) => {
      // Box-Muller
      const u = 1 - r(), v = r();
      return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
  };
}

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

let idCounter = 0;
export function uid(prefix = "id"): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}
