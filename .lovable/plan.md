# Next Big Steps: Console Relations & Publisher Contracts

The simulation is now a credible beta: core loop, rival world, press, charts, finance, loans, staff development, and era-locked tech all function. The next big gap is that platforms and publishers are still **data, not simulated actors**. A professional studio would make them into active systems that drive decisions.

## Scope

### 1. Platform Holders & Console Relations (the main pillar)
Turn the fictional platform configs into living entities with relationship scores, dev-kit costs, and lifecycle events.

- New entity: `PlatformHolder` (Nakama, Helios, Vanta, Pixelworks, etc.) with fields:
  - `relationship` 0..100 (player favor with the holder)
  - `marketShare` 0..100 (current console strength)
  - `devKitCost` one-time buy-in
  - `activeConsoles` current and legacy platforms
- Weekly `platformHolderSystem`:
  - Market share shifts based on installed base, game quality, and era transitions
  - Relationship slowly decays if ignored; rises when you ship well-reviewed games on their platform
- Dev-kit gate: targeting a platform now requires buying (or already owning) its dev kit.
- Exclusivity deals: platform holders can offer timed/full exclusivity with a cash advance, marketing co-op, and relationship gain.
- Certification: each platform has a `certDifficulty` that adds weeks and a risk of failing cert (sent back to polish).
- New UI: `/platforms` route with a relationship grid, dev-kit ownership, and active deal offers.
- New Dashboard widget: "Platform Landscape" (market share + relationship bars).

### 2. Publisher Milestones & Contracts (the secondary pillar)
The publisher offer system is a good start; now it needs to be a real contract that lives during development.

- Convert `PublisherOffer` into an active `PublisherContract` once signed.
- Contract terms:
  - Advance already paid (cash now)
  - Royalty split after recoupment
  - Marketing commit per week
  - Milestone schedule: prototype, vertical slice, alpha, beta, gold
  - Penalty for missed milestones
- Weekly `publisherContractSystem`:
  - Checks milestones and updates publisher mood
  - Pays marketing commit
  - Triggers publisher intervention (extra demands, reduced support) if milestones slip
- Contract negotiation mini-flow before signing:
  - Player can haggle on advance, royalty, IP share, marketing, milestones
  - Each term has a "publisher acceptance" chance based on player reputation and project hype
- UI: dedicated contract card in the Project inspector, plus publisher mood icons on the Dashboard.

### 3. Supporting polish & tuning
- Add a `/platforms` route to the `AppShell` navigation.
- Update `NewProjectDialog` to show dev-kit requirements and platform-holder relationship impact.
- Add tooltips to the Release dialog explaining exclusivity and platform-fit.
- Save schema bump to v14 (new platform holder + active contract arrays).
- Migration path: existing saves get baseline relationship values and no active contracts.

## Out of scope for this pass
- Multiplayer or online service simulation (live-service is already genre-level).
- Full office/culture management (staff system is already deep enough).
- Graphical map or 3D representations.
- Save-to-cloud / backend (keep local JSON export).

## Validation
- `bun run typecheck` clean
- Start a new studio, advance 3 years, verify platform share and relationship numbers move
- Sign a publisher contract and miss a milestone; verify penalty and mood change
- Resize to 393px; Platform Landscape widget and `/platforms` panel render without clipping

## Estimated changes
- New files: `src/components/panels/PlatformsPanel.tsx`, `src/routes/platforms.tsx`, contract sub-components in `ProjectsPanel.tsx`
- Edits: `src/game/types.ts`, `src/game/data.ts`, `src/game/systems.ts`, `src/game/tick.ts`, `src/game/persistence.ts`, `src/components/app/AppShell.tsx`, `src/components/dialogs/NewProjectDialog.tsx`, `src/components/dialogs/ReleaseDialog.tsx`, `src/components/panels/DashboardPanel.tsx`
- Schema bump: v14

## Order
1. Platform holders and dev-kit system (biggest impact, leverages existing platform data).
2. Publisher contracts and milestones (builds on top of existing offer queue).
3. UI/routes and polish.
