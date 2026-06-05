import type { Genre, IdentityTag, StudioOrigin, TechEra, Discipline, FeatureDef, ScopeTier, Platform, Engine } from "./types";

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
  "solo":             { label: "Solo Developer",       desc: "One person, a laptop, and a dream.",                 cash: 12000,   staffCount: 1, reputation: 5,  weeklyOverhead: 40,   energyMax: 6,  contacts: 0, skillBias: "design" },
  "friends-startup":  { label: "Friends Startup",      desc: "Garage team united by passion, light on cash.",       cash: 30000,   staffCount: 3, reputation: 10, weeklyOverhead: 90,   energyMax: 7,  contacts: 1, skillBias: "prog"   },
  "former-aaa":       { label: "Former AAA Devs",       desc: "Industry vets striking out on their own.",            cash: 90000,   staffCount: 5, reputation: 35, weeklyOverhead: 220,  energyMax: 8,  contacts: 3, skillBias: "art"    },
  "publisher-funded": { label: "Publisher-Funded",      desc: "Backed by a publisher with a contract attached.",     cash: 220000,  staffCount: 8, reputation: 20, weeklyOverhead: 320,  energyMax: 8,  contacts: 2, skillBias: "prod"   },
  "mod-team":         { label: "Mod Team Turned Pro",   desc: "A successful mod project goes professional.",         cash: 22000,   staffCount: 4, reputation: 25, weeklyOverhead: 80,   energyMax: 7,  contacts: 1, skillBias: "design" },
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
  { era: "arcade-home",   startYear: 1982 },
  { era: "8bit-console",  startYear: 1985 },
  { era: "16bit",         startYear: 1990 },
  { era: "early-3d",      startYear: 1996 },
  { era: "hd-online",     startYear: 2005 },
  { era: "mobile-rise",   startYear: 2010 },
  { era: "live-service",  startYear: 2015 },
  { era: "streaming",     startYear: 2020 },
  { era: "ai-tools",      startYear: 2024 },
];

export const ERA_ORDER_INDEX: Record<TechEra, number> = {
  "arcade-home": 0, "8bit-console": 1, "16bit": 2, "early-3d": 3, "hd-online": 4,
  "mobile-rise": 5, "live-service": 6, "streaming": 7, "ai-tools": 8,
};

// Per-era genre demand bias (multiplier centered on 1.0)
export const ERA_GENRE_BIAS: Record<TechEra, Partial<Record<Genre, number>>> = {
  "arcade-home":  { platformer: 1.5, shooter: 1.3, puzzle: 1.2, action: 1.2, rpg: 0.6, narrative: 0.4, "live-service": 0.1, sports: 0.7 },
  "8bit-console": { platformer: 1.6, action: 1.3, puzzle: 1.2, rpg: 1.0, shooter: 0.9, narrative: 0.5, "live-service": 0.2 },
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
  concept:    { design: 0.5, writing: 0.2, prod: 0.15, marketing: 0.1, leadership: 0.05 },
  prototype:  { design: 0.3, prog: 0.3, art: 0.2, hardware: 0.1, leadership: 0.1 },
  preprod:    { design: 0.25, prog: 0.25, art: 0.15, prod: 0.15, qa: 0.1, leadership: 0.1 },
  production: { prog: 0.3, art: 0.25, design: 0.15, audio: 0.1, writing: 0.08, qa: 0.07, marketing: 0.05 },
  alpha:      { prog: 0.3, qa: 0.25, hardware: 0.15, leadership: 0.1, prod: 0.1, art: 0.1 },
  beta:       { qa: 0.35, prog: 0.25, leadership: 0.15, marketing: 0.1, prod: 0.1, art: 0.05 },
  polish:     { prog: 0.2, art: 0.25, qa: 0.25, audio: 0.1, design: 0.1, marketing: 0.05, prod: 0.05 },
  cert:       { prod: 0.5, qa: 0.4, leadership: 0.1 },
};

// Required staff-weeks per scope tier per stage (approx; multiplied by stage weight per discipline).
export const STAGE_WORK_BUDGET: Record<string, Record<string, number>> = {
  small:  { concept: 2,  prototype: 6,  preprod: 6,  production: 30, alpha: 10, beta: 8, polish: 12, cert: 4  },
  medium: { concept: 4,  prototype: 10, preprod: 12, production: 70, alpha: 18, beta: 14, polish: 20, cert: 6  },
  large:  { concept: 6,  prototype: 14, preprod: 20, production: 130, alpha: 30, beta: 22, polish: 35, cert: 8  },
  epic:   { concept: 10, prototype: 24, preprod: 36, production: 220, alpha: 50, beta: 32, polish: 60, cert: 12 },
};

export const SCOPE_FEATURE_COUNT: Record<string, number> = { small: 4, medium: 8, large: 14, epic: 22 };

// ---------- Feature catalog ----------
// Features have weight (drive how long the game takes) and quality bonus (drive review).
// Base features are auto-included on project start (filtered by genre + scope tier).
// Non-base features can be researched mid-development for cash + weeks.
export const FEATURE_CATALOG: FeatureDef[] = [
  // Universal core (small+)
  { id: "core_loop",        name: "Core gameplay loop",   genres: "any", base: true,  scopeMin: "small",  complexity: 2, qualityBonus: 6, researchCost: 0,     researchWeeks: 0  },
  { id: "tutorial",         name: "Tutorial / onboarding",genres: "any", base: true,  scopeMin: "small",  complexity: 1, qualityBonus: 3, researchCost: 5000,  researchWeeks: 3  },
  { id: "save_system",      name: "Save / checkpoint",    genres: "any", base: true,  scopeMin: "small",  complexity: 1, qualityBonus: 2, researchCost: 4000,  researchWeeks: 2  },
  { id: "settings",         name: "Options & accessibility", genres: "any", base: true, scopeMin: "small", complexity: 1, qualityBonus: 2, researchCost: 4000, researchWeeks: 2 },
  // Universal optional
  { id: "cloud_save",       name: "Cloud save",           genres: "any", base: false, minEra: "hd-online", complexity: 1, qualityBonus: 3, researchCost: 12000, researchWeeks: 4 },
  { id: "achievements",     name: "Achievements",         genres: "any", base: false, minEra: "hd-online", complexity: 1, qualityBonus: 2, researchCost: 8000,  researchWeeks: 3 },
  { id: "controller",       name: "Full controller support", genres: "any", base: false, complexity: 1, qualityBonus: 2, researchCost: 6000,  researchWeeks: 3 },
  { id: "modding",          name: "Mod tools",            genres: "any", base: false, complexity: 3, qualityBonus: 5, researchCost: 25000, researchWeeks: 8 },
  { id: "localization",     name: "Localization (5 langs)", genres: "any", base: false, complexity: 2, qualityBonus: 4, researchCost: 18000, researchWeeks: 6 },
  // Universal medium+
  { id: "sound_design",     name: "Original sound design",genres: "any", base: true,  scopeMin: "medium", complexity: 2, qualityBonus: 5, researchCost: 12000, researchWeeks: 4 },
  { id: "voice_acting",     name: "Voice acting",         genres: "any", base: false, complexity: 3, qualityBonus: 6, researchCost: 35000, researchWeeks: 10 },
  // Large+
  { id: "cinematics",       name: "Cinematics",           genres: "any", base: true,  scopeMin: "large",  complexity: 3, qualityBonus: 6, researchCost: 40000, researchWeeks: 10 },
  { id: "online_mp",        name: "Online multiplayer",   genres: ["shooter","sports","racing","live-service","strategy"], base: false, minEra: "hd-online", complexity: 4, qualityBonus: 8, researchCost: 60000, researchWeeks: 14 },

  // RPG
  { id: "rpg_dialogue",     name: "Branching dialogue",   genres: ["rpg","narrative"], base: true,  scopeMin: "small",  complexity: 2, qualityBonus: 5, researchCost: 10000, researchWeeks: 4 },
  { id: "rpg_inventory",    name: "Inventory & loot",     genres: ["rpg"],             base: true,  scopeMin: "small",  complexity: 2, qualityBonus: 4, researchCost: 8000,  researchWeeks: 4 },
  { id: "rpg_quests",       name: "Sidequest system",     genres: ["rpg"],             base: true,  scopeMin: "medium", complexity: 3, qualityBonus: 6, researchCost: 18000, researchWeeks: 6 },
  { id: "rpg_companions",   name: "Companions",           genres: ["rpg"],             base: false, complexity: 3, qualityBonus: 7, researchCost: 28000, researchWeeks: 8 },
  { id: "rpg_morality",     name: "Morality system",      genres: ["rpg","narrative"], base: false, complexity: 2, qualityBonus: 5, researchCost: 15000, researchWeeks: 5 },
  // Shooter
  { id: "shooter_gunplay",  name: "Gunplay & recoil",     genres: ["shooter"],         base: true,  scopeMin: "small", complexity: 2, qualityBonus: 6, researchCost: 0, researchWeeks: 0 },
  { id: "shooter_ai",       name: "Enemy AI",             genres: ["shooter","horror"],base: true,  scopeMin: "small", complexity: 3, qualityBonus: 5, researchCost: 14000, researchWeeks: 5 },
  { id: "shooter_destr",    name: "Destruction physics",  genres: ["shooter"],         base: false, complexity: 4, qualityBonus: 7, researchCost: 35000, researchWeeks: 10 },
  // Strategy / Sim
  { id: "strat_economy",    name: "Economy simulation",   genres: ["strategy","sim"],  base: true,  scopeMin: "small", complexity: 3, qualityBonus: 6, researchCost: 12000, researchWeeks: 5 },
  { id: "strat_diplomacy",  name: "Diplomacy",            genres: ["strategy"],        base: false, complexity: 3, qualityBonus: 6, researchCost: 20000, researchWeeks: 7 },
  // Puzzle / Platformer
  { id: "puzzle_levels",    name: "Handcrafted levels",   genres: ["puzzle","platformer"], base: true, scopeMin: "small", complexity: 2, qualityBonus: 5, researchCost: 6000, researchWeeks: 3 },
  { id: "puzzle_editor",    name: "Level editor",         genres: ["puzzle","platformer"], base: false, complexity: 3, qualityBonus: 5, researchCost: 22000, researchWeeks: 8 },
  // Narrative / Horror
  { id: "narr_branching",   name: "Branching narrative",  genres: ["narrative","horror"], base: true, scopeMin: "small", complexity: 2, qualityBonus: 6, researchCost: 12000, researchWeeks: 5 },
  { id: "horror_atmosphere",name: "Atmospheric audio",    genres: ["horror"],          base: true,  scopeMin: "small", complexity: 2, qualityBonus: 6, researchCost: 10000, researchWeeks: 4 },
  // Racing / Sports
  { id: "racing_handling",  name: "Vehicle handling",     genres: ["racing"],          base: true,  scopeMin: "small", complexity: 3, qualityBonus: 6, researchCost: 14000, researchWeeks: 5 },
  { id: "sports_leagues",   name: "Season / league mode", genres: ["sports"],          base: true,  scopeMin: "small", complexity: 2, qualityBonus: 5, researchCost: 12000, researchWeeks: 4 },
  // Live-service
  { id: "ls_seasons",       name: "Seasonal content",     genres: ["live-service"],    base: true,  scopeMin: "medium", complexity: 4, qualityBonus: 7, researchCost: 30000, researchWeeks: 8 },
  { id: "ls_battlepass",    name: "Battle pass",          genres: ["live-service"],    base: false, minEra: "live-service", complexity: 2, qualityBonus: 4, researchCost: 18000, researchWeeks: 5 },
];

const SCOPE_RANK: Record<ScopeTier, number> = { small: 1, medium: 2, large: 3, epic: 4 };

export function featureMatchesGenre(def: FeatureDef, genre: Genre): boolean {
  return def.genres === "any" || def.genres.includes(genre);
}

export function featureAvailableInEra(def: FeatureDef, era: TechEra): boolean {
  if (!def.minEra) return true;
  const order = ["16bit","early-3d","hd-online","mobile-rise","live-service","streaming","ai-tools"];
  return order.indexOf(era) >= order.indexOf(def.minEra);
}

export function baseFeaturesFor(genre: Genre, scope: ScopeTier, era: TechEra): FeatureDef[] {
  const rank = SCOPE_RANK[scope];
  return FEATURE_CATALOG.filter(f =>
    f.base && featureMatchesGenre(f, genre) && featureAvailableInEra(f, era) &&
    SCOPE_RANK[f.scopeMin ?? "small"] <= rank,
  );
}

export function researchableFeaturesFor(genre: Genre, era: TechEra, alreadyHave: string[]): FeatureDef[] {
  return FEATURE_CATALOG.filter(f =>
    !f.base && featureMatchesGenre(f, genre) && featureAvailableInEra(f, era) &&
    !alreadyHave.includes(f.id),
  );
}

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

// ---------- Marketing Campaigns ----------
// Campaign types have different costs, durations, and genre/identity fits
export interface CampaignDef {
  type: import("./types").MarketingCampaignType;
  name: string;
  baseWeeks: number; // duration in weeks
  baseCost: number; // cost per week
  genreBonus: Partial<Record<Genre, number>>; // effectiveness bonus per genre (0..1)
  identityBonus: Partial<Record<IdentityTag, number>>; // effectiveness bonus per identity
}

export const CAMPAIGN_CATALOG: CampaignDef[] = [
  {
    type: "announcement",
    name: "Game Announcement",
    baseWeeks: 1,
    baseCost: 8000,
    genreBonus: { rpg: 0.15, narrative: 0.12, sim: 0.1 },
    identityBonus: { "reliable-rpg": 0.1, innovator: 0.12 },
  },
  {
    type: "developer-diary",
    name: "Developer Diary Series",
    baseWeeks: 6,
    baseCost: 12000,
    genreBonus: { narrative: 0.2, sim: 0.15, rpg: 0.1 },
    identityBonus: { innovator: 0.15, experimental: 0.12 },
  },
  {
    type: "gameplay-trailer",
    name: "Gameplay Trailer",
    baseWeeks: 1,
    baseCost: 20000,
    genreBonus: { shooter: 0.2, action: 0.15, racing: 0.12 },
    identityBonus: { "reliable-rpg": 0.08 },
  },
  {
    type: "cinematic-trailer",
    name: "Cinematic Trailer",
    baseWeeks: 1,
    baseCost: 35000,
    genreBonus: { narrative: 0.25, horror: 0.18, rpg: 0.15 },
    identityBonus: { polished: 0.2, franchise: 0.1 },
  },
  {
    type: "influencer",
    name: "Influencer Campaign",
    baseWeeks: 4,
    baseCost: 15000,
    genreBonus: { puzzle: 0.2, "live-service": 0.18, platformer: 0.15 },
    identityBonus: { innovator: 0.08 },
  },
  {
    type: "convention",
    name: "Convention Demo Booth",
    baseWeeks: 1,
    baseCost: 25000,
    genreBonus: { rpg: 0.2, shooter: 0.18, racing: 0.12 },
    identityBonus: { polished: 0.12, innovator: 0.15 },
  },
  {
    type: "press-tour",
    name: "Press Tour & Reviews",
    baseWeeks: 2,
    baseCost: 22000,
    genreBonus: { rpg: 0.15, narrative: 0.18, sim: 0.12 },
    identityBonus: { "reliable-rpg": 0.15, polished: 0.12 },
  },
  {
    type: "community-event",
    name: "Community Event",
    baseWeeks: 3,
    baseCost: 10000,
    genreBonus: { "live-service": 0.2, sports: 0.18, racing: 0.15 },
    identityBonus: { polished: 0.12 },
  },
  {
    type: "early-access",
    name: "Early Access Release",
    baseWeeks: 8,
    baseCost: 8000,
    genreBonus: { sim: 0.18, strategy: 0.15, "live-service": 0.12 },
    identityBonus: { experimental: 0.2, innovator: 0.15 },
  },
  {
    type: "controversy",
    name: "Controversy Marketing",
    baseWeeks: 2,
    baseCost: 5000,
    genreBonus: { horror: 0.25, narrative: 0.15, shooter: 0.1 },
    identityBonus: { "buggy-ambitious": 0.15, experimental: 0.1 },
  },
];

export function getCampaignDef(type: import("./types").MarketingCampaignType): CampaignDef | undefined {
  return CAMPAIGN_CATALOG.find(c => c.type === type);
}

// ---------- Platform System ----------
export const PLATFORM_CONFIG: Record<Platform, Partial<import("./types").PlatformConfig>> = {
  pc: {
    id: "pc",
    name: "PC (Steam/Epic)",
    installBase: 200, // millions
    demographics: { hardcore: 0.8, casual: 0.4, indie: 0.9 },
    marketShare: 0.25,
    devCost: 1.0,
    certificationDays: 0,
    marketTrend: 0.1,
  },
  playstation: {
    id: "playstation",
    name: "PlayStation",
    installBase: 120,
    demographics: { hardcore: 0.9, casual: 0.6, indie: 0.5 },
    marketShare: 0.25,
    devCost: 1.3,
    certificationDays: 7,
    marketTrend: 0.0,
  },
  xbox: {
    id: "xbox",
    name: "Xbox",
    installBase: 90,
    demographics: { hardcore: 0.85, casual: 0.5, indie: 0.6 },
    marketShare: 0.18,
    devCost: 1.3,
    certificationDays: 7,
    marketTrend: 0.05,
  },
  nintendo: {
    id: "nintendo",
    name: "Nintendo Switch",
    installBase: 140,
    demographics: { hardcore: 0.4, casual: 0.95, indie: 0.7 },
    marketShare: 0.22,
    devCost: 1.2,
    certificationDays: 5,
    marketTrend: -0.05,
  },
  mobile: {
    id: "mobile",
    name: "Mobile (iOS/Android)",
    installBase: 500,
    demographics: { hardcore: 0.3, casual: 0.98, indie: 0.8 },
    marketShare: 0.20,
    devCost: 0.7,
    certificationDays: 3,
    marketTrend: 0.15,
  },
  vr: {
    id: "vr",
    name: "VR (Meta/Steam)",
    installBase: 25,
    demographics: { hardcore: 0.95, casual: 0.1, indie: 0.4 },
    marketShare: 0.02,
    devCost: 1.8,
    certificationDays: 10,
    marketTrend: 0.20,
  },
};

export function getPlatformConfig(platform: Platform): import("./types").PlatformConfig {
  const base = PLATFORM_CONFIG[platform];
  return base as import("./types").PlatformConfig;
}

// Platform viability by era (true = platform exists/is viable in this era)
export const PLATFORM_ERA_AVAILABILITY: Record<TechEra, Partial<Record<Platform, boolean>>> = {
  "16bit": { pc: false, playstation: false, xbox: false, nintendo: true, mobile: false, vr: false },
  "early-3d": { pc: true, playstation: true, xbox: false, nintendo: true, mobile: false, vr: false },
  "hd-online": { pc: true, playstation: true, xbox: true, nintendo: true, mobile: true, vr: false },
  "mobile-rise": { pc: true, playstation: true, xbox: true, nintendo: true, mobile: true, vr: false },
  "live-service": { pc: true, playstation: true, xbox: true, nintendo: true, mobile: true, vr: true },
  "streaming": { pc: true, playstation: true, xbox: true, nintendo: true, mobile: true, vr: true },
  "ai-tools": { pc: true, playstation: true, xbox: true, nintendo: true, mobile: true, vr: true },
};

export function platformsAvailableInEra(era: TechEra): Platform[] {
  return (Object.keys(PLATFORM_ERA_AVAILABILITY[era] ?? {}) as Platform[]).filter(
    p => PLATFORM_ERA_AVAILABILITY[era]?.[p]
  );
}

// ---------- Engine catalog ----------
// Licensable engines available to studios. Each entry is a TEMPLATE; licensing
// creates a per-studio Engine instance with the same stats + license fee/royalty.
export interface EngineTemplate {
  id: string;
  name: string;
  capability: number;
  stability: number;
  tooling: number;
  genreCompat: Partial<Record<Genre, number>>;
  weeklyMaintenance: number;
  licenseFee: number;
  royaltyPct: number;
  minEra: TechEra;
}

export const ENGINE_CATALOG: EngineTemplate[] = [
  { id: "in_house_starter", name: "In-house Starter Engine", capability: 35, stability: 55, tooling: 45,
    genreCompat: { puzzle: 0.05, platformer: 0.05 }, weeklyMaintenance: 0, licenseFee: 0, royaltyPct: 0, minEra: "16bit" },
  { id: "boxworks_2d", name: "BoxWorks 2D", capability: 45, stability: 70, tooling: 65,
    genreCompat: { puzzle: 0.15, platformer: 0.20, rpg: 0.05 }, weeklyMaintenance: 80, licenseFee: 8000, royaltyPct: 0.04, minEra: "16bit" },
  { id: "voxel_pro", name: "VoxelPro Engine", capability: 60, stability: 50, tooling: 55,
    genreCompat: { shooter: 0.15, racing: 0.10 }, weeklyMaintenance: 250, licenseFee: 35000, royaltyPct: 0.06, minEra: "early-3d" },
  { id: "crystal_hd", name: "Crystal HD Engine", capability: 78, stability: 60, tooling: 65,
    genreCompat: { rpg: 0.10, shooter: 0.10, action: 0.10 }, weeklyMaintenance: 600, licenseFee: 120000, royaltyPct: 0.07, minEra: "hd-online" },
  { id: "swift_mobile", name: "SwiftMobile SDK", capability: 50, stability: 80, tooling: 80,
    genreCompat: { puzzle: 0.20, sim: 0.10, "live-service": 0.10 }, weeklyMaintenance: 120, licenseFee: 20000, royaltyPct: 0.05, minEra: "mobile-rise" },
  { id: "vanguard", name: "Vanguard AAA Engine", capability: 92, stability: 70, tooling: 78,
    genreCompat: { shooter: 0.15, action: 0.12, "live-service": 0.10, rpg: 0.08 }, weeklyMaintenance: 1800, licenseFee: 450000, royaltyPct: 0.08, minEra: "live-service" },
  { id: "neural_pipeline", name: "Neural Pipeline", capability: 85, stability: 75, tooling: 95,
    genreCompat: { sim: 0.18, narrative: 0.15, rpg: 0.10 }, weeklyMaintenance: 900, licenseFee: 220000, royaltyPct: 0.06, minEra: "ai-tools" },
];

const ERA_ORDER_LIST = ["16bit","early-3d","hd-online","mobile-rise","live-service","streaming","ai-tools"] as const;
export function engineAvailableInEra(tpl: EngineTemplate, era: TechEra): boolean {
  return ERA_ORDER_LIST.indexOf(era) >= ERA_ORDER_LIST.indexOf(tpl.minEra);
}

export function licensableEnginesForEra(era: TechEra): EngineTemplate[] {
  return ENGINE_CATALOG.filter(t => engineAvailableInEra(t, era));
}

// Proprietary engine build estimate per tier
export const PROPRIETARY_BUILD_TIERS: { id: string; label: string; cost: number; weeks: number; capability: number; stability: number; tooling: number }[] = [
  { id: "basic",    label: "Basic in-house",   cost: 80000,   weeks: 16, capability: 50, stability: 40, tooling: 50 },
  { id: "advanced", label: "Advanced in-house",cost: 350000,  weeks: 32, capability: 72, stability: 55, tooling: 65 },
  { id: "ambitious",label: "Ambitious in-house",cost: 1200000,weeks: 52, capability: 90, stability: 50, tooling: 70 },
];

export function makeStarterEngine(id: string, ownerStudioId: string): Engine {
  const tpl = ENGINE_CATALOG[0];
  return {
    id,
    name: tpl.name,
    ownerStudioId,
    license: "proprietary",
    capability: tpl.capability,
    stability: tpl.stability,
    tooling: tpl.tooling,
    maturity: 60,
    genreCompat: tpl.genreCompat,
    weeklyMaintenance: tpl.weeklyMaintenance,
    licenseFee: 0,
    royaltyPct: 0,
    minEra: tpl.minEra,
    status: "ready",
    buildProgress: 1,
    buildCostRemaining: 0,
    buildWeeksRemaining: 0,
    upgrade: null,
    retired: false,
  };
}
