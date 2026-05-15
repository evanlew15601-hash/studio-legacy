# Stability & UI Rebuild Plan

This is a large scope. I want to confirm the plan before spending tokens on a wall-to-wall rewrite, since the engine in `src/game/*` is working and the real pain points are (a) the monolithic `src/routes/index.tsx` page and (b) the lack of a real app shell. I'll keep the simulation engine intact and rebuild the UI layer + add stability guardrails.

## Scope

### 1. Stability guardrails (engine stays as-is)
- Add `src/lib/loop-guard.ts`: dev-only render counter that warns if a component renders >20×/sec.
- Wrap zustand selectors with `useShallow` everywhere; ban returning fresh objects from selectors.
- Audit `src/routes/index.tsx` for: inline object/array props, `useEffect` writing state it depends on, derived state in `useState`. Convert to `useMemo` / `useCallback`.
- Add `ErrorBoundary` components: `AppBoundary`, `PanelBoundary` (one wraps each panel so a single panel crash doesn't take down the app).
- Single tick source: confirm `tick()` is only invoked from `advanceWeek` — no `setInterval` in components.

### 2. App shell (new layout)
Replace the single-page dump with a real shell using shadcn `sidebar`:

```text
┌─ TopBar (studio · cash · week · energy · advance) ──────────┐
├─ Sidebar ─┬─ Workspace ────────────────┬─ Inspector ────────┤
│ Dashboard │                            │ Selected project / │
│ Projects  │   Route outlet             │ staff details      │
│ Studio    │                            │                    │
│ Market    │                            │                    │
│ Finance   │                            │                    │
│ Log       │                            │                    │
└───────────┴────────────────────────────┴────────────────────┤
            └─ StatusBar (burn · runway · era · reputation) ──┘
```

New routes (file-based):
- `/` → Dashboard (KPIs, active projects summary, recent log)
- `/projects` → Project table + detail inspector
- `/studio` → Staff roster + hire
- `/market` → AI rivals + genre demand
- `/finance` → Cashflow + marketing plans
- `/log` → Full history

### 3. UI density & safety
- Global CSS in `src/styles.css`: `*{min-width:0}` on flex children pattern via utility class `.min-w-0`, `overflow-wrap:anywhere` on text containers.
- Typography scale tokens: `--text-title / section / body / meta / label`.
- Replace oversized cards with compact `Table` rows + Inspector pattern.
- Each panel owns its scroll (`overflow-auto` on panel body, never on `body`).

### 4. Component architecture
- Split `src/routes/index.tsx` into:
  - `src/components/app/AppShell.tsx`
  - `src/components/app/TopBar.tsx`, `Sidebar.tsx`, `StatusBar.tsx`
  - `src/components/panels/ProjectsPanel.tsx`, `ProjectInspector.tsx`, `StaffPanel.tsx`, `MarketPanel.tsx`, `FinancePanel.tsx`, `LogPanel.tsx`, `DashboardPanel.tsx`
  - Existing dialogs (NewProject, ReleaseMarketing, Features) move to `src/components/dialogs/`
- Container vs display split: panels read store via narrow selectors; row/card components are pure props-in.

### 5. What I will NOT do (out of scope for one pass)
- Rewriting the simulation engine (`src/game/*`) — it works; touching it now risks regressions on top of a UI rebuild.
- Custom render profiler / dependency graph viewer — React DevTools already does this; building one in-app is weeks of work.
- Virtualized lists — current data sizes (≤ ~50 projects, ~20 staff) don't need it; can add later if perf shows up.
- Strict-mode TS config changes that would fail the existing codebase build (project already uses `strict: true`).

## Technical details

**Loop-guard hook** (`src/lib/loop-guard.ts`):
```ts
export function useRenderGuard(name: string, limit = 20) {
  if (!import.meta.env.DEV) return;
  const ref = useRef<{count:number; t:number}>({count:0, t:performance.now()});
  ref.current.count++;
  const dt = performance.now() - ref.current.t;
  if (dt > 1000) { ref.current = {count:0, t:performance.now()}; }
  else if (ref.current.count > limit) console.warn(`[loop] ${name} rendered ${ref.current.count}× in ${dt.toFixed(0)}ms`);
}
```

**Selector pattern** — replace `useGame(s => s.state)` (returns whole state) with narrow:
```ts
const projects = useGame(useShallow(s => s.state?.projects ?? []));
const cash = useGame(s => s.state?.player.cash ?? 0);
```

**Error boundary** — class component wrapping each panel; renders fallback card with retry.

**Shell** — use shadcn `SidebarProvider` + `Sidebar` (already in deps). Routes nested under a layout route `src/routes/_app.tsx` that renders the shell + `<Outlet/>`.

## Validation
- `bun run typecheck` clean
- Open each route, advance 50 weeks, confirm no console errors
- Resize viewport 320 → 1920, no clipping/overlap
- Crash one panel intentionally to verify boundary

## Estimated file changes
~15 new files, ~5 edits. No engine files touched.

---

**Confirm and I'll execute.** If you want me to also touch the simulation engine (e.g. the render-counter overlay you mentioned, or rewriting tick to RAF), say so and I'll add it — but I'd rather land the UI rebuild first since that's where the actual instability lives.
