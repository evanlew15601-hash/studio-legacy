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
