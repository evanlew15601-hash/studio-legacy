// Player-issued commands. All UI mutations go through these.

import type { ReleasePlan } from "./types";
import { RELEASE_CHANNELS, PRE_RELEASE_OPTIONS, EDITION_OPTIONS, defaultReleasePlan } from "./data";
import { GameState, Staff, Project, ScopeTier, Genre, StaffRole, StudioOrigin, MarketingCampaignType, Platform, Engine, EngineUpgradeKind, DLCKind, DLC, PublisherContract, Discipline } from "./types";
import { uid, makeRngCtx, clamp } from "./rng";
import { ORIGIN_PRESETS, PUBLISHER_NAMES, AI_STUDIO_NAMES, ERA_TIMELINE, FEATURE_CATALOG, getCampaignDef, platformsAvailableInEra, ENGINE_CATALOG, PROPRIETARY_BUILD_TIERS, makeStarterEngine, licensableEnginesForEra, CONSOLE_TIMELINE, WORLD_LORE_EVENTS, HANDCRAFTED_STUDIOS, handcraftedToAIStudio, makeProceduralAIStudio, defaultPlatformHolders, getPlatformHolder } from "./data";
import { genStaff, genProject } from "./systems";
import { generatePreHistory } from "./history";

export function engineUpgradeCost(kind: EngineUpgradeKind, engine?: Engine) {
  const base = kind === "capability" ? 9000 : kind === "stability" ? 8500 : 8000;
  if (!engine) return base;
  const scale = 1 + Math.max(0, (engine.capability + engine.stability + engine.tooling - 150) / 300);
  return Math.round(base * scale);
}

export function engineUpgradeGain(kind: EngineUpgradeKind) {
  return kind === "capability" ? 8 : kind === "stability" ? 10 : 9;
}

export function engineUpgradeWeeks(kind: EngineUpgradeKind) {
  return 4;
}

export interface NewGameOptions {
  studioName: string;
  origin: StudioOrigin;
  startYear: number;
  seed?: string;
}

export function createNewGame(opts: NewGameOptions): GameState {
  const seed = opts.seed ?? `s_${Date.now().toString(36)}`;
  const rng = makeRngCtx(seed, 0);
  const preset = ORIGIN_PRESETS[opts.origin];
  // Era for start year
  let era = ERA_TIMELINE[0].era;
  for (const e of ERA_TIMELINE) if (opts.startYear >= e.startYear) era = e.era;

  const playerId = uid("studio");
  const staff: Staff[] = [];
  for (let i = 0; i < preset.staffCount; i++) {
    const role: StaffRole = i === 0 ? "lead" : i < 2 ? "mid" : "junior";
    staff.push(genStaff(rng, 0, role, i === 0 ? preset.skillBias : undefined));
  }
  const publishers = PUBLISHER_NAMES.slice(0, 6).map(name => ({
    id: uid("pub"), name, cash: 5_000_000, reputation: rng.int(40, 80),
    relationship: 0, prefersGenres: ["rpg","shooter","sim"] as Genre[],
  }));

  // Seed the world with handcrafted studios whose founding year has already passed,
  // then top up with era-appropriate procedural studios so the industry looks alive.
  const { archive, notableByStudio, defunct } = generatePreHistory(seed, opts.startYear);
  const aiStudios = HANDCRAFTED_STUDIOS
    .filter(h => h.foundedYear <= opts.startYear)
    .map(h => {
      const ai = handcraftedToAIStudio(h, 0);
      ai.foundedYear = h.foundedYear;
      ai.notableGames = notableByStudio[h.id] ?? [];
      ai.form = 0;
      ai.rivalry = 0;
      // Decades of shipping compound: veterans carry a slightly deeper back-catalogue reputation.
      const yearsActive = Math.max(0, opts.startYear - h.foundedYear);
      ai.reputation = clamp(h.reputation + Math.min(12, yearsActive * 0.4), 1, 100);
      return ai;
    });
  const targetProcedural = Math.max(0, 6 - aiStudios.length);
  for (let i = 0; i < targetProcedural; i++) {
    const ai = makeProceduralAIStudio(rng, 0, era);
    ai.foundedYear = opts.startYear - rng.int(0, 5);
    aiStudios.push(ai);
  }

  const starterEngine = makeStarterEngine(uid("eng"), playerId);
  const state: GameState = {
    schemaVersion: 18,
    seed,
    rngState: 0,
    week: 0,
    startYear: opts.startYear,
    player: {
      id: playerId,
      name: opts.studioName,
      origin: opts.origin,
      tier: preset.staffCount >= 3 ? "indie" : "solo",
      cash: preset.cash,
      weeklyOverhead: preset.weeklyOverhead,
      reputation: preset.reputation,
      prestigeScore: 0,
      identityVector: { "experimental":0,"reliable-rpg":0,"live-service":0,"narrative":0,"buggy-ambitious":0,"polished":0,"innovator":0,"franchise":0 },
      energy: preset.energyMax,
      energyMax: preset.energyMax,
      shippedProjectIds: [],
      founded: 0,
      devKits: ["pc"],
    },
    staff,
    projects: [],
    publishers,
    contracts: [],
    publisherOffers: [],
    franchises: [],
    aiStudios,
    market: {
      era,
      genreDemand: { rpg:1,shooter:1,strategy:1,puzzle:1,platformer:1,sim:1,narrative:1,horror:1,racing:1,sports:1,action:1,"live-service":1 },
      yearsSinceEraShift: 0,
    },
    log: [{ week: 0, kind: "info", text: `${opts.studioName} founded as a ${preset.label.toLowerCase()}.` }],
    pendingEvents: [],
    engines: [starterEngine],
    weeklyHistory: [],
    liveConsoles: CONSOLE_TIMELINE.filter(c => c.launchYear <= opts.startYear).map(c => c.id),
    charts: [],
    awards: [],
    loans: [],
    platformHolders: defaultPlatformHolders(),
    platformOffers: [],
    archive,
    defunctStudios: defunct,
    // Seed the news cycle with everything that already happened, newest first. Keeping the real
    // lore ids means these historical beats never re-fire as "breaking news" on week one.
    worldEvents: WORLD_LORE_EVENTS
      .filter(e => e.year <= opts.startYear)
      .sort((a, b) => b.year - a.year)
      .map(e => ({ id: e.id, week: 0, year: e.year, kind: e.kind, era: e.era, title: e.title, body: e.body })),
    gameOver: false,
  };

  // Publisher-funded gets a starting contract on a stub project
  if (opts.origin === "publisher-funded") {
    const proj = genProject(rng, 0, { ownerStudioId: playerId, era, scope: "medium", publisherId: publishers[0].id });
    state.projects.push(proj);
    state.contracts.push({
      id: uid("ctr"), publisherId: publishers[0].id, projectId: proj.id,
      advance: 200000,
      milestones: [
        { atStage: "preprod", payment: 50000, paid: false },
        { atStage: "production", payment: 80000, paid: false },
        { atStage: "polish", payment: 50000, paid: false },
        { atStage: "launched", payment: 20000, paid: false },
      ],
      marketingCommit: 100000, ipShare: 0.5, exclusivity: true, signedWeek: 0,
      mood: 70, recoupment: 0, terminated: false,
    });
    state.log.unshift({ week: 0, kind: "publisher", text: `${publishers[0].name} signed your debut project ${proj.title}.` });
  }

  return state;
}

export function startProject(s: GameState, opts: { title?: string; genre: Genre; scope: ScopeTier; extraFeatureIds?: string[]; platforms?: Platform[]; engineId?: string | null }): Project | null {
  if (s.player.energy < 2) return null;
  const rng = makeRngCtx(s.seed, s.rngState + s.projects.length + 1);
  const proj = genProject(rng, s.week, { ownerStudioId: s.player.id, era: s.market.era, genre: opts.genre, scope: opts.scope, platforms: opts.platforms });
  if (opts.title) proj.title = opts.title;
  // Engine: explicit or first ready
  const chosenEngine = opts.engineId
    ? s.engines.find(e => e.id === opts.engineId && e.status === "ready")
    : s.engines.find(e => e.status === "ready" && !e.retired);
  proj.engineId = chosenEngine?.id ?? null;
  // Add any extra features the player chose to commit to upfront (treated as researched, paid at half rate).
  if (opts.extraFeatureIds?.length) {
    for (const cid of opts.extraFeatureIds) {
      const def = FEATURE_CATALOG.find(f => f.id === cid);
      if (!def) continue;
      const upfrontCost = Math.round(def.researchCost * 0.5);
      if (s.player.cash < upfrontCost) continue;
      s.player.cash -= upfrontCost;
      proj.plannedFeatures.push({
        id: uid("feat"), catalogId: def.id, name: def.name,
        complexity: def.complexity, qualityBonus: def.qualityBonus,
        researched: true, researchProgress: 1,
        researchWeeks: def.researchWeeks, researchCost: upfrontCost,
      });
    }
  }
  s.projects.push(proj);
  const idleStaff = s.staff.filter((staff) => !staff.assignedProjectId)
    .sort((a, b) => {
      const aPower = Object.values(a.skills).reduce((sum, value) => sum + value, 0) + a.traits.efficiency + a.traits.workEthic;
      const bPower = Object.values(b.skills).reduce((sum, value) => sum + value, 0) + b.traits.efficiency + b.traits.workEthic;
      return bPower - aPower;
    });
  const autoAssignCount = Math.min(idleStaff.length, opts.scope === "small" ? 2 : opts.scope === "medium" ? 4 : opts.scope === "large" ? 6 : 8);
  for (const staff of idleStaff.slice(0, autoAssignCount)) staff.assignedProjectId = proj.id;
  s.player.energy -= 2;
  s.log.unshift({ week: s.week, kind: "info", text: `New project started: ${proj.title} (${opts.genre}, ${opts.scope})${autoAssignCount ? ` — auto-assigned ${autoAssignCount} staff.` : "."}` });
  return proj;
}

export function cancelProject(s: GameState, projectId: string) {
  const p = s.projects.find(x => x.id === projectId); if (!p) return;
  if (p.ownerStudioId !== s.player.id) return;
  p.stage = "cancelled";
  for (const st of s.staff) if (st.assignedProjectId === projectId) st.assignedProjectId = null;
  s.log.unshift({ week: s.week, kind: "info", text: `Project cancelled: ${p.title}.` });
}

export function cutFeature(s: GameState, projectId: string, featureId: string) {
  const p = s.projects.find(x => x.id === projectId); if (!p) return;
  const f = p.plannedFeatures.find(x => x.id === featureId); if (!f) return;
  if (p.cutFeatureIds.includes(featureId)) return;
  p.cutFeatureIds.push(featureId);
  for (const st of s.staff) if (st.assignedProjectId === projectId) st.burnout = clamp(st.burnout - 3, 0, 100);
  s.log.unshift({ week: s.week, kind: "info", text: `Cut feature “${f.name}” from ${p.title}.` });
}

export function researchFeature(s: GameState, projectId: string, catalogId: string) {
  const p = s.projects.find(x => x.id === projectId); if (!p) return;
  if (p.stage === "launched" || p.stage === "postlaunch" || p.stage === "cancelled") return;
  const def = FEATURE_CATALOG.find(f => f.id === catalogId); if (!def) return;
  if (p.plannedFeatures.some(f => f.catalogId === catalogId)) return;
  if (s.player.cash < def.researchCost) return;
  s.player.cash -= def.researchCost;
  p.plannedFeatures.push({
    id: uid("feat"), catalogId: def.id, name: def.name,
    complexity: def.complexity, qualityBonus: def.qualityBonus,
    researched: false, researchProgress: 0,
    researchWeeks: def.researchWeeks, researchCost: def.researchCost,
  });
  s.log.unshift({ week: s.week, kind: "info", text: `Began researching “${def.name}” for ${p.title} ($${def.researchCost.toLocaleString()}).` });
}

export function assignStaff(s: GameState, staffId: string, projectId: string | null) {
  const st = s.staff.find(x => x.id === staffId); if (!st) return;
  st.assignedProjectId = projectId;
}

export function hireStaff(s: GameState, role: StaffRole = "junior") {
  if (s.player.energy < 1) return null;
  const rng = makeRngCtx(s.seed, s.rngState + s.staff.length + 1);
  const st = genStaff(rng, s.week, role);
  // Hiring fee ~ 4 weeks salary
  s.player.cash -= st.salary * 4;
  s.staff.push(st);
  s.player.energy -= 1;
  s.log.unshift({ week: s.week, kind: "hire", text: `Hired ${st.name} (${role}, ${st.goal}).` });
  return st;
}

export function fireStaff(s: GameState, staffId: string) {
  const idx = s.staff.findIndex(x => x.id === staffId); if (idx < 0) return;
  const st = s.staff[idx];
  // Severance: 6 weeks salary
  s.player.cash -= st.salary * 6;
  s.staff.splice(idx, 1);
  s.log.unshift({ week: s.week, kind: "fire", text: `Let go: ${st.name}.` });
}

// ---------- Staff development ----------
// Cost scales with current skill; per-skill point gets pricier as staff grow.
export function trainStaffCost(st: Staff): number {
  const base = st.role === "junior" ? 2000 : st.role === "mid" ? 3500 : st.role === "senior" ? 6000 : st.role === "lead" ? 9000 : 12000;
  const skill = st.skills[st.goal];
  return Math.round(base * (0.6 + skill / 80));
}
export function trainStaff(s: GameState, staffId: string): boolean {
  const st = s.staff.find(x => x.id === staffId); if (!st) return false;
  if (s.player.energy < 1) return false;
  const cost = trainStaffCost(st);
  if (s.player.cash < cost) return false;
  s.player.cash -= cost;
  s.player.energy -= 1;
  const gain = Math.max(1, Math.round((1 + st.traits.learningRate / 50) * (100 - st.skills[st.goal]) / 40));
  st.skills[st.goal] = Math.min(99, st.skills[st.goal] + gain);
  st.burnout = Math.min(100, st.burnout + 6);
  st.loyalty = Math.min(100, st.loyalty + 2);
  s.log.unshift({ week: s.week, kind: "info", text: `${st.name} trained: +${gain} ${st.goal} (now ${st.skills[st.goal]}).` });
  return true;
}
export function sabbaticalStaff(s: GameState, staffId: string): boolean {
  const st = s.staff.find(x => x.id === staffId); if (!st) return false;
  if (s.player.energy < 1) return false;
  const cost = Math.round(st.salary * 2);
  if (s.player.cash < cost) return false;
  s.player.cash -= cost;
  s.player.energy -= 1;
  st.assignedProjectId = null;
  st.burnout = Math.max(0, st.burnout - 35);
  st.mood = Math.min(100, st.mood + 20);
  st.loyalty = Math.min(100, st.loyalty + 5);
  s.log.unshift({ week: s.week, kind: "info", text: `${st.name} took paid R&R (burnout ↓, mood ↑).` });
  return true;
}
export function setStaffGoal(s: GameState, staffId: string, goal: Discipline) {
  const st = s.staff.find(x => x.id === staffId); if (!st) return;
  st.goal = goal;
}


export function spendOnMarketing(s: GameState, projectId: string, amount: number) {
  const p = s.projects.find(x => x.id === projectId); if (!p) return;
  if (p.stage === "cancelled") return;
  if (s.player.cash < amount) return;
  p.marketingSpend += amount;
  s.player.cash -= amount;
  if (p.stage !== "launched" && p.stage !== "postlaunch") {
    p.preLaunchHype = clamp(p.preLaunchHype + amount / 4000, 0, 100);
  }
  s.log.unshift({ week: s.week, kind: "info", text: `Spent $${amount.toLocaleString()} marketing ${p.title}.` });
}

export function setReleasePlan(s: GameState, projectId: string, plan: ReleasePlan) {
  const p = s.projects.find(x => x.id === projectId); if (!p) return;
  if (p.stage === "cancelled") return;
  const prev = p.releasePlan ?? defaultReleasePlan();
  // One-off costs: newly-added marketing channels, a changed pre-release program,
  // and a changed edition. Anything already paid for is not re-charged.
  let cost = 0;
  const newChannels = plan.channels.filter(c => !prev.channels.includes(c));
  for (const id of newChannels) cost += RELEASE_CHANNELS.find(c => c.id === id)?.cost ?? 0;
  if (plan.preRelease !== prev.preRelease) cost += PRE_RELEASE_OPTIONS.find(o => o.id === plan.preRelease)?.cost ?? 0;
  if (plan.edition !== prev.edition) cost += EDITION_OPTIONS.find(o => o.id === plan.edition)?.cost ?? 0;
  if (cost > s.player.cash) {
    s.log.unshift({ week: s.week, kind: "info", text: `Can't afford the release plan for ${p.title} ($${cost.toLocaleString()}).` });
    return;
  }
  if (cost > 0) {
    s.player.cash -= cost;
    p.marketingSpend += cost;
    p.budget += 0;
  }
  // Channels and pre-release programs also generate hype before launch.
  if (p.stage !== "launched" && p.stage !== "postlaunch") {
    let hype = 0;
    for (const id of newChannels) hype += RELEASE_CHANNELS.find(c => c.id === id)?.hype ?? 0;
    if (plan.preRelease !== prev.preRelease) hype += PRE_RELEASE_OPTIONS.find(o => o.id === plan.preRelease)?.hype ?? 0;
    p.preLaunchHype = clamp(p.preLaunchHype + hype, 0, 100);
  }
  // Open beta / early access shake out bugs before review.
  const preDef = PRE_RELEASE_OPTIONS.find(o => o.id === plan.preRelease);
  if (preDef && plan.preRelease !== prev.preRelease && preDef.bugMod < 0) {
    const fix = Math.abs(preDef.bugMod);
    p.bugSeverity.major = Math.max(0, p.bugSeverity.major - fix);
    p.bugSeverity.critical = Math.max(0, p.bugSeverity.critical - fix * 0.4);
    p.bugCount = Math.max(0, p.bugCount - fix * 3);
  }
  p.releasePlan = { ...plan };
  s.log.unshift({
    week: s.week, kind: "info",
    text: `Release plan set for ${p.title}${cost > 0 ? ` ($${cost.toLocaleString()} committed)` : ""}.`,
  });
}

export function scheduleRelease(s: GameState, projectId: string, absoluteWeek: number | null) {
  const p = s.projects.find(x => x.id === projectId); if (!p) return;
  if (p.stage === "launched" || p.stage === "postlaunch" || p.stage === "cancelled") return;
  if (absoluteWeek != null && absoluteWeek < s.week) return;
  p.scheduledReleaseWeek = absoluteWeek;
  s.log.unshift({
    week: s.week,
    kind: "info",
    text: absoluteWeek == null
      ? `Cleared release window for ${p.title}.`
      : `${p.title} release scheduled for week ${absoluteWeek} (in ${absoluteWeek - s.week}w).`,
  });
}

export function setMarketingPlan(s: GameState, projectId: string, plan: { week: number; amount: number }[]) {
  const p = s.projects.find(x => x.id === projectId); if (!p) return;
  if (p.stage === "cancelled") return;
  // Replace only future (un-spent) entries; keep history of already-spent ones intact
  const kept = p.marketingPlan.filter(e => e.spent || e.week < s.week);
  const fresh = plan
    .filter(e => e.amount > 0 && e.week >= s.week)
    .map(e => ({ week: e.week, amount: Math.round(e.amount), spent: false }));
  p.marketingPlan = [...kept, ...fresh].sort((a, b) => a.week - b.week);
  s.log.unshift({ week: s.week, kind: "info", text: `Updated marketing plan for ${p.title} (${fresh.length} scheduled spends).` });
}

export function launchCampaign(s: GameState, projectId: string, campaignType: MarketingCampaignType) {
  const p = s.projects.find(x => x.id === projectId); if (!p) return;
  if (p.stage === "cancelled" || p.stage === "launched" || p.stage === "postlaunch") return;
  const def = getCampaignDef(campaignType); if (!def) return;
  // Campaign already running?
  if (p.campaigns.some(c => c.type === campaignType && c.active)) return;
  // Cost: base cost per week
  const totalCost = def.baseCost * def.baseWeeks;
  if (s.player.cash < totalCost) return;
  s.player.cash -= totalCost;
  p.campaigns.push({
    id: uid("camp"),
    type: campaignType,
    launchedWeek: s.week,
    durationWeeks: def.baseWeeks,
    budget: totalCost,
    spent: totalCost,
    effectiveness: 0.5, // will be calculated in systems
    hypeGenerated: 0,
    active: true,
  });
  s.log.unshift({ week: s.week, kind: "info", text: `Launched ${def.name} campaign for ${p.title} ($${totalCost.toLocaleString()}).` });
}

export function selectPlatforms(s: GameState, projectId: string, platforms: Platform[]) {
  const p = s.projects.find(x => x.id === projectId); if (!p) return;
  if (p.stage === "launched" || p.stage === "postlaunch" || p.stage === "cancelled") return;
  // Validate platforms are available in this era and player owns the dev kit
  const available = platformsAvailableInEra(s.market.era as any);
  const owned = new Set(s.player.devKits);
  const valid = platforms.filter(pl => available.includes(pl) && owned.has(pl));
  if (valid.length === 0) return; // Must select at least one
  p.selectedPlatforms = valid;
  s.log.unshift({ week: s.week, kind: "info", text: `${p.title} platform selection updated: ${valid.join(", ")}.` });
}

export function buyDevKit(s: GameState, platform: Platform) {
  const holder = getPlatformHolder(platform); if (!holder) return false;
  if (s.player.devKits.includes(platform)) return true;
  if (s.player.cash < holder.devKitCost) return false;
  s.player.cash -= holder.devKitCost;
  s.player.devKits.push(platform);
  const h = s.platformHolders.find(x => x.id === holder.id);
  if (h) { h.devKitOwned = true; h.relationship = clamp(h.relationship + 5, 0, 100); }
  s.log.unshift({ week: s.week, kind: "platform", text: `Bought ${holder.name} dev kit for $${holder.devKitCost.toLocaleString()}.` });
  return true;
}

export function acceptPlatformOffer(s: GameState, offerId: string) {
  const offer = s.platformOffers.find(o => o.id === offerId); if (!offer) return;
  const p = s.projects.find(x => x.id === offer.projectId); if (!p) return;
  const holder = s.platformHolders.find(h => h.id === offer.holderId); if (!holder) return;
  if (s.player.cash < 0) return;
  p.exclusivityPlatform = offer.platform;
  p.platformHypeBoost = clamp(p.platformHypeBoost + (offer.marketingCommit / 1000), 0, 100);
  s.player.cash += offer.cashAdvance;
  holder.relationship = clamp(holder.relationship + offer.relationshipGain, 0, 100);
  s.platformOffers = s.platformOffers.filter(o => o.id !== offerId);
  s.log.unshift({ week: s.week, kind: "platform", text: `${holder.name} signed ${offer.kind} deal for ${p.title} — $${offer.cashAdvance.toLocaleString()} advance.` });
}

export function rejectPlatformOffer(s: GameState, offerId: string) {
  const offer = s.platformOffers.find(o => o.id === offerId); if (!offer) return;
  const holder = s.platformHolders.find(h => h.id === offer.holderId);
  if (holder) holder.relationship = clamp(holder.relationship - 3, 0, 100);
  s.platformOffers = s.platformOffers.filter(o => o.id !== offerId);
  if (holder) s.log.unshift({ week: s.week, kind: "platform", text: `Declined ${holder.name} platform offer.` });
}


export function licenseEngine(s: GameState, templateId: string) {
  const tpl = ENGINE_CATALOG.find((t) => t.id === templateId);
  if (!tpl) return;
  if (s.player.cash < tpl.licenseFee) return;
  if (!licensableEnginesForEra(s.market.era).some((t) => t.id === tpl.id)) return;

  s.player.cash -= tpl.licenseFee;
  const engine: Engine = {
    id: uid("eng"),
    name: tpl.name,
    ownerStudioId: s.player.id,
    license: "licensed",
    capability: tpl.capability,
    stability: tpl.stability,
    tooling: tpl.tooling,
    maturity: 45,
    genreCompat: tpl.genreCompat,
    weeklyMaintenance: tpl.weeklyMaintenance,
    licenseFee: tpl.licenseFee,
    royaltyPct: tpl.royaltyPct,
    minEra: tpl.minEra,
    status: "ready",
    buildProgress: 1,
    buildCostRemaining: 0,
    buildWeeksRemaining: 0,
    upgrade: null,
    retired: false,
  };
  s.engines.push(engine);
  s.log.unshift({ week: s.week, kind: "info", text: `Licensed engine: ${engine.name}.` });
}

export function buildProprietaryEngine(s: GameState, tierId: string, name?: string) {
  const tier = PROPRIETARY_BUILD_TIERS.find((t) => t.id === tierId);
  if (!tier) return;
  const upfront = Math.round(tier.cost * 0.2);
  if (s.player.cash < upfront) return;

  s.player.cash -= upfront;
  const eng: Engine = {
    id: uid("eng"),
    name: name?.trim() || `${tier.label} Engine`,
    ownerStudioId: s.player.id,
    license: "proprietary",
    capability: tier.capability,
    stability: tier.stability,
    tooling: tier.tooling,
    maturity: 20,
    genreCompat: {},
    weeklyMaintenance: 0,
    licenseFee: 0,
    royaltyPct: 0,
    minEra: s.market.era,
    status: "building",
    buildProgress: 0,
    buildCostRemaining: tier.cost - upfront,
    buildWeeksRemaining: tier.weeks,
    upgrade: null,
    retired: false,
  };
  s.engines.push(eng);
  s.log.unshift({ week: s.week, kind: "info", text: `Started ${eng.name} build (${tier.label}).` });
}

export function upgradeEngine(s: GameState, engineId: string, kind: EngineUpgradeKind) {
  const eng = s.engines.find((e) => e.id === engineId);
  if (!eng || eng.status !== "ready" || eng.upgrade) return;
  const cost = engineUpgradeCost(kind, eng);
  const gain = engineUpgradeGain(kind);
  const weeks = engineUpgradeWeeks(kind);
  if (s.player.cash < cost) return;

  s.player.cash -= cost;
  eng.status = "upgrading";
  eng.upgrade = {
    kind,
    weeksRemaining: weeks,
    costRemaining: cost,
    gain,
  };
  s.log.unshift({ week: s.week, kind: "info", text: `Upgrading ${eng.name}: ${kind} +${gain} over ${weeks} weeks for $${cost.toLocaleString()}.` });
}

export function assignEngine(s: GameState, projectId: string, engineId: string | null) {
  const p = s.projects.find((x) => x.id === projectId);
  if (!p) return;
  if (engineId === null) {
    p.engineId = null;
    return;
  }
  const eng = s.engines.find((e) => e.id === engineId && !e.retired);
  if (!eng || eng.status !== "ready") return;
  p.engineId = engineId;
}

export function setPatchPolicy(s: GameState, projectId: string, policy: "none" | "small" | "major") {
  const p = s.projects.find((x) => x.id === projectId);
  if (!p) return;
  if (p.stage === "cancelled") return;
  p.patchPolicy = policy;
}

// ---------- Publisher offer commands ----------

export function acceptPublisherOffer(s: GameState, offerId: string) {
  const offer = s.publisherOffers.find(o => o.id === offerId);
  if (!offer) return;
  const proj = s.projects.find(p => p.id === offer.projectId);
  const pub = s.publishers.find(p => p.id === offer.publisherId);
  if (!proj || !pub || proj.publisherId) {
    s.publisherOffers = s.publisherOffers.filter(o => o.id !== offerId);
    return;
  }
  const contract: PublisherContract = {
    id: uid("ctr"),
    publisherId: offer.publisherId,
    projectId: offer.projectId,
    advance: offer.advance,
    milestones: offer.milestones.map(m => ({ ...m, paid: false })),
    marketingCommit: offer.marketingCommit,
    ipShare: offer.ipShare,
    exclusivity: offer.exclusivity,
    signedWeek: s.week,
    mood: 70,
    recoupment: 0,
    terminated: false,
  };
  proj.publisherId = pub.id;
  s.contracts.push(contract);
  s.player.cash += offer.advance;
  s.publisherOffers = s.publisherOffers.filter(o => o.id !== offerId);
  s.log.unshift({ week: s.week, kind: "publisher", text: `Signed with ${pub.name} for ${proj.title} — $${offer.advance.toLocaleString()} advance.` });
}

export function rejectPublisherOffer(s: GameState, offerId: string) {
  const offer = s.publisherOffers.find(o => o.id === offerId);
  if (!offer) return;
  const pub = s.publishers.find(p => p.id === offer.publisherId);
  if (pub) pub.relationship = clamp(pub.relationship - 5, -100, 100);
  s.publisherOffers = s.publisherOffers.filter(o => o.id !== offerId);
  if (pub) s.log.unshift({ week: s.week, kind: "publisher", text: `Declined ${pub.name}'s offer.` });
}

// ---------- Sequel / franchise commands ----------

export function startSequel(s: GameState, franchiseId: string, opts: { title?: string; scope?: ScopeTier; platforms?: Platform[]; engineId?: string | null }): Project | null {
  const fr = s.franchises.find(f => f.id === franchiseId);
  if (!fr || fr.ownerStudioId !== s.player.id) return null;
  if (s.player.energy < 2) return null;
  const prevInstallments = fr.installmentProjectIds.length;
  const scope: ScopeTier = opts.scope ?? "medium";
  const rng = makeRngCtx(s.seed, s.rngState + s.projects.length + 1);
  const proj = genProject(rng, s.week, {
    ownerStudioId: s.player.id, era: s.market.era,
    genre: fr.genre, scope, platforms: opts.platforms,
  });
  proj.title = opts.title?.trim() || `${fr.name} ${prevInstallments + 1}`;
  proj.franchiseId = fr.id;
  proj.numInSeries = prevInstallments + 1;
  const chosenEngine = opts.engineId
    ? s.engines.find(e => e.id === opts.engineId && e.status === "ready")
    : s.engines.find(e => e.status === "ready" && !e.retired);
  proj.engineId = chosenEngine?.id ?? null;
  s.projects.push(proj);
  const idle = s.staff.filter(st => !st.assignedProjectId)
    .sort((a, b) => {
      const ap = Object.values(a.skills).reduce((x, y) => x + y, 0);
      const bp = Object.values(b.skills).reduce((x, y) => x + y, 0);
      return bp - ap;
    });
  const n = Math.min(idle.length, scope === "small" ? 2 : scope === "medium" ? 4 : 6);
  for (const st of idle.slice(0, n)) st.assignedProjectId = proj.id;
  s.player.energy -= 2;
  s.log.unshift({ week: s.week, kind: "info", text: `Started sequel: ${proj.title} (#${proj.numInSeries} in ${fr.name}).` });
  return proj;
}

export function renameFranchise(s: GameState, franchiseId: string, name: string) {
  const fr = s.franchises.find(f => f.id === franchiseId);
  if (!fr || fr.ownerStudioId !== s.player.id) return;
  const trimmed = name.trim();
  if (!trimmed) return;
  fr.name = trimmed;
}

export function renameProject(s: GameState, projectId: string, title: string) {
  const p = s.projects.find(x => x.id === projectId);
  if (!p || p.ownerStudioId !== s.player.id) return;
  const trimmed = title.trim();
  if (!trimmed) return;
  p.title = trimmed;
}

// ---------- DLC / post-launch content ----------

export function postLaunchContentAvailability(year: number, platforms: Platform[] = []) {
  const pcCapable = platforms.length === 0 || platforms.includes("pc");
  return {
    patch: year >= 1988 && (year >= 2005 || pcCapable),
    dlc: year >= 2005,
    expansion: year >= 1987,
    patchLabel: year < 1996 ? "Update disk" : year < 2005 ? "Downloadable patch" : "Patch",
    patchNote: year < 1996
      ? "Manufactured and mailed to PC owners; slow, costly, and limited."
      : year < 2005
        ? "A manual PC download with limited reach."
        : "Online distribution reaches installed players quickly.",
  };
}

export function dlcDevPlan(kind: DLCKind, scope: ScopeTier, year = 2005) {
  const scopeMult = scope === "small" ? 0.6 : scope === "medium" ? 1 : scope === "large" ? 1.4 : 1.8;
  if (kind === "patch") {
    if (year < 1996) return { weeks: 10, weeklyCost: 3300 * scopeMult, hypeBoost: 0, fanbaseBoost: 0.5, unitPrice: 0 };
    if (year < 2005) return { weeks: 6, weeklyCost: 2200 * scopeMult, hypeBoost: 0.01, fanbaseBoost: 1, unitPrice: 0 };
    return { weeks: 3, weeklyCost: 1500 * scopeMult, hypeBoost: 0.03, fanbaseBoost: 1.5, unitPrice: 0 };
  }
  if (kind === "dlc") return { weeks: 9, weeklyCost: 4500 * scopeMult, hypeBoost: 0.16, fanbaseBoost: 5, unitPrice: 10 };
  return { weeks: 22, weeklyCost: 9000 * scopeMult, hypeBoost: 0.38, fanbaseBoost: 12, unitPrice: 25 };
}

export function startDLC(s: GameState, projectId: string, kind: DLCKind, name: string) {
  const p = s.projects.find(x => x.id === projectId);
  if (!p || p.ownerStudioId !== s.player.id) return;
  if (p.stage !== "launched" && p.stage !== "postlaunch") return;
  if (p.dlcs.some(d => d.status === "in-dev")) return;
  const year = s.startYear + Math.floor(s.week / 52);
  const availability = postLaunchContentAvailability(year, p.selectedPlatforms);
  if (!availability[kind]) {
    const reason = kind === "dlc"
      ? "Paid digital DLC does not become viable until 2005."
      : kind === "expansion"
        ? "Retail expansion packs do not become viable until 1987."
        : "Patch distribution is not viable for this title in the current year.";
    s.log.unshift({ week: s.week, kind: "info", text: reason });
    return;
  }
  const plan = dlcDevPlan(kind, p.scope, year);
  const upfront = Math.round(plan.weeklyCost * 2);
  if (s.player.cash < upfront) return;
  s.player.cash -= upfront;
  const dlc: DLC = {
    id: uid("dlc"),
    projectId: p.id,
    name: name.trim() || `${p.title} ${kind === "patch" ? "Patch" : kind === "dlc" ? "DLC" : "Expansion"}`,
    kind,
    totalDevWeeks: plan.weeks,
    devWeeksRemaining: plan.weeks,
    weeklyCost: Math.round(plan.weeklyCost),
    cashSpent: upfront,
    status: "in-dev",
    releasedWeek: null,
    revenue: 0,
    unitsSold: 0,
    unitPrice: plan.unitPrice,
    hypeBoost: plan.hypeBoost,
    fanbaseBoost: plan.fanbaseBoost,
    reviewBumpApplied: false,
  };
  p.dlcs.push(dlc);
  s.log.unshift({ week: s.week, kind: "info", text: `Started ${kind.toUpperCase()} "${dlc.name}" for ${p.title} (~${plan.weeks}w).` });
}

export function cancelDLC(s: GameState, projectId: string, dlcId: string) {
  const p = s.projects.find(x => x.id === projectId);
  if (!p) return;
  p.dlcs = p.dlcs.filter(d => d.id !== dlcId || d.status === "released");
}

// ---------- Loans ----------

export interface LoanOffer {
  id: string;
  label: string;
  principal: number;
  termWeeks: number;
  interestRate: number;  // total interest over the life of the loan
  minReputation: number;
  lenderName: string;
}

export const LOAN_OFFERS: LoanOffer[] = [
  { id: "bridge",   label: "Bridge line",       principal:   50_000, termWeeks: 26, interestRate: 0.10, minReputation:  0, lenderName: "Neon Credit Union" },
  { id: "growth",   label: "Growth loan",       principal:  200_000, termWeeks: 52, interestRate: 0.18, minReputation: 25, lenderName: "Ironwood Capital" },
  { id: "scaleup",  label: "Scale-up facility", principal:  750_000, termWeeks: 78, interestRate: 0.28, minReputation: 50, lenderName: "Meridian Bank" },
  { id: "flagship", label: "Flagship credit",   principal: 2_500_000, termWeeks: 104, interestRate: 0.42, minReputation: 70, lenderName: "Aurora Trust" },
];

export function computeLoanTerms(offer: LoanOffer) {
  const totalOwed = offer.principal * (1 + offer.interestRate);
  const weeklyPayment = Math.ceil(totalOwed / offer.termWeeks);
  return { totalOwed, weeklyPayment };
}

export function canTakeLoan(s: GameState, offer: LoanOffer): { ok: boolean; reason?: string } {
  if (s.gameOver) return { ok: false, reason: "Studio is closed." };
  if (s.player.reputation < offer.minReputation) return { ok: false, reason: `Reputation ${offer.minReputation}+ required.` };
  const activeCount = (s.loans ?? []).filter(l => l.status === "active").length;
  if (activeCount >= 3) return { ok: false, reason: "Maximum 3 active loans." };
  // Debt-to-cash cap: total outstanding cannot exceed 5x current cash+50k floor
  const outstanding = (s.loans ?? []).filter(l => l.status === "active").reduce((a, l) => a + l.remainingBalance, 0);
  const cap = Math.max(50_000, s.player.cash) * 5;
  if (outstanding + offer.principal > cap) return { ok: false, reason: "Debt ceiling exceeded." };
  return { ok: true };
}

export function takeLoan(s: GameState, offerId: string) {
  const offer = LOAN_OFFERS.find(o => o.id === offerId);
  if (!offer) return;
  const check = canTakeLoan(s, offer);
  if (!check.ok) return;
  const { totalOwed, weeklyPayment } = computeLoanTerms(offer);
  if (!Array.isArray(s.loans)) s.loans = [];
  s.loans.push({
    id: uid("loan"),
    principal: offer.principal,
    interestRate: offer.interestRate,
    termWeeks: offer.termWeeks,
    weeksRemaining: offer.termWeeks,
    weeklyPayment,
    remainingBalance: Math.round(totalOwed),
    missedPayments: 0,
    status: "active",
    takenWeek: s.week,
    lenderName: offer.lenderName,
  });
  s.player.cash += offer.principal;
  s.log.unshift({ week: s.week, kind: "publisher", text: `Signed ${offer.label} with ${offer.lenderName}: +$${offer.principal.toLocaleString()} now, $${weeklyPayment.toLocaleString()}/wk × ${offer.termWeeks}w.` });
}

export function repayLoanEarly(s: GameState, loanId: string) {
  const loan = (s.loans ?? []).find(l => l.id === loanId);
  if (!loan || loan.status !== "active") return;
  // Early payoff: 3% penalty on remaining balance
  const payoff = Math.ceil(loan.remainingBalance * 1.03);
  if (s.player.cash < payoff) return;
  s.player.cash -= payoff;
  loan.remainingBalance = 0;
  loan.weeksRemaining = 0;
  loan.status = "paid";
  s.log.unshift({ week: s.week, kind: "publisher", text: `Paid off ${loan.lenderName} loan early ($${payoff.toLocaleString()}).` });
}
