import type { Genre, IdentityTag, StudioOrigin, TechEra, Discipline, FeatureDef, ScopeTier } from "./types";

export const FIRST_NAMES = [
  "Alex","Sam","Jordan","Riley","Casey","Morgan","Taylor","Jamie","Devon","Reese",
  "Quinn","Avery","Skyler","Rowan","Sage","Drew","Hayden","Parker","Kai","Noa",
  "Mira","Ines","Yuki","Hana","Lin","Wei","Aki","Ravi","Priya","Dev",
  "Ezra","Idris","Omar","Niko","Luca","Mateo","Sofia","Camila","Lena","Anya",
];

export const LAST_NAMES = [
  "Reyes","Kim","Patel","Nguyen","Okafor","Silva","Andersson","Murakami","Bauer","Costa",
  "Volkov","Ito","Hassan","Fischer","Romano","Park","Singh","Dubois","Kowalski","Moreno",
  "Larsen","Rahman","Hernandez","Tanaka","Petrov","Brown","Khan","Walker","Rossi","Diaz",
];

export const STUDIO_PREFIXES = [
  "North","Iron","Vivid","Silent","Pixel","Echo","Hollow","Lucid","Bright","Cobalt",
  "Crimson","Static","Velvet","Quantum","Glass","Black","Wild","Neon","Hidden","Fractal",
];
export const STUDIO_SUFFIXES = [
  "Forge","Arcade","Works","Engine","Labs","Studios","Interactive","Games","House","Collective",
  "Foundry","Logic","Circuit","Sprite","Bytes","Atelier","Loop","Stack","Pixel","Drift",
];

export const GAME_TITLE_LEFT = [
  "Last","Hollow","Crimson","Forgotten","Echoes of","Shadow","Iron","Eternal","Silent","Wandering",
  "Prism","Nightfall","Beyond","Whispers of","Fractured","Gilded","Lost","Hidden","Velvet","Moon",
];
export const GAME_TITLE_RIGHT = [
  "Kingdom","Reverie","Tide","Engine","Horizon","Garden","Spire","Citadel","Vault","Drift",
  "Codex","Requiem","Empire","Saga","Refrain","Bloom","Province","Arcadia","Halo","Thread",
];

export const ORIGIN_PRESETS: Record<StudioOrigin, {
  label: string;
  desc: string;
  cash: number;
  staffCount: number;
  reputation: number;
  weeklyOverhead: number;
  energyMax: number;
  contacts: number; // # publishers who'll consider you
  skillBias: Discipline;
}> = {
  "solo":             { label: "Solo Developer",       desc: "One person, a laptop, and a dream.",                 cash: 15000,   staffCount: 1, reputation: 5,  weeklyOverhead: 100,  energyMax: 6,  contacts: 0, skillBias: "design" },
  "friends-startup":  { label: "Friends Startup",      desc: "Garage team united by passion, light on cash.",       cash: 40000,   staffCount: 3, reputation: 10, weeklyOverhead: 500,  energyMax: 7,  contacts: 1, skillBias: "prog"   },
  "former-aaa":       { label: "Former AAA Devs",       desc: "Industry vets striking out on their own.",            cash: 120000,  staffCount: 5, reputation: 35, weeklyOverhead: 2200, energyMax: 8,  contacts: 3, skillBias: "art"    },
  "publisher-funded": { label: "Publisher-Funded",      desc: "Backed by a publisher with a contract attached.",     cash: 250000,  staffCount: 8, reputation: 20, weeklyOverhead: 4000, energyMax: 8,  contacts: 2, skillBias: "prod"   },
  "mod-team":         { label: "Mod Team Turned Pro",   desc: "A successful mod project goes professional.",         cash: 25000,   staffCount: 4, reputation: 25, weeklyOverhead: 600,  energyMax: 7,  contacts: 1, skillBias: "design" },
};

export const PUBLISHER_NAMES = [
  "Atlas Interactive","Northbridge Games","Helio Publishing","Verdant Media","Polaris Studios Group",
  "Coral Reef Entertainment","Stratus Games","Halcyon Worldwide","Crater Publishing","Meridian Interactive",
];

export const AI_STUDIO_NAMES = [
  "Quartz Forge","Bonefire Games","Hollow Atlas","Mossback Studio","Tin Kettle Interactive",
  "Salt Circle Games","Neon Pulpit","Wax Cylinder Studio","Lantern East","Pale Anvil",
  "Bristlecone Works","Driftwood Logic","Open Sky Arcade","Riverbend Interactive","Iron Fern",
];

export const ERA_TIMELINE: { era: TechEra; startYear: number }[] = [
  { era: "16bit",         startYear: 1990 },
  { era: "early-3d",      startYear: 1996 },
  { era: "hd-online",     startYear: 2005 },
  { era: "mobile-rise",   startYear: 2010 },
  { era: "live-service",  startYear: 2015 },
  { era: "streaming",     startYear: 2020 },
  { era: "ai-tools",      startYear: 2024 },
];

// Per-era genre demand bias (multiplier centered on 1.0)
export const ERA_GENRE_BIAS: Record<TechEra, Partial<Record<Genre, number>>> = {
  "16bit":        { platformer: 1.4, rpg: 1.2, puzzle: 1.2, shooter: 0.8, "live-service": 0.3 },
  "early-3d":     { shooter: 1.3, racing: 1.3, rpg: 1.2, platformer: 1.0 },
  "hd-online":    { shooter: 1.4, sports: 1.2, rpg: 1.2, "live-service": 1.1 },
  "mobile-rise":  { puzzle: 1.5, sim: 1.3, "live-service": 1.3, narrative: 0.9 },
  "live-service": { "live-service": 1.6, shooter: 1.3, sports: 1.2, narrative: 0.8 },
  "streaming":    { narrative: 1.3, horror: 1.2, sim: 1.1, "live-service": 1.2 },
  "ai-tools":     { sim: 1.3, narrative: 1.2, rpg: 1.2, puzzle: 1.1 },
};

// Stage-level discipline weights (what work matters most at each stage)
export const STAGE_DISCIPLINE_WEIGHT: Record<string, Partial<Record<Discipline, number>>> = {
  concept:    { design: 0.6, writing: 0.3, prod: 0.1 },
  prototype:  { design: 0.4, prog: 0.4, art: 0.2 },
  preprod:    { design: 0.3, prod: 0.3, art: 0.2, prog: 0.2 },
  production: { prog: 0.35, art: 0.3, design: 0.15, audio: 0.1, writing: 0.1 },
  polish:     { prog: 0.3, art: 0.3, audio: 0.2, design: 0.2 },
  cert:       { prod: 0.6, prog: 0.4 },
};

// Required staff-weeks per scope tier per stage (approx; multiplied by stage weight per discipline).
export const STAGE_WORK_BUDGET: Record<string, Record<string, number>> = {
  small:  { concept: 2,  prototype: 6,  preprod: 6,  production: 30,  polish: 12, cert: 4  },
  medium: { concept: 4,  prototype: 10, preprod: 12, production: 70,  polish: 20, cert: 6  },
  large:  { concept: 6,  prototype: 14, preprod: 20, production: 130, polish: 35, cert: 8  },
  epic:   { concept: 10, prototype: 24, preprod: 36, production: 220, polish: 60, cert: 12 },
};

export const SCOPE_FEATURE_COUNT: Record<string, number> = { small: 6, medium: 12, large: 22, epic: 38 };

export const IDENTITY_TAGS_FROM_PROJECT = (p: { genre: Genre; scope: string; reviewScore: number | null }): IdentityTag[] => {
  const out: IdentityTag[] = [];
  if (p.genre === "rpg") out.push("reliable-rpg");
  if (p.genre === "narrative") out.push("narrative");
  if (p.genre === "live-service") out.push("live-service");
  if (p.scope === "epic") out.push("franchise");
  if (p.reviewScore != null && p.reviewScore >= 85) out.push("polished");
  if (p.reviewScore != null && p.reviewScore < 55) out.push("buggy-ambitious");
  return out;
};

export const EVENT_DECK: { id: string; chance: (week: number) => number; build: () => { title: string; body: string } }[] = [
  { id: "ev_engine_bug",    chance: () => 0.05, build: () => ({ title: "Engine middleware bug", body: "A licensed middleware is causing crashes. Engineers lose progress this week." }) },
  { id: "ev_press_buzz",    chance: () => 0.04, build: () => ({ title: "Press buzz", body: "A games journalist wrote a glowing preview. Reputation +2." }) },
  { id: "ev_burnout_wave",  chance: () => 0.04, build: () => ({ title: "Burnout wave", body: "Crunch is taking its toll across the team." }) },
  { id: "ev_indie_viral",   chance: () => 0.03, build: () => ({ title: "Indie went viral", body: "A rival indie studio's tiny game blew up overnight, pulling press attention." }) },
  { id: "ev_publisher_pivot", chance: () => 0.02, build: () => ({ title: "Publisher pivots", body: "A major publisher restructured. Some contracts may be re-evaluated." }) },
  { id: "ev_console_announce", chance: () => 0.015, build: () => ({ title: "Hardware announcement", body: "A platform holder revealed a new console. Devkit waitlists open." }) },
  { id: "ev_recruit_offer", chance: () => 0.05, build: () => ({ title: "Recruiter cold-call", body: "A senior dev is on the market. Hire from the Staff tab." }) },
];
