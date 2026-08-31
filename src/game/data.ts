import type { Genre, IdentityTag, StudioOrigin, TechEra, Discipline, FeatureDef, ScopeTier, Platform, Engine } from "./types";
import { uid, type RngCtx } from "./rng";

function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)); }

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
// Base features are auto-included on project start (filtered by genre + scope tier + era).
// Non-base features can be researched mid-development for cash + weeks.
// minEra / maxEra gate features to periods where the tech / market supports them.
export const FEATURE_CATALOG: FeatureDef[] = [
  // -------- Universal core (small+, always available) --------
  { id: "core_loop",        name: "Core gameplay loop",   genres: "any", base: true,  scopeMin: "small",  complexity: 2, qualityBonus: 6, researchCost: 0,     researchWeeks: 0,
    description: "The single verb a player does over and over. Nothing ships without one." },
  { id: "highscore_table",  name: "High-score table",     genres: "any", base: true,  scopeMin: "small", maxEra: "8bit-console", complexity: 1, qualityBonus: 3, researchCost: 2000, researchWeeks: 1,
    description: "Three-letter initials on a CRT — the arcade-era brag board." },
  { id: "save_password",    name: "Password save",        genres: "any", base: true,  scopeMin: "small", minEra: "8bit-console", maxEra: "16bit", complexity: 1, qualityBonus: 2, researchCost: 2000, researchWeeks: 1,
    description: "Long alphanumeric codes stapled inside the manual." },
  { id: "save_system",      name: "Save / checkpoint",    genres: "any", base: true,  scopeMin: "small", minEra: "16bit", complexity: 1, qualityBonus: 3, researchCost: 4000,  researchWeeks: 2,
    description: "Battery-backed carts, memory cards, or disk saves." },
  { id: "tutorial",         name: "Tutorial / onboarding",genres: "any", base: true,  scopeMin: "medium", minEra: "16bit", complexity: 1, qualityBonus: 3, researchCost: 5000,  researchWeeks: 3,
    description: "Guided first-hour experience — expected once games got long enough to need one." },
  { id: "settings",         name: "Options & accessibility", genres: "any", base: true, scopeMin: "medium", minEra: "16bit", complexity: 1, qualityBonus: 2, researchCost: 4000, researchWeeks: 2,
    description: "Volume, controls, subtitles — bare minimum modern-era polish." },

  // -------- Era-defining optional features --------
  { id: "chiptune_audio",   name: "Chiptune soundtrack",  genres: "any", base: true,  scopeMin: "medium", minEra: "8bit-console", maxEra: "16bit", complexity: 2, qualityBonus: 5, researchCost: 6000,  researchWeeks: 3,
    description: "Square-wave composer work — the sound of the cartridge era." },
  { id: "sound_design",     name: "Original sound design",genres: "any", base: true,  scopeMin: "medium", minEra: "early-3d", complexity: 2, qualityBonus: 5, researchCost: 12000, researchWeeks: 4,
    description: "Recorded SFX and streaming CD audio — a post-16-bit expectation." },
  { id: "voice_acting",     name: "Voice acting",         genres: "any", base: false, minEra: "early-3d", complexity: 3, qualityBonus: 7, researchCost: 35000, researchWeeks: 10,
    description: "CD-ROM opened the door; the hd-online era made it standard." },
  { id: "cinematics",       name: "Prerendered cinematics", genres: "any", base: true, scopeMin: "large", minEra: "early-3d", complexity: 3, qualityBonus: 6, researchCost: 40000, researchWeeks: 10,
    description: "Full-motion video cutscenes — impossible on cartridges." },
  { id: "cutscenes_2d",     name: "In-engine cutscenes",  genres: "any", base: false, minEra: "16bit", maxEra: "early-3d", complexity: 2, qualityBonus: 4, researchCost: 12000, researchWeeks: 5,
    description: "Sprite/dialog cutscenes — the 16-bit era's cinematic language." },
  { id: "mocap",            name: "Motion capture",       genres: "any", base: false, minEra: "hd-online", complexity: 4, qualityBonus: 8, researchCost: 90000, researchWeeks: 12,
    description: "Studio-recorded animation. Expensive but expected in AAA HD." },
  { id: "hd_textures",      name: "HD art pipeline",      genres: "any", base: false, minEra: "hd-online", complexity: 3, qualityBonus: 6, researchCost: 45000, researchWeeks: 10,
    description: "High-res assets sized for 720p+ displays." },
  { id: "raytracing",       name: "Real-time ray tracing", genres: "any", base: false, minEra: "streaming", complexity: 4, qualityBonus: 7, researchCost: 120000, researchWeeks: 12,
    description: "Hardware-accelerated lighting. Halo/marketing-grade visuals." },
  { id: "ai_asset_gen",     name: "AI-assisted asset pipeline", genres: "any", base: false, minEra: "ai-tools", complexity: 3, qualityBonus: 6, researchCost: 80000, researchWeeks: 8,
    description: "Generative tooling that multiplies art output." },

  // -------- Platform / distribution era gates --------
  { id: "cloud_save",       name: "Cloud save",           genres: "any", base: false, minEra: "hd-online", complexity: 1, qualityBonus: 3, researchCost: 12000, researchWeeks: 4,
    description: "Requires online storefronts — hd-online onwards." },
  { id: "achievements",     name: "Achievements",         genres: "any", base: false, minEra: "hd-online", complexity: 1, qualityBonus: 3, researchCost: 8000,  researchWeeks: 3,
    description: "Xbox Live-era invention. Free reputational polish once available." },
  { id: "controller",       name: "Full controller support", genres: "any", base: false, minEra: "16bit", complexity: 1, qualityBonus: 2, researchCost: 6000,  researchWeeks: 3,
    description: "Multi-button controllers with analog sticks (early-3d onwards make it worth more)." },
  { id: "touch_controls",   name: "Touch controls",       genres: "any", base: false, minEra: "mobile-rise", complexity: 1, qualityBonus: 3, researchCost: 6000, researchWeeks: 3,
    description: "One-thumb schemes for phones and tablets." },
  { id: "motion_controls",  name: "Motion controls",      genres: "any", base: false, minEra: "hd-online", maxEra: "live-service", complexity: 2, qualityBonus: 4, researchCost: 18000, researchWeeks: 6,
    description: "Wiimote / Move / Kinect era gimmick — great when it fits, dated later." },
  { id: "vr_support",       name: "VR mode",              genres: "any", base: false, minEra: "live-service", complexity: 4, qualityBonus: 6, researchCost: 60000, researchWeeks: 12,
    description: "Room-scale locomotion, comfort options, and a whole new QA pass." },
  { id: "crossplay",        name: "Cross-platform play",  genres: ["shooter","sports","racing","live-service","strategy"], base: false, minEra: "streaming", complexity: 3, qualityBonus: 6, researchCost: 45000, researchWeeks: 8,
    description: "Requires every platform holder to say yes. Modern-era expectation." },

  // -------- Localization / community --------
  { id: "modding",          name: "Mod tools",            genres: "any", base: false, minEra: "early-3d", complexity: 3, qualityBonus: 5, researchCost: 25000, researchWeeks: 8,
    description: "Ship the editor. Longevity insurance for PC titles." },
  { id: "localization",     name: "Localization (5 langs)", genres: "any", base: false, minEra: "16bit", complexity: 2, qualityBonus: 4, researchCost: 18000, researchWeeks: 6,
    description: "Text + voice pass for major regions. Non-trivial before Unicode tooling." },
  { id: "online_mp",        name: "Online multiplayer",   genres: ["shooter","sports","racing","live-service","strategy","action"], base: false, minEra: "hd-online", complexity: 4, qualityBonus: 8, researchCost: 60000, researchWeeks: 14,
    description: "Matchmaking, servers, and the ops burden that comes with them." },
  { id: "lan_mp",           name: "LAN / split-screen multiplayer", genres: ["shooter","racing","sports","action","platformer"], base: false, minEra: "16bit", maxEra: "hd-online", complexity: 2, qualityBonus: 5, researchCost: 10000, researchWeeks: 5,
    description: "Couch and network-cable multiplayer — huge review draw in its era." },

  // -------- RPG --------
  { id: "rpg_dialogue",     name: "Branching dialogue",   genres: ["rpg","narrative"], base: true,  scopeMin: "small",  complexity: 2, qualityBonus: 5, researchCost: 10000, researchWeeks: 4 },
  { id: "rpg_inventory",    name: "Inventory & loot",     genres: ["rpg"],             base: true,  scopeMin: "small",  complexity: 2, qualityBonus: 4, researchCost: 8000,  researchWeeks: 4 },
  { id: "rpg_quests",       name: "Sidequest system",     genres: ["rpg"],             base: true,  scopeMin: "medium", complexity: 3, qualityBonus: 6, researchCost: 18000, researchWeeks: 6 },
  { id: "rpg_companions",   name: "Companions",           genres: ["rpg"],             base: false, minEra: "early-3d", complexity: 3, qualityBonus: 7, researchCost: 28000, researchWeeks: 8 },
  { id: "rpg_morality",     name: "Morality system",      genres: ["rpg","narrative"], base: false, minEra: "early-3d", complexity: 2, qualityBonus: 5, researchCost: 15000, researchWeeks: 5 },
  { id: "rpg_openworld",    name: "Open-world map",       genres: ["rpg","action"],    base: false, minEra: "hd-online", complexity: 5, qualityBonus: 9, researchCost: 120000, researchWeeks: 18,
    description: "Streaming world tech, quest density, and an eighteen-month content burn." },
  // -------- Shooter --------
  { id: "shooter_gunplay",  name: "Gunplay & recoil",     genres: ["shooter"],         base: true,  scopeMin: "small", complexity: 2, qualityBonus: 6, researchCost: 0, researchWeeks: 0 },
  { id: "shooter_ai",       name: "Enemy AI",             genres: ["shooter","horror"],base: true,  scopeMin: "small", complexity: 3, qualityBonus: 5, researchCost: 14000, researchWeeks: 5 },
  { id: "shooter_destr",    name: "Destruction physics",  genres: ["shooter"],         base: false, minEra: "hd-online", complexity: 4, qualityBonus: 7, researchCost: 35000, researchWeeks: 10 },
  { id: "shooter_bhop",     name: "Twitch movement kit",  genres: ["shooter"],         base: false, minEra: "early-3d", maxEra: "hd-online", complexity: 2, qualityBonus: 5, researchCost: 8000, researchWeeks: 4,
    description: "Bunny-hop, rocket-jump — arena-shooter era craft." },
  // -------- Strategy / Sim --------
  { id: "strat_economy",    name: "Economy simulation",   genres: ["strategy","sim"],  base: true,  scopeMin: "small", complexity: 3, qualityBonus: 6, researchCost: 12000, researchWeeks: 5 },
  { id: "strat_diplomacy",  name: "Diplomacy",            genres: ["strategy"],        base: false, complexity: 3, qualityBonus: 6, researchCost: 20000, researchWeeks: 7 },
  // -------- Puzzle / Platformer --------
  { id: "puzzle_levels",    name: "Handcrafted levels",   genres: ["puzzle","platformer"], base: true, scopeMin: "small", complexity: 2, qualityBonus: 5, researchCost: 6000, researchWeeks: 3 },
  { id: "puzzle_editor",    name: "Level editor",         genres: ["puzzle","platformer"], base: false, minEra: "16bit", complexity: 3, qualityBonus: 5, researchCost: 22000, researchWeeks: 8 },
  // -------- Narrative / Horror --------
  { id: "narr_branching",   name: "Branching narrative",  genres: ["narrative","horror"], base: true, scopeMin: "small", complexity: 2, qualityBonus: 6, researchCost: 12000, researchWeeks: 5 },
  { id: "horror_atmosphere",name: "Atmospheric audio",    genres: ["horror"],          base: true,  scopeMin: "small", minEra: "16bit", complexity: 2, qualityBonus: 6, researchCost: 10000, researchWeeks: 4 },
  // -------- Racing / Sports --------
  { id: "racing_handling",  name: "Vehicle handling",     genres: ["racing"],          base: true,  scopeMin: "small", complexity: 3, qualityBonus: 6, researchCost: 14000, researchWeeks: 5 },
  { id: "sports_leagues",   name: "Season / league mode", genres: ["sports"],          base: true,  scopeMin: "small", complexity: 2, qualityBonus: 5, researchCost: 12000, researchWeeks: 4 },
  { id: "sports_licensed",  name: "Licensed teams & players", genres: ["sports"],      base: false, minEra: "hd-online", complexity: 2, qualityBonus: 7, researchCost: 90000, researchWeeks: 6,
    description: "Real leagues sell copies; the license fees eat margin." },
  // -------- Live-service --------
  { id: "ls_seasons",       name: "Seasonal content",     genres: ["live-service"],    base: true,  scopeMin: "medium", minEra: "live-service", complexity: 4, qualityBonus: 7, researchCost: 30000, researchWeeks: 8 },
  { id: "ls_battlepass",    name: "Battle pass",          genres: ["live-service"],    base: false, minEra: "live-service", complexity: 2, qualityBonus: 4, researchCost: 18000, researchWeeks: 5 },
  { id: "ls_gacha",         name: "Gacha monetization",   genres: ["live-service","rpg"], base: false, minEra: "mobile-rise", complexity: 3, qualityBonus: 3, researchCost: 25000, researchWeeks: 6,
    description: "High revenue ceiling, high reputational risk." },
  { id: "ls_esports",       name: "Esports competitive mode", genres: ["shooter","sports","racing","live-service","strategy"], base: false, minEra: "live-service", complexity: 4, qualityBonus: 6, researchCost: 55000, researchWeeks: 10,
    description: "Ranked ladders, spectator tools, anti-cheat." },
  { id: "streaming_tools",  name: "Streamer integration", genres: "any", base: false, minEra: "streaming", complexity: 2, qualityBonus: 4, researchCost: 15000, researchWeeks: 4,
    description: "Overlay APIs, hotkeys, and clip capture." },
];

const SCOPE_RANK: Record<ScopeTier, number> = { small: 1, medium: 2, large: 3, epic: 4 };

export function featureMatchesGenre(def: FeatureDef, genre: Genre): boolean {
  return def.genres === "any" || def.genres.includes(genre);
}

export function featureAvailableInEra(def: FeatureDef, era: TechEra): boolean {
  const idx = ERA_ORDER_INDEX[era];
  if (def.minEra && idx < ERA_ORDER_INDEX[def.minEra]) return false;
  if (def.maxEra && idx > ERA_ORDER_INDEX[def.maxEra]) return false;
  return true;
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
// All consoles/platforms here are FICTIONAL. The Platform type IDs are kept as
// stable internal "slot" names — they map to fictional manufacturer families:
//   pc          -> Personal computers (Pixelworks PC family)
//   nintendo    -> Nakama family handheld/console (Japan)
//   playstation -> Helios Interactive home consoles
//   xbox        -> Vanta Systems home consoles
//   mobile      -> Smartphone platforms (Pocket OS)
//   vr          -> Veil VR headsets
//
// The CURRENT MODEL name + install base evolves by era via industryMilestoneSystem.
export const PLATFORM_CONFIG: Record<Platform, Partial<import("./types").PlatformConfig>> = {
  pc: {
    id: "pc",
    name: "Personal Computer",
    installBase: 30,
    demographics: { hardcore: 0.7, casual: 0.3, indie: 0.95 },
    marketShare: 0.20,
    devCost: 1.0,
    certificationDays: 0,
    marketTrend: 0.05,
  },
  nintendo: {
    id: "nintendo",
    name: "Nakama Console",
    installBase: 40,
    demographics: { hardcore: 0.45, casual: 0.9, indie: 0.55 },
    marketShare: 0.25,
    devCost: 1.2,
    certificationDays: 5,
    marketTrend: 0.0,
  },
  playstation: {
    id: "playstation",
    name: "Helios System",
    installBase: 80,
    demographics: { hardcore: 0.9, casual: 0.55, indie: 0.5 },
    marketShare: 0.28,
    devCost: 1.4,
    certificationDays: 7,
    marketTrend: 0.05,
  },
  xbox: {
    id: "xbox",
    name: "Vanta Console",
    installBase: 60,
    demographics: { hardcore: 0.85, casual: 0.5, indie: 0.65 },
    marketShare: 0.18,
    devCost: 1.3,
    certificationDays: 7,
    marketTrend: 0.05,
  },
  mobile: {
    id: "mobile",
    name: "Pocket Smartphones",
    installBase: 500,
    demographics: { hardcore: 0.25, casual: 0.98, indie: 0.85 },
    marketShare: 0.20,
    devCost: 0.65,
    certificationDays: 3,
    marketTrend: 0.15,
  },
  vr: {
    id: "vr",
    name: "Veil VR Headsets",
    installBase: 18,
    demographics: { hardcore: 0.95, casual: 0.1, indie: 0.4 },
    marketShare: 0.02,
    devCost: 1.9,
    certificationDays: 10,
    marketTrend: 0.20,
  },
};

export function getPlatformConfig(platform: Platform): import("./types").PlatformConfig {
  const base = PLATFORM_CONFIG[platform];
  return base as import("./types").PlatformConfig;
}

// ---------- Platform Holders (fictional manufacturers) ----------
// Each platform slot belongs to a fictional manufacturer. Buying a dev kit
// unlocks the ability to target any of their current or future consoles.
export const PLATFORM_HOLDERS: import("./types").PlatformHolder[] = [
  { id: "pixelworks", name: "Pixelworks", archetype: "open-standard", platforms: ["pc"], relationship: 50, marketShare: 20, devKitCost: 0, devKitOwned: true, color: "#3b82f6" },
  { id: "nakama",     name: "Nakama",     archetype: "mass-market", platforms: ["nintendo"], relationship: 50, marketShare: 25, devKitCost: 18_000, devKitOwned: false, color: "#ef4444" },
  { id: "helios",     name: "Helios Interactive", archetype: "premium-box", platforms: ["playstation"], relationship: 50, marketShare: 28, devKitCost: 24_000, devKitOwned: false, color: "#10b981" },
  { id: "vanta",      name: "Vanta Systems", archetype: "premium-box", platforms: ["xbox"], relationship: 50, marketShare: 18, devKitCost: 22_000, devKitOwned: false, color: "#22c55e" },
  { id: "pocket",     name: "Pocket OS",  archetype: "mobile-ecosystem", platforms: ["mobile"], relationship: 50, marketShare: 20, devKitCost: 4_000, devKitOwned: false, color: "#f59e0b" },
  { id: "veil",       name: "Veil",       archetype: "niche-innovator", platforms: ["vr"], relationship: 50, marketShare: 2, devKitCost: 35_000, devKitOwned: false, color: "#8b5cf6" },
];

export function getPlatformHolder(platform: Platform): import("./types").PlatformHolder | undefined {
  return PLATFORM_HOLDERS.find(h => h.platforms.includes(platform));
}

export function defaultPlatformHolders(): import("./types").PlatformHolder[] {
  return PLATFORM_HOLDERS.map(h => ({ ...h, devKitOwned: h.id === "pixelworks" }));
}

// Platform viability by era — earlier eras are deliberately bare.
export const PLATFORM_ERA_AVAILABILITY: Record<TechEra, Partial<Record<Platform, boolean>>> = {
  "arcade-home":  { pc: true,  nintendo: false, playstation: false, xbox: false, mobile: false, vr: false },
  "8bit-console": { pc: true,  nintendo: true,  playstation: false, xbox: false, mobile: false, vr: false },
  "16bit":        { pc: true,  nintendo: true,  playstation: false, xbox: false, mobile: false, vr: false },
  "early-3d":     { pc: true,  nintendo: true,  playstation: true,  xbox: false, mobile: false, vr: false },
  "hd-online":    { pc: true,  nintendo: true,  playstation: true,  xbox: true,  mobile: true,  vr: false },
  "mobile-rise":  { pc: true,  nintendo: true,  playstation: true,  xbox: true,  mobile: true,  vr: false },
  "live-service": { pc: true,  nintendo: true,  playstation: true,  xbox: true,  mobile: true,  vr: true  },
  "streaming":    { pc: true,  nintendo: true,  playstation: true,  xbox: true,  mobile: true,  vr: true  },
  "ai-tools":     { pc: true,  nintendo: true,  playstation: true,  xbox: true,  mobile: true,  vr: true  },
};

export function platformsAvailableInEra(era: TechEra): Platform[] {
  return (Object.keys(PLATFORM_ERA_AVAILABILITY[era] ?? {}) as Platform[]).filter(
    p => PLATFORM_ERA_AVAILABILITY[era]?.[p]
  );
}

// ---------- Fictional console launch timeline ----------
// Drives "industryMilestoneSystem" — the world keeps shipping new hardware over time.
export interface ConsoleModel {
  id: string;
  platform: Platform;
  manufacturer: string;
  name: string;
  era: TechEra;
  launchYear: number;
  installBaseGain: number; // millions added to global install base over its life
  blurb: string;
}

export const CONSOLE_TIMELINE: ConsoleModel[] = [
  // arcade-home (1982+)
  { id: "px_voxel1", platform: "pc", manufacturer: "Pixelworks", name: "Pixelworks Voxel 1", era: "arcade-home", launchYear: 1982, installBaseGain: 6,  blurb: "A beige microcomputer; cassette tapes and a flicker of color." },
  { id: "mv_apex",   platform: "pc", manufacturer: "Magnavision", name: "Magnavision Apex",   era: "arcade-home", launchYear: 1983, installBaseGain: 4,  blurb: "Family home computer with primitive sprites." },
  // 8bit-console (1985+)
  { id: "nk_fc",     platform: "nintendo", manufacturer: "Nakama",    name: "Nakama FC",            era: "8bit-console", launchYear: 1985, installBaseGain: 30, blurb: "An 8-bit cartridge console that revives the post-crash market." },
  { id: "px_voxel2", platform: "pc",       manufacturer: "Pixelworks", name: "Pixelworks Voxel II", era: "8bit-console", launchYear: 1986, installBaseGain: 5,  blurb: "16-color graphics; floppy disks replace tapes." },
  // 16bit (1990+)
  { id: "nk_super",  platform: "nintendo", manufacturer: "Nakama",    name: "Nakama Super",          era: "16bit", launchYear: 1990, installBaseGain: 40, blurb: "16-bit color and Mode 7 — the golden era of sprites." },
  { id: "px_fusion", platform: "pc",       manufacturer: "Pixelworks", name: "Pixelworks Fusion",    era: "16bit", launchYear: 1992, installBaseGain: 15, blurb: "Sound Blaster, VGA, and a hard drive that holds five games." },
  // early-3d (1996+)
  { id: "hl_orbit1", platform: "playstation", manufacturer: "Helios Interactive", name: "Helios Orbit",  era: "early-3d", launchYear: 1996, installBaseGain: 70, blurb: "CD-ROM. Polygons. Helios Interactive enters the console war." },
  { id: "nk_n64",    platform: "nintendo",    manufacturer: "Nakama",             name: "Nakama Polygon 64", era: "early-3d", launchYear: 1996, installBaseGain: 28, blurb: "Cartridge-based 3D — fewer games, but cleaner textures." },
  // hd-online (2005+)
  { id: "vt_zero",   platform: "xbox",        manufacturer: "Vanta Systems",      name: "Vanta Zero",       era: "hd-online", launchYear: 2005, installBaseGain: 35, blurb: "Vanta Systems debuts an online-first HD console." },
  { id: "hl_orbit3", platform: "playstation", manufacturer: "Helios Interactive", name: "Helios Orbit III", era: "hd-online", launchYear: 2006, installBaseGain: 60, blurb: "Blu-ray, HDMI, and a price tag that ships with controversy." },
  { id: "nk_wave",   platform: "nintendo",    manufacturer: "Nakama",             name: "Nakama Wave",      era: "hd-online", launchYear: 2006, installBaseGain: 50, blurb: "Motion controls bring the living room into play." },
  // mobile-rise (2010+)
  { id: "pk_os1",    platform: "mobile",      manufacturer: "Pocket OS",          name: "Pocket OS",        era: "mobile-rise", launchYear: 2010, installBaseGain: 200, blurb: "A pocket app store turns every commuter into a player." },
  // live-service (2015+)
  { id: "hl_orbit4", platform: "playstation", manufacturer: "Helios Interactive", name: "Helios Orbit IV",  era: "live-service", launchYear: 2014, installBaseGain: 80, blurb: "Generational refresh; always-online by default." },
  { id: "vt_two",    platform: "xbox",        manufacturer: "Vanta Systems",      name: "Vanta Two",        era: "live-service", launchYear: 2014, installBaseGain: 45, blurb: "Vanta doubles down on subscriptions and party chat." },
  { id: "vl_one",    platform: "vr",          manufacturer: "Veil",               name: "Veil One",         era: "live-service", launchYear: 2016, installBaseGain: 6,  blurb: "First mainstream VR headset — tethered, but real." },
  // streaming (2020+)
  { id: "nk_dual",   platform: "nintendo",    manufacturer: "Nakama",             name: "Nakama Dual",      era: "streaming", launchYear: 2017, installBaseGain: 90, blurb: "Hybrid handheld/dock console — wildly popular." },
  { id: "hl_orbit5", platform: "playstation", manufacturer: "Helios Interactive", name: "Helios Orbit V",   era: "streaming", launchYear: 2020, installBaseGain: 50, blurb: "SSD-first architecture and DualSense haptics." },
  { id: "vt_three",  platform: "xbox",        manufacturer: "Vanta Systems",      name: "Vanta Three X",    era: "streaming", launchYear: 2020, installBaseGain: 30, blurb: "Streaming-tier console plus a cloud library." },
  // ai-tools (2024+)
  { id: "hl_orbit5p", platform: "playstation", manufacturer: "Helios Interactive", name: "Helios Orbit V Pro", era: "ai-tools", launchYear: 2024, installBaseGain: 22, blurb: "Mid-generation refresh with upscaling silicon." },
  { id: "nk_dual2",   platform: "nintendo",    manufacturer: "Nakama",             name: "Nakama Dual 2",      era: "ai-tools", launchYear: 2025, installBaseGain: 70, blurb: "The hybrid formula, sharpened: bigger screen, backwards compatible." },
  { id: "pk_os3",     platform: "mobile",      manufacturer: "Pocket OS",          name: "Pocket OS 3",        era: "ai-tools", launchYear: 2026, installBaseGain: 160, blurb: "On-device inference turns phones into content factories." },
  { id: "vt_four",    platform: "xbox",        manufacturer: "Vanta Systems",      name: "Vanta Four",         era: "ai-tools", launchYear: 2028, installBaseGain: 26, blurb: "A console that is mostly a subscription with a box attached." },
  { id: "vl_lens",    platform: "vr",          manufacturer: "Veil",               name: "Veil Lens",          era: "ai-tools", launchYear: 2029, installBaseGain: 18, blurb: "Lightweight mixed-reality glasses; finally comfortable." },
  { id: "vl_air",    platform: "vr",          manufacturer: "Veil",               name: "Veil Air",         era: "streaming", launchYear: 2022, installBaseGain: 12, blurb: "Standalone VR — no PC required." },
];

// ---------- Engine catalog ----------
// Licensable engines are FICTIONAL middleware vendors. Fees and royalties are
// steep enough that licensing is a real strategic commitment.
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
  description?: string;
}

export const ENGINE_CATALOG: EngineTemplate[] = [
  // arcade-home — almost nothing; you write your own
  { id: "asmkit_z80", name: "AsmKit Z80",        capability: 22, stability: 60, tooling: 25,
    genreCompat: { puzzle: 0.10, platformer: 0.05 }, weeklyMaintenance: 40, licenseFee: 4_000, royaltyPct: 0.02, minEra: "arcade-home",
    description: "Bare-metal assembler toolchain. Cheap, brittle, and slow." },
  // 8bit-console
  { id: "spritebox_8", name: "SpriteBox 8",      capability: 38, stability: 70, tooling: 55,
    genreCompat: { platformer: 0.20, action: 0.10, puzzle: 0.10 }, weeklyMaintenance: 150, licenseFee: 28_000, royaltyPct: 0.05, minEra: "8bit-console",
    description: "Sprite-first tile engine popular with 8-bit cartridge studios." },
  // 16bit
  { id: "boxworks_2d", name: "BoxWorks 2D",      capability: 52, stability: 78, tooling: 70,
    genreCompat: { puzzle: 0.15, platformer: 0.22, rpg: 0.08 }, weeklyMaintenance: 320, licenseFee: 90_000, royaltyPct: 0.06, minEra: "16bit",
    description: "Mature 2D pipeline with scripting layer." },
  { id: "modedge_7",   name: "ModeEdge Mk7",     capability: 60, stability: 65, tooling: 60,
    genreCompat: { rpg: 0.12, racing: 0.10 }, weeklyMaintenance: 450, licenseFee: 160_000, royaltyPct: 0.07, minEra: "16bit",
    description: "Late-16-bit graphics middleware. Pricey, but it does Mode 7." },
  // early-3d
  { id: "voxelpro_3d", name: "VoxelPro 3D",      capability: 68, stability: 55, tooling: 60,
    genreCompat: { shooter: 0.18, racing: 0.12, action: 0.08 }, weeklyMaintenance: 900, licenseFee: 280_000, royaltyPct: 0.08, minEra: "early-3d",
    description: "First-wave 3D engine — bleeding edge with bleeding bugs." },
  { id: "atlas_world", name: "Atlas World Engine", capability: 74, stability: 70, tooling: 68,
    genreCompat: { rpg: 0.15, sim: 0.10, strategy: 0.10 }, weeklyMaintenance: 1_400, licenseFee: 520_000, royaltyPct: 0.09, minEra: "early-3d",
    description: "Open-world toolkit pioneered by Atlas Middleware GmbH." },
  // hd-online
  { id: "crystal_hd",  name: "Crystal HD",       capability: 82, stability: 65, tooling: 70,
    genreCompat: { rpg: 0.12, shooter: 0.12, action: 0.10 }, weeklyMaintenance: 2_400, licenseFee: 850_000, royaltyPct: 0.09, minEra: "hd-online",
    description: "HD-ready engine with full online middleware suite." },
  // mobile-rise
  { id: "swift_mobile", name: "SwiftMobile SDK", capability: 55, stability: 85, tooling: 88,
    genreCompat: { puzzle: 0.22, sim: 0.10, "live-service": 0.12 }, weeklyMaintenance: 320, licenseFee: 60_000, royaltyPct: 0.07, minEra: "mobile-rise",
    description: "Cross-store touchscreen SDK with monetization hooks." },
  // live-service
  { id: "vanguard",    name: "Vanguard AAA",     capability: 94, stability: 72, tooling: 80,
    genreCompat: { shooter: 0.18, action: 0.14, "live-service": 0.12, rpg: 0.10 }, weeklyMaintenance: 6_500, licenseFee: 2_400_000, royaltyPct: 0.10, minEra: "live-service",
    description: "Industry-standard AAA engine. Eye-watering royalty." },
  // streaming
  { id: "halo_stream", name: "Halo Streamline",  capability: 88, stability: 80, tooling: 85,
    genreCompat: { "live-service": 0.15, shooter: 0.10, sim: 0.10 }, weeklyMaintenance: 3_800, licenseFee: 1_100_000, royaltyPct: 0.08, minEra: "streaming",
    description: "Cloud-ready engine with first-class streaming pipeline." },
  // ai-tools
  { id: "neural_pipe", name: "Neural Pipeline",  capability: 90, stability: 78, tooling: 96,
    genreCompat: { sim: 0.18, narrative: 0.18, rpg: 0.12 }, weeklyMaintenance: 4_500, licenseFee: 1_600_000, royaltyPct: 0.08, minEra: "ai-tools",
    description: "Generative-asset pipeline. Doubles team output, single point of failure." },
];

export function engineAvailableInEra(tpl: EngineTemplate, era: TechEra): boolean {
  return ERA_ORDER_INDEX[era] >= ERA_ORDER_INDEX[tpl.minEra];
}

export function licensableEnginesForEra(era: TechEra): EngineTemplate[] {
  return ENGINE_CATALOG.filter(t => engineAvailableInEra(t, era));
}

// Proprietary engine build estimate per tier — now genuinely expensive.
export const PROPRIETARY_BUILD_TIERS: { id: string; label: string; cost: number; weeks: number; capability: number; stability: number; tooling: number }[] = [
  { id: "basic",    label: "Basic in-house",     cost: 220_000,  weeks: 24, capability: 48, stability: 50, tooling: 50 },
  { id: "advanced", label: "Advanced in-house",  cost: 950_000,  weeks: 44, capability: 72, stability: 62, tooling: 68 },
  { id: "ambitious",label: "Ambitious in-house", cost: 3_400_000,weeks: 72, capability: 90, stability: 60, tooling: 78 },
];

// The free starter engine is intentionally crude — barely better than hand-rolled
// assembler. Players should feel pressure to license something real or build one.
export function makeStarterEngine(id: string, ownerStudioId: string): Engine {
  return {
    id,
    name: "Garage Toolchain",
    ownerStudioId,
    license: "proprietary",
    capability: 18,
    stability: 38,
    tooling: 28,
    maturity: 35,
    genreCompat: { puzzle: 0.05, platformer: 0.05 },
    weeklyMaintenance: 0,
    licenseFee: 0,
    royaltyPct: 0,
    minEra: "arcade-home",
    status: "ready",
    buildProgress: 1,
    buildCostRemaining: 0,
    buildWeeksRemaining: 0,
    upgrade: null,
    retired: false,
  };
}

// ================================================================================================
// World Lore Timeline
// ------------------------------------------------------------------------------------------------
// Hand-crafted narrative beats fired on their historical year. This is what makes the world feel
// *lived-in* — not just console launches, but crashes, storefronts, cultural moments, and the
// slow march of platform business models. All names are fictional but rhyme with real history.
// Fired once each by industryMilestoneSystem (quarterly check).
// ================================================================================================

export interface WorldLoreEvent {
  id: string;
  year: number;
  era: TechEra;
  kind: "industry" | "market-crash" | "tech-breakthrough";
  title: string;
  body: string;
  effects?: {
    demandShift?: Partial<Record<Genre, number>>; // multiplier applied ONCE
    reputationShift?: number;                     // small player reputation delta
  };
}

export const WORLD_LORE_EVENTS: WorldLoreEvent[] = [
  { id: "lore_82_cart_glut", year: 1982, era: "arcade-home", kind: "industry",
    title: "Cartridge shelves overflow",
    body: "Retailers report a glut of cheap cartridges from unnamed studios. Publishers begin quietly rejecting anything that isn't a licensed IP." },
  { id: "lore_83_crash", year: 1983, era: "arcade-home", kind: "market-crash",
    title: "The Great Console Crash",
    body: "A wave of shovelware collapses retailer confidence. Home-console shelves sit empty for the rest of the year; only computers and arcades pay out.",
    effects: { demandShift: { platformer: 0.7, shooter: 0.7, action: 0.7 } } },
  { id: "lore_84_dev_zine", year: 1984, era: "arcade-home", kind: "industry",
    title: "Hobbyist dev magazine launches",
    body: "'Bit-Wise Monthly' hits newsstands, teaching bedroom coders to publish their own tapes. Piracy soars; so does the talent pool." },
  { id: "lore_85_nk_fc_revival", year: 1985, era: "8bit-console", kind: "industry",
    title: "Nakama's licensing lockdown",
    body: "Nakama's new console ships with a strict third-party licensing seal. Retailers trust the seal; unlicensed studios freeze out.",
    effects: { demandShift: { platformer: 1.15, action: 1.1 } } },
  { id: "lore_87_shareware", year: 1987, era: "8bit-console", kind: "industry",
    title: "The shareware model",
    body: "PC studios pioneer 'try before you buy' — ship the first episode free, charge for the rest by mail order." },
  { id: "lore_89_handheld", year: 1989, era: "8bit-console", kind: "tech-breakthrough",
    title: "Handhelds go mainstream",
    body: "Battery-powered dot-matrix handhelds are the surprise hit of the year. Puzzle games become blockbuster commuting fodder.",
    effects: { demandShift: { puzzle: 1.25 } } },
  { id: "lore_91_console_war", year: 1991, era: "16bit", kind: "industry",
    title: "The 16-bit console war heats up",
    body: "Two rivals trade schoolyard insults in TV ads. Mascot platformers dominate every magazine cover." },
  { id: "lore_93_cd_rom", year: 1993, era: "16bit", kind: "tech-breakthrough",
    title: "CD-ROM changes everything",
    body: "Full-motion video and Redbook audio arrive on optical discs. Studios that can't budget for voice actors start to look dated.",
    effects: { demandShift: { narrative: 1.2, rpg: 1.15 } } },
  { id: "lore_94_esrb", year: 1994, era: "16bit", kind: "industry",
    title: "Content rating board formed",
    body: "After a hearing over a controversial fighting game, the industry self-regulates with age ratings. Retail chains fall in line within months." },
  { id: "lore_96_polygons", year: 1996, era: "early-3d", kind: "tech-breakthrough",
    title: "Polygons over sprites",
    body: "The critical consensus is that 3D is the future. 2D projects get shelved industry-wide, even the good ones.",
    effects: { demandShift: { platformer: 0.85, shooter: 1.2, racing: 1.2 } } },
  { id: "lore_98_mmo", year: 1998, era: "early-3d", kind: "industry",
    title: "First subscription MMO breaks even",
    body: "A niche persistent-world RPG posts real profit off monthly subs. Every publisher greenlights an 'MMO killer' for 2001.",
    effects: { demandShift: { rpg: 1.1, "live-service": 1.15 } } },
  { id: "lore_99_dc_fails", year: 1999, era: "early-3d", kind: "industry",
    title: "Third-place console withdraws",
    body: "A beloved but underselling console is pulled from shelves after two years. Its exclusives become collector cult classics overnight." },
  { id: "lore_02_online_console", year: 2002, era: "early-3d", kind: "tech-breakthrough",
    title: "Console broadband service launches",
    body: "The first paid online service ships with a headset and a hard drive. Shooter clans start migrating off PC LAN parties." },
  { id: "lore_04_steam", year: 2004, era: "early-3d", kind: "industry",
    title: "PC storefront launches quietly",
    body: "A required client for a popular shooter turns into a general-purpose store. Nobody notices for eighteen months; then everyone does.",
    effects: { demandShift: { strategy: 1.1, rpg: 1.05 } } },
  { id: "lore_06_achievements", year: 2006, era: "hd-online", kind: "industry",
    title: "The rise of achievements",
    body: "A single console generation makes 'gamerscore' a status symbol. Every launch checklist now includes achievement plumbing." },
  { id: "lore_07_smartphone", year: 2007, era: "hd-online", kind: "tech-breakthrough",
    title: "Touchscreen smartphone launches",
    body: "The first mass-market touchscreen phone doesn't have a game store — yet. But developers are already prototyping.",
    effects: { demandShift: { puzzle: 1.1 } } },
  { id: "lore_08_appstore", year: 2008, era: "hd-online", kind: "industry",
    title: "A phone gets an app store",
    body: "$0.99 puzzle games become a legitimate business overnight. Investors start ignoring calls from console studios.",
    effects: { demandShift: { puzzle: 1.3, sim: 1.15, narrative: 0.9 } } },
  { id: "lore_09_kickstarter", year: 2009, era: "mobile-rise", kind: "industry",
    title: "Crowdfunding platform launches",
    body: "For the first time, indie devs can raise a budget without a publisher. The pitch trailer becomes a discipline unto itself." },
  { id: "lore_11_twitch", year: 2011, era: "mobile-rise", kind: "industry",
    title: "Live game streaming takes off",
    body: "A general-purpose broadcast platform pivots to games only. Suddenly, marketing budgets follow the top streamers." },
  { id: "lore_12_ftp", year: 2012, era: "mobile-rise", kind: "industry",
    title: "Free-to-play conquers PC",
    body: "A former subscription MMO drops its price to zero and prints money on cosmetics. The industry business model changes for good.",
    effects: { demandShift: { "live-service": 1.3, rpg: 0.95 } } },
  { id: "lore_14_early_access", year: 2014, era: "live-service", kind: "industry",
    title: "Early Access becomes the norm",
    body: "Selling unfinished games to funded playtesters is now a standard PC business model. Some ship; some never do." },
  { id: "lore_15_lootbox_backlash", year: 2015, era: "live-service", kind: "industry",
    title: "The loot-box backlash begins",
    body: "Two AAA launches ship with aggressive monetization and eat months of bad press. Regulators in three countries open inquiries.",
    effects: { demandShift: { "live-service": 0.9 } } },
  { id: "lore_16_vr_hype", year: 2016, era: "live-service", kind: "tech-breakthrough",
    title: "VR ships to consumers",
    body: "Three headsets arrive within eight months of each other. Sales are modest; the tech-press coverage is enormous." },
  { id: "lore_17_battle_royale", year: 2017, era: "live-service", kind: "industry",
    title: "Battle royale explodes",
    body: "A hundred-player last-standing shooter racks up thirty million players in months. Every publisher greenlights a knock-off.",
    effects: { demandShift: { shooter: 1.3, "live-service": 1.2 } } },
  { id: "lore_20_pandemic", year: 2020, era: "streaming", kind: "industry",
    title: "The lockdown gaming boom",
    body: "A global stay-at-home order sends unit sales sharply upward across every genre — but delays every project by six months.",
    effects: { demandShift: { sim: 1.2, "live-service": 1.15, narrative: 1.1 } } },
  { id: "lore_21_unions", year: 2021, era: "streaming", kind: "industry",
    title: "First AAA studio unionizes",
    body: "A QA team at a major publisher successfully forms a union. Others follow within twelve months. Salary bands rise across the industry." },
  { id: "lore_22_gpt", year: 2022, era: "streaming", kind: "tech-breakthrough",
    title: "Generative AI goes mainstream",
    body: "A conversational AI product hits 100 million users in two months. Art directors panic; concept artists panic more." },
  { id: "lore_23_layoffs", year: 2023, era: "ai-tools", kind: "industry",
    title: "The great industry contraction",
    body: "Ten thousand game-industry jobs vanish in a single quarter. Boutique studios spring up in the vacuum.",
    effects: { reputationShift: -1 } },
  { id: "lore_25_ai_tools", year: 2025, era: "ai-tools", kind: "tech-breakthrough",
    title: "AI-assisted pipelines are standard",
    body: "Publishers now assume every studio uses generative tooling. Small teams ship at scopes previously reserved for AAA.",
    effects: { demandShift: { sim: 1.15, narrative: 1.1 } } },
  { id: "lore_26_marketplace_split", year: 2026, era: "ai-tools", kind: "industry",
    title: "Storefronts cut their revenue share",
    body: "Under regulatory pressure, two major stores drop platform fees for small studios. Margins improve; discovery does not.",
    effects: { demandShift: { sim: 1.05, narrative: 1.05 } } },
  { id: "lore_29_engine_wars", year: 2029, era: "ai-tools", kind: "tech-breakthrough",
    title: "Engine licensing shake-up",
    body: "A dominant middleware vendor changes its royalty terms overnight. Half the industry starts evaluating alternatives." },
  { id: "lore_31_handheld_return", year: 2031, era: "ai-tools", kind: "industry",
    title: "The handheld renaissance",
    body: "Portable hardware outsells living-room boxes for the first time. Scope discipline becomes a competitive advantage.",
    effects: { demandShift: { puzzle: 1.15, rpg: 1.1 } } },
  { id: "lore_27_regulation", year: 2027, era: "ai-tools", kind: "industry",
    title: "AI content disclosure laws pass",
    body: "Two major markets require storefront labels for AI-generated assets. Some studios market it as a feature; others hide it." },

  // ---- second pass: filling the quiet years so no season of the archive reads empty ----
  { id: "lore_86_licensing_war", year: 1986, era: "8bit-console", kind: "industry",
    title: "The cartridge supply squeeze",
    body: "Chip shortages mean the console holder allocates cartridge runs personally. Studios that miss their allocation miss Christmas entirely." },
  { id: "lore_88_disk_mag", year: 1988, era: "8bit-console", kind: "industry",
    title: "Disk magazines go professional",
    body: "Monthly floppies bundle demos, cheats and gossip. A single scathing review on a disk mag can end a small studio's pre-orders." },
  { id: "lore_90_16bit_dawn", year: 1990, era: "16bit", kind: "tech-breakthrough",
    title: "Sixteen bits reach the living room",
    body: "Parallax scrolling and FM audio make last year's hits look like toys. Teams double in size to fill the new cartridges.",
    effects: { demandShift: { platformer: 1.2, action: 1.1 } } },
  { id: "lore_92_fighting_boom", year: 1992, era: "16bit", kind: "industry",
    title: "Arcade fighters swallow the coin-op floor",
    body: "One-on-one fighters take over arcades and every 16-bit port sells out. Frame data becomes a topic of playground argument.",
    effects: { demandShift: { action: 1.25, sports: 1.1 } } },
  { id: "lore_95_pc_boxes", year: 1995, era: "16bit", kind: "industry",
    title: "Big-box PC retail peaks",
    body: "Cardboard boxes the size of encyclopedias line electronics stores. Shelf space is bought, not earned; marketing budgets balloon." },
  { id: "lore_97_analog_pad", year: 1997, era: "early-3d", kind: "tech-breakthrough",
    title: "Analog control becomes standard",
    body: "Thumbsticks and rumble ship as default. Games designed around the d-pad suddenly feel a generation old.",
    effects: { demandShift: { action: 1.1, racing: 1.15 } } },
  { id: "lore_00_dotcom", year: 2000, era: "early-3d", kind: "market-crash",
    title: "The dot-com bust hits games",
    body: "Web-funded game portals evaporate overnight, taking a dozen studios' outsourcing contracts with them.",
    effects: { demandShift: { puzzle: 0.85, sim: 0.9 }, reputationShift: -1 } },
  { id: "lore_01_licensed_glut", year: 2001, era: "early-3d", kind: "industry",
    title: "Movie tie-ins flood the calendar",
    body: "Publishers discover that a film licence sells a mediocre game. Review averages across the industry drop four points in a year." },
  { id: "lore_03_middleware", year: 2003, era: "early-3d", kind: "tech-breakthrough",
    title: "Licensed engines go mainstream",
    body: "Buying an engine stops being an admission of weakness. Tech-lead job ads start asking for integration, not invention." },
  { id: "lore_05_hd_transition", year: 2005, era: "hd-online", kind: "tech-breakthrough",
    title: "The costly jump to HD",
    body: "High definition triples art budgets. Mid-size studios either scale up on borrowed money or quietly go work-for-hire.",
    effects: { demandShift: { shooter: 1.15, narrative: 1.05 } } },
  { id: "lore_10_motion", year: 2010, era: "mobile-rise", kind: "tech-breakthrough",
    title: "Motion control mania",
    body: "Camera and wand peripherals sell in the tens of millions. Every publisher ships a party title; almost all of them are bad.",
    effects: { demandShift: { sports: 1.25, sim: 1.1 } } },
  { id: "lore_13_indie_wave", year: 2013, era: "mobile-rise", kind: "industry",
    title: "The indie documentary effect",
    body: "A film about three indie developers makes a generation want to quit their jobs. Storefront submissions triple within a year.",
    effects: { demandShift: { narrative: 1.15, puzzle: 1.1 } } },
  { id: "lore_16_remaster", year: 2016, era: "live-service", kind: "industry",
    title: "Remaster season",
    body: "Publishers rediscover their back catalogues. A decade-old classic in higher resolution outsells three new IPs on the same slate." },
  { id: "lore_18_lootbox_law", year: 2018, era: "live-service", kind: "industry",
    title: "Regulators come for loot boxes",
    body: "Two countries classify randomised paid rewards as gambling. Live-service roadmaps are rewritten in a fortnight.",
    effects: { demandShift: { "live-service": 0.85 } } },
  { id: "lore_19_subscriptions", year: 2019, era: "streaming", kind: "industry",
    title: "Subscription catalogues arrive",
    body: "Flat-fee libraries pay studios up front for day-one inclusion. Guaranteed money, invisible sales figures.",
    effects: { demandShift: { narrative: 1.1, sim: 1.05 } } },
  { id: "lore_24_ai_backlash", year: 2024, era: "ai-tools", kind: "industry",
    title: "Players revolt against synthetic voices",
    body: "A high-profile RPG is review-bombed for AI-generated performances. Two studios publicly pledge human-only voice work.",
    effects: { reputationShift: -1 } },
  { id: "lore_28_preservation", year: 2028, era: "ai-tools", kind: "industry",
    title: "The preservation reckoning",
    body: "A storefront shutdown deletes nine hundred games. A legal duty to keep purchased titles playable is drafted within months." },
  { id: "lore_30_neural_npc", year: 2030, era: "ai-tools", kind: "tech-breakthrough",
    title: "Simulated companions ship at scale",
    body: "The first commercially successful game built around unscripted, reactive characters redefines what a sim can be.",
    effects: { demandShift: { sim: 1.25, rpg: 1.15, narrative: 1.1 } } },
];

// ================================================================================================
// Canonical landmark games.
// ------------------------------------------------------------------------------------------------
// The archive's yearly winners are otherwise procedural. These are the ones the fictional industry
// actually remembers: the games that get name-dropped in interviews decades later. Where a year has
// a canonical entry it takes the Game of the Year (or best-seller) slot instead of a generated one.
// ================================================================================================

export interface CanonicalGameDef {
  year: number;
  slot: "goty" | "commercial";
  title: string;
  studioName: string;
  handcraftedId?: string;
  genre: Genre;
  score: number;
  units: number;
  note: string;
}

export const CANONICAL_GAMES: CanonicalGameDef[] = [
  { year: 1982, slot: "commercial", title: "Coin Runner", studioName: "Quartz Forge", handcraftedId: "hc_quartz", genre: "action", score: 74, units: 410_000,
    note: "The arcade conversion that convinced parents a home machine was worth it." },
  { year: 1983, slot: "goty", title: "Tape Loader Blues", studioName: "Bonefire Games", handcraftedId: "hc_bonefire", genre: "platformer", score: 79, units: 96_000,
    note: "Written by two brothers in a spare room during the crash; the only good news of 1983." },
  { year: 1985, slot: "goty", title: "Salt Circle", studioName: "Salt Circle Games", handcraftedId: "hc_saltcircle", genre: "puzzle", score: 86, units: 140_000,
    note: "The studio named itself after the game. Still taught in design courses." },
  { year: 1988, slot: "goty", title: "Lantern of the Nine Roads", studioName: "Lantern East", handcraftedId: "hc_lantern_east", genre: "rpg", score: 90, units: 1_900_000,
    note: "Forty hours on one cartridge. The battery save alone was front-page news." },
  { year: 1989, slot: "commercial", title: "Pocket Cascade", studioName: "Open Sky Arcade", genre: "puzzle", score: 83, units: 8_400_000,
    note: "Bundled with the handheld; outsold every console game of the decade." },
  { year: 1991, slot: "goty", title: "Ironwake", studioName: "Pale Anvil", handcraftedId: "hc_pale_anvil", genre: "action", score: 88, units: 1_100_000,
    note: "Brutally hard, gorgeously animated, and finished by almost nobody." },
  { year: 1993, slot: "goty", title: "Bristlecone: Winter Campaign", studioName: "Bristlecone Works", handcraftedId: "hc_bristlecone", genre: "strategy", score: 89, units: 780_000,
    note: "The turn structure it invented is still copied thirty years later." },
  { year: 1994, slot: "commercial", title: "Crimson Circuit", studioName: "Quartz Forge", handcraftedId: "hc_quartz", genre: "action", score: 76, units: 3_200_000,
    note: "The fighting game that got the industry its age-ratings hearing." },
  { year: 1997, slot: "goty", title: "Hollow Atlas", studioName: "Hollow Atlas", handcraftedId: "hc_hollow_atlas", genre: "narrative", score: 94, units: 2_400_000,
    note: "A studio's debut, its name, and the decade's most quoted ending." },
  { year: 1999, slot: "commercial", title: "Mossback Arena", studioName: "Mossback Studio", handcraftedId: "hc_mossback", genre: "shooter", score: 84, units: 5_600_000,
    note: "Shipped its own level editor. Half the next generation of designers learned on it." },
  { year: 2001, slot: "goty", title: "The Gilded Province", studioName: "Lantern East", handcraftedId: "hc_lantern_east", genre: "rpg", score: 92, units: 4_100_000,
    note: "Six years in development, two cancelled restarts, one masterpiece." },
  { year: 2004, slot: "commercial", title: "Driftwood Township", studioName: "Driftwood Logic", handcraftedId: "hc_driftwood", genre: "sim", score: 81, units: 6_900_000,
    note: "A small-town management sim that quietly became a household word." },
  { year: 2007, slot: "goty", title: "Ash Cathedral", studioName: "Neon Pulpit", handcraftedId: "hc_neonpulpit", genre: "horror", score: 93, units: 1_800_000,
    note: "Neon Pulpit's first release. Critics argued about the final act for a decade." },
  { year: 2009, slot: "commercial", title: "Tin Kettle: Frontline", studioName: "Tin Kettle Interactive", handcraftedId: "hc_tinkettle", genre: "shooter", score: 85, units: 14_500_000,
    note: "The holiday shooter that turned an annual release into an institution." },
  { year: 2012, slot: "commercial", title: "Sky Orchard", studioName: "Open Sky Arcade", handcraftedId: "hc_opensky", genre: "puzzle", score: 71, units: 42_000_000,
    note: "Free, endless, and everywhere. Its revenue funded three console studios' rescues." },
  { year: 2014, slot: "goty", title: "The Wax Cylinder", studioName: "Wax Cylinder Studio", handcraftedId: "hc_waxcylinder", genre: "narrative", score: 91, units: 620_000,
    note: "Two designers and a composer. Swept every award show that year." },
  { year: 2017, slot: "commercial", title: "Riverbend: Open Season", studioName: "Riverbend Interactive", handcraftedId: "hc_riverbend", genre: "live-service", score: 79, units: 31_000_000,
    note: "Still running. Still profitable. Still, somehow, the same game." },
  { year: 2019, slot: "goty", title: "Northstar Vigil", studioName: "Meridian Northstar", handcraftedId: "hc_meridian_ns", genre: "rpg", score: 92, units: 3_300_000,
    note: "The ex-AAA team's proof that one specific thing, done well, beats a roadmap." },
  { year: 2022, slot: "goty", title: "Second Hollow", studioName: "Hollow Atlas", handcraftedId: "hc_hollow_atlas", genre: "narrative", score: 95, units: 4_700_000,
    note: "A sequel twenty-five years later that most people thought would never come." },
  { year: 2025, slot: "goty", title: "Prompt & Co: Small Hours", studioName: "Prompt & Co.", handcraftedId: "hc_prompt_and_co", genre: "sim", score: 87, units: 1_400_000,
    note: "Six people, generative tooling, and the first AI-pipeline game nobody could dismiss." },
];

// ================================================================================================
// Canonical studio closures — the industry's remembered ghosts, with the story of how they died.
// ================================================================================================

export interface CanonicalClosureDef {
  name: string;
  foundedYear: number;
  closedYear: number;
  note: string;
}

export const CANONICAL_CLOSURES: CanonicalClosureDef[] = [
  { name: "Cathode Amusements", foundedYear: 1979, closedYear: 1984,
    note: "Pressed two million cartridges for a licensed tie-in in 1983. Most were still in a warehouse when the bank called." },
  { name: "Vector Coin-Op", foundedYear: 1980, closedYear: 1987,
    note: "Refused to leave the arcade floor. The arcade floor left them." },
  { name: "Sprite Kitchen", foundedYear: 1986, closedYear: 1993,
    note: "Missed a cartridge allocation two Christmases running and never recovered the shelf space." },
  { name: "Halcyon Bit Foundry", foundedYear: 1989, closedYear: 1997,
    note: "Bet the studio on a full-motion-video epic. Shipped it three years after FMV stopped being impressive." },
  { name: "Redglass Interactive", foundedYear: 1994, closedYear: 2002,
    note: "Six movie tie-ins in four years. The seventh licence was cancelled with the film." },
  { name: "Kestrel Online", foundedYear: 1999, closedYear: 2006,
    note: "Built an MMO for two million subscribers and found forty thousand." },
  { name: "Pennyworth Mobile", foundedYear: 2008, closedYear: 2015,
    note: "Ninety clones of other people's hits. Storefront ranking changes ended all ninety in one update." },
  { name: "Aperture Fields", foundedYear: 2013, closedYear: 2021,
    note: "Three VR launches, three headset generations, never the same install base twice." },
  { name: "Longwater Games", foundedYear: 2016, closedYear: 2024,
    note: "Profitable, beloved, and closed anyway when the parent publisher restructured." },
];



// ================================================================================================
// Handcrafted studios — canonical rivals with founding years, archetypes, and quality ceilings.
// ------------------------------------------------------------------------------------------------
// These spawn at their `foundedYear` (or at game start if the year has already passed).
// `qualityCeiling` is the ABSOLUTE max review score this studio can ever ship — no rival is
// ever allowed a truly great game. The BEST-in-world handcrafted AAA still tops out at 82.
// ================================================================================================

export interface HandcraftedStudioDef {
  id: string;
  name: string;
  foundedYear: number;
  archetype: import("./types").AIStudioArchetype;
  tier: import("./types").StudioTier;
  reputation: number;      // starting rep
  staffCount: number;
  cash: number;
  prefersGenre: Genre;
  qualityCeiling: number;  // hard review cap, 40..82
  blurb: string;
}

export const HANDCRAFTED_STUDIOS: HandcraftedStudioDef[] = [
  // arcade-home era veterans
  { id: "hc_quartz",       name: "Quartz Forge",          foundedYear: 1979, archetype: "arcade-veteran",  tier: "indie", reputation: 42, staffCount: 6, cash: 180_000, prefersGenre: "action",     qualityCeiling: 72, blurb: "Founded in a Brighton arcade — still ships tight, mean little games." },
  { id: "hc_bonefire",     name: "Bonefire Games",        foundedYear: 1981, archetype: "bedroom-coder",   tier: "indie", reputation: 22, staffCount: 3, cash: 40_000,  prefersGenre: "platformer", qualityCeiling: 65, blurb: "Two brothers, one Sinclair, endless ambition." },
  { id: "hc_saltcircle",   name: "Salt Circle Games",     foundedYear: 1983, archetype: "boutique-indie",  tier: "indie", reputation: 30, staffCount: 4, cash: 80_000,  prefersGenre: "puzzle",     qualityCeiling: 70, blurb: "Cult puzzle designers — critics love them; retailers don't." },
  // 8bit-console
  { id: "hc_lantern_east", name: "Lantern East",          foundedYear: 1986, archetype: "cartridge-house", tier: "aa",    reputation: 48, staffCount: 14, cash: 600_000, prefersGenre: "rpg",        qualityCeiling: 78, blurb: "Kyoto-based cartridge shop, quietly building the era's best JRPGs." },
  { id: "hc_pale_anvil",   name: "Pale Anvil",            foundedYear: 1987, archetype: "cartridge-house", tier: "indie", reputation: 32, staffCount: 8, cash: 220_000, prefersGenre: "action",     qualityCeiling: 72, blurb: "Sword-and-sorcery action platformers with punishing difficulty." },
  // 16bit
  { id: "hc_bristlecone",  name: "Bristlecone Works",     foundedYear: 1991, archetype: "aa-workhorse",    tier: "aa",    reputation: 55, staffCount: 22, cash: 1_400_000, prefersGenre: "strategy",  qualityCeiling: 80, blurb: "German strategy studio. Nothing they make is bad; nothing is thrilling." },
  { id: "hc_driftwood",    name: "Driftwood Logic",       foundedYear: 1992, archetype: "boutique-indie",  tier: "indie", reputation: 35, staffCount: 6, cash: 150_000, prefersGenre: "sim",        qualityCeiling: 74, blurb: "One long-suffering designer, one accountant, thirty years of oddball sims." },
  // early-3d
  { id: "hc_hollow_atlas", name: "Hollow Atlas",          foundedYear: 1997, archetype: "cd-pioneer",      tier: "aa",    reputation: 60, staffCount: 34, cash: 3_200_000, prefersGenre: "narrative", qualityCeiling: 82, blurb: "Prestige narrative studio. Their best games are quoted by journalists for decades." },
  { id: "hc_mossback",     name: "Mossback Studio",       foundedYear: 1998, archetype: "middleware-shop", tier: "aa",    reputation: 50, staffCount: 40, cash: 2_100_000, prefersGenre: "shooter",   qualityCeiling: 78, blurb: "Their engine ships more games than they do." },
  // hd-online
  { id: "hc_tinkettle",    name: "Tin Kettle Interactive",foundedYear: 2005, archetype: "aaa-blockbuster", tier: "aaa",   reputation: 70, staffCount: 180, cash: 18_000_000, prefersGenre: "shooter", qualityCeiling: 82, blurb: "AAA workhorse. Reliable holiday-quarter releases; never innovates." },
  { id: "hc_neonpulpit",   name: "Neon Pulpit",           foundedYear: 2007, archetype: "prestige-narrative", tier: "aa", reputation: 58, staffCount: 26, cash: 2_600_000, prefersGenre: "horror",     qualityCeiling: 80, blurb: "Genre-bending horror auteurs. Divisive but always talked about." },
  // mobile-rise
  { id: "hc_opensky",      name: "Open Sky Arcade",       foundedYear: 2010, archetype: "mobile-mill",     tier: "aa",    reputation: 40, staffCount: 55, cash: 4_800_000, prefersGenre: "puzzle",    qualityCeiling: 72, blurb: "Match-3 factory. Their revenue would embarrass most console studios." },
  { id: "hc_waxcylinder",  name: "Wax Cylinder Studio",   foundedYear: 2012, archetype: "boutique-indie",  tier: "indie", reputation: 44, staffCount: 5, cash: 220_000, prefersGenre: "narrative",  qualityCeiling: 78, blurb: "Two designers, one composer, and a Patreon." },
  // live-service
  { id: "hc_riverbend",    name: "Riverbend Interactive", foundedYear: 2016, archetype: "live-service-op", tier: "aaa",   reputation: 62, staffCount: 220, cash: 22_000_000, prefersGenre: "live-service", qualityCeiling: 78, blurb: "Runs one perpetual shooter. It is the whole business." },
  { id: "hc_ironfern",     name: "Iron Fern",             foundedYear: 2018, archetype: "vr-experimenter", tier: "indie", reputation: 38, staffCount: 12, cash: 900_000, prefersGenre: "action",     qualityCeiling: 74, blurb: "Every project is 'the VR game that proves VR'. They keep almost being right." },
  // streaming / ai-tools
  { id: "hc_meridian_ns",  name: "Meridian Northstar",    foundedYear: 2020, archetype: "aa-workhorse",    tier: "aa",    reputation: 52, staffCount: 60, cash: 5_500_000, prefersGenre: "rpg",       qualityCeiling: 80, blurb: "Ex-AAA leads who wanted to make one specific thing, well." },
  { id: "hc_prompt_and_co",name: "Prompt & Co.",          foundedYear: 2024, archetype: "ai-native",       tier: "indie", reputation: 30, staffCount: 4, cash: 350_000, prefersGenre: "sim",        qualityCeiling: 68, blurb: "Six-person studio shipping at the scope of thirty. The seams show." },
];

// ================================================================================================
// Era-flavored procedural studio name parts.
// Purpose: fresh procedural studios sound like their era (garage-era, mobile-era, ai-era).
// ================================================================================================

const ERA_STUDIO_PARTS: Record<TechEra, { prefix: string[]; suffix: string[] }> = {
  "arcade-home":   { prefix: ["Bit","Byte","Cathode","Pixel","Beam","Neon","Static","Coin","Ram","Vector"],
                     suffix: ["Arcade","Systems","Software","Amusements","Tapes","Bytes","Circuit","Micro","Coin-Op","Works"] },
  "8bit-console":  { prefix: ["Sprite","Chip","Cartridge","Iron","Sunset","Verdant","Copper","Salt","Lantern","Fable"],
                     suffix: ["Interactive","House","Cartridge Co","Games","Studio","Foundry","Works","Collective","Softworks","Amusements"] },
  "16bit":         { prefix: ["Crimson","Cobalt","Northern","Emerald","Twilight","Falcon","Prism","Onyx","Autumn","Hollow"],
                     suffix: ["Interactive","Softworks","Studios","Games","Foundry","Entertainment","Digital","Media","Team","Labs"] },
  "early-3d":      { prefix: ["Polygon","Vector","Quantum","Fusion","Chrome","Vertex","Nebula","Crystal","Titan","Fractal"],
                     suffix: ["Interactive","Digital","Entertainment","Studios","Games","3D","Labs","Media","Softworks","Productions"] },
  "hd-online":     { prefix: ["Skyline","Anchor","Vanguard","Horizon","Bright","Steel","Uplink","Broadband","Signal","Beacon"],
                     suffix: ["Games","Entertainment","Interactive","Digital","Studios","Media","Labs","Productions","Group","Network"] },
  "mobile-rise":   { prefix: ["Pocket","Tap","Swipe","Little","Free","Sunny","Casual","Bright","Coffee","Commuter"],
                     suffix: ["Mobile","Apps","Games","Studio","Labs","Free","Digital","Games Co","Interactive","Play"] },
  "live-service":  { prefix: ["Perpetual","Uplink","Signal","Season","Ranked","Meta","Twitch","Cloud","Endless","Loop"],
                     suffix: ["Games","Live","Interactive","Online","Studio","Network","Labs","Digital","Entertainment","Ops"] },
  "streaming":     { prefix: ["Cloud","Halo","Bloom","Stream","Nova","Astra","Vivid","Cascade","Kilobase","Aurora"],
                     suffix: ["Interactive","Games","Studios","Digital","Labs","Media","Works","Ventures","Productions","Play"] },
  "ai-tools":      { prefix: ["Prompt","Latent","Neural","Vector","Token","Cortex","Synth","Loom","Whisper","Trace"],
                     suffix: ["Labs","AI","Games","Studio","Works","Interactive","Systems","Group","Collective","Ventures"] },
};

export function generateEraStudioName(rng: import("./rng").RngCtx, era: TechEra): string {
  const parts = ERA_STUDIO_PARTS[era] ?? ERA_STUDIO_PARTS["16bit"];
  return `${rng.pick(parts.prefix)} ${rng.pick(parts.suffix)}`;
}

// Quality bands by archetype — spread is intentionally WIDE so competitors ship a real range,
// from genuine shovelware to genre-defining hits. There is NO world ceiling: a rival on a great
// run can out-review the player. Floor = plausible bad-day review; Ceiling = plausible best-day.
export const ARCHETYPE_QUALITY_CEILING: Record<import("./types").AIStudioArchetype, [number, number]> = {
  "bedroom-coder":     [52, 78],
  "arcade-veteran":    [62, 84],
  "cartridge-house":   [68, 88],
  "cd-pioneer":        [72, 90],
  "boutique-indie":    [64, 92],
  "middleware-shop":   [62, 82],
  "aa-workhorse":      [70, 88],
  "aaa-blockbuster":   [76, 95],
  "mobile-mill":       [52, 76],
  "live-service-op":   [62, 86],
  "prestige-narrative":[80, 97],
  "vr-experimenter":   [58, 84],
  "ai-native":         [54, 78],
};


// Bad-day floor by archetype. Studios with low floors ship genuine duds sometimes.
export const ARCHETYPE_QUALITY_FLOOR: Record<import("./types").AIStudioArchetype, [number, number]> = {
  "bedroom-coder":     [15, 30],
  "arcade-veteran":    [28, 42],
  "cartridge-house":   [34, 48],
  "cd-pioneer":        [42, 56],
  "boutique-indie":    [30, 48],
  "middleware-shop":   [32, 48],
  "aa-workhorse":      [42, 56],
  "aaa-blockbuster":   [48, 62],
  "mobile-mill":       [12, 28],   // shovelware factories: real duds
  "live-service-op":   [26, 44],
  "prestige-narrative":[52, 66],   // rarely bad, but divisive
  "vr-experimenter":   [22, 40],
  "ai-native":         [14, 32],   // slop pipeline: floor is very low
};

// Consistency 0..1 — how tightly this studio's reviews cluster around their skill level.
// High = predictable prestige; low = every game is a gamble.
export const ARCHETYPE_CONSISTENCY: Record<import("./types").AIStudioArchetype, number> = {
  "bedroom-coder":     0.25,
  "arcade-veteran":    0.55,
  "cartridge-house":   0.60,
  "cd-pioneer":        0.65,
  "boutique-indie":    0.45,
  "middleware-shop":   0.70,
  "aa-workhorse":      0.75,
  "aaa-blockbuster":   0.70,
  "mobile-mill":       0.35,
  "live-service-op":   0.55,
  "prestige-narrative":0.72,
  "vr-experimenter":   0.35,
  "ai-native":         0.25,
};

export const ARCHETYPE_PREFERRED_GENRES: Record<import("./types").AIStudioArchetype, Genre[]> = {
  "bedroom-coder":     ["platformer","puzzle","action"],
  "arcade-veteran":    ["action","shooter","racing"],
  "cartridge-house":   ["rpg","platformer","action"],
  "cd-pioneer":        ["narrative","rpg","horror"],
  "boutique-indie":    ["puzzle","narrative","sim","platformer"],
  "middleware-shop":   ["shooter","sim","strategy"],
  "aa-workhorse":      ["rpg","strategy","sim","action"],
  "aaa-blockbuster":   ["shooter","action","sports","racing"],
  "mobile-mill":       ["puzzle","sim","live-service"],
  "live-service-op":   ["live-service","shooter","sports"],
  "prestige-narrative":["narrative","horror","rpg"],
  "vr-experimenter":   ["action","horror","sim"],
  "ai-native":         ["sim","narrative","strategy"],
};

// Era → plausible archetypes for procedural studio births.
export const ERA_PROC_ARCHETYPES: Record<TechEra, import("./types").AIStudioArchetype[]> = {
  "arcade-home":   ["bedroom-coder","arcade-veteran"],
  "8bit-console":  ["bedroom-coder","cartridge-house","boutique-indie"],
  "16bit":         ["cartridge-house","boutique-indie","aa-workhorse"],
  "early-3d":      ["cd-pioneer","boutique-indie","aa-workhorse","middleware-shop"],
  "hd-online":     ["aa-workhorse","aaa-blockbuster","boutique-indie","prestige-narrative"],
  "mobile-rise":   ["mobile-mill","boutique-indie","aa-workhorse","prestige-narrative"],
  "live-service":  ["live-service-op","mobile-mill","aaa-blockbuster","vr-experimenter","boutique-indie"],
  "streaming":     ["live-service-op","aaa-blockbuster","prestige-narrative","vr-experimenter","boutique-indie"],
  "ai-tools":      ["ai-native","boutique-indie","prestige-narrative","live-service-op"],
};

export function makeProceduralAIStudio(rng: import("./rng").RngCtx, week: number, era: TechEra): import("./types").AIStudio {
  const archetypes = ERA_PROC_ARCHETYPES[era] ?? ERA_PROC_ARCHETYPES["16bit"];
  const archetype = rng.pick(archetypes);
  const [ceilLo, ceilHi] = ARCHETYPE_QUALITY_CEILING[archetype];
  const [floorLo, floorHi] = ARCHETYPE_QUALITY_FLOOR[archetype];
  const consistency = clamp(ARCHETYPE_CONSISTENCY[archetype] + rng.gauss(0, 0.08), 0.15, 0.9);
  const genres = ARCHETYPE_PREFERRED_GENRES[archetype];
  const tier: import("./types").StudioTier =
    archetype === "aaa-blockbuster" ? (rng.chance(0.7) ? "aaa" : "aa") :
    archetype === "aa-workhorse" || archetype === "live-service-op" || archetype === "mobile-mill" ? "aa" :
    "indie";
  const rep = rng.int(tier === "aaa" ? 45 : tier === "aa" ? 30 : 12, tier === "aaa" ? 68 : tier === "aa" ? 55 : 40);
  return {
    id: uid("ai"),
    name: generateEraStudioName(rng, era),
    tier,
    reputation: rep,
    cash: rng.int(tier === "aaa" ? 3_000_000 : tier === "aa" ? 600_000 : 40_000,
                  tier === "aaa" ? 20_000_000 : tier === "aa" ? 4_000_000 : 300_000),
    staffCount: rng.int(tier === "aaa" ? 60 : tier === "aa" ? 15 : 2,
                        tier === "aaa" ? 220 : tier === "aa" ? 55 : 10),
    activeProjectId: null,
    prefersGenre: rng.pick(genres),
    alive: true,
    foundedWeek: week,
    archetype,
    qualityCeiling: rng.int(ceilLo, ceilHi),
    qualityFloor: rng.int(floorLo, floorHi),
    consistency,
  } as import("./types").AIStudio;
}

export function handcraftedToAIStudio(def: HandcraftedStudioDef, week: number): import("./types").AIStudio {
  const [floorLo, floorHi] = ARCHETYPE_QUALITY_FLOOR[def.archetype];
  // Handcrafted studios: floor sits mid-band, consistency is a touch higher (they're "known quantities").
  const floor = Math.round((floorLo + floorHi) / 2);
  const consistency = clamp(ARCHETYPE_CONSISTENCY[def.archetype] + 0.05, 0.2, 0.9);
  return {
    id: uid("ai"),
    name: def.name,
    tier: def.tier,
    reputation: def.reputation,
    cash: def.cash,
    staffCount: def.staffCount,
    activeProjectId: null,
    prefersGenre: def.prefersGenre,
    alive: true,
    foundedWeek: week,
    archetype: def.archetype,
    qualityCeiling: def.qualityCeiling,
    qualityFloor: floor,
    consistency,
    handcraftedId: def.id,
  };
}

// ============================================================================
// Release planning catalog — pre-release, launch and post-launch options.
// Everything here is era-gated: you can't buy a streamer campaign in 1984, and
// nobody is pressing demo discs in 2024.
// ============================================================================
import type { ReleasePlan, TechEra as _TechEra } from "./types";

export interface ReleaseChannelDef {
  id: string;
  name: string;
  blurb: string;
  cost: number;        // one-off spend booked as marketing
  reach: number;       // multiplier applied to marketing effectiveness
  hype: number;        // flat pre-launch hype points
  minEra: _TechEra;
  maxEra?: _TechEra;
}

export const RELEASE_CHANNELS: ReleaseChannelDef[] = [
  { id: "print-ads",      name: "Print ads",            blurb: "Full-page spreads in the hobby press.",       cost: 12000,  reach: 0.10, hype: 6,  minEra: "arcade-home", maxEra: "early-3d" },
  { id: "mag-cover",      name: "Magazine cover story", blurb: "Exclusive cover feature and preview build.",  cost: 30000,  reach: 0.18, hype: 12, minEra: "8bit-console", maxEra: "hd-online" },
  { id: "cover-disc",     name: "Cover-disc demo",      blurb: "Playable demo bundled with a magazine.",      cost: 45000,  reach: 0.20, hype: 14, minEra: "16bit", maxEra: "hd-online" },
  { id: "tv-spot",        name: "TV spot",              blurb: "Expensive, broad, and it moves boxes.",       cost: 140000, reach: 0.40, hype: 20, minEra: "16bit", maxEra: "streaming" },
  { id: "expo-booth",     name: "Expo booth",           blurb: "Hands-on demos for press and public.",        cost: 60000,  reach: 0.22, hype: 16, minEra: "8bit-console" },
  { id: "web-campaign",   name: "Web banner blitz",     blurb: "Portal takeovers and enthusiast sites.",      cost: 35000,  reach: 0.18, hype: 9,  minEra: "early-3d", maxEra: "mobile-rise" },
  { id: "store-feature",  name: "Storefront feature",   blurb: "Front-page placement on digital stores.",     cost: 90000,  reach: 0.35, hype: 15, minEra: "mobile-rise" },
  { id: "influencer",     name: "Creator campaign",     blurb: "Sponsored coverage from big channels.",       cost: 75000,  reach: 0.34, hype: 22, minEra: "mobile-rise" },
  { id: "esports",        name: "Esports circuit",      blurb: "Seeded tournament with a prize pool.",        cost: 180000, reach: 0.38, hype: 24, minEra: "live-service" },
  { id: "shortform",      name: "Shortform virality",   blurb: "Clip-bait seeding across feeds.",             cost: 40000,  reach: 0.26, hype: 20, minEra: "streaming" },
];

export interface ReleaseOptionDef {
  id: string;
  name: string;
  blurb: string;
  minEra?: _TechEra;
  maxEra?: _TechEra;
}

// Pre-release strategy — how the game is shown before launch.
export const PRE_RELEASE_OPTIONS: (ReleaseOptionDef & {
  cost: number; hype: number; reviewMod: number; bugMod: number;
})[] = [
  { id: "none",         name: "Quiet launch",   blurb: "No pre-release program. Cheap, invisible.",              cost: 0,      hype: 0,  reviewMod: 0,  bugMod: 0 },
  { id: "press-tour",   name: "Press tour",     blurb: "Hands-off demos for critics ahead of embargo.",          cost: 25000,  hype: 14, reviewMod: 2,  bugMod: 0, minEra: "8bit-console" },
  { id: "demo",         name: "Public demo",    blurb: "A slice everyone can try. Great games benefit most.",    cost: 40000,  hype: 18, reviewMod: 1,  bugMod: -0.5, minEra: "16bit" },
  { id: "open-beta",    name: "Open beta",      blurb: "Thousands of testers hammer the build.",                 cost: 70000,  hype: 22, reviewMod: 1,  bugMod: -3, minEra: "hd-online" },
  { id: "early-access", name: "Early access",   blurb: "Ship rough, iterate in public. Critics notice.",         cost: 0,      hype: 26, reviewMod: -4, bugMod: -2, minEra: "mobile-rise" },
];

// Launch pricing.
export const PRICING_OPTIONS: (ReleaseOptionDef & { priceMult: number; unitsMult: number })[] = [
  { id: "budget",   name: "Budget price",  blurb: "Undercut the shelf. More copies, thinner margin.", priceMult: 0.65, unitsMult: 1.30 },
  { id: "standard", name: "Standard price", blurb: "The going rate for this scope.",                  priceMult: 1.00, unitsMult: 1.00 },
  { id: "premium",  name: "Premium price",  blurb: "Charge like a flagship. Fewer buyers, fat margin.", priceMult: 1.35, unitsMult: 0.80 },
];

// Editions / SKUs.
export const EDITION_OPTIONS: (ReleaseOptionDef & { priceMult: number; unitsMult: number; cost: number })[] = [
  { id: "standard",  name: "Standard edition",  blurb: "One SKU, no frills.",                             priceMult: 1.00, unitsMult: 1.00, cost: 0 },
  { id: "deluxe",    name: "Deluxe edition",    blurb: "Extra content SKU lifts average revenue.",        priceMult: 1.14, unitsMult: 0.98, cost: 20000, minEra: "early-3d" },
  { id: "collector", name: "Collector's edition", blurb: "Boxed goodies. Expensive, prestigious.",        priceMult: 1.28, unitsMult: 0.94, cost: 90000, minEra: "16bit" },
];

// Post-launch support plan.
export const POST_LAUNCH_OPTIONS: (ReleaseOptionDef & {
  weeklyCost: number; tailMult: number; reviewRecovery: number;
})[] = [
  { id: "none",        name: "Ship and move on", blurb: "No support. Tail dies fast.",                 weeklyCost: 0,     tailMult: 0.90, reviewRecovery: 0 },
  { id: "patches",     name: "Patch support",    blurb: "Fix what shipped broken.",                    weeklyCost: 3000,  tailMult: 1.05, reviewRecovery: 2, minEra: "hd-online" },
  { id: "content",     name: "Content drops",    blurb: "Regular free updates keep players talking.",  weeklyCost: 9000,  tailMult: 1.22, reviewRecovery: 3, minEra: "hd-online" },
  { id: "live-ops",    name: "Live operations",  blurb: "Seasons, events, storefront. A whole team.",  weeklyCost: 22000, tailMult: 1.45, reviewRecovery: 4, minEra: "live-service" },
];

function eraOk(era: _TechEra, minEra?: _TechEra, maxEra?: _TechEra): boolean {
  const i = ERA_ORDER_INDEX[era];
  if (minEra && i < ERA_ORDER_INDEX[minEra]) return false;
  if (maxEra && i > ERA_ORDER_INDEX[maxEra]) return false;
  return true;
}

export function channelsForEra(era: _TechEra) {
  return RELEASE_CHANNELS.filter((c) => eraOk(era, c.minEra, c.maxEra));
}
export function preReleaseForEra(era: _TechEra) {
  return PRE_RELEASE_OPTIONS.filter((o) => eraOk(era, o.minEra, o.maxEra));
}
export function editionsForEra(era: _TechEra) {
  return EDITION_OPTIONS.filter((o) => eraOk(era, o.minEra, o.maxEra));
}
export function postLaunchForEra(era: _TechEra) {
  return POST_LAUNCH_OPTIONS.filter((o) => eraOk(era, o.minEra, o.maxEra));
}

export function defaultReleasePlan(): ReleasePlan {
  return { channels: [], preRelease: "none", pricing: "standard", edition: "standard", postLaunch: "none" };
}
