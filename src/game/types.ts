// Domain types for the game-dev studio sim.
// All state mutations flow through commands.ts; systems read/write this shape.

export type Discipline = "design" | "prog" | "art" | "writing" | "audio" | "prod" | "qa" | "marketing" | "leadership" | "hardware";
export const DISCIPLINES: Discipline[] = ["design", "prog", "art", "writing", "audio", "prod", "qa", "marketing", "leadership", "hardware"];

export type Skills = Record<Discipline, number>; // 0..100

export interface Traits {
  ego: number;          // 0..100
  workEthic: number;    // 0..100
  creativity: number;   // 0..100
  efficiency: number;   // 0..100
  burnoutTol: number;   // 0..100
  reliability: number;  // 0..100
  collaboration: number;// 0..100
  ambition: number;     // 0..100
  learningRate: number; // 0..100
  burnoutResistance: number; // 0..100
}

export type StaffRole = "junior" | "mid" | "senior" | "lead" | "director";

export interface Staff {
  id: string;
  name: string;
  role: StaffRole;
  skills: Skills;
  traits: Traits;
  salary: number;        // weekly $
  mood: number;          // 0..100
  burnout: number;       // 0..100 (high=bad)
  loyalty: number;       // 0..100
  hiredWeek: number;
  contractEndWeek: number; // weeks
  goal: Discipline;       // skill they're trying to grow
  assignedProjectId: string | null;
}

export interface ProjectFeature {
  id: string;            // instance id, unique per project
  catalogId: string;     // ref to FEATURE_CATALOG entry
  name: string;
  complexity: number;    // 1..5; adds to required staff-weeks
  qualityBonus: number;  // 0..15; adds to review score if completed
  researched: boolean;   // false while research in progress
  researchProgress: number; // 0..1
  researchWeeks: number; // total weeks needed
  researchCost: number;  // cash already paid
}

export interface ProjectWeekReport {
  week: number;
  stage: ProjectStage;
  teamSize: number;
  blockedReason: string | null;
  staffContribution: number;
  workTarget: number;
  complexityLoad: number;
  complexityMultiplier: number;
  progressDelta: number;
  stageProgressAfter: number;
  stageQualityGain: number;
  stageQualityAfter: number;
  activeFeatures: number;
  researchedFeatures: number;
  pendingResearchFeatures: number;
  researchProgressDelta: number;
  researchCompleted: string[];
  projectedReview: number | null;
  marketingSpend: number;
}

export interface FeatureDef {
  id: string;
  name: string;
  genres: Genre[] | "any";
  minEra?: TechEra;
  maxEra?: TechEra;        // no longer relevant / expected after this era
  base: boolean;          // included by default for matching genre+scope
  scopeMin?: ScopeTier;   // base inclusion threshold
  complexity: number;
  qualityBonus: number;
  researchCost: number;
  researchWeeks: number;
  description?: string;   // shown in the New Project dialog for context
}


export type ProjectStage =
  | "concept" | "prototype" | "preprod" | "production"
  | "alpha" | "beta" | "polish" | "cert" | "launched" | "postlaunch" | "cancelled";

export const PIPELINE: ProjectStage[] = [
  "concept", "prototype", "preprod", "production", "alpha", "beta", "polish", "cert", "launched", "postlaunch",
];

export type Genre =
  | "rpg" | "shooter" | "strategy" | "puzzle" | "platformer"
  | "sim" | "narrative" | "horror" | "racing" | "sports" | "action" | "live-service";

export const GENRES: Genre[] = [
  "rpg","shooter","strategy","puzzle","platformer","sim","narrative","horror","racing","sports","action","live-service",
];

export type ScopeTier = "small" | "medium" | "large" | "epic";

// Player-authored release strategy: pre-release program, launch SKU/pricing,
// era-appropriate marketing channels, and a post-launch support commitment.
export interface ReleasePlan {
  channels: string[];   // RELEASE_CHANNELS ids already paid for
  preRelease: string;   // PRE_RELEASE_OPTIONS id
  pricing: string;      // PRICING_OPTIONS id
  edition: string;      // EDITION_OPTIONS id
  postLaunch: string;   // POST_LAUNCH_OPTIONS id
}



export interface Project {
  id: string;
  title: string;
  genre: Genre;
  scope: ScopeTier;
  startedWeek: number;
  stage: ProjectStage;
  stageProgress: number;       // 0..1 within current stage
  stageQuality: Record<ProjectStage, number>; // 0..100 contributed at each stage
  plannedFeatures: ProjectFeature[]; // base + researched features (each is real, not just a count)
  cutFeatureIds: string[];     // ids cut after planning (review hit, less burnout)
  budget: number;              // total spent so far
  publisherId: string | null;
  marketingSpend: number;
  reviewScore: number | null;  // 0..100 once shipped
  unitsSold: number;
  weeksSinceLaunch: number;
  identityTags: IdentityTag[]; // tags this project earned
  era: string;                 // tech era when started
  ownerStudioId: string;       // playerStudio or AI id
  lastWeekReport: ProjectWeekReport | null;
  weeklyReports: ProjectWeekReport[];
  // Release planning (set during cert/polish)
  scheduledReleaseWeek: number | null; // absolute week index when launch fires
  marketingPlan: { week: number; amount: number; spent: boolean }[]; // pre/post-launch scheduled spends
  preLaunchHype: number; // 0..100 from pre-launch marketing campaigns
  campaigns: MarketingCampaign[]; // strategic campaigns (not just spending)
  releasePlan?: ReleasePlan;      // era-gated release strategy (optional on old saves)
  selectedPlatforms: Platform[]; // platforms this game targets
  bugCount: number;
  bugSeverity: { minor: number; major: number; critical: number };
  technicalDebt: number;
  qaInvestment: number;
  engineStability: number; // 0..100 — snapshot of engine maturity*stability at start (informational)
  engineId: string | null;  // which Engine entity this project is using
  patchPolicy: "none" | "small" | "major"; // post-launch patch cadence
  refundsPaid: number; // running total of refund $ deducted from revenue
  postLaunchPatchesShipped: number;
  // Franchise / sequel
  franchiseId: string | null;
  numInSeries: number; // 1 for original, 2+ for sequels
  // Post-launch content pipeline
  dlcs: DLC[];
  // Sales-tail multipliers applied each week (decay slowly)
  fanbaseBoost: number; // 0..1 residual carryover from franchise fanbase at launch
  // Platform relations
  exclusivityPlatform: Platform | null; // platform paying for exclusivity
  platformHypeBoost: number; // 0..100 bonus hype from platform co-op
  // Weekly production diary — random events during active development stages.
  // Bounded (~last 20) to keep saves small. Derived nowhere else; mutated in-place.
  productionEvents: ProductionEvent[];
}

export type ProductionEventKind =
  | "breakthrough"       // quality bump
  | "crunch-toll"        // burnout+, quality-
  | "tech-hurdle"        // progress-, debt+
  | "star-feature"       // extra feature auto-researched or hype
  | "media-spotlight"    // preLaunchHype+
  | "engine-glitch"      // bugs+
  | "scope-creep"        // complexity++ soft (extra feature stub)
  | "morale-boost"       // burnout--, quality+
  | "publisher-visit"    // relationship / cash small
  | "leak"               // hype++ but small quality loss
  | "milestone-hit";     // stageProgress nudge

export interface ProductionEvent {
  id: string;
  projectId: string;
  week: number;
  stage: ProjectStage;
  kind: ProductionEventKind;
  title: string;
  body: string;
  severity: "good" | "bad" | "mixed";
}

export type DLCKind = "patch" | "dlc" | "expansion";

export interface DLC {
  id: string;
  projectId: string;
  name: string;
  kind: DLCKind;
  totalDevWeeks: number;
  devWeeksRemaining: number;
  weeklyCost: number;
  cashSpent: number;
  status: "in-dev" | "released";
  releasedWeek: number | null;
  revenue: number;
  unitsSold: number;       // paid add-on units; patches remain 0
  unitPrice: number;       // 0 for free patches
  // Effects at release
  hypeBoost: number;       // tail bump (units multiplier briefly)
  fanbaseBoost: number;    // +fanbase to franchise
  reviewBumpApplied: boolean;
}

export interface Franchise {
  id: string;
  name: string;
  ownerStudioId: string;
  genre: Genre;
  installmentProjectIds: string[]; // in chronological order
  fanbase: number;          // 0..100; grows from successful installments, decays slowly
  fatigue: number;          // 0..100; bumped by quick sequels, decays over time
  lastReleaseWeek: number | null;
  createdWeek: number;
}

export interface PublisherOffer {
  id: string;
  publisherId: string;
  projectId: string;
  advance: number;
  ipShare: number;
  exclusivity: boolean;
  marketingCommit: number;
  milestones: { atStage: ProjectStage; payment: number }[];
  expiresWeek: number;
}

export type EngineLicense = "proprietary" | "licensed";
export type EngineUpgradeKind = "capability" | "stability" | "tooling";

export interface Engine {
  id: string;
  name: string;
  ownerStudioId: string | null;     // null on catalog templates
  license: EngineLicense;
  // Core stats (0..100)
  capability: number;               // ceiling for graphics/scope quality
  stability: number;                // base resistance to bugs
  tooling: number;                  // productivity multiplier on dev speed
  maturity: number;                 // grows with usage; new engines = bug risk
  genreCompat: Partial<Record<Genre, number>>; // -0.3..+0.3
  weeklyMaintenance: number;        // $ / week (always paid while owned)
  licenseFee: number;               // one-time per project (0 if proprietary)
  royaltyPct: number;               // % of revenue (licensed engines)
  minEra: TechEra;
  // Build/upgrade lifecycle
  status: "ready" | "building" | "upgrading";
  buildProgress: number;            // 0..1
  buildCostRemaining: number;       // $ remaining to finish build
  buildWeeksRemaining: number;
  upgrade: { kind: EngineUpgradeKind; weeksRemaining: number; costRemaining: number; gain: number } | null;
  retired: boolean;
}

export type MarketingCampaignType =
  | "announcement" | "influencer" | "convention" | "developer-diary" 
  | "cinematic-trailer" | "gameplay-trailer" | "controversy" | "community-event"
  | "press-tour" | "early-access";

export interface MarketingCampaign {
  id: string;
  type: MarketingCampaignType;
  launchedWeek: number;
  durationWeeks: number;
  budget: number;
  spent: number;
  effectiveness: number; // 0..1; calculated based on fit
  hypeGenerated: number; // 0..100; applied at launch
  active: boolean; // still running?
}

export type IdentityTag =
  | "experimental" | "reliable-rpg" | "live-service" | "narrative"
  | "buggy-ambitious" | "polished" | "innovator" | "franchise";

export interface PublisherContract {
  id: string;
  publisherId: string;
  projectId: string;
  advance: number;
  milestones: { atStage: ProjectStage; payment: number; paid: boolean }[];
  marketingCommit: number;
  ipShare: number;            // 0..1, publisher's share
  exclusivity: boolean;
  signedWeek: number;
  mood: number;               // 0..100; publisher happiness
  recoupment: number;         // $ of advance paid back through revenue
  terminated: boolean;        // contract cancelled, no more support
}

export interface Publisher {
  id: string;
  name: string;
  cash: number;
  reputation: number;          // 0..100
  relationship: number;        // -100..100 vs player
  prefersGenres: Genre[];
}

export type StudioTier = "solo" | "indie" | "aa" | "aaa";

export interface PlayerStudio {
  id: string;
  name: string;
  origin: StudioOrigin;
  tier: StudioTier;
  cash: number;
  weeklyOverhead: number;       // office, licenses
  reputation: number;           // 0..100
  prestigeScore: number;        // 0..1000 long-term studio cachet (awards, exclusives, hits)
  identityVector: Record<IdentityTag, number>;
  energy: number;               // current weekly executive attention
  energyMax: number;
  shippedProjectIds: string[];
  founded: number;              // week
  devKits: Platform[];          // platforms the player has bought dev kits for
}

export type AIStudioArchetype =
  | "bedroom-coder" | "arcade-veteran" | "cartridge-house" | "cd-pioneer"
  | "boutique-indie" | "middleware-shop" | "aa-workhorse" | "aaa-blockbuster"
  | "mobile-mill" | "live-service-op" | "prestige-narrative" | "vr-experimenter" | "ai-native";

export interface AIStudio {
  id: string;
  name: string;
  tier: StudioTier;
  reputation: number;
  cash: number;
  staffCount: number;
  activeProjectId: string | null;
  prefersGenre: Genre;
  alive: boolean;
  foundedWeek: number;
  archetype?: AIStudioArchetype;
  qualityCeiling?: number;   // hard cap for review scores; no rival ever ships a truly great game
  qualityFloor?: number;     // typical worst-case; bad studios can bottom out here
  consistency?: number;      // 0..1 — how tightly reviews cluster (prestige high, jam-shop low)
  handcraftedId?: string;    // if spawned from HANDCRAFTED_STUDIOS
  foundedYear?: number;      // in-world founding year (for dossiers/archive)
  closedYear?: number | null;
  form?: number;             // -1..1 momentum from recent releases; nudges next review roll
  rivalry?: number;          // 0..100 animosity toward the player studio
  notableGames?: HistoricalGame[]; // remembered career highlights
  parentStudioName?: string; // set when acquired by another studio
  lastReleaseWeek?: number | null;
}

export type StudioOrigin =
  | "solo" | "friends-startup" | "former-aaa" | "publisher-funded" | "mod-team";

export interface MarketState {
  era: TechEra;
  genreDemand: Record<Genre, number>; // 0.5..1.5 multipliers
  yearsSinceEraShift: number;
}

export type TechEra =
  | "arcade-home" | "8bit-console" | "16bit" | "early-3d" | "hd-online" | "mobile-rise"
  | "live-service" | "streaming" | "ai-tools";

export const ERA_ORDER: TechEra[] = [
  "arcade-home","8bit-console","16bit","early-3d","hd-online","mobile-rise","live-service","streaming","ai-tools",
];

export interface WorldEvent {
  id: string;
  week: number;
  year: number;
  kind: "console-launch" | "console-discontinue" | "market-crash" | "tech-breakthrough" | "industry" | "rival-milestone";
  title: string;
  body: string;
  era: TechEra;
}

export type Platform = "pc" | "playstation" | "xbox" | "nintendo" | "mobile" | "vr";

export interface PlatformConfig {
  id: Platform;
  name: string;
  installBase: number; // millions
  demographics: { hardcore: number; casual: number; indie: number }; // 0..1 preference
  marketShare: number; // 0..1 current market relevance
  devCost: number; // dev cost multiplier (PC = 1.0)
  certificationDays: number; // days for cert process
  marketTrend: number; // -1..1 declining to booming
}

export interface LogEntry {
  week: number;
  kind: "info" | "ship" | "review" | "hire" | "fire" | "event" | "bankrupt" | "rival" | "publisher" | "era" | "platform";
  text: string;
}

export interface PlatformHolder {
  id: string;          // stable ID: nakama, helios, vanta, pixelworks, pocket, veil
  name: string;
  archetype: "mass-market" | "premium-box" | "niche-innovator" | "open-standard" | "mobile-ecosystem";
  platforms: Platform[];
  relationship: number; // 0..100; player favor with this holder
  marketShare: number;  // 0..100; current strength among active platforms
  devKitCost: number;   // one-time buy-in to target their platforms
  devKitOwned: boolean; // player has purchased the dev kit
  color?: string;       // UI accent color
}

export interface PlatformOffer {
  id: string;
  holderId: string;
  projectId: string;
  kind: "timed-exclusivity" | "full-exclusivity" | "marketing-co-op";
  cashAdvance: number;
  marketingCommit: number; // per week during pre-launch campaign
  weeksExclusive: number; // 0 for full / marketing co-op
  expiresWeek: number;
  relationshipGain: number; // 0..100 on signing
  platform: Platform;     // which platform slot the deal covers
}

export interface GameEvent {
  id: string;
  week: number;
  title: string;
  body: string;
  choices?: { label: string; id: string }[];
  resolved: boolean;
}

export interface ChartEntry {
  projectId: string;
  title: string;
  studioName: string;
  isPlayer: boolean;
  genre: Genre;
  weeklyUnits: number;
  totalUnits: number;
  reviewScore: number | null;
}

export interface WeeklyChart {
  week: number;
  year: number;
  entries: ChartEntry[];
}

export interface IndustryAward {
  id: string;
  year: number;
  week: number;
  category: "goty" | "commercial" | "breakout";
  projectId: string;
  title: string;
  studioName: string;
  isPlayer: boolean;
  reviewScore: number | null;
  units: number;
}

export type LoanStatus = "active" | "paid" | "defaulted";

export interface Loan {
  id: string;
  principal: number;
  interestRate: number;    // total interest as fraction (e.g. 0.20 = 20%)
  termWeeks: number;
  weeksRemaining: number;
  weeklyPayment: number;
  remainingBalance: number;
  missedPayments: number;
  status: LoanStatus;
  takenWeek: number;
  lenderName: string;
}


// ---------------------------------------------------------------------------
// Industry archive — the world's remembered history, year by year.
// ---------------------------------------------------------------------------

export interface HistoricalGame {
  year: number;
  title: string;
  studioName: string;
  handcraftedId?: string;
  studioId?: string;
  genre: Genre;
  score: number;
  units: number;
}

export interface ArchiveYear {
  year: number;
  era: TechEra;
  synthetic: boolean;          // generated back-catalogue vs. lived-through year
  goty: HistoricalGame | null;
  commercial: HistoricalGame | null;
  headlines: string[];
  loreBodies: string[];
  studiosFounded: string[];
  studiosClosed: string[];
  note: string | null;
  playerNote: string | null;
  playerBestScore: number | null;
  playerUnits: number;
  playerCash: number | null;
}

export interface DefunctStudio {
  name: string;
  foundedYear: number;
  closedYear: number;
  note: string;
}

export interface GameState {
  schemaVersion: number;
  seed: string;
  rngState: number;
  week: number;
  startYear: number;
  player: PlayerStudio;
  staff: Staff[];
  projects: Project[];
  publishers: Publisher[];
  contracts: PublisherContract[];
  publisherOffers: PublisherOffer[];
  franchises: Franchise[];
  aiStudios: AIStudio[];
  market: MarketState;
  log: LogEntry[];
  pendingEvents: GameEvent[];
  engines: Engine[];
  weeklyHistory: WeeklyHistoryEntry[];
  worldEvents: WorldEvent[];
  liveConsoles: string[];
  charts: WeeklyChart[];
  awards: IndustryAward[];
  loans: Loan[];
  platformHolders: PlatformHolder[];
  platformOffers: PlatformOffer[];
  archive: ArchiveYear[];
  defunctStudios: DefunctStudio[];
  gameOver: false | { reason: string; week: number };
}


export interface WeeklyHistoryEntry {
  week: number;
  cash: number;
  revenue: number;
  expenses: number;
  units: number;
  reputation: number;
  staffCount: number;
  activeProjects: number;
  rivalReleases: number;
  rivalAvgReview: number; // running avg of last 16 rival releases
}
