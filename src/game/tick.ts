import { GameState } from "./types";
import { makeRngCtx } from "./rng";
import {
  techEraSystem, staffSystem, projectPipelineSystem, financeSystem, reviewSystem,
  salesSystem, publisherOfferSystem, publisherContractSystem, aiStudioReleaseSystem, competitorLifecycleSystem,
  eventSystem, tierUpgradeSystem, energyRefreshSystem, releaseSystem, marketingCampaignSystem,
  engineSystem, postLaunchPatchSystem, franchiseAndDlcSystem, industryMilestoneSystem,
  chartsSystem, archiveSystem, rivalReactionSystem, awardsSystem, productionEventsSystem, loanPaymentSystem,
  platformHolderSystem, studioPrestigeSystem,
} from "./systems";

// Run one in-game week. Mutates state in place.
export function tick(s: GameState): GameState {
  if (s.gameOver) return s;
  s.week += 1;
  s.rngState += 1;
  const ctx = { rng: makeRngCtx(s.seed, s.rngState) };

  energyRefreshSystem(s, ctx);
  techEraSystem(s, ctx);
  industryMilestoneSystem(s, ctx);
  staffSystem(s, ctx);
  engineSystem(s, ctx);
  projectPipelineSystem(s, ctx);
  productionEventsSystem(s, ctx);
  releaseSystem(s, ctx);
  marketingCampaignSystem(s, ctx);
  platformHolderSystem(s, ctx);
  publisherOfferSystem(s, ctx);
  publisherContractSystem(s, ctx);
  reviewSystem(s, ctx);
  salesSystem(s, ctx);
  postLaunchPatchSystem(s, ctx);
  franchiseAndDlcSystem(s, ctx);
  aiStudioReleaseSystem(s, ctx);
  competitorLifecycleSystem(s, ctx);
  rivalReactionSystem(s, ctx);
  chartsSystem(s, ctx);
  awardsSystem(s, ctx);
  archiveSystem(s, ctx);
  studioPrestigeSystem(s, ctx);
  eventSystem(s, ctx);
  tierUpgradeSystem(s, ctx);
  financeSystem(s, ctx);
  loanPaymentSystem(s, ctx);
  return s;
}
