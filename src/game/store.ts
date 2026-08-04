import { create } from "zustand";
import { GameState, Platform, DLCKind } from "./types";
import { tick } from "./tick";
import { saveLocal, loadLocal } from "./persistence";
import * as cmd from "./commands";

interface Store {
  state: GameState | null;
  hydrate: () => void;
  newGame: (opts: cmd.NewGameOptions) => void;
  loadFromJson: (json: string) => void;
  reset: () => void;
  // tick controls
  advanceWeek: (n?: number) => void;
  // commands
  startProject: typeof cmd.startProject;
  cancelProject: (id: string) => void;
  cutFeature: (id: string, featureId: string) => void;
  researchFeature: (id: string, catalogId: string) => void;
  assignStaff: (staffId: string, projectId: string | null) => void;
  hireStaff: (role?: any) => void;
  fireStaff: (staffId: string) => void;
  spendOnMarketing: (projectId: string, amount: number) => void;
  scheduleRelease: (projectId: string, absoluteWeek: number | null) => void;
  setMarketingPlan: (projectId: string, plan: { week: number; amount: number }[]) => void;
  setReleasePlan: (projectId: string, plan: import("./types").ReleasePlan) => void;
  launchCampaign: (projectId: string, campaignType: any) => void;
  selectPlatforms: (projectId: string, platforms: Platform[]) => void;
  licenseEngine: (templateId: string) => void;
  buildProprietaryEngine: (tierId: string, name?: string) => void;
  upgradeEngine: (engineId: string, kind: "capability" | "stability" | "tooling") => void;
  assignEngine: (projectId: string, engineId: string | null) => void;
  setPatchPolicy: (projectId: string, policy: "none" | "small" | "major") => void;
  acceptPublisherOffer: (offerId: string) => void;
  rejectPublisherOffer: (offerId: string) => void;
  buyDevKit: (platform: Platform) => void;
  acceptPlatformOffer: (offerId: string) => void;
  rejectPlatformOffer: (offerId: string) => void;
  startSequel: (franchiseId: string, opts: { title?: string; scope?: any; platforms?: Platform[]; engineId?: string | null }) => void;
  renameFranchise: (franchiseId: string, name: string) => void;
  renameProject: (projectId: string, title: string) => void;
  startDLC: (projectId: string, kind: DLCKind, name: string) => void;
  cancelDLC: (projectId: string, dlcId: string) => void;
  trainStaff: (staffId: string) => void;
  sabbaticalStaff: (staffId: string) => void;
  setStaffGoal: (staffId: string, goal: import("./types").Discipline) => void;
  takeLoan: (offerId: string) => void;
  repayLoanEarly: (loanId: string) => void;
}

function mutate(s: GameState | null, fn: (s: GameState) => void): GameState | null {
  if (!s) return s;
  // structuredClone keeps zustand happy with immutable references at the top level
  const draft = structuredClone(s);
  fn(draft);
  saveLocal(draft);
  return draft;
}

export const useGame = create<Store>((set, get) => ({
  state: null,

  hydrate: () => {
    const s = loadLocal();
    if (s) set({ state: s });
  },

  newGame: (opts) => {
    const s = cmd.createNewGame(opts);
    saveLocal(s);
    set({ state: s });
  },

  loadFromJson: (json) => {
    try {
      const s = JSON.parse(json);
      saveLocal(s);
      set({ state: s });
    } catch (e) { console.error("Bad save", e); }
  },

  reset: () => {
    if (typeof window !== "undefined") localStorage.removeItem("gdsim:save");
    set({ state: null });
  },

  advanceWeek: (n = 1) => {
    set({ state: mutate(get().state, (s) => { for (let i = 0; i < n; i++) tick(s); }) });
  },

  startProject: ((_s: any, opts: any) => {
    let result: any = null;
    set({ state: mutate(get().state, (s) => { result = cmd.startProject(s, opts); }) });
    return result;
  }) as any,

  cancelProject: (id) => set({ state: mutate(get().state, (s) => cmd.cancelProject(s, id)) }),
  cutFeature: (id, featureId) => set({ state: mutate(get().state, (s) => cmd.cutFeature(s, id, featureId)) }),
  researchFeature: (id, catalogId) => set({ state: mutate(get().state, (s) => cmd.researchFeature(s, id, catalogId)) }),
  assignStaff: (staffId, projectId) => set({ state: mutate(get().state, (s) => cmd.assignStaff(s, staffId, projectId)) }),
  selectPlatforms: (id, platforms) => set({ state: mutate(get().state, (s) => cmd.selectPlatforms(s, id, platforms)) }),
  hireStaff: (role) => set({ state: mutate(get().state, (s) => { cmd.hireStaff(s, role); }) }),
  fireStaff: (id) => set({ state: mutate(get().state, (s) => cmd.fireStaff(s, id)) }),
  spendOnMarketing: (id, amount) => set({ state: mutate(get().state, (s) => cmd.spendOnMarketing(s, id, amount)) }),
  scheduleRelease: (id, week) => set({ state: mutate(get().state, (s) => cmd.scheduleRelease(s, id, week)) }),
  setMarketingPlan: (id, plan) => set({ state: mutate(get().state, (s) => cmd.setMarketingPlan(s, id, plan)) }),
  setReleasePlan: (id, plan) => set({ state: mutate(get().state, (s) => cmd.setReleasePlan(s, id, plan)) }),
  launchCampaign: (id, type) => set({ state: mutate(get().state, (s) => cmd.launchCampaign(s, id, type)) }),
  licenseEngine: (tid) => set({ state: mutate(get().state, (s) => cmd.licenseEngine(s, tid)) }),
  buildProprietaryEngine: (tid, name) => set({ state: mutate(get().state, (s) => cmd.buildProprietaryEngine(s, tid, name)) }),
  upgradeEngine: (id, kind) => set({ state: mutate(get().state, (s) => cmd.upgradeEngine(s, id, kind)) }),
  assignEngine: (pid, eid) => set({ state: mutate(get().state, (s) => cmd.assignEngine(s, pid, eid)) }),
  setPatchPolicy: (pid, pol) => set({ state: mutate(get().state, (s) => cmd.setPatchPolicy(s, pid, pol)) }),
  acceptPublisherOffer: (oid) => set({ state: mutate(get().state, (s) => cmd.acceptPublisherOffer(s, oid)) }),
  rejectPublisherOffer: (oid) => set({ state: mutate(get().state, (s) => cmd.rejectPublisherOffer(s, oid)) }),
  buyDevKit: (platform) => set({ state: mutate(get().state, (s) => { cmd.buyDevKit(s, platform); }) }),
  acceptPlatformOffer: (oid) => set({ state: mutate(get().state, (s) => { cmd.acceptPlatformOffer(s, oid); }) }),
  rejectPlatformOffer: (oid) => set({ state: mutate(get().state, (s) => { cmd.rejectPlatformOffer(s, oid); }) }),
  startSequel: (fid, opts) => set({ state: mutate(get().state, (s) => { cmd.startSequel(s, fid, opts); }) }),
  renameFranchise: (fid, name) => set({ state: mutate(get().state, (s) => cmd.renameFranchise(s, fid, name)) }),
  renameProject: (pid, title) => set({ state: mutate(get().state, (s) => cmd.renameProject(s, pid, title)) }),
  startDLC: (pid, kind, name) => set({ state: mutate(get().state, (s) => cmd.startDLC(s, pid, kind, name)) }),
  cancelDLC: (pid, did) => set({ state: mutate(get().state, (s) => cmd.cancelDLC(s, pid, did)) }),
  trainStaff: (sid) => set({ state: mutate(get().state, (s) => { cmd.trainStaff(s, sid); }) }),
  sabbaticalStaff: (sid) => set({ state: mutate(get().state, (s) => { cmd.sabbaticalStaff(s, sid); }) }),
  setStaffGoal: (sid, goal) => set({ state: mutate(get().state, (s) => cmd.setStaffGoal(s, sid, goal)) }),
  takeLoan: (oid) => set({ state: mutate(get().state, (s) => cmd.takeLoan(s, oid)) }),
  repayLoanEarly: (lid) => set({ state: mutate(get().state, (s) => cmd.repayLoanEarly(s, lid)) }),
}));
