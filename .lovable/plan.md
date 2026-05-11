## Goal

Stand up the **core engine** of a deep, text-based game-dev studio simulator. No visual polish, no AAAA endgame yet — just a fully working tick loop you can play for in-game years and have it feel alive.

Reuse the architecture of `evanlew15601-hash/studio-dynasty-builder` (a film/TV studio sim with the same shape) and retarget its domain from films/streaming to **games/engines/platforms**.

## Scope of v1

In:
- Studio origin selection (5 origins from the prompt)
- Indie + AA tiers fully playable
- Weekly tick: time, energy, staff work, project progression, finances, market events
- Staff with skills + personality + burnout + career goals
- Game project pipeline: Concept → Prototype → Pre-prod → Production → Polish → Cert → Launch → Post-launch
- Reviews, sales curves, reputation, creative-identity tags
- AI rival studios that release competing games, hire, collapse, merge
- Publisher contracts (milestones, advances, IP terms) — AA tier
- Tech-era ticker (console gens, engine shifts, storefront era) driving market modifiers
- Local save: localStorage autosave + manual export/import as `.json` save file
- Minimal TEW-style dashboard UI (dense panels, tables, tabs) — readable, not pretty

Out (deferred):
- AAA / AAAA tiers (publisher-as-player, console manufacturing, platform ownership) — leave hooks, no systems
- VR/AR, subscription, AI-tool eras — stub the era enum, no gameplay yet
- Modding, cloud save, multiplayer/online league
- Art, portraits, audio

## Architecture (port of studio-dynasty-builder)

Mirror its `src/game/` boundary so we can keep importing patterns:

```text
src/game/
  core/        tick.ts, time.ts, rng.ts, registry.ts, types.ts
  sim/         playerStudio.ts, aiStudio.ts, market.ts
  systems/     projectPipelineSystem.ts, staffSystem.ts, financeSystem.ts,
               reviewSystem.ts, salesSystem.ts, publisherSystem.ts,
               techEraSystem.ts, aiStudioReleaseSystem.ts,
               competitorLifecycleSystem.ts, eventSystem.ts
  actions/     commands.ts        (all player intents go through here)
  selectors/   studio.ts, projects.ts, staff.ts, market.ts
  persistence/ storage.ts, migrations.ts, schema.ts
  store.ts     (Zustand — same as source)
  uiStore.ts   (transient UI state)
  index.ts
src/types/     game.ts, project.ts, staff.ts, publisher.ts, market.ts
src/data/      StaffNameGenerator.ts, GenrePool.ts, EngineCatalog.ts,
               PublisherCatalog.ts, ConsoleEras.ts, EventDeck.ts
```

The `tick(state, dt)` function runs every registered system in a fixed order each in-game week. Systems are pure: `(state, ctx) => state`. Player input is dispatched as commands (`commands.ts`), never by mutating state directly. This is exactly the source repo's pattern.

## Domain remap (film → games)

| Source repo concept | This project |
|---|---|
| Film / TV episode | Game project |
| Streaming platform | Storefront / engine licensee |
| Box office sales | Launch + long-tail unit sales |
| Cast / crew | Designers, programmers, artists, writers, audio, producers |
| Festival / awards | Industry awards (TGA-style) + critic aggregator |
| Studio reputation | Studio reputation + creative-identity tags |
| Competitor film releases | Rival studio game releases |
| Platform M&A | Publisher M&A (AAA hook only) |

## Core systems detail

1. **Time / tick** — 1 week per tick, 52 weeks/year. Calendar starts 1995 (or chosen era).
2. **Energy** — player has weekly executive-attention points; commands cost points; delegation reduces cost.
3. **Staff** — skills `{design, prog, art, writing, audio, prod}` 0–100; traits `{ego, workEthic, creativity, efficiency, burnoutTol}`; mood, burnout, salary, contract end. Yearly skill drift toward goals.
4. **Project pipeline** — each stage has required staff-weeks per discipline; progress accrues from assigned team's weighted skills minus a feature-creep penalty driven by scope. Cut features → morale + review tradeoffs.
5. **Reviews & sales** — review = weighted sum of stage quality scores + identity-fit modifier + era-fit modifier + RNG. Sales curve = `launchPeak * decay(t) * marketingMultiplier * reviewMultiplier`.
6. **Reputation & creative identity** — invisible vector tags (`experimental`, `reliable-rpg`, `live-service`, `narrative`, `buggy-ambitious`); accumulates from shipped projects; affects hiring, press, publisher offers.
7. **Publishers** (AA) — offer contracts with `{advance, milestones[], marketingCommit, ipOwnership, exclusivity}`; remember past behavior (`relationship: -100..100`).
8. **Tech era ticker** — yearly era roll updates `state.market.era`; affects genre demand, expected production cost, engine availability.
9. **AI studios** — N rival studios with same internal model (lighter); they pick projects, hire, ship, occasionally collapse/merge.
10. **Events** — weekly RNG draw from `EventDeck` (key staff offer, engine bug, publisher pivot, viral indie, etc.).
11. **Finances** — weekly burn (salaries, office, licenses) + lumpy income (advances, milestone payments, launch sales tail). Bankrupt → game-over screen with retrospective.

## Persistence

- Single `gameState` blob, versioned. Autosave to `localStorage` every tick.
- Manual **Export Save** → downloads `.json`. **Import Save** → file picker → validates against schema + runs migrations.
- Migration registry mirrors the source repo's `persistence/migrations.ts` pattern.

## UI (minimal, TEW-style)

Single route `/`. Dense dashboard with tabs:
- **Studio** — cash, week, energy, reputation, identity tags
- **Projects** — table of active projects with stage, % complete, team, scope warnings
- **Staff** — sortable table; assign/unassign; view detail panel
- **Market** — era, genre demand bars, rival recent releases
- **Publishers** — contracts (AA only)
- **History** — log of shipped games, awards, key events

Header shows date + Advance Week button. Modal/drawer for project detail and staff detail. shadcn `Table`, `Tabs`, `Card`, `Dialog`, `Badge`, `Progress`. No animations, no marketing copy, no hero. Mobile is fine but optimized for desktop.

## File-by-file work

1. Create `src/game/` tree above with stub files exporting typed empty implementations.
2. Implement `core/tick.ts`, `core/time.ts`, `core/rng.ts` (seeded), `core/registry.ts`.
3. Implement `types/*.ts` for state shape.
4. Implement `store.ts` (Zustand) + `actions/commands.ts`.
5. Implement systems in dependency order: techEra → staff → projectPipeline → finance → review → sales → publisher → aiStudioRelease → competitorLifecycle → event.
6. Implement `persistence/storage.ts` + `migrations.ts` (v1 schema).
7. Build `data/` seed catalogs (small, expandable).
8. Replace placeholder `src/routes/index.tsx` with the dashboard. Add `src/routes/new-game.tsx` for origin selection and seed.
9. Wire Advance Week button → `tick()` → save → re-render.

## Dependencies

- `zustand` (state store, matching source)
- `zod` (save validation + migrations)
- `seedrandom` (deterministic RNG)
- `date-fns` (calendar math)

shadcn components above are already in the project.

## Out of scope this round

- Visual polish, theming, animations
- AAA/AAAA tier systems
- Cloud save / accounts
- Tests beyond a smoke test that runs 520 ticks (10 years) without crashing

## Acceptance

- New Game → pick origin → land on dashboard
- Advance 520 weeks without errors; bankruptcy and shipped-game events fire
- Staff hire/fire/assign works; projects move through all stages and ship
- Reviews + sales appear in History
- AI rivals release games visible in Market
- Export/Import save round-trips identical state
