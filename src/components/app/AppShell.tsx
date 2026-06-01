import { useEffect, useRef } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useGame } from "@/game/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { downloadSave } from "@/game/persistence";
import { LayoutDashboard, FolderKanban, Users, TrendingUp, Wallet, ScrollText, Cpu, Library } from "lucide-react";
import { PanelBoundary } from "./PanelBoundary";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/franchises", label: "Franchises", icon: Library },
  { to: "/staff", label: "Staff", icon: Users },
  { to: "/engines", label: "Engines", icon: Cpu },
  { to: "/market", label: "Market", icon: TrendingUp },
  { to: "/finance", label: "Finance", icon: Wallet },
  { to: "/log", label: "History", icon: ScrollText },
] as const;

export function AppShell({ title, children }: { title: string; children: React.ReactNode }) {
  const state = useGame((s) => s.state);
  const hydrate = useGame((s) => s.hydrate);
  const advanceWeek = useGame((s) => s.advanceWeek);
  const reset = useGame((s) => s.reset);
  const loadFromJson = useGame((s) => s.loadFromJson);
  const navigate = useNavigate();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { hydrate(); }, [hydrate]);

  // If no save and we're not on the landing/new-game screen, kick back home.
  useEffect(() => {
    if (!state && path !== "/" && path !== "/new-game") navigate({ to: "/" });
  }, [state, path, navigate]);

  if (!state) {
    return <div className="min-h-dvh grid place-items-center text-sm text-muted-foreground">Loading…</div>;
  }

  const year = state.startYear + Math.floor(state.week / 52);
  const wk = (state.week % 52) + 1;
  const burn = state.staff.reduce((a, s) => a + s.salary, 0) + state.player.weeklyOverhead;
  const runway = burn > 0 ? Math.max(0, Math.floor(state.player.cash / burn)) : 999;

  function onFile(f: File | null) {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => loadFromJson(String(r.result));
    r.readAsText(f);
  }

  return (
    <div className="dark min-h-dvh grid grid-rows-[auto_1fr_auto] grid-cols-[14rem_1fr] bg-background text-foreground">
      {/* Top bar */}
      <header className="col-span-2 row-start-1 border-b border-border bg-background/95 backdrop-blur sticky top-0 z-20">
        <div className="flex items-center gap-3 px-4 h-12 min-w-0">
          <div className="font-semibold tracking-tight truncate min-w-0">{state.player.name}</div>
          <Badge variant="outline" className="uppercase text-[10px]">{state.player.tier}</Badge>
          <Badge variant="secondary" className="text-[10px]">{state.market.era}</Badge>
          <div className="hidden md:flex items-center gap-3 text-xs text-muted-foreground ml-2 min-w-0 truncate">
            <span>Y{year} · W{wk}</span>
            <span className="font-mono">${Math.round(state.player.cash).toLocaleString()}</span>
            <span>Energy {state.player.energy}/{state.player.energyMax}</span>
            <span>Rep {Math.round(state.player.reputation)}</span>
          </div>
          <div className="ml-auto flex items-center gap-1.5 shrink-0">
            {state.gameOver ? (
              <Badge variant="destructive">GAME OVER</Badge>
            ) : (
              <>
                <Button size="sm" onClick={() => advanceWeek(1)}>+1w</Button>
                <Button size="sm" variant="outline" onClick={() => advanceWeek(4)}>+4w</Button>
                <Button size="sm" variant="outline" onClick={() => advanceWeek(13)}>+Q</Button>
              </>
            )}
            <Button size="sm" variant="ghost" onClick={() => downloadSave(state)}>Export</Button>
            <Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()}>Import</Button>
            <Button size="sm" variant="ghost" onClick={() => { if (confirm("Abandon this studio?")) { reset(); navigate({ to: "/" }); } }}>Reset</Button>
            <input ref={fileRef} type="file" accept="application/json" hidden
              onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
          </div>
        </div>
        {state.gameOver && (
          <div className="bg-destructive/10 border-t border-destructive/30 text-destructive px-4 py-1 text-xs text-center">
            {state.gameOver.reason} — week {state.gameOver.week}.
          </div>
        )}
      </header>

      {/* Sidebar */}
      <aside className="row-start-2 col-start-1 border-r border-border bg-sidebar text-sidebar-foreground overflow-y-auto">
        <nav className="p-2 space-y-0.5">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = path === item.to || (item.to === "/dashboard" && path === "/");
            return (
              <Link key={item.to} to={item.to}
                className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors min-w-0 ${
                  active ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "hover:bg-sidebar-accent/50"
                }`}>
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Workspace */}
      <main className="row-start-2 col-start-2 overflow-y-auto min-w-0">
        <div className="px-4 py-3 border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
          <h1 className="text-base font-semibold tracking-tight">{title}</h1>
        </div>
        <div className="p-4 min-w-0">
          <PanelBoundary name={title}>{children}</PanelBoundary>
        </div>
      </main>

      {/* Status bar */}
      <footer className="col-span-2 row-start-3 border-t border-border bg-background text-xs text-muted-foreground">
        <div className="px-4 h-7 flex items-center gap-4 min-w-0">
          <span>Burn ${burn.toLocaleString()}/wk</span>
          <span>Runway {runway === 999 ? "∞" : `${runway}w`}</span>
          <span>Staff {state.staff.length} ({state.staff.filter((s) => s.assignedProjectId).length} active)</span>
          <span>Projects {state.projects.filter((p) => p.ownerStudioId === state.player.id && p.stage !== "launched" && p.stage !== "postlaunch" && p.stage !== "cancelled").length} active</span>
          <span className="ml-auto truncate">Era {state.market.era}</span>
        </div>
      </footer>
    </div>
  );
}

// Convenience: shell + landing fallback for the root route.
export function LandingOrShell({ children, title }: { title: string; children: React.ReactNode }) {
  return <AppShell title={title}>{children}</AppShell>;
}

export function Landing() {
  const loadFromJson = useGame((s) => s.loadFromJson);
  const fileRef = useRef<HTMLInputElement>(null);
  function onFile(f: File | null) {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => loadFromJson(String(r.result));
    r.readAsText(f);
  }
  return (
    <div className="dark min-h-dvh grid place-items-center bg-background text-foreground p-6">
      <Card className="max-w-xl w-full p-8 text-center space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">GameDev Studio Simulator</h1>
        <p className="text-sm text-muted-foreground">
          Run a game studio for decades. Hire and burn out staff, ship games (or don't),
          weather console generations and the rise of live-service. Stay small or chase AAA.
        </p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
          <Link to="/new-game">
            <Button size="lg" className="w-full sm:w-auto">New Studio</Button>
          </Link>
          <Button size="lg" variant="outline" onClick={() => fileRef.current?.click()}>Import Save</Button>
          <input ref={fileRef} type="file" accept="application/json" hidden
            onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
        </div>
      </Card>
    </div>
  );
}
