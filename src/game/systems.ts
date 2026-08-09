// All 11 systems in one file. Each is a pure function (state, ctx) => state-mutations
// applied in place onto a draft (we use plain mutation since store wraps with structuredClone on save).
// Run order is fixed in tick.ts.

import {
  GameState, Project, Staff, Discipline, DISCIPLINES, PIPELINE, Genre, GENRES, ScopeTier,
  StaffRole, IdentityTag, AIStudio, GameEvent, Publisher, PublisherContract, PublisherOffer, ProjectStage, ProjectWeekReport, Platform, PlatformHolder, PlatformOffer,
  ArchiveYear, HistoricalGame,
} from "./types";
import { makeRngCtx, clamp, lerp, uid, RngCtx } from "./rng";
import {
  FIRST_NAMES, LAST_NAMES, GAME_TITLE_LEFT, GAME_TITLE_RIGHT, ERA_TIMELINE, ERA_GENRE_BIAS,
  STAGE_DISCIPLINE_WEIGHT, STAGE_WORK_BUDGET, SCOPE_FEATURE_COUNT, IDENTITY_TAGS_FROM_PROJECT,
  EVENT_DECK, AI_STUDIO_NAMES, PUBLISHER_NAMES, baseFeaturesFor, researchableFeaturesFor, FEATURE_CATALOG, getCampaignDef, getPlatformConfig, platformsAvailableInEra, CONSOLE_TIMELINE,
  WORLD_LORE_EVENTS, HANDCRAFTED_STUDIOS, handcraftedToAIStudio, makeProceduralAIStudio,
  RELEASE_CHANNELS, PRE_RELEASE_OPTIONS, PRICING_OPTIONS, EDITION_OPTIONS, POST_LAUNCH_OPTIONS,
} from "./data";
import type { ProjectFeature } from "./types";

export interface SysCtx { rng: RngCtx; }

const REVIEW_STAGE_WEIGHTS: Record<ProjectStage, number> = {
  concept: 0.05,
  prototype: 0.1,
  preprod: 0.1,
  production: 0.25,
  alpha: 0.1,
  beta: 0.1,
  polish: 0.2,
  cert: 0.1,
  launched: 0,
  postlaunch: 0,
  cancelled: 0,
};

// ---------- helpers ----------

const STAGE_NAMES_LC: Record<ProjectStage, string> = {
  concept: "concept", prototype: "prototype", preprod: "pre-production",
  production: "production", alpha: "alpha", beta: "beta", polish: "polish", cert: "certification",
  launched: "launched", postlaunch: "post-launch", cancelled: "cancelled",
};

export function genStaff(rng: RngCtx, week: number, role: StaffRole = "junior", bias?: Discipline): Staff {
  const base = role === "junior" ? 35 : role === "mid" ? 55 : role === "senior" ? 70 : role === "lead" ? 78 : 82;
  const skills = Object.fromEntries(DISCIPLINES.map(d => {
    const v = clamp(rng.gauss(base - 15, 12) + (bias === d ? 15 : 0), 5, 99);
    return [d, Math.round(v)];
  })) as Record<Discipline, number>;
  const main = bias ?? rng.pick(DISCIPLINES);
  skills[main] = clamp(skills[main] + 10, 5, 99);
  const salaryByRole: Record<StaffRole, number> = { junior: 280, mid: 440, senior: 650, lead: 860, director: 1100 };
  return {
    id: uid("staff"),
    name: `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`,
    role,
    skills,
    traits: {
      ego: clamp(rng.gauss(40, 20), 0, 100),
      workEthic: clamp(rng.gauss(60, 18), 0, 100),
      creativity: clamp(rng.gauss(55, 20), 0, 100),
      efficiency: clamp(rng.gauss(55, 18), 0, 100),
      burnoutTol: clamp(rng.gauss(55, 20), 0, 100),
      reliability: clamp(rng.gauss(55, 18), 0, 100),
      collaboration: clamp(rng.gauss(55, 20), 0, 100),
      ambition: clamp(rng.gauss(50, 22), 0, 100),
      learningRate: clamp(rng.gauss(50, 18), 0, 100),
      burnoutResistance: clamp(rng.gauss(50, 18), 0, 100),
    },
    salary: Math.round(salaryByRole[role] * (0.8 + rng.next() * 0.5)),
    mood: 70,
    burnout: 10,
    loyalty: clamp(rng.gauss(55, 15), 0, 100),
    hiredWeek: week,
    contractEndWeek: week + 52 + rng.int(0, 52),
    goal: main,
    assignedProjectId: null,
  };
}

export function genGameTitle(rng: RngCtx): string {
  return `${rng.pick(GAME_TITLE_LEFT)} ${rng.pick(GAME_TITLE_RIGHT)}`;
}

export function genProject(rng: RngCtx, week: number, opts: {
  ownerStudioId: string; era: string; genre?: Genre; scope?: ScopeTier; publisherId?: string | null; platforms?: Platform[];
}): Project {
  const scope = opts.scope ?? rng.pick(["small","medium","large"] as ScopeTier[]);
  const genre = opts.genre ?? rng.pick(GENRES);
  const stageQuality = Object.fromEntries(PIPELINE.map(s => [s, 0])) as Record<ProjectStage, number>;
  const baseDefs = baseFeaturesFor(genre, scope, opts.era as any);
  const plannedFeatures: ProjectFeature[] = baseDefs.map(d => ({
    id: uid("feat"),
    catalogId: d.id,
    name: d.name,
    complexity: d.complexity,
    qualityBonus: d.qualityBonus,
    researched: true,
    researchProgress: 1,
    researchWeeks: 0,
    researchCost: 0,
  }));
  
  // Platform selection: allow explicit project choice, otherwise choose a default viable mix.
  const availablePlatforms = platformsAvailableInEra(opts.era as any);
  const selectedPlatforms: Platform[] = [];
  if (opts.platforms?.length) {
    selectedPlatforms.push(...opts.platforms.filter((pl) => availablePlatforms.includes(pl)));
  }
  if (selectedPlatforms.length === 0) {
      if (availablePlatforms.includes("pc")) selectedPlatforms.push("pc");
      else if (availablePlatforms.length) selectedPlatforms.push(availablePlatforms[0]);
      else selectedPlatforms.push("pc");
      const secondary = availablePlatforms.filter((p) => p !== selectedPlatforms[0]);
      if (secondary.length > 0) {
        if (scope === "small" && availablePlatforms.includes("mobile") && rng.chance(0.4)) {
          selectedPlatforms.push("mobile");
        } else {
          selectedPlatforms.push(rng.pick(secondary));
        }
      }
    }
  return {
    id: uid("proj"),
    title: genGameTitle(rng),
    genre,
    scope,
    startedWeek: week,
    stage: "concept",
    stageProgress: 0,
    stageQuality,
    plannedFeatures,
    cutFeatureIds: [],
    budget: 0,
    publisherId: opts.publisherId ?? null,
    marketingSpend: 0,
    reviewScore: null,
    unitsSold: 0,
    weeksSinceLaunch: 0,
    identityTags: [],
    era: opts.era,
    ownerStudioId: opts.ownerStudioId,
    lastWeekReport: null,
    weeklyReports: [],
    scheduledReleaseWeek: null,
    marketingPlan: [],
    preLaunchHype: 0,
    campaigns: [], releasePlan: { channels: [], preRelease: "none", pricing: "standard", edition: "standard", postLaunch: "none" },
    selectedPlatforms,
    bugCount: 0,
    bugSeverity: { minor: 0, major: 0, critical: 0 },
    technicalDebt: Math.round(rng.gauss(5, 3)),
    qaInvestment: 0,
    engineStability: 50,
    engineId: null,
    patchPolicy: "none",
    refundsPaid: 0,
    postLaunchPatchesShipped: 0,
    franchiseId: null,
    numInSeries: 1,
    dlcs: [],
    fanbaseBoost: 0,
    productionEvents: [],
    exclusivityPlatform: null,
    platformHypeBoost: 0,
  };
}

function currentYear(s: GameState): number {
  return s.startYear + Math.floor(s.week / 52);
}

function log(s: GameState, kind: any, text: string) {
  s.log.unshift({ week: s.week, kind, text });
  if (s.log.length > 500) s.log.length = 500;
}

function projectFeatureStats(p: Project) {
  const keptFeatures = p.plannedFeatures.filter((f) => !p.cutFeatureIds.includes(f.id));
  const researchedFeatures = keptFeatures.filter((f) => f.researched);
  const pendingResearchFeatures = keptFeatures.filter((f) => !f.researched);
  const complexityLoad = keptFeatures.reduce((sum, feature) => sum + feature.complexity, 0);
  const baselineComplexity = Math.max(4, (SCOPE_FEATURE_COUNT[p.scope] ?? 6) * 1.5);
  const complexityMultiplier = Math.max(0.6, complexityLoad / baselineComplexity);

  return {
    keptFeatures,
    researchedFeatures,
    pendingResearchFeatures,
    complexityLoad,
    complexityMultiplier,
  };
}

function platformDevelopmentPenalty(p: Project): number {
  if (!p.selectedPlatforms?.length) return 1;
  const avgDevCost = p.selectedPlatforms.reduce((sum, platform) => sum + getPlatformConfig(platform).devCost, 0) / p.selectedPlatforms.length;
  return clamp(avgDevCost, 0.8, 2.0);
}

function platformCertificationFactor(p: Project): number {
  if (!p.selectedPlatforms?.length) return 1;
  const avgCertification = p.selectedPlatforms.reduce((sum, platform) => sum + getPlatformConfig(platform).certificationDays, 0) / p.selectedPlatforms.length;
  return 1 + (avgCertification / 14);
}

function projectedReviewScore(s: GameState, p: Project): number | null {
  if (p.reviewScore != null) return p.reviewScore;

  let weightedQuality = 0;
  let weightTotal = 0;
  for (const stage of PIPELINE) {
    const weight = REVIEW_STAGE_WEIGHTS[stage] ?? 0;
    if (!weight) continue;
    weightedQuality += p.stageQuality[stage] * weight;
    weightTotal += weight;
  }

  // Base raw quality (0..100) — but compressed: very few games are masterpieces.
  // A perfect production gives ~85, leaving headroom for marketing/features to push higher.
  const rawQ = weightedQuality / Math.max(0.001, weightTotal);
  let score = 25 + rawQ * 0.65; // 25..90 envelope from raw stage quality

  const eraBias = ERA_GENRE_BIAS[s.market.era as keyof typeof ERA_GENRE_BIAS] ?? {};
  score += ((eraBias[p.genre] ?? 1) - 1) * 6; // was 10

  const { researchedFeatures } = projectFeatureStats(p);
  const featureQuality = researchedFeatures.reduce((sum, feature) => sum + feature.qualityBonus, 0);
  score += Math.min(10, featureQuality * 0.18); // was cap 25 @ 0.4
  score -= Math.max(0, p.cutFeatureIds.length - 1) * 2.5;
  score -= Math.min(28, p.bugCount * 0.22 + p.technicalDebt * 0.18);
  score += Math.min(6, p.engineStability / 20); // was cap 10 @ /15

  if (p.ownerStudioId === s.player.id) {
    const tags = IDENTITY_TAGS_FROM_PROJECT({ genre: p.genre, scope: p.scope, reviewScore: 70 });
    // Identity influences scores (up to ±10, was ±15)
    for (const t of tags) score += (s.player.identityVector[t] ?? 0) * 0.1;
    if (p.identityTags.includes("polished") && s.player.identityVector["buggy-ambitious"] > 30) score -= 8;
    if (p.identityTags.includes("experimental") && s.player.identityVector["reliable-rpg"] > 40) score -= 6;

    // --- Inexperience penalty ---
    // Rookie studios get critically dismissed. Easing off as catalog grows.
    const shipped = s.player.shippedProjectIds.length;
    const rookiePenalty = shipped === 0 ? 14 : shipped === 1 ? 9 : shipped === 2 ? 5 : shipped < 5 ? 2 : 0;
    score -= rookiePenalty;

    // Studio reputation softly raises the score ceiling.
    // Low rep (≤20) caps reviews at ~78; rep 100 lifts cap to 100.
    const repCap = 78 + Math.min(22, s.player.reputation * 0.22);
    if (score > repCap) score = repCap - (score - repCap) * 0.15;

    // Overscoped solo / understaffed projects can't earn a masterpiece.
    const team = s.staff.filter((st) => st.assignedProjectId === p.id).length;
    const expectedTeam = p.scope === "small" ? 2 : p.scope === "medium" ? 5 : p.scope === "large" ? 9 : 14;
    if (team > 0 && team < expectedTeam) {
      const understaff = (expectedTeam - team) / expectedTeam; // 0..1
      score -= understaff * 12;
    }
  }

  return clamp(Math.round(score), 1, 100);
}


function pushWeekReport(p: Project, report: ProjectWeekReport) {
  p.lastWeekReport = report;
  p.weeklyReports.unshift(report);
  if (p.weeklyReports.length > 20) p.weeklyReports.length = 20;
}

function reportBlockedProject(s: GameState, p: Project, blockedReason: string, teamSize: number) {
  const { keptFeatures, researchedFeatures, pendingResearchFeatures, complexityLoad, complexityMultiplier } = projectFeatureStats(p);
  const workTarget = STAGE_WORK_BUDGET[p.scope]?.[p.stage] ?? 0;
  pushWeekReport(p, {
    week: s.week,
    stage: p.stage,
    teamSize,
    blockedReason,
    staffContribution: 0,
    workTarget,
    complexityLoad,
    complexityMultiplier,
    progressDelta: 0,
    stageProgressAfter: p.stageProgress,
    stageQualityGain: 0,
    stageQualityAfter: p.stageQuality[p.stage] ?? 0,
    activeFeatures: keptFeatures.length,
    researchedFeatures: researchedFeatures.length,
    pendingResearchFeatures: pendingResearchFeatures.length,
    researchProgressDelta: 0,
    researchCompleted: [],
    projectedReview: projectedReviewScore(s, p),
    marketingSpend: p.marketingSpend,
  });
}

// ---------- 1. Tech-era system (yearly) ----------

export function techEraSystem(s: GameState, ctx: SysCtx) {
  const year = currentYear(s);
  let target = s.market.era;
  for (const e of ERA_TIMELINE) if (year >= e.startYear) target = e.era;
  if (target !== s.market.era) {
    s.market.era = target;
    s.market.yearsSinceEraShift = 0;
    log(s, "era", `Industry has entered the ${target} era.`);
    // Reset genre demand from era bias
    const next: Record<Genre, number> = { ...s.market.genreDemand };
    for (const g of GENRES) next[g] = 1;
    const bias = ERA_GENRE_BIAS[target] ?? {};
    for (const k of Object.keys(bias) as Genre[]) next[k] = bias[k]!;
    s.market.genreDemand = next;
  }
  if (s.week % 52 === 0 && s.week > 0) s.market.yearsSinceEraShift += 1;
  
  // Genre demand volatility: semi-annual random walk (+/- 5% per cycle)
  if (s.week % 26 === 0 && s.week > 0) {
    for (const g of GENRES) {
      const drift = ctx.rng.gauss(0, 0.04);
      s.market.genreDemand[g] = clamp(s.market.genreDemand[g] + drift, 0.5, 1.8);
    }
  }
}

// ---------- 2. Staff system ----------

export function staffSystem(s: GameState, ctx: SysCtx) {
  for (const st of s.staff) {
    // Burnout grows when assigned to a project, decays when idle
    if (st.assignedProjectId) {
      const stress = (100 - st.traits.burnoutTol) / 100;
      st.burnout = clamp(st.burnout + 0.6 + stress * 0.5, 0, 100);
      st.mood = clamp(st.mood - 0.2, 0, 100);
    } else {
      st.burnout = clamp(st.burnout - 1.2, 0, 100);
      st.mood = clamp(st.mood + 0.5, 0, 100);
    }
    // Yearly skill drift toward goal
    if (s.week % 52 === 0 && s.week > 0) {
      const baseGrowth = ctx.rng.int(1, 4);
      // Mentorship bonus: if senior+ with junior on same project, both grow faster
      let mentorshipBonus = 1;
      if ((st.role === "senior" || st.role === "lead") && st.assignedProjectId) {
        const juniors = s.staff.filter(o => 
          o.assignedProjectId === st.assignedProjectId && 
          (o.role === "junior" || o.role === "mid") &&
          o.id !== st.id
        );
        if (juniors.length > 0) mentorshipBonus = 1.5;
      }
      st.skills[st.goal] = clamp(st.skills[st.goal] + Math.round(baseGrowth * mentorshipBonus), 0, 99);
    }
    // Quit checks
    if (st.burnout > 85 && ctx.rng.chance(0.05)) {
      st.assignedProjectId = null;
      st.mood = clamp(st.mood - 30, 0, 100);
      log(s, "fire", `${st.name} took stress leave (burnout ${Math.round(st.burnout)}).`);
    }
    if (st.contractEndWeek <= s.week && ctx.rng.chance(0.2 - st.loyalty / 500)) {
      // Contract ended; not auto-renewed
      // (keep them: simpler v1 — auto-renew on same terms)
      st.contractEndWeek = s.week + 52;
    }
    
    // Quarterly poaching checks: high-rep staff get offers from competitors
    if (s.week % 13 === 0 && s.week > 0 && st.role !== "director") {
      const staffQuality = Object.values(st.skills).reduce((a, b) => a + b) / 6;
      const poachedChance = (st.burnout / 100) * (staffQuality / 70) * 0.15;
      if (ctx.rng.chance(poachedChance)) {
        // Loyalty check: stay or jump?
        if (st.loyalty < 40 + ctx.rng.int(-15, 15)) {
          st.assignedProjectId = null;
          st.loyalty = clamp(st.loyalty - 20, 0, 100);
          log(s, "fire", `${st.name} accepted a job offer elsewhere (loyalty ${Math.round(st.loyalty)}).`);
        } else {
          st.mood = clamp(st.mood + 5, 0, 100);
          st.loyalty = clamp(st.loyalty + 10, 0, 100);
          log(s, "info", `${st.name} received a job offer but stayed loyal (+10 loyalty).`);
        }
      }
    }
  }
}

// ---------- 3. Project pipeline system ----------

export function projectPipelineSystem(s: GameState, ctx: SysCtx) {
  for (const p of s.projects) {
    if (p.ownerStudioId !== s.player.id) continue;
    if (p.stage === "cancelled") {
      reportBlockedProject(s, p, "Project is no longer in active development.", 0);
      continue;
    }
    if (p.stage === "launched" || p.stage === "postlaunch") continue;
    const team = s.staff.filter(st => st.assignedProjectId === p.id);
    if (team.length === 0) {
      reportBlockedProject(s, p, "No staff assigned to this project.", 0);
      continue;
    }

    const stageWeights = STAGE_DISCIPLINE_WEIGHT[p.stage] ?? {};
    const budgetWeeks = (STAGE_WORK_BUDGET[p.scope]?.[p.stage] ?? 8);

    // Compute weekly progress as weighted skill sum scaled by budget
    let staffWeekContribution = 0;
    let qualitySum = 0;
    // Track mentorship opportunities
    const seniors = team.filter(st => st.role === "senior" || st.role === "lead");
    const juniors = team.filter(st => st.role === "junior" || st.role === "mid");
    for (const st of team) {
      const eff = (1 - st.burnout / 200) * (0.6 + st.traits.efficiency / 200);
      let contrib = 0;
      let qual = 0;
      for (const d of DISCIPLINES) {
        const w = stageWeights[d] ?? 0;
        if (!w) continue;
        contrib += w * (st.skills[d] / 60) * eff;
        qual += w * (st.skills[d] * 0.6 + st.traits.creativity * 0.4);
      }
      // Mentorship active bonus: juniors with seniors on team get +20% progress
      if (juniors.includes(st) && seniors.length > 0) {
        contrib *= 1.2;
      }
      staffWeekContribution += contrib;
      qualitySum += qual;
      p.budget += st.salary;
    }

    // Required work scales with feature complexity (only kept/researched features count toward work).
    const { keptFeatures, researchedFeatures, pendingResearchFeatures, complexityLoad, complexityMultiplier } = projectFeatureStats(p);
    const platformPenalty = platformDevelopmentPenalty(p);
    const certificationFactor = p.stage === "cert" ? platformCertificationFactor(p) : 1;

    // Engine effect on dev speed: better tooling + maturity speeds production.
    const engine = p.engineId ? s.engines.find(e => e.id === p.engineId) ?? null : null;
    const toolingMult = engine ? (0.7 + (engine.tooling * 0.6 + engine.maturity * 0.4) / 200) : 0.85;

    const progressDelta = (staffWeekContribution * 4.5 * toolingMult) / (budgetWeeks * complexityMultiplier * platformPenalty * certificationFactor);
    p.stageProgress = clamp(p.stageProgress + progressDelta, 0, 1);

    let qualityDelta = (qualitySum / Math.max(1, team.length)) * progressDelta * 0.85;
    // Engine capability acts as a soft ceiling for stage quality
    if (engine) {
      const ceiling = 40 + engine.capability * 0.6; // 40..100
      if (p.stageQuality[p.stage] > ceiling - 10) qualityDelta *= 0.4;
      const compatBonus = engine.genreCompat[p.genre] ?? 0;
      qualityDelta *= 1 + compatBonus;
    }
    const avgCreativity = team.reduce((sum, st) => sum + st.traits.creativity, 0) / Math.max(1, team.length);
    const avgEgo = team.reduce((sum, st) => sum + st.traits.ego, 0) / Math.max(1, team.length);
    qualityDelta *= (0.8 + avgCreativity / 250);
    if (avgEgo > 70) qualityDelta *= 0.95;

    // ---- BUG GENERATION ----
    // Rushing pressure: team smaller than scope expects → more bugs.
    const expectedTeam = p.scope === "small" ? 3 : p.scope === "medium" ? 6 : p.scope === "large" ? 10 : 16;
    const rushing = Math.max(0, (expectedTeam - team.length) / expectedTeam); // 0..1
    const qaFocus = stageWeights.qa ?? 0;
    const engineStab = engine ? engine.stability / 100 : 0.4;
    const engineMat = engine ? engine.maturity / 100 : 0.3;
    const bugBase = 0.6
      + (1 - engineStab) * 0.5
      + (1 - engineMat) * 0.4
      + Math.max(0, complexityMultiplier - 1) * 0.4
      + rushing * 0.7
      + p.technicalDebt / 200;
    let bugDelta = progressDelta * bugBase * (p.stage === "production" ? 1.2 : p.stage === "alpha" ? 0.9 : p.stage === "beta" ? 0.5 : 0.3);

    // Polish / cert REMOVE bugs (diminishing returns: harder to squash as count drops)
    if (p.stage === "polish" || p.stage === "cert") {
      const fixPower = (qaFocus + 0.25) * team.length * progressDelta * 6;
      // Diminishing: ratio of bugs/(bugs+30)
      const fixable = (p.bugCount / (p.bugCount + 30)) * fixPower;
      bugDelta -= fixable;
    }

    // Distribute new bugs across severity buckets — most minor, fewer major, rare critical.
    if (bugDelta > 0) {
      const fresh = bugDelta;
      const critFrac = 0.06 + (1 - engineStab) * 0.10 + rushing * 0.05;
      const majorFrac = 0.22 + (1 - engineMat) * 0.10;
      p.bugSeverity.critical += fresh * critFrac;
      p.bugSeverity.major += fresh * majorFrac;
      p.bugSeverity.minor += fresh * (1 - critFrac - majorFrac);
    } else if (bugDelta < 0) {
      // Fix minor first, then major, then critical (critical hardest to find)
      let remaining = -bugDelta;
      const fixMinor = Math.min(p.bugSeverity.minor, remaining * 0.75);
      p.bugSeverity.minor -= fixMinor; remaining -= fixMinor;
      const fixMajor = Math.min(p.bugSeverity.major, remaining * 0.85);
      p.bugSeverity.major -= fixMajor; remaining -= fixMajor;
      const fixCrit = Math.min(p.bugSeverity.critical, remaining * 0.5);
      p.bugSeverity.critical -= fixCrit;
    }
    p.bugSeverity.minor = Math.max(0, p.bugSeverity.minor);
    p.bugSeverity.major = Math.max(0, p.bugSeverity.major);
    p.bugSeverity.critical = Math.max(0, p.bugSeverity.critical);
    p.bugCount = p.bugSeverity.minor + p.bugSeverity.major + p.bugSeverity.critical;

    if (p.stage === "alpha" || p.stage === "beta") {
      qualityDelta *= 0.95;
      p.technicalDebt = clamp(p.technicalDebt + Math.max(0, 0.5 - qaFocus) * 1.2, 0, 100);
    }
    if (p.stage === "polish" || p.stage === "cert") {
      qualityDelta *= 1.05;
      p.technicalDebt = clamp(p.technicalDebt - qaFocus * 0.7, 0, 100);
    }

    p.stageQuality[p.stage] = clamp(p.stageQuality[p.stage] + qualityDelta, 0, 100);
    p.engineStability = engine ? Math.round(engine.stability * 0.5 + engine.maturity * 0.5) : 40;

    // Advance research on in-progress features (production+ stages only)
    let researchProgressDelta = 0;
    const researchCompleted: string[] = [];
    if (p.stage === "production" || p.stage === "polish") {
      for (const f of p.plannedFeatures) {
        if (f.researched || p.cutFeatureIds.includes(f.id)) continue;
        const inc = team.length / Math.max(1, f.researchWeeks);
        researchProgressDelta += inc;
        f.researchProgress = clamp(f.researchProgress + inc, 0, 1);
        if (f.researchProgress >= 1) {
          f.researched = true;
          researchCompleted.push(f.name);
          log(s, "info", `${p.title}: feature “${f.name}” completed research.`);
        }
      }
    }

    pushWeekReport(p, {
      week: s.week,
      stage: p.stage,
      teamSize: team.length,
      blockedReason: null,
      staffContribution: Number(staffWeekContribution.toFixed(2)),
      workTarget: budgetWeeks,
      complexityLoad,
      complexityMultiplier: Number(complexityMultiplier.toFixed(2)),
      progressDelta: Number(progressDelta.toFixed(3)),
      stageProgressAfter: Number(p.stageProgress.toFixed(3)),
      stageQualityGain: Number(qualityDelta.toFixed(2)),
      stageQualityAfter: Number(p.stageQuality[p.stage].toFixed(2)),
      activeFeatures: keptFeatures.length,
      researchedFeatures: researchedFeatures.length,
      pendingResearchFeatures: pendingResearchFeatures.length,
      researchProgressDelta: Number(researchProgressDelta.toFixed(3)),
      researchCompleted,
      projectedReview: projectedReviewScore(s, p),
      marketingSpend: p.marketingSpend,
    });

    if (p.stageProgress >= 1) {
      const idx = PIPELINE.indexOf(p.stage);
      const next = PIPELINE[idx + 1];
      if (next === "launched") {
        // Honor scheduled release week — hold at cert until window arrives
        if (p.scheduledReleaseWeek != null && p.scheduledReleaseWeek > s.week) {
          p.stageProgress = 1;
          // Keep polishing: tiny extra quality each week of hold
          p.stageQuality.polish = clamp(p.stageQuality.polish + 0.5, 0, 100);
          continue;
        }
        // Cut any unresearched features at launch (count as scope cuts)
        for (const f of p.plannedFeatures) {
          if (!f.researched && !p.cutFeatureIds.includes(f.id)) p.cutFeatureIds.push(f.id);
        }
        p.stage = "launched";
        p.stageProgress = 0;
        log(s, "ship", `${p.title} launched.`);
      } else if (next) {
        log(s, "info", `${p.title} advanced to ${STAGE_NAMES_LC[next]}.`);
        p.stage = next;
        p.stageProgress = 0;
      }
    }
  }
}

// ---------- 3b. Release scheduling system ----------
// Processes marketingPlan entries (pre and post launch) and forces launch when scheduled week arrives.
export function releaseSystem(s: GameState, _ctx: SysCtx) {
  for (const p of s.projects) {
    if (p.ownerStudioId !== s.player.id) continue;
    if (p.stage === "cancelled") continue;

    // Spend any marketing scheduled for this week
    for (const entry of p.marketingPlan) {
      if (entry.spent) continue;
      if (entry.week !== s.week) continue;
      const amount = Math.min(entry.amount, Math.max(0, s.player.cash));
      if (amount <= 0) { entry.spent = true; continue; }
      s.player.cash -= amount;
      p.marketingSpend += amount;
      entry.spent = true;
      // Pre-launch spending builds hype (anticipation)
      if (p.stage !== "launched" && p.stage !== "postlaunch") {
        p.preLaunchHype = clamp(p.preLaunchHype + amount / 4000, 0, 100);
      }
      log(s, "info", `Marketing spend $${amount.toLocaleString()} on ${p.title}.`);
    }

    // Force-launch when window arrives if held at cert
    if (
      p.stage === "cert" &&
      p.stageProgress >= 1 &&
      p.scheduledReleaseWeek != null &&
      s.week >= p.scheduledReleaseWeek
    ) {
      for (const f of p.plannedFeatures) {
        if (!f.researched && !p.cutFeatureIds.includes(f.id)) p.cutFeatureIds.push(f.id);
      }
      p.stage = "launched";
      p.stageProgress = 0;
      log(s, "ship", `${p.title} launched on schedule.`);
    }
  }
}

// ---------- 3c. Marketing campaign system ----------
// Processes active campaigns and calculates their hype contribution
export function marketingCampaignSystem(s: GameState, ctx: SysCtx) {
  for (const p of s.projects) {
    if (p.ownerStudioId !== s.player.id) continue;
    if (p.stage === "cancelled" || p.stage === "launched" || p.stage === "postlaunch") continue;
    
    for (const camp of p.campaigns) {
      if (!camp.active) continue;
      
      // Check if campaign duration expired
      const weeksElapsed = s.week - camp.launchedWeek;
      if (weeksElapsed >= camp.durationWeeks) {
        camp.active = false;
        continue;
      }
      
      // Calculate campaign effectiveness based on genre and identity fit
      const def = getCampaignDef(camp.type);
      if (!def) continue;
      
      let effectiveness = 0.4; // base 0.4 (40% of budget converted to hype)
      
      // Genre bonus: up to +50% effectiveness
      effectiveness += (def.genreBonus[p.genre] ?? 0) * 0.5;
      
      // Identity bonus: studio identity affecting campaign fit
      for (const tag of Object.keys(def.identityBonus) as IdentityTag[]) {
        const studioIdentityStrength = (s.player.identityVector[tag] ?? 0) / 100; // 0..1
        effectiveness += studioIdentityStrength * (def.identityBonus[tag] ?? 0) * 0.3;
      }
      
      // Randomness: ±15% variance
      effectiveness *= (0.85 + ctx.rng.next() * 0.3);
      effectiveness = clamp(effectiveness, 0.1, 1.0);
      
      camp.effectiveness = effectiveness;
      
      // Calculate weekly hype gain (total budget / duration weeks * effectiveness)
      const weeklyHypeGain = (camp.budget / camp.durationWeeks / 1000) * effectiveness;
      camp.hypeGenerated += weeklyHypeGain;
      p.preLaunchHype = clamp(p.preLaunchHype + weeklyHypeGain, 0, 100);
    }
  }
}

// ---------- 4. Finance system ----------

export function financeSystem(s: GameState, _ctx: SysCtx) {
  const cashBefore = s.player.cash;
  // Pay salaries weekly (regardless of assignment — salaries are already real)
  let salaries = 0;
  for (const st of s.staff) salaries += st.salary;
  const expenses = salaries + s.player.weeklyOverhead;
  s.player.cash -= expenses;

  // Milestone payments due
  let milestoneRevenue = 0;
  for (const c of s.contracts) {
    const project = s.projects.find(p => p.id === c.projectId);
    if (!project) continue;
    for (const m of c.milestones) {
      if (m.paid) continue;
      const reachedIdx = PIPELINE.indexOf(project.stage);
      const milestoneIdx = PIPELINE.indexOf(m.atStage);
      if (reachedIdx >= milestoneIdx) {
        s.player.cash += m.payment;
        milestoneRevenue += m.payment;
        m.paid = true;
        log(s, "publisher", `Milestone payment $${m.payment.toLocaleString()} received for ${project.title}.`);
      }
    }
  }

  // Weekly history snapshot for charts.
  const salesRevenue = Math.max(0, s.player.cash - cashBefore + expenses - milestoneRevenue);
  const totalRevenue = salesRevenue + milestoneRevenue;
  const activeProjects = s.projects.filter(p =>
    p.ownerStudioId === s.player.id &&
    p.stage !== "launched" && p.stage !== "postlaunch" && p.stage !== "cancelled",
  ).length;
  const weekUnits = (s as any).__weekUnits ?? 0;
  (s as any).__weekUnits = 0;
  const rivalReleasesThisYear = s.projects.filter(p =>
    p.ownerStudioId !== s.player.id && p.stage === "launched" && p.weeksSinceLaunch <= 1,
  ).length;
  const recentRivalScores = s.projects
    .filter(p => p.ownerStudioId !== s.player.id && p.reviewScore != null)
    .slice(-16)
    .map(p => p.reviewScore!);
  const rivalAvg = recentRivalScores.length
    ? Math.round(recentRivalScores.reduce((a, b) => a + b, 0) / recentRivalScores.length)
    : 0;

  s.weeklyHistory.push({
    week: s.week,
    cash: Math.round(s.player.cash),
    revenue: Math.round(totalRevenue),
    expenses: Math.round(expenses),
    units: weekUnits,
    reputation: Math.round(s.player.reputation),
    staffCount: s.staff.length,
    activeProjects,
    rivalReleases: rivalReleasesThisYear,
    rivalAvgReview: rivalAvg,
  });
  // Keep ~5 years of weekly history
  if (s.weeklyHistory.length > 260) s.weeklyHistory.splice(0, s.weeklyHistory.length - 260);

  // Bankruptcy
  if (s.player.cash < -50000 && !s.gameOver) {
    s.gameOver = { reason: "Bankruptcy — cash reserves exhausted.", week: s.week };
    log(s, "bankrupt", "Studio has gone bankrupt.");
  }
}

// ---------- 5. Review + sales system ----------

export function reviewSystem(s: GameState, ctx: SysCtx) {
  for (const p of s.projects) {
    if (p.stage !== "launched" || p.reviewScore != null) continue;
    let projected: number;
    if (p.ownerStudioId === s.player.id) {
      projected = (projectedReviewScore(s, p) ?? 60) + releasePlanEffects(p).reviewMod;
    } else {
      // AI studios: reviews sit somewhere between the studio's quality FLOOR and CEILING.
      // The band is wide, and the *position* within it is deliberately high-variance so the
      // industry produces genuine duds, forgettable filler, solid hits AND masterpieces —
      // never a permanent cluster around the middle.
      const ai = s.aiStudios.find(a => a.id === p.ownerStudioId);
      const floor = ai?.qualityFloor ?? 35;
      const ceiling = ai?.qualityCeiling ?? 85;
      const consistency = ai?.consistency ?? 0.5;
      const rep = ai?.reputation ?? 30;
      const eraBias = ((ERA_GENRE_BIAS[s.market.era as keyof typeof ERA_GENRE_BIAS] ?? {})[p.genre] ?? 1);
      // Base position in band from reputation — good studios genuinely sit higher in their band.
      const repPos = clamp(0.22 + (rep / 100) * 0.62, 0.15, 0.9);
      // Era-fit shift: strong fit pushes up, poor fit drags down.
      const eraShift = (eraBias - 1) * 0.5;
      // Scope ambition: bigger swings on bigger bets.
      const scopeSwing = p.scope === "epic" ? 0.22 : p.scope === "large" ? 0.14 : p.scope === "medium" ? 0.08 : 0.04;
      // Production roll — sigma is large even for consistent studios, so nobody is predictable.
      const sigma = 0.16 + 0.45 * (1 - consistency) + scopeSwing;
      // Momentum: a studio on a hot streak ships better; one in a slump keeps slipping.
      const formShift = (ai?.form ?? 0) * 0.12;
      let pos = repPos + eraShift + formShift + ctx.rng.gauss(0, sigma);
      // Fat tails: rare "they cooked" / "development hell" outcomes push to the band edges.
      const tail = ctx.rng.next();
      const tailChance = 0.09 + (1 - consistency) * 0.10;
      if (tail < tailChance) pos = Math.max(pos, 0.82 + ctx.rng.next() * 0.22);       // breakout
      else if (tail > 1 - tailChance) pos = Math.min(pos, 0.05 + ctx.rng.next() * 0.2); // troubled
      // Allow slight overshoot past the band edges so scores aren't clipped into a plateau.
      pos = clamp(pos, -0.12, 1.12);
      projected = floor + pos * (ceiling - floor);
    }

    // Launch-state bug penalties (critical hits hardest)
    projected -= Math.min(35, p.bugSeverity.critical * 3.0 + p.bugSeverity.major * 0.8 + p.bugSeverity.minor * 0.1);
    // Critic noise: wider for unknown studios, tighter for established ones.
    const repFactor = p.ownerStudioId === s.player.id
      ? s.player.reputation
      : (s.aiStudios.find(a => a.id === p.ownerStudioId)?.reputation ?? 30);
    const noiseSigma = 7 - Math.min(4, repFactor / 25); // 7 → 3
    let finalScore = Math.round(projected + ctx.rng.gauss(0, noiseSigma));
    // No hard cap on AI review scores — a rival CAN ship a great game if the effort roll,
    // era-fit, and reputation all line up. Their band still biases them lower on average.
    p.reviewScore = clamp(finalScore, 1, 100);
    log(s, "review", `${p.title} reviewed: ${p.reviewScore}/100${p.bugSeverity.critical >= 1 ? ` — ${Math.round(p.bugSeverity.critical)} critical bug(s) reported` : ""}.`);


    if (p.ownerStudioId === s.player.id) {
      s.player.shippedProjectIds.push(p.id);
      const tags = IDENTITY_TAGS_FROM_PROJECT({ genre: p.genre, scope: p.scope, reviewScore: p.reviewScore });
      // Buggy launch identity
      if (p.bugSeverity.critical >= 2 || p.reviewScore < 50) tags.push("buggy-ambitious");
      p.identityTags = tags;
      for (const t of tags) s.player.identityVector[t] = (s.player.identityVector[t] ?? 0) + 5;
      s.player.reputation = clamp(s.player.reputation + (p.reviewScore - 60) / 5, 0, 100);
      // Engine matures from a successful ship
      if (p.engineId) {
        const eng = s.engines.find(e => e.id === p.engineId);
        if (eng) eng.maturity = clamp(eng.maturity + 6, 0, 100);
      }
      // Franchise: form on first ship of a title (auto-named after the game).
      // Sequels are attached to franchise at start; on launch, update fanbase + fatigue.
      if (!p.franchiseId && p.reviewScore >= 65) {
        const fr = {
          id: uid("fr"),
          name: p.title,
          ownerStudioId: s.player.id,
          genre: p.genre,
          installmentProjectIds: [p.id],
          fanbase: clamp((p.reviewScore - 50) * 0.6, 0, 60),
          fatigue: 10,
          lastReleaseWeek: s.week,
          createdWeek: s.week,
        };
        s.franchises.push(fr);
        p.franchiseId = fr.id;
        log(s, "ship", `${p.title} became a franchise (fanbase ${Math.round(fr.fanbase)}).`);
      } else if (p.franchiseId) {
        const fr = s.franchises.find(f => f.id === p.franchiseId);
        if (fr) {
          if (!fr.installmentProjectIds.includes(p.id)) fr.installmentProjectIds.push(p.id);
          // Sequel adds fanbase scaled by review; if too soon -> fatigue penalty
          const weeksSinceLast = fr.lastReleaseWeek != null ? s.week - fr.lastReleaseWeek : 9999;
          const tooSoon = weeksSinceLast < 78; // <1.5 years between installments
          const fanGain = (p.reviewScore - 55) * (tooSoon ? 0.25 : 0.7);
          fr.fanbase = clamp(fr.fanbase + fanGain, 0, 100);
          fr.fatigue = clamp(fr.fatigue + (tooSoon ? 25 : 6), 0, 100);
          fr.lastReleaseWeek = s.week;
          if (tooSoon) log(s, "review", `${p.title}: franchise fatigue spiked (sequel too soon).`);
        }
      }
      // Snapshot franchise fanbase into project's residual boost for sales math
      if (p.franchiseId) {
        const fr = s.franchises.find(f => f.id === p.franchiseId);
        if (fr) p.fanbaseBoost = clamp(fr.fanbase / 100, 0, 1);
      }
      for (const st of s.staff) if (st.assignedProjectId === p.id) st.assignedProjectId = null;
    } else {
      // Rival reputation drifts with their review performance
      const ai = s.aiStudios.find(a => a.id === p.ownerStudioId);
      if (ai) {
        ai.reputation = clamp(ai.reputation + (p.reviewScore - 60) / 6, 0, 100);
        // Tier promotion as reputation grows
        if (ai.tier === "indie" && ai.reputation > 55) ai.tier = "aa";
        else if (ai.tier === "aa" && ai.reputation > 78) ai.tier = "aaa";
      }
    }
  }
}

// Pure helper used both by salesSystem and by UI to preview a trajectory.
// Returns expected units for a single week (no RNG).

// ---------- Release plan effects (pre-release / launch / post-launch) ----------
// Pure: derives the multipliers a player's chosen release strategy applies.
export function releasePlanEffects(p: Project) {
  const plan = p.releasePlan;
  const eff = { marketingReach: 1, reviewMod: 0, priceMult: 1, unitsMult: 1, tailMult: 1, weeklyCost: 0 };
  if (!plan) return eff;
  for (const id of plan.channels) {
    const c = RELEASE_CHANNELS.find(x => x.id === id);
    if (c) eff.marketingReach += c.reach;
  }
  const pre = PRE_RELEASE_OPTIONS.find(o => o.id === plan.preRelease);
  if (pre) eff.reviewMod += pre.reviewMod;
  const price = PRICING_OPTIONS.find(o => o.id === plan.pricing);
  if (price) { eff.priceMult *= price.priceMult; eff.unitsMult *= price.unitsMult; }
  const ed = EDITION_OPTIONS.find(o => o.id === plan.edition);
  if (ed) { eff.priceMult *= ed.priceMult; eff.unitsMult *= ed.unitsMult; }
  const post = POST_LAUNCH_OPTIONS.find(o => o.id === plan.postLaunch);
  if (post) {
    eff.tailMult *= post.tailMult;
    eff.weeklyCost += post.weeklyCost;
    // Support programs slowly repair a rocky launch reputation-wise.
    if (p.weeksSinceLaunch > 8) eff.reviewMod += post.reviewRecovery * 0;
  }
  return eff;
}

export function expectedWeeklyUnits(s: GameState, p: Project, weeksSinceLaunchOverride?: number, marketingOverride?: number): number {
  const review = (p.reviewScore ?? projectedReviewScore(s, p) ?? 60) / 100;
  const demand = (s.market.genreDemand[p.genre] ?? 1);
  const repFactor = 0.5 + s.player.reputation / 100;
  const scopeBase: Record<ScopeTier, number> = { small: 24000, medium: 110000, large: 480000, epic: 1_800_000 };
  const marketing = marketingOverride ?? p.marketingSpend;
  const hype = 1 + p.preLaunchHype / 80;
  // Marketing has diminishing returns but a meaningful floor
  const rp = releasePlanEffects(p);
  const marketingMult = (1 + Math.log10(1 + marketing / 5000) * 0.55) * rp.marketingReach;
  const wordOfMouth = 0.6 + review * 0.9; // good reviews extend the tail
  
  // Platform multiplier: sum of install bases weighted by platform fit
  let platformMultiplier = 0;
  for (const platform of p.selectedPlatforms) {
    const config = getPlatformConfig(platform);
    // Platform fit based on genre and demographics
    let platformFit = 0.5; // base fit
    if (p.genre === "rpg" || p.genre === "strategy") platformFit += config.demographics.hardcore * 0.3;
    if (p.genre === "puzzle" || p.genre === "sim") platformFit += config.demographics.casual * 0.3;
    if (p.genre === "narrative" || p.genre === "horror") platformFit += config.demographics.indie * 0.2;
    platformFit = clamp(platformFit, 0.1, 1.0);
    
    // Install base contribution (normalized to PC baseline)
    const installBaseContribution = (config.installBase / 200) * platformFit;
    platformMultiplier += installBaseContribution;
  }
  // Normalize platform multiplier (PC-only = 1.0, multi-platform scales up)
  platformMultiplier = Math.max(0.5, platformMultiplier);

  // Franchise effects: live franchise fanbase (current value, not snapshot)
  let fanbaseMult = 1 + p.fanbaseBoost * 0.45; // residual snapshot at launch
  let fatiguePenalty = 1;
  if (p.franchiseId) {
    const fr = s.franchises.find(f => f.id === p.franchiseId);
    if (fr) {
      fanbaseMult = 1 + (fr.fanbase / 100) * 0.55;
      fatiguePenalty = 1 - (fr.fatigue / 100) * 0.35;
    }
  }
  // Sequel installment bonus — late entries inherit audience
  const seriesBonus = p.numInSeries > 1 ? 1 + Math.min(0.4, (p.numInSeries - 1) * 0.12) : 1;

  // Released add-ons renew interest in the base game. Patches have a modest
  // effect; paid DLC and full expansions have larger, longer campaigns.
  let dlcTailMult = 1;
  for (const dlc of p.dlcs) {
    if (dlc.status !== "released" || dlc.releasedWeek == null) continue;
    const wsr = s.week - dlc.releasedWeek;
    const maxWeeks = dlc.kind === "expansion" ? 40 : dlc.kind === "dlc" ? 20 : 8;
    if (wsr < 0 || wsr > maxWeeks) continue;
    const bump = dlc.kind === "expansion" ? 0.55 : dlc.kind === "dlc" ? 0.24 : 0.04;
    const halfLife = dlc.kind === "expansion" ? 16 : dlc.kind === "dlc" ? 7 : 3;
    dlcTailMult += bump * Math.pow(0.5, wsr / halfLife);
  }

  const peak = scopeBase[p.scope] * Math.pow(review, 1.4) * demand * repFactor * marketingMult * hype * platformMultiplier * fanbaseMult * fatiguePenalty * seriesBonus;
  const t = weeksSinceLaunchOverride ?? p.weeksSinceLaunch;
  // Long-tail: half-life 22..44 weeks (was 14..28). Big franchises and great reviews stretch tail.
  const halfLife = 22 + wordOfMouth * 18 + (p.fanbaseBoost * 8);
  const decay = Math.pow(0.5, t / halfLife);
  // Mild "release week bump" for opening
  const opening = t === 0 ? 1.4 : t <= 2 ? 1.15 : 1.0;
  // Release-window crowding: 2+ launches in a ±1w window split attention (opening only).
  let crowding = 1;
  if (t <= 1) {
    const myLaunch = s.week - p.weeksSinceLaunch;
    let competitors = 0;
    for (const other of s.projects) {
      if (other.id === p.id) continue;
      if (other.stage !== "launched" && other.stage !== "postlaunch") continue;
      const otherLaunch = s.week - other.weeksSinceLaunch;
      if (Math.abs(otherLaunch - myLaunch) <= 1) competitors++;
    }
    if (competitors > 0) crowding = Math.max(0.55, 1 - competitors * 0.15);
  }
  return Math.max(0, peak * decay * opening * dlcTailMult * crowding * rp.unitsMult * rp.tailMult * platformHolderMultiplier(s, p));
}


export function salesSystem(s: GameState, ctx: SysCtx) {
  let weekUnitsTotal = 0;
  for (const p of s.projects) {
    if (p.stage !== "launched" && p.stage !== "postlaunch") continue;
    p.weeksSinceLaunch += 1;

    if (p.ownerStudioId !== s.player.id) continue;
    const expected = expectedWeeklyUnits(s, p);
    const weekUnits = Math.max(0, Math.round(expected * (0.8 + ctx.rng.next() * 0.4)));
    p.unitsSold += weekUnits;
    weekUnitsTotal += weekUnits;
    const planEff = releasePlanEffects(p);
    const basePrice = p.scope === "small" ? 15 : p.scope === "medium" ? 30 : p.scope === "large" ? 50 : 60;
    const price = basePrice * planEff.priceMult;
    let revenue = weekUnits * price;
    // Post-launch support programs cost money every week they run.
    if (planEff.weeklyCost > 0 && p.weeksSinceLaunch <= 52) {
      s.player.cash -= planEff.weeklyCost;
      p.budget += planEff.weeklyCost;
    }
    // Critical bugs drive refunds (worst in opening weeks)
    if (p.bugSeverity.critical > 0 && p.weeksSinceLaunch <= 6) {
      const refundRate = Math.min(0.45, p.bugSeverity.critical * 0.04);
      const refund = revenue * refundRate;
      revenue -= refund;
      p.refundsPaid += refund;
    }
    // Royalty to engine licensor
    if (p.engineId) {
      const eng = s.engines.find(e => e.id === p.engineId);
      if (eng && eng.license === "licensed" && eng.royaltyPct > 0) {
        revenue *= (1 - eng.royaltyPct);
      }
    }
    const contract = s.contracts.find(c => c.projectId === p.id);
    if (contract) revenue *= (1 - contract.ipShare);
    s.player.cash += revenue;

    // Paid add-ons sell independently from the base game. DLC is a smaller,
    // high-attach digital purchase; expansions are pricier and have a longer tail.
    for (const dlc of p.dlcs) {
      if (dlc.status !== "released" || dlc.releasedWeek == null || dlc.kind === "patch") continue;
      const age = s.week - dlc.releasedWeek;
      if (age < 0) continue;
      const review = (p.reviewScore ?? 60) / 100;
      const installedBase = Math.max(0, p.unitsSold - weekUnits);
      const attachPool = dlc.kind === "expansion" ? installedBase * 0.18 : installedBase * 0.11;
      const halfLife = dlc.kind === "expansion" ? 18 : 8;
      const weeklyAddOnUnits = Math.max(0, Math.round(
        attachPool * (dlc.kind === "expansion" ? 0.075 : 0.11) * Math.pow(0.5, age / halfLife) * (0.55 + review * 0.7) * (0.85 + ctx.rng.next() * 0.3),
      ));
      dlc.unitsSold += weeklyAddOnUnits;
      let addOnRevenue = weeklyAddOnUnits * dlc.unitPrice;
      if (contract) addOnRevenue *= (1 - contract.ipShare);
      dlc.revenue += addOnRevenue;
      s.player.cash += addOnRevenue;
    }

    pushWeekReport(p, {
      week: s.week,
      stage: p.stage,
      teamSize: 0,
      blockedReason: null,
      staffContribution: 0,
      workTarget: 0,
      complexityLoad: 0,
      complexityMultiplier: 0,
      progressDelta: 0,
      stageProgressAfter: p.stageProgress,
      stageQualityGain: 0,
      stageQualityAfter: p.reviewScore ?? 0,
      activeFeatures: p.plannedFeatures.filter(f => !p.cutFeatureIds.includes(f.id)).length,
      researchedFeatures: p.plannedFeatures.filter(f => !p.cutFeatureIds.includes(f.id) && f.researched).length,
      pendingResearchFeatures: p.plannedFeatures.filter(f => !p.cutFeatureIds.includes(f.id) && !f.researched).length,
      researchProgressDelta: 0,
      researchCompleted: [],
      projectedReview: p.reviewScore,
      marketingSpend: p.marketingSpend,
    });

    // Long tail: 52 weeks before retiring to postlaunch idle
    if (p.stage === "launched" && p.weeksSinceLaunch >= 12) {
      p.stage = "postlaunch";
      log(s, "ship", `${p.title} entering long tail. Units to date: ${p.unitsSold.toLocaleString()}.`);
    }
    // Stop accruing once trickle is negligible (after ~104 weeks or under 10 units/wk)
    if (p.weeksSinceLaunch > 104 || (p.weeksSinceLaunch > 24 && expected < 10)) {
      // Keep stage as postlaunch but skip future processing by not advancing weeksSinceLaunch logic
      // (we just let it be — expected will round to 0)
    }
  }
  // Stash this tick's unit total so financeSystem can record it.
  (s as any).__weekUnits = weekUnitsTotal;
}

// ---------- 6. Publisher offers (player decides) ----------

export function publisherOfferSystem(s: GameState, ctx: SysCtx) {
  // Expire stale offers
  s.publisherOffers = s.publisherOffers.filter(o => {
    if (s.week > o.expiresWeek) {
      const proj = s.projects.find(p => p.id === o.projectId);
      const pub = s.publishers.find(p => p.id === o.publisherId);
      if (proj && pub) log(s, "publisher", `${pub.name}'s offer for ${proj.title} expired.`);
      return false;
    }
    // Drop offers whose project no longer qualifies
    const proj = s.projects.find(p => p.id === o.projectId);
    if (!proj || proj.publisherId || proj.stage === "cancelled" || proj.stage === "launched" || proj.stage === "postlaunch") return false;
    return true;
  });

  if (s.player.tier === "solo" && s.player.reputation < 15) return;
  if (!ctx.rng.chance(0.06)) return;
  const candidate = s.projects.find(p =>
    p.ownerStudioId === s.player.id && !p.publisherId &&
    (p.stage === "concept" || p.stage === "prototype" || p.stage === "preprod") &&
    p.scope !== "small" &&
    !s.publisherOffers.some(o => o.projectId === p.id),
  );
  if (!candidate) return;
  const pub = ctx.rng.pick(s.publishers);
  if (!pub) return;
  const baseAdvance = candidate.scope === "medium" ? 80000 : candidate.scope === "large" ? 260000 : 650000;
  const repFactor = 0.7 + s.player.reputation / 120 + (s.player.prestigeScore / 1000) * 0.3;
  const genreFit = pub.prefersGenres.includes(candidate.genre) ? 1.25 : 0.9;
  const advance = Math.round(baseAdvance * repFactor * genreFit);
  // Better publishers / better fit ask for less IP share
  const ipShare = clamp(0.55 - (pub.reputation / 400) - (genreFit > 1 ? 0.05 : 0), 0.2, 0.65);
  const offer: PublisherOffer = {
    id: uid("offer"),
    publisherId: pub.id,
    projectId: candidate.id,
    advance,
    ipShare,
    exclusivity: ctx.rng.chance(0.4),
    marketingCommit: Math.round(advance * 0.4),
    milestones: [
      { atStage: "preprod",    payment: Math.round(advance * 0.2) },
      { atStage: "production", payment: Math.round(advance * 0.3) },
      { atStage: "polish",     payment: Math.round(advance * 0.3) },
      { atStage: "launched",   payment: Math.round(advance * 0.2) },
    ],
    expiresWeek: s.week + 8,
  };
  s.publisherOffers.push(offer);
  log(s, "publisher", `${pub.name} offered $${advance.toLocaleString()} for ${candidate.title} (${Math.round(ipShare*100)}% IP). 8w to decide.`);
}

// Back-compat alias for tick.ts
export const publisherSystem = publisherOfferSystem;

export function publisherContractSystem(s: GameState, ctx: SysCtx) {
  for (const c of s.contracts) {
    if (c.terminated) continue;
    const p = s.projects.find(x => x.id === c.projectId);
    if (!p) { c.terminated = true; continue; }
    const pub = s.publishers.find(x => x.id === c.publisherId);
    const currentStageIndex = PIPELINE.indexOf(p.stage);

    // Pay milestones when reached
    for (const m of c.milestones) {
      if (m.paid) continue;
      const stageIndex = PIPELINE.indexOf(m.atStage);
      if (currentStageIndex >= stageIndex) {
        m.paid = true;
        s.player.cash += m.payment;
        if (pub) pub.relationship = clamp(pub.relationship + 2, -100, 100);
        s.log.unshift({ week: s.week, kind: "publisher", text: `${pub?.name ?? "Publisher"} paid milestone ${m.atStage} for ${p.title}: $${m.payment.toLocaleString()}.` });
      }
    }

    // Weekly marketing commit from publisher (only before launch)
    if (p.stage !== "launched" && p.stage !== "postlaunch" && p.stage !== "cancelled") {
      if (c.marketingCommit > 0 && s.week % 4 === 0) {
        const amt = c.marketingCommit / 4;
        p.marketingSpend += amt;
        p.preLaunchHype = clamp(p.preLaunchHype + amt / 4000, 0, 100);
      }
    }

    // Recoupment: publisher takes share of revenue until advance is paid back
    if (p.stage === "launched" || p.stage === "postlaunch") {
      const price = (p.scope === "small" ? 15 : p.scope === "medium" ? 30 : p.scope === "large" ? 50 : 60) * (releasePlanEffects(p).priceMult);
      const weeklySales = expectedWeeklyUnits(s, p) * price;
      c.recoupment += weeklySales * c.ipShare;
    }

    // Mood changes based on milestone timing and review outcome
    if (p.stage === "launched" && p.reviewScore != null) {
      if (p.reviewScore >= 80) c.mood = clamp(c.mood + 15, 0, 100);
      else if (p.reviewScore >= 65) c.mood = clamp(c.mood + 5, 0, 100);
      else if (p.reviewScore < 50) c.mood = clamp(c.mood - 15, 0, 100);
      else c.mood = clamp(c.mood - 5, 0, 100);
    }

    // Milestone slippage hurts mood
    if (p.stage !== "launched" && p.stage !== "postlaunch" && p.stage !== "cancelled") {
      for (const m of c.milestones) {
        if (m.paid) continue;
        const stageIndex = PIPELINE.indexOf(m.atStage);
        if (currentStageIndex >= stageIndex) continue; // not slipped
        const expectedWeek = c.signedWeek + stageIndex * 12; // rough expected pace
        if (s.week > expectedWeek + 8) {
          c.mood = clamp(c.mood - 1, 0, 100);
        }
      }
    }

    // Low mood publisher can terminate support (rare)
    if (c.mood <= 15 && ctx.rng.chance(0.05)) {
      c.terminated = true;
      if (pub) pub.relationship = clamp(pub.relationship - 10, -100, 100);
      s.log.unshift({ week: s.week, kind: "publisher", text: `${pub?.name ?? "Publisher"} pulled support for ${p.title} (poor milestone performance).` });
    }
  }
}


// ---------- 6c. Platform holders & exclusivity deals ----------
// Platform holders are active agents with relationship scores, market share,
// and dev-kit gates. They offer exclusivity/marketing deals and reward loyalty.

function totalInstallBaseForHolder(s: GameState, holder: PlatformHolder): number {
  return holder.platforms.reduce((sum, pl) => sum + getPlatformConfig(pl).installBase, 0);
}

export function platformHolderSystem(s: GameState, ctx: SysCtx) {
  // Recalc market share based on current install base.
  const totalBase = s.platformHolders.reduce((sum, h) => sum + totalInstallBaseForHolder(s, h), 0);
  for (const h of s.platformHolders) {
    const share = totalBase > 0 ? (totalInstallBaseForHolder(s, h) / totalBase) * 100 : 100 / s.platformHolders.length;
    h.marketShare = clamp(Math.round(share), 1, 100);
  }

  // Relationship decay if ignored; bump when dev kits owned.
  if (s.week % 52 === 0 && s.week > 0) {
    for (const h of s.platformHolders) {
      if (h.devKitOwned) {
        h.relationship = clamp(h.relationship + 1, 0, 100);
      } else {
        h.relationship = clamp(h.relationship - 0.5, 0, 100);
      }
    }
  }

  // Expire stale platform offers
  s.platformOffers = s.platformOffers.filter(o => {
    if (s.week > o.expiresWeek) {
      const holder = s.platformHolders.find(h => h.id === o.holderId);
      const p = s.projects.find(x => x.id === o.projectId);
      if (holder && p) log(s, "platform", `${holder.name}'s offer for ${p.title} expired.`);
      return false;
    }
    const p = s.projects.find(x => x.id === o.projectId);
    if (!p || p.stage === "cancelled" || p.stage === "launched" || p.stage === "postlaunch") return false;
    return true;
  });

  // Generate new platform offers (chance based on relationship + project quality)
  if (!ctx.rng.chance(0.04)) return;
  const candidate = s.projects.find(p =>
    p.ownerStudioId === s.player.id &&
    p.exclusivityPlatform == null &&
    (p.stage === "prototype" || p.stage === "preprod" || p.stage === "production") &&
    !s.platformOffers.some(o => o.projectId === p.id),
  );
  if (!candidate) return;
  // Pick a holder that owns at least one of the selected platforms and has strong relationship
  const eligible = s.platformHolders.filter(h => h.platforms.some(pl => candidate.selectedPlatforms.includes(pl)));
  if (eligible.length === 0) return;
  const holder = ctx.rng.pick(eligible);
  const platform = ctx.rng.pick(holder.platforms.filter(pl => candidate.selectedPlatforms.includes(pl)));
  const pReview = projectedReviewScore(s, candidate) ?? 60;
  const repFactor = 0.5 + s.player.reputation / 100 + (s.player.prestigeScore / 1000) * 0.4;
  const qualityBonus = (pReview - 60) / 100;
  const baseCash = candidate.scope === "small" ? 10000 : candidate.scope === "medium" ? 30000 : candidate.scope === "large" ? 80000 : 150000;
  const cash = Math.round(baseCash * (1 + qualityBonus) * repFactor);
  const marketing = Math.round(cash * 0.3);
  const kindRoll = ctx.rng.next();
  const kind: PlatformOffer["kind"] = kindRoll < 0.45 ? "marketing-co-op" : kindRoll < 0.75 ? "timed-exclusivity" : "full-exclusivity";
  const weeks = kind === "timed-exclusivity" ? ctx.rng.int(4, 12) : 0;
  const offer: PlatformOffer = {
    id: uid("poffer"),
    holderId: holder.id,
    projectId: candidate.id,
    kind,
    cashAdvance: cash,
    marketingCommit: marketing,
    weeksExclusive: weeks,
    expiresWeek: s.week + 10,
    relationshipGain: kind === "full-exclusivity" ? 8 : kind === "timed-exclusivity" ? 5 : 3,
    platform,
  };
  s.platformOffers.push(offer);
  log(s, "platform", `${holder.name} offered a ${kind.replace("-", " ")} deal for ${candidate.title} ($${cash.toLocaleString()}).`);
}

// Platform relationship / exclusivity multipliers applied to sales.
function platformHolderMultiplier(s: GameState, p: Project): number {
  let mult = 1;
  if (!p.exclusivityPlatform) return mult;
  const holder = s.platformHolders.find(h => h.platforms.includes(p.exclusivityPlatform!));
  if (!holder) return mult;
  // Relationship 0..100 -> +0..15% sales on that platform
  mult += holder.relationship / 700;
  return mult;
}


// ---------- 6b. Franchise + DLC system ----------

export function franchiseAndDlcSystem(s: GameState, _ctx: SysCtx) {
  // Franchise fatigue/fanbase decay — neglected IP loses fans faster than tended IP.
  for (const f of s.franchises) {
    if (f.ownerStudioId !== s.player.id) continue;
    const weeksSince = f.lastReleaseWeek != null ? s.week - f.lastReleaseWeek : 9999;
    // 0..2 yrs: glow (-0.04/wk). 2..5 yrs: forgetting (-0.18/wk). 5+ yrs: dormant (-0.45/wk).
    const decay = weeksSince < 104 ? 0.04 : weeksSince < 260 ? 0.18 : 0.45;
    // Active DLC or recent expansion slows decay.
    const hasActiveContent = s.projects.some(
      (p) => p.franchiseId === f.id && p.dlcs.some(
        (d) => d.status === "in-dev" || (d.status === "released" && d.releasedWeek != null && s.week - d.releasedWeek < 12),
      ),
    );
    const effectiveDecay = hasActiveContent ? decay * 0.4 : decay;
    f.fanbase = clamp(f.fanbase - effectiveDecay, 0, 100);
    // Fatigue burns off steadily — gives time for sequel windows to open up.
    f.fatigue = clamp(f.fatigue - 0.3, 0, 100);
  }


  // DLC progress for in-dev DLCs
  for (const p of s.projects) {
    if (p.ownerStudioId !== s.player.id) continue;
    for (const dlc of p.dlcs) {
      if (dlc.status !== "in-dev") continue;
      // Need at least one idle staffer to make progress
      const idle = s.staff.filter(st => !st.assignedProjectId).length;
      if (idle === 0) continue;
      if (s.player.cash < dlc.weeklyCost) continue;
      s.player.cash -= dlc.weeklyCost;
      dlc.cashSpent += dlc.weeklyCost;
      dlc.devWeeksRemaining = Math.max(0, dlc.devWeeksRemaining - Math.min(idle, 3) / 2);
      if (dlc.devWeeksRemaining <= 0) {
        dlc.status = "released";
        dlc.releasedWeek = s.week;
        // Effects
        if (dlc.kind === "patch") {
          const year = currentYear(s);
          const reach = year < 1996 ? 0.3 : year < 2005 ? 0.55 : 0.8;
          p.bugSeverity.minor *= 1 - reach;
          p.bugSeverity.major *= 1 - reach * 0.85;
          p.bugSeverity.critical *= 1 - reach * 0.75;
          p.bugCount = p.bugSeverity.minor + p.bugSeverity.major + p.bugSeverity.critical;
          s.player.reputation = clamp(s.player.reputation + 0.5, 0, 100);
        }
        // Tail boost: reset weeksSinceLaunch decay reference by injecting fanbase
        p.fanbaseBoost = clamp(p.fanbaseBoost + dlc.hypeBoost, 0, 1);
        if (p.franchiseId) {
          const fr = s.franchises.find(f => f.id === p.franchiseId);
          if (fr) fr.fanbase = clamp(fr.fanbase + dlc.fanbaseBoost, 0, 100);
        }
        log(s, "ship", `${p.title}: ${dlc.kind.toUpperCase()} “${dlc.name}” shipped.`);
      }
    }
  }
}

// ---------- 7. AI rival studios ----------

export function aiStudioReleaseSystem(s: GameState, ctx: SysCtx) {
  for (const ai of s.aiStudios) {
    if (!ai.alive) continue;
    if (!ai.activeProjectId) {
      // Higher start chance so rivals actually ship games regularly
      if (ctx.rng.chance(0.25)) {
        const scope: ScopeTier = ai.tier === "aaa" ? "large" : ai.tier === "aa" ? "medium" : (ctx.rng.chance(0.3) ? "medium" : "small");
        const proj = genProject(ctx.rng, s.week, {
          ownerStudioId: ai.id, era: s.market.era, genre: ai.prefersGenre, scope,
        });
        s.projects.push(proj);
        ai.activeProjectId = proj.id;
      }
      continue;
    }
    const proj = s.projects.find(p => p.id === ai.activeProjectId);
    if (!proj) { ai.activeProjectId = null; continue; }
    // Auto-progress AI projects ~3-4x faster than before so they actually launch.
    const speed = Math.max(1.5, ai.staffCount * (0.6 + ai.reputation / 200));
    const need = STAGE_WORK_BUDGET[proj.scope]?.[proj.stage] ?? 10;
    proj.stageProgress = clamp(proj.stageProgress + (speed * 1.2) / need, 0, 1);
    proj.stageQuality[proj.stage] = clamp(
      proj.stageQuality[proj.stage] + (40 + ai.reputation * 0.4) * 0.05, 0, 100,
    );
    if (proj.stageProgress >= 1) {
      const idx = PIPELINE.indexOf(proj.stage);
      const nxt = PIPELINE[idx + 1];
      if (nxt === "launched") {
        // Rivals announce a release window and hold at cert until it arrives.
        if (proj.scheduledReleaseWeek == null) {
          proj.scheduledReleaseWeek = s.week + ctx.rng.int(2, 6);
          proj.stageProgress = 1;
          log(s, "rival", `${ai.name} announces ${proj.title} (${proj.genre}) for w${proj.scheduledReleaseWeek}.`);
        } else if (s.week < proj.scheduledReleaseWeek) {
          proj.stageProgress = 1; // hold
        } else {
          proj.stage = "launched"; proj.stageProgress = 0;
          log(s, "rival", `${ai.name} released ${proj.title} (${proj.genre}).`);
          ai.activeProjectId = null;
          ai.cash += 200000 * ctx.rng.next();
        }
      } else if (nxt) {
        proj.stage = nxt; proj.stageProgress = 0;
      }
    }
  }
}

// ---------- 8. Competitor lifecycle ----------

export function competitorLifecycleSystem(s: GameState, ctx: SysCtx) {
  const year = s.startYear + Math.floor(s.week / 52);

  // A) Spawn handcrafted studios that "went public" this year and aren't in the world yet.
  //    Runs every week (cheap: HANDCRAFTED_STUDIOS is small), so studios appear on their real year.
  for (const def of HANDCRAFTED_STUDIOS) {
    if (year < def.foundedYear) continue;
    if (s.aiStudios.some(a => a.handcraftedId === def.id)) continue;
    const ai = handcraftedToAIStudio(def, s.week);
    ai.foundedYear = def.foundedYear;
    s.aiStudios.push(ai);
    s.log.unshift({ week: s.week, kind: "rival", text: `New studio founded: ${ai.name}.` });
    s.worldEvents.unshift({
      id: uid("we"), week: s.week, year, kind: "industry", era: s.market.era,
      title: `${ai.name} opens its doors`, body: def.blurb,
    });
  }

  if (s.week % 26 !== 0) return; // semi-annual for the rest

  // B) Bankrupt struggling studios (never handcrafted ones — they anchor lore).
  for (const ai of s.aiStudios) {
    if (!ai.alive || ai.handcraftedId) continue;
    if (ai.reputation < 10 && ctx.rng.chance(0.15)) {
      ai.alive = false;
      ai.closedYear = year;
      s.defunctStudios.push({
        name: ai.name, foundedYear: ai.foundedYear ?? year, closedYear: year,
        note: "Ran out of money after a run of poorly received releases.",
      });
      log(s, "rival", `${ai.name} closed its doors.`);
    }
  }

  // C) Era-flavored procedural births to keep the world populated.
  const aliveCount = s.aiStudios.filter(a => a.alive).length;
  if (ctx.rng.chance(0.5) && aliveCount < 14) {
    const ai = makeProceduralAIStudio(ctx.rng, s.week, s.market.era);
    ai.foundedYear = year;
    s.aiStudios.push(ai);
    log(s, "rival", `New studio founded: ${ai.name}.`);
  }
}

// ---------- 9. Event system ----------

export function eventSystem(s: GameState, ctx: SysCtx) {
  for (const card of EVENT_DECK) {
    if (!ctx.rng.chance(card.chance(s.week))) continue;
    const built = card.build();
    const ev: GameEvent = { id: uid("ev"), week: s.week, title: built.title, body: built.body, resolved: true };
    s.pendingEvents.unshift(ev);
    log(s, "event", built.title);
    // Side effects for select events
    if (card.id === "ev_burnout_wave") for (const st of s.staff) st.burnout = clamp(st.burnout + 8, 0, 100);
    if (card.id === "ev_press_buzz") s.player.reputation = clamp(s.player.reputation + 2, 0, 100);
    if (card.id === "ev_engine_bug") {
      const active = s.projects.find(p => p.ownerStudioId === s.player.id && p.stage !== "launched" && p.stage !== "postlaunch" && p.stage !== "cancelled");
      if (active) active.stageProgress = Math.max(0, active.stageProgress - 0.05);
    }
    if (s.pendingEvents.length > 50) s.pendingEvents.length = 50;
  }
}

// ---------- 10. Tier upgrade (passive) ----------

export function tierUpgradeSystem(s: GameState, _ctx: SysCtx) {
  const staffN = s.staff.length;
  const rep = s.player.reputation;
  let tier = s.player.tier;
  if (staffN >= 3 && rep >= 10) tier = "indie";
  if (staffN >= 12 && rep >= 35) tier = "aa";
  if (staffN >= 40 && rep >= 65) tier = "aaa";
  if (tier !== s.player.tier) {
    log(s, "info", `Studio recognized as ${tier.toUpperCase()} tier.`);
    s.player.tier = tier;
    s.player.energyMax = tier === "solo" ? 6 : tier === "indie" ? 8 : tier === "aa" ? 10 : 12;
  }
}

// ---------- 11. Energy refresh ----------

export function energyRefreshSystem(s: GameState, _ctx: SysCtx) {
  s.player.energy = s.player.energyMax;
}

// ---------- 12. Engine system ----------
export function engineSystem(s: GameState, _ctx: SysCtx) {
  for (const eng of s.engines) {
    if (eng.retired) continue;
    s.player.cash -= eng.weeklyMaintenance;

    if (eng.status === "building" && eng.buildWeeksRemaining > 0) {
      const weeklyCost = eng.buildCostRemaining / Math.max(1, eng.buildWeeksRemaining);
      const idleProgrammers = s.staff.filter(st => !st.assignedProjectId).length;
      if (idleProgrammers === 0) {
        if (s.week % 4 === 0) log(s, "info", `${eng.name}: engine build stalled (no idle engineers).`);
        continue;
      }
      s.player.cash -= weeklyCost;
      eng.buildCostRemaining = Math.max(0, eng.buildCostRemaining - weeklyCost);
      eng.buildWeeksRemaining -= 1;
      eng.buildProgress = clamp(1 - eng.buildWeeksRemaining / Math.max(1, eng.buildWeeksRemaining + 1), 0, 1);
      if (eng.buildWeeksRemaining <= 0) {
        eng.status = "ready"; eng.buildProgress = 1; eng.maturity = 25;
        log(s, "info", `${eng.name} build complete — ready to use.`);
      }
    }

    if (eng.status === "upgrading" && eng.upgrade) {
      const u = eng.upgrade;
      const weeklyCost = u.costRemaining / Math.max(1, u.weeksRemaining);
      s.player.cash -= weeklyCost;
      u.costRemaining = Math.max(0, u.costRemaining - weeklyCost);
      u.weeksRemaining -= 1;
      if (u.weeksRemaining <= 0) {
        if (u.kind === "capability") eng.capability = clamp(eng.capability + u.gain, 0, 100);
        if (u.kind === "stability") eng.stability = clamp(eng.stability + u.gain, 0, 100);
        if (u.kind === "tooling") eng.tooling = clamp(eng.tooling + u.gain, 0, 100);
        log(s, "info", `${eng.name}: ${u.kind} upgrade complete (+${u.gain}).`);
        eng.upgrade = null; eng.status = "ready";
      }
    }

    const usedBy = s.projects.filter(p => p.engineId === eng.id && p.stage !== "cancelled" && p.stage !== "launched" && p.stage !== "postlaunch");
    if (usedBy.length > 0 && eng.status === "ready") {
      eng.maturity = clamp(eng.maturity + 0.15 * usedBy.length, 0, 100);
    }
  }
}

// ---------- 13. Post-launch patch system ----------
export function postLaunchPatchSystem(s: GameState, _ctx: SysCtx) {
  for (const p of s.projects) {
    if (p.ownerStudioId !== s.player.id) continue;
    if (p.stage !== "launched" && p.stage !== "postlaunch") continue;
    if (p.patchPolicy === "none") continue;
    if (p.bugCount < 0.5) continue;

    const isSmall = p.patchPolicy === "small";
    const weeklyCost = isSmall ? 1500 : 6000;
    if (s.player.cash < weeklyCost) continue;
    s.player.cash -= weeklyCost;

    const power = isSmall ? 1.2 : 4.0;
    const fixMinor = Math.min(p.bugSeverity.minor, power * 0.9);
    p.bugSeverity.minor -= fixMinor;
    const fixMajor = Math.min(p.bugSeverity.major, power * 0.55);
    p.bugSeverity.major -= fixMajor;
    const fixCrit = Math.min(p.bugSeverity.critical, power * 0.30);
    p.bugSeverity.critical -= fixCrit;
    p.bugCount = p.bugSeverity.minor + p.bugSeverity.major + p.bugSeverity.critical;

    if (!isSmall && s.week % 4 === 0 && (fixCrit > 0.1 || fixMajor > 0.5)) {
      s.player.reputation = clamp(s.player.reputation + 0.4, 0, 100);
      p.postLaunchPatchesShipped += 1;
      log(s, "info", `${p.title}: major patch shipped — bugs down to ${Math.round(p.bugCount)}.`);
    }
  }
}

// ---------- 14. Industry milestone system (background world sim) ----------
// Fires when a fictional console launches in the world. Writes a WorldEvent +
// log line, registers the console as live, and gently boosts that platform's
// install base. Also generates an industry crash event in 1983 for flavor.
export function industryMilestoneSystem(s: GameState, _ctx: SysCtx) {
  if (s.week % 13 !== 0 && s.week !== 0) return; // check quarterly
  const year = s.startYear + Math.floor(s.week / 52);
  const era = s.market.era;

  for (const c of CONSOLE_TIMELINE) {
    if (year < c.launchYear) continue;
    if (s.liveConsoles.includes(c.id)) continue;
    s.liveConsoles.push(c.id);
    s.worldEvents.unshift({
      id: uid("we"),
      week: s.week,
      year,
      kind: "console-launch",
      era: c.era,
      title: `${c.manufacturer} launches the ${c.name}`,
      body: c.blurb,
    });
    s.log.unshift({ week: s.week, kind: "era", text: `Hardware: ${c.manufacturer} launches the ${c.name}.` });
  }

  // Scripted world-lore beats — the actual story of the industry, year by year.
  // Each fires once (idempotent on id) on/after its historical year.
  for (const lore of WORLD_LORE_EVENTS) {
    if (year < lore.year) continue;
    if (s.worldEvents.some(w => w.id === lore.id)) continue;
    s.worldEvents.unshift({
      id: lore.id, week: s.week, year: lore.year, kind: lore.kind, era: lore.era,
      title: lore.title, body: lore.body,
    });
    s.log.unshift({ week: s.week, kind: "event", text: lore.title });
    if (lore.effects?.demandShift) {
      for (const [g, mult] of Object.entries(lore.effects.demandShift)) {
        const key = g as Genre;
        s.market.genreDemand[key] = clamp(s.market.genreDemand[key] * (mult as number), 0.4, 2.0);
      }
    }
    if (lore.effects?.reputationShift) {
      s.player.reputation = clamp(s.player.reputation + lore.effects.reputationShift, 0, 100);
    }
  }

  if (s.worldEvents.length > 120) s.worldEvents.length = 120;
}

// ---------- 15. Charts + awards system ----------
// Builds a weekly bestseller chart spanning the player and AI rivals so the
// world feels alive. Rival sales are estimated deterministically from the same
// economic levers the player sees (review, scope, era demand, weeks since
// launch) so chart positions read as fair competition rather than scripting.
import type { ChartEntry, IndustryAward, WeeklyChart } from "./types";

function estimateRivalWeeklyUnits(s: GameState, p: Project): number {
  if (p.reviewScore == null) return 0;
  const ai = s.aiStudios.find(a => a.id === p.ownerStudioId);
  if (!ai) return 0;
  const review = p.reviewScore / 100;
  const demand = s.market.genreDemand[p.genre] ?? 1;
  const scopeBase: Record<ScopeTier, number> = { small: 18000, medium: 90000, large: 380000, epic: 1_200_000 };
  const tierMult = ai.tier === "aaa" ? 1.45 : ai.tier === "aa" ? 1.1 : ai.tier === "indie" ? 0.85 : 0.55;
  const repFactor = 0.55 + ai.reputation / 110;
  const peak = scopeBase[p.scope] * Math.pow(review, 1.5) * demand * tierMult * repFactor;
  const t = p.weeksSinceLaunch;
  const halfLife = 18 + review * 16;
  const decay = Math.pow(0.5, t / halfLife);
  const opening = t === 0 ? 1.4 : t <= 2 ? 1.15 : 1.0;
  return Math.max(0, peak * decay * opening);
}

export function chartsSystem(s: GameState, ctx: SysCtx) {
  const year = currentYear(s);
  const entries: ChartEntry[] = [];

  for (const p of s.projects) {
    if (p.stage !== "launched" && p.stage !== "postlaunch") continue;
    if (p.weeksSinceLaunch > 78) continue;

    let weekly: number;
    let studioName: string;
    const isPlayer = p.ownerStudioId === s.player.id;
    if (isPlayer) {
      // Use last weekly report's progressDelta proxy: re-derive from expectedWeeklyUnits to
      // stay consistent with salesSystem's expected curve (avoids RNG mismatch).
      weekly = expectedWeeklyUnits(s, p);
      studioName = s.player.name;
    } else {
      weekly = estimateRivalWeeklyUnits(s, p);
      const noise = 0.85 + ctx.rng.next() * 0.3;
      weekly = Math.round(weekly * noise);
      p.unitsSold += weekly;
      studioName = s.aiStudios.find(a => a.id === p.ownerStudioId)?.name ?? "Unknown Studio";
    }
    if (weekly < 50) continue;
    entries.push({
      projectId: p.id,
      title: p.title,
      studioName,
      isPlayer,
      genre: p.genre,
      weeklyUnits: Math.round(weekly),
      totalUnits: p.unitsSold,
      reviewScore: p.reviewScore,
    });
  }

  entries.sort((a, b) => b.weeklyUnits - a.weeklyUnits);
  const top: WeeklyChart = { week: s.week, year, entries: entries.slice(0, 20) };
  s.charts.push(top);
  if (s.charts.length > 60) s.charts.splice(0, s.charts.length - 60);

  // Notable: player breaks into top 3 for the first time on a given project.
  const playerInTop3 = top.entries.slice(0, 3).find(e => e.isPlayer);
  if (playerInTop3) {
    const already = s.log.some(l => l.kind === "ship" && l.text.includes(`Top 3:`) && l.text.includes(playerInTop3.title));
    if (!already && ctx.rng.chance(0.4)) {
      log(s, "ship", `Top 3: ${playerInTop3.title} is #${top.entries.findIndex(e => e.isPlayer) + 1} on the weekly charts.`);
    }
  }
}

// Year-end industry awards. Picks GOTY (review-weighted), Commercial Hit
// (units-weighted), and Breakout (best-debut studio) from games released in
// the last 52 weeks. Player wins materially boost reputation + franchise fanbase.
export function awardsSystem(s: GameState, _ctx: SysCtx) {
  // Run in the final week of each in-game year.
  if (s.week === 0 || s.week % 52 !== 0) return;
  const year = currentYear(s) - 1;
  const since = s.week - 52;

  const eligible = s.projects.filter(p =>
    p.reviewScore != null &&
    p.startedWeek <= s.week &&
    (p.stage === "launched" || p.stage === "postlaunch") &&
    p.weeksSinceLaunch <= 52 &&
    (s.week - (p.weeksSinceLaunch ?? 0)) >= since - 4,
  );
  if (eligible.length < 3) return;

  const studioName = (p: Project) =>
    p.ownerStudioId === s.player.id
      ? s.player.name
      : (s.aiStudios.find(a => a.id === p.ownerStudioId)?.name ?? "Unknown Studio");

  const goty = [...eligible].sort((a, b) => (b.reviewScore! - a.reviewScore!) || (b.unitsSold - a.unitsSold))[0];
  const commercial = [...eligible].sort((a, b) => b.unitsSold - a.unitsSold)[0];
  const breakout = [...eligible]
    .filter(p => p.ownerStudioId !== goty.ownerStudioId)
    .sort((a, b) => (b.reviewScore! + Math.log10(1 + b.unitsSold) * 8) - (a.reviewScore! + Math.log10(1 + a.unitsSold) * 8))[0];

  const winners: Array<{ cat: IndustryAward["category"]; proj: Project | undefined }> = [
    { cat: "goty", proj: goty },
    { cat: "commercial", proj: commercial },
    { cat: "breakout", proj: breakout },
  ];

  for (const w of winners) {
    if (!w.proj) continue;
    const isPlayer = w.proj.ownerStudioId === s.player.id;
    const award: IndustryAward = {
      id: uid("award"),
      year,
      week: s.week,
      category: w.cat,
      projectId: w.proj.id,
      title: w.proj.title,
      studioName: studioName(w.proj),
      isPlayer,
      reviewScore: w.proj.reviewScore,
      units: w.proj.unitsSold,
    };
    s.awards.unshift(award);

    const label = w.cat === "goty" ? "Game of the Year" : w.cat === "commercial" ? "Commercial Hit of the Year" : "Breakout of the Year";
    s.worldEvents.unshift({
      id: uid("we"),
      week: s.week,
      year,
      kind: "industry",
      era: s.market.era,
      title: `${year} ${label}: ${w.proj.title}`,
      body: `${studioName(w.proj)}'s ${w.proj.title} (${w.proj.reviewScore}/100, ${w.proj.unitsSold.toLocaleString()} units) takes home ${label}.`,
    });
    log(s, isPlayer ? "ship" : "rival", `${year} ${label}: ${w.proj.title} (${studioName(w.proj)}).`);

    if (isPlayer) {
      const repGain = w.cat === "goty" ? 6 : w.cat === "commercial" ? 4 : 3;
      s.player.reputation = clamp(s.player.reputation + repGain, 0, 100);
      if (w.proj.franchiseId) {
        const fr = s.franchises.find(f => f.id === w.proj!.franchiseId);
        if (fr) fr.fanbase = clamp(fr.fanbase + (w.cat === "goty" ? 12 : 6), 0, 100);
      }
    }
  }

  if (s.awards.length > 120) s.awards.length = 120;
  if (s.worldEvents.length > 80) s.worldEvents.length = 80;
}

// ---------- 13. Production events (weekly per-project dev diary) ----------
// Runs on player projects during active dev stages. Rolls an event with ~18% base chance,
// biased by team size, stage, and stress signals (rushing, tech debt, burnout).
// Each event applies a small effect and is stored on the project so UI + press can surface it.

import type { ProductionEvent, ProductionEventKind } from "./types";

const ACTIVE_DEV_STAGES: ProjectStage[] = ["prototype", "preprod", "production", "alpha", "beta", "polish", "cert"];

type EventTemplate = {
  kind: ProductionEventKind;
  title: (p: Project) => string;
  body: (p: Project) => string;
  severity: "good" | "bad" | "mixed";
  weight: (p: Project, ctx: { rushing: number; avgBurnout: number; team: number }) => number;
  apply: (s: GameState, p: Project, ctx: { rng: RngCtx }) => void;
};

const EVENT_TEMPLATES: EventTemplate[] = [
  {
    kind: "breakthrough",
    severity: "good",
    weight: (p, c) => 1 + (p.stage === "production" ? 0.6 : 0) + c.team * 0.05,
    title: (p) => `Design breakthrough on ${p.title}`,
    body: (p) => `The ${p.genre} team cracked a core problem that had been slowing ${p.title}.`,
    apply: (_s, p) => { p.stageQuality[p.stage] = clamp(p.stageQuality[p.stage] + 6, 0, 100); p.stageProgress = clamp(p.stageProgress + 0.04, 0, 1); },
  },
  {
    kind: "crunch-toll",
    severity: "bad",
    weight: (_p, c) => 0.6 + c.rushing * 2.5 + Math.max(0, c.avgBurnout - 40) / 30,
    title: (p) => `Crunch takes a toll on ${p.title}`,
    body: (p) => `Late nights on ${p.title} — morale is sinking and small mistakes are creeping in.`,
    apply: (s, p) => {
      for (const st of s.staff) if (st.assignedProjectId === p.id) st.burnout = clamp(st.burnout + 6, 0, 100);
      p.bugSeverity.minor += 3;
      p.bugCount = p.bugSeverity.minor + p.bugSeverity.major + p.bugSeverity.critical;
    },
  },
  {
    kind: "tech-hurdle",
    severity: "bad",
    weight: (p) => 0.8 + p.technicalDebt / 60 + (p.stage === "alpha" || p.stage === "beta" ? 0.5 : 0),
    title: (p) => `Technical hurdle slows ${p.title}`,
    body: (p) => `An engine or pipeline issue is eating dev time. Progress this week is soft.`,
    apply: (_s, p) => { p.stageProgress = Math.max(0, p.stageProgress - 0.05); p.technicalDebt = clamp(p.technicalDebt + 4, 0, 100); },
  },
  {
    kind: "star-feature",
    severity: "good",
    weight: (p) => (p.stage === "production" || p.stage === "polish" ? 1.2 : 0.4),
    title: (p) => `A standout moment lands in ${p.title}`,
    body: (p) => `An unplanned bit of polish is making testers talk. Word is already leaking.`,
    apply: (_s, p) => { p.preLaunchHype = clamp(p.preLaunchHype + 6, 0, 100); p.stageQuality[p.stage] = clamp(p.stageQuality[p.stage] + 3, 0, 100); },
  },
  {
    kind: "media-spotlight",
    severity: "good",
    weight: (p) => (p.marketingSpend > 0 ? 1.5 : 0.6) + (p.stage === "beta" || p.stage === "polish" ? 0.8 : 0),
    title: (p) => `Trade press spotlights ${p.title}`,
    body: (p) => `A feature piece drops. Anticipation ticks up.`,
    apply: (s, p) => { p.preLaunchHype = clamp(p.preLaunchHype + 10, 0, 100); s.player.reputation = clamp(s.player.reputation + 1, 0, 100); },
  },
  {
    kind: "engine-glitch",
    severity: "bad",
    weight: (p, _c) => {
      const eng = p.engineId ? undefined : null;
      return 0.6 + (eng === null ? 0.4 : 0);
    },
    title: (p) => `Engine glitch surfaces in ${p.title}`,
    body: (p) => `A regression sprays a batch of bugs across recent builds. QA is on it.`,
    apply: (_s, p) => {
      p.bugSeverity.minor += 4;
      p.bugSeverity.major += 1;
      p.bugCount = p.bugSeverity.minor + p.bugSeverity.major + p.bugSeverity.critical;
    },
  },
  {
    kind: "morale-boost",
    severity: "good",
    weight: (_p, c) => 0.6 + Math.max(0, 60 - c.avgBurnout) / 40,
    title: (p) => `The team rallies around ${p.title}`,
    body: (_p) => `Small win, big morale lift. Everyone came in fresh this week.`,
    apply: (s, p) => {
      for (const st of s.staff) if (st.assignedProjectId === p.id) st.burnout = Math.max(0, st.burnout - 5);
      p.stageQuality[p.stage] = clamp(p.stageQuality[p.stage] + 2, 0, 100);
    },
  },
  {
    kind: "scope-creep",
    severity: "mixed",
    weight: (p) => (p.stage === "production" ? 1.4 : 0.3) + (p.scope === "large" || p.scope === "epic" ? 0.6 : 0),
    title: (p) => `Scope creep on ${p.title}`,
    body: (p) => `A "quick idea" turned into a whole system. It'll add polish, but it costs time.`,
    apply: (_s, p) => { p.stageProgress = Math.max(0, p.stageProgress - 0.03); p.stageQuality[p.stage] = clamp(p.stageQuality[p.stage] + 2, 0, 100); },
  },
  {
    kind: "leak",
    severity: "mixed",
    weight: (p) => (p.stage === "beta" || p.stage === "polish" || p.stage === "cert" ? 1.0 : 0.15),
    title: (p) => `Screenshots of ${p.title} leak online`,
    body: (_p) => `The community is buzzing — some love it, some are underwhelmed by the early look.`,
    apply: (_s, p) => { p.preLaunchHype = clamp(p.preLaunchHype + 5, 0, 100); },
  },
  {
    kind: "milestone-hit",
    severity: "good",
    weight: (_p) => 0.6,
    title: (p) => `${p.title} hits an internal milestone`,
    body: (_p) => `Producers report the sprint landed on target. Confidence up.`,
    apply: (_s, p) => { p.stageProgress = clamp(p.stageProgress + 0.06, 0, 1); },
  },
  {
    kind: "publisher-visit",
    severity: "mixed",
    weight: (p) => (p.publisherId ? 1.2 : 0.2),
    title: (p) => `Publisher check-in on ${p.title}`,
    body: (_p) => `Executives dropped by. Direction adjusted; the team is a little rattled.`,
    apply: (s, p) => {
      for (const st of s.staff) if (st.assignedProjectId === p.id) st.burnout = clamp(st.burnout + 2, 0, 100);
      s.player.reputation = clamp(s.player.reputation + 0.5, 0, 100);
    },
  },
];

export function productionEventsSystem(s: GameState, ctx: SysCtx) {
  for (const p of s.projects) {
    if (p.ownerStudioId !== s.player.id) continue;
    if (!ACTIVE_DEV_STAGES.includes(p.stage)) continue;
    const team = s.staff.filter(st => st.assignedProjectId === p.id);
    if (team.length === 0) continue;

    const expectedTeam = p.scope === "small" ? 3 : p.scope === "medium" ? 6 : p.scope === "large" ? 10 : 16;
    const rushing = Math.max(0, (expectedTeam - team.length) / expectedTeam);
    const avgBurnout = team.reduce((a, st) => a + st.burnout, 0) / team.length;

    // Base 18% per week; stress adds up to +12%.
    const chance = 0.18 + rushing * 0.08 + Math.max(0, avgBurnout - 50) / 400;
    if (!ctx.rng.chance(chance)) continue;

    const weightsCtx = { rushing, avgBurnout, team: team.length };
    const weighted = EVENT_TEMPLATES.map(t => ({ t, w: Math.max(0.01, t.weight(p, weightsCtx)) }));
    const total = weighted.reduce((a, x) => a + x.w, 0);
    let roll = ctx.rng.next() * total;
    let chosen = weighted[0].t;
    for (const { t, w } of weighted) {
      roll -= w;
      if (roll <= 0) { chosen = t; break; }
    }

    const ev: ProductionEvent = {
      id: uid("pev"),
      projectId: p.id,
      week: s.week,
      stage: p.stage,
      kind: chosen.kind,
      title: chosen.title(p),
      body: chosen.body(p),
      severity: chosen.severity,
    };
    chosen.apply(s, p, ctx);
    p.productionEvents.push(ev);
    if (p.productionEvents.length > 20) p.productionEvents.splice(0, p.productionEvents.length - 20);
    log(s, "info", ev.title);
  }
}


// ---------- Loan repayment system ----------
export function loanPaymentSystem(s: GameState, _ctx: SysCtx) {
  if (!Array.isArray(s.loans) || s.loans.length === 0) return;
  let missed = 0, paidOff = 0, defaulted = 0;
  for (const loan of s.loans) {
    if (loan.status !== "active") continue;
    if (loan.remainingBalance <= 0) { loan.status = "paid"; loan.weeksRemaining = 0; continue; }
    const payment = Math.min(loan.weeklyPayment, loan.remainingBalance);
    if (s.player.cash >= payment) {
      s.player.cash -= payment;
      loan.remainingBalance = Math.max(0, loan.remainingBalance - payment);
      loan.weeksRemaining = Math.max(0, loan.weeksRemaining - 1);
      loan.missedPayments = 0;
      if (loan.remainingBalance <= 0) { loan.status = "paid"; loan.weeksRemaining = 0; paidOff++; }
    } else {
      loan.missedPayments = (loan.missedPayments || 0) + 1;
      loan.weeksRemaining = Math.max(0, loan.weeksRemaining - 1);
      missed++;
      s.player.reputation = clamp(s.player.reputation - 2, 0, 100);
      // Compound penalty on missed weeks
      loan.remainingBalance = Math.round(loan.remainingBalance * 1.01);
      if (loan.missedPayments >= 4 || (loan.weeksRemaining <= 0 && loan.remainingBalance > 0)) {
        loan.status = "defaulted";
        defaulted++;
        s.player.reputation = clamp(s.player.reputation - 12, 0, 100);
      }
    }
  }
  if (paidOff)   log(s, "publisher", `Repaid ${paidOff} loan${paidOff===1?"":"s"} in full.`);
  if (missed)    log(s, "publisher", `Missed ${missed} loan payment${missed===1?"":"s"} — reputation dented, balance grew.`);
  if (defaulted) log(s, "bankrupt", `Defaulted on ${defaulted} loan${defaulted===1?"":"s"} — reputation crushed.`);
}

// ---------- 16. Studio prestige ----------
// Prestige is slow-building long-term cachet. It improves platform offers,
// publisher advances, and unlocks tier upgrades. It never decays.
export function studioPrestigeSystem(s: GameState, _ctx: SysCtx) {
  let score = s.player.prestigeScore ?? 0;

  // Base from shipped projects (high reviews, big sellers)
  for (const p of s.projects) {
    if (p.ownerStudioId !== s.player.id) continue;
    if (p.stage !== "launched" && p.stage !== "postlaunch") continue;
    if (!s.player.shippedProjectIds.includes(p.id)) {
      s.player.shippedProjectIds.push(p.id);
      const reviewBonus = p.reviewScore != null ? Math.max(0, p.reviewScore - 60) * 5 : 0;
      const unitsBonus = Math.min(200, p.unitsSold / 50000);
      const exclusiveBonus = p.exclusivityPlatform ? 30 : 0;
      score += 10 + reviewBonus + unitsBonus + exclusiveBonus;
      if (p.reviewScore != null && p.reviewScore >= 90) {
        score += 50;
        log(s, "info", `${p.title} is a prestige-defining hit for ${s.player.name}.`);
      }
    }
  }

  // Awards add permanent prestige
  for (const a of s.awards) {
    if (a.isPlayer && a.studioName === s.player.name) {
      const weight = a.category === "goty" ? 100 : a.category === "commercial" ? 60 : 40;
      score += weight;
    }
  }

  // Franchises add slow prestige
  for (const f of s.franchises) {
    if (f.ownerStudioId !== s.player.id) continue;
    const hitCount = f.installmentProjectIds.filter(id => {
      const p = s.projects.find(x => x.id === id);
      return p && p.reviewScore != null && p.reviewScore >= 80;
    }).length;
    score += hitCount * 15;
  }

  // Platform relationships cap at +100
  const holderBonus = s.platformHolders.reduce((sum, h) => sum + Math.max(0, h.relationship - 30), 0) / 10;
  score += holderBonus;

  s.player.prestigeScore = clamp(Math.round(score), 0, 1000);
}

// ---------- 17. Industry archive ----------
// Every in-game year is written into the permanent archive: who won what, which studios
// opened and closed, what the press was shouting about, and how the player did.
export function archiveSystem(s: GameState, _ctx: SysCtx) {
  if (s.week === 0 || s.week % 52 !== 0) return;
  const year = currentYear(s) - 1;
  if (s.archive.some(a => a.year === year && !a.synthetic)) return;

  const nameFor = (p: Project) =>
    p.ownerStudioId === s.player.id ? s.player.name : (s.aiStudios.find(a => a.id === p.ownerStudioId)?.name ?? "Unknown Studio");

  const toHistorical = (p: Project | undefined): HistoricalGame | null => p ? {
    year, title: p.title, studioName: nameFor(p), studioId: p.ownerStudioId,
    genre: p.genre, score: p.reviewScore ?? 0, units: Math.round(p.unitsSold),
  } : null;

  const gotyAward = s.awards.find(a => a.year === year && a.category === "goty");
  const commAward = s.awards.find(a => a.year === year && a.category === "commercial");
  const goty = toHistorical(s.projects.find(p => p.id === gotyAward?.projectId));
  const commercial = toHistorical(s.projects.find(p => p.id === commAward?.projectId));

  const yearEvents = s.worldEvents.filter(e => e.year === year);
  const playerShipped = s.projects.filter(p =>
    p.ownerStudioId === s.player.id && p.reviewScore != null && p.weeksSinceLaunch <= 52);
  const bestScore = playerShipped.reduce<number | null>((best, p) =>
    best == null || (p.reviewScore ?? 0) > best ? (p.reviewScore ?? 0) : best, null);
  const playerUnits = playerShipped.reduce((a, p) => a + p.unitsSold, 0);

  const entry: ArchiveYear = {
    year,
    era: s.market.era,
    synthetic: false,
    goty,
    commercial,
    headlines: yearEvents.slice(0, 6).map(e => e.title),
    loreBodies: yearEvents.slice(0, 6).map(e => e.body),
    studiosFounded: s.aiStudios.filter(a => a.foundedYear === year).map(a => a.name),
    studiosClosed: s.defunctStudios.filter(d => d.closedYear === year).map(d => d.name),
    note: null,
    playerNote: playerShipped.length
      ? `${s.player.name} shipped ${playerShipped.length} title${playerShipped.length === 1 ? "" : "s"}.`
      : `${s.player.name} shipped nothing this year.`,
    playerBestScore: bestScore,
    playerUnits: Math.round(playerUnits),
    playerCash: Math.round(s.player.cash),
  };
  const existing = s.archive.findIndex(a => a.year === year);
  if (existing >= 0) s.archive[existing] = entry; else s.archive.push(entry);
  s.archive.sort((a, b) => a.year - b.year);
}

// ---------- 18. Rival reactivity ----------
// Competitors are not scenery. They watch the charts, chase whatever is hot, hold grudges against
// a player who keeps beating them, counter-program launches, poach talent, and get bought by the
// big fish when their finances slip.
export function rivalReactionSystem(s: GameState, ctx: SysCtx) {
  const year = currentYear(s);

  // --- A) Form / momentum from each studio's most recent release ---
  for (const ai of s.aiStudios) {
    if (!ai.alive) continue;
    if (ai.form == null) ai.form = 0;
    ai.form = ai.form * 0.985; // slow regression to the mean
    const last = s.projects
      .filter(p => p.ownerStudioId === ai.id && p.reviewScore != null && p.weeksSinceLaunch <= 2)
      .sort((a, b) => a.weeksSinceLaunch - b.weeksSinceLaunch)[0];
    if (last && last.weeksSinceLaunch === 1) {
      const delta = ((last.reviewScore ?? 60) - 65) / 100;
      ai.form = clamp((ai.form ?? 0) + delta, -1, 1);
      ai.reputation = clamp(ai.reputation + delta * 8, 1, 100);
      ai.lastReleaseWeek = s.week;
      if (!Array.isArray(ai.notableGames)) ai.notableGames = [];
      if ((last.reviewScore ?? 0) >= Math.max(80, (ai.qualityCeiling ?? 85) - 8)) {
        ai.notableGames.unshift({
          year, title: last.title, studioName: ai.name, studioId: ai.id,
          genre: last.genre, score: last.reviewScore ?? 0, units: Math.round(last.unitsSold),
        });
        ai.notableGames = ai.notableGames.slice(0, 6);
      }
    }
  }

  if (s.week % 4 !== 0) return;

  // --- B) Trend chasing: rivals pivot toward whatever the market rewards ---
  const hotGenres = (Object.entries(s.market.genreDemand) as [Genre, number][])
    .sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g);
  const playerHit = s.projects
    .filter(p => p.ownerStudioId === s.player.id && (p.reviewScore ?? 0) >= 82 && p.weeksSinceLaunch <= 12)
    .sort((a, b) => (b.reviewScore ?? 0) - (a.reviewScore ?? 0))[0];

  for (const ai of s.aiStudios) {
    if (!ai.alive || ai.activeProjectId) continue;
    const chaseTarget = playerHit && ctx.rng.chance(0.18)
      ? playerHit.genre
      : (ctx.rng.chance(0.12) ? ctx.rng.pick(hotGenres) : null);
    if (chaseTarget && chaseTarget !== ai.prefersGenre) {
      ai.prefersGenre = chaseTarget;
      log(s, "rival", playerHit && chaseTarget === playerHit.genre
        ? `${ai.name} pivots to ${chaseTarget} after the success of ${playerHit.title}.`
        : `${ai.name} pivots to ${chaseTarget} to chase demand.`);
    }
  }

  // --- C) Rivalry: studios the player keeps out-shipping start taking it personally ---
  if (playerHit) {
    for (const ai of s.aiStudios) {
      if (!ai.alive) continue;
      if (ai.prefersGenre !== playerHit.genre) continue;
      ai.rivalry = clamp((ai.rivalry ?? 0) + ctx.rng.int(4, 10), 0, 100);
      if ((ai.rivalry ?? 0) >= 55 && ctx.rng.chance(0.2)) {
        s.worldEvents.unshift({
          id: uid("we"), week: s.week, year, kind: "rival-milestone", era: s.market.era,
          title: `${ai.name} takes aim at ${s.player.name}`,
          body: `"${playerHit.title} is a fine game," a ${ai.name} director tells the trades. "Ours will be better, and it will be out first."`,
        });
        log(s, "rival", `${ai.name} publicly targets ${s.player.name}.`);
      }
    }
  }

  // --- D) Counter-programming: an aggrieved rival schedules on top of the player's launch ---
  const playerUpcoming = s.projects.find(p =>
    p.ownerStudioId === s.player.id && p.scheduledReleaseWeek != null && p.scheduledReleaseWeek > s.week);
  if (playerUpcoming?.scheduledReleaseWeek != null) {
    const aggressor = s.aiStudios.find(a => a.alive && (a.rivalry ?? 0) >= 45 && a.activeProjectId);
    if (aggressor && ctx.rng.chance(0.3)) {
      const proj = s.projects.find(p => p.id === aggressor.activeProjectId);
      if (proj && proj.scheduledReleaseWeek == null && proj.stage !== "launched") {
        proj.scheduledReleaseWeek = playerUpcoming.scheduledReleaseWeek;
        log(s, "rival", `${aggressor.name} moves ${proj.title} onto your launch week for ${playerUpcoming.title}.`);
        s.worldEvents.unshift({
          id: uid("we"), week: s.week, year, kind: "rival-milestone", era: s.market.era,
          title: `${aggressor.name} counter-programs ${s.player.name}`,
          body: `${proj.title} will now ship the same week as ${playerUpcoming.title}. Retail buyers are already picking sides.`,
        });
      }
    }
  }

  // --- E) Talent poaching: hot rivals raid the player's best staff ---
  if (s.week % 12 === 0 && s.staff.length > 2) {
    const raider = s.aiStudios.filter(a => a.alive && (a.form ?? 0) > 0.15 && a.cash > 500_000)
      .sort((a, b) => (b.form ?? 0) - (a.form ?? 0))[0];
    const star = [...s.staff].sort((a, b) =>
      Object.values(b.skills).reduce((x, y) => x + y, 0) - Object.values(a.skills).reduce((x, y) => x + y, 0))[0];
    if (raider && star && ctx.rng.chance(0.18 + (raider.rivalry ?? 0) / 400)) {
      const tempted = star.mood < 55 || star.burnout > 55 || star.loyalty < 45;
      if (tempted && ctx.rng.chance(0.5)) {
        s.staff = s.staff.filter(x => x.id !== star.id);
            log(s, "fire", `${star.name} left for ${raider.name} — poached after a rough stretch.`);
        s.worldEvents.unshift({
          id: uid("we"), week: s.week, year, kind: "rival-milestone", era: s.market.era,
          title: `${raider.name} hires ${star.name}`,
          body: `${raider.name} confirms the hire. ${s.player.name} declined to comment.`,
        });
      } else {
        log(s, "info", `${raider.name} tried to poach ${star.name}. They stayed — this time.`);
        star.loyalty = clamp(star.loyalty + 4, 0, 100);
      }
    }
  }

  // --- F) Consolidation: the big fish buy the struggling ---
  if (s.week % 26 === 0) {
    const buyer = s.aiStudios.find(a => a.alive && a.tier === "aaa" && a.cash > 8_000_000);
    const target = s.aiStudios.find(a => a.alive && a.tier === "indie" && a.cash < 120_000 && a.id !== buyer?.id);
    if (buyer && target && ctx.rng.chance(0.35)) {
      target.alive = false;
      target.closedYear = year;
      target.parentStudioName = buyer.name;
      buyer.cash -= 2_000_000;
      buyer.staffCount += target.staffCount;
      buyer.reputation = clamp(buyer.reputation + 2, 1, 100);
      s.defunctStudios.push({
        name: target.name, foundedYear: target.foundedYear ?? year, closedYear: year,
        note: `Acquired by ${buyer.name}.`,
      });
      log(s, "rival", `${buyer.name} acquired ${target.name}.`);
      s.worldEvents.unshift({
        id: uid("we"), week: s.week, year, kind: "industry", era: s.market.era,
        title: `${buyer.name} acquires ${target.name}`,
        body: `Terms undisclosed. ${target.name}'s ${target.staffCount} staff move over; their back catalogue goes with them.`,
      });
    }
  }
}
