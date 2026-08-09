import { useEffect, useRef, useState } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useGame } from "@/game/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { downloadSave } from "@/game/persistence";
import {
  LayoutDashboard, FolderKanban, Users, TrendingUp, Wallet,
  ScrollText, Cpu, Library, Menu, Settings as SettingsIcon, Newspaper,
  Gamepad2, Archive,
} from "lucide-react";
import { PanelBoundary } from "./PanelBoundary";
import { TimeController } from "./TimeController";
import { EventToaster } from "./EventToaster";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, short: "Home" },
  { to: "/projects", label: "Projects", icon: FolderKanban, short: "Proj" },
  { to: "/franchises", label: "Franchises", icon: Library, short: "IP" },
  { to: "/platforms", label: "Platforms", icon: Gamepad2, short: "Kit" },
  { to: "/staff", label: "Staff", icon: Users, short: "Staff" },
  { to: "/engines", label: "Engines", icon: Cpu, short: "Tech" },
  { to: "/market", label: "Market", icon: TrendingUp, short: "Market" },
  { to: "/press", label: "Press", icon: Newspaper, short: "Press" },
  { to: "/archives", label: "Archives", icon: Archive, short: "Arch" },
  { to: "/finance", label: "Finance", icon: Wallet, short: "$" },
  { to: "/log", label: "History", icon: ScrollText, short: "Log" },
] as const;

// Tabs always visible in the bottom bar on mobile.
const MOBILE_PRIMARY = ["/dashboard", "/projects", "/staff", "/finance"] as const;

export function AppShell({ title, children }: { title: string; children: React.ReactNode }) {
  const state = useGame((s) => s.state);
  const hydrate = useGame((s) => s.hydrate);
  const reset = useGame((s) => s.reset);
  const loadFromJson = useGame((s) => s.loadFromJson);
  const navigate = useNavigate();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const fileRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => { hydrate(); }, [hydrate]);
  useEffect(() => {
    if (!state && path !== "/" && path !== "/new-game") navigate({ to: "/" });
  }, [state, path, navigate]);

  // Close drawer on route change.
  useEffect(() => { setMenuOpen(false); }, [path]);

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
    <div className="dark min-h-dvh flex flex-col md:grid md:grid-rows-[auto_1fr_auto] md:grid-cols-[14rem_1fr] bg-background text-foreground">
      {/* Top bar */}
      <header className="md:col-span-2 md:row-start-1 border-b border-border bg-background/95 backdrop-blur sticky top-0 z-30">
        {/* Row 1: identity + menu */}
        <div className="flex items-center gap-2 px-3 md:px-4 h-12 min-w-0">
          {/* Mobile menu */}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button size="icon" variant="ghost" className="md:hidden h-8 w-8" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <div className="p-3 border-b border-border">
                <div className="font-semibold truncate">{state.player.name}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">
                  {state.player.tier} · {state.market.era}
                </div>
              </div>
              <nav className="p-2 space-y-0.5">
                {NAV.map((item) => <NavItem key={item.to} item={item} active={isActive(path, item.to)} />)}
              </nav>
              <div className="p-3 border-t border-border space-y-1.5">
                <Button size="sm" variant="outline" className="w-full" onClick={() => downloadSave(state)}>Export save</Button>
                <Button size="sm" variant="outline" className="w-full" onClick={() => fileRef.current?.click()}>Import save</Button>
                <Button size="sm" variant="ghost" className="w-full text-destructive" onClick={() => { if (confirm("Abandon this studio?")) { reset(); navigate({ to: "/" }); } }}>Reset studio</Button>
              </div>
            </SheetContent>
          </Sheet>

          <div className="font-semibold tracking-tight truncate min-w-0 text-sm md:text-base">{state.player.name}</div>
          <Badge variant="outline" className="uppercase text-[10px] hidden sm:inline-flex">{state.player.tier}</Badge>
          <Badge variant="secondary" className="text-[10px] hidden md:inline-flex">{state.market.era}</Badge>
          <div className="hidden lg:flex items-center gap-3 text-xs text-muted-foreground ml-2 min-w-0 truncate">
            <span>Y{year} · W{wk}</span>
            <span className="font-mono">${Math.round(state.player.cash).toLocaleString()}</span>
            <span>Energy {state.player.energy}/{state.player.energyMax}</span>
            <span>Rep {Math.round(state.player.reputation)}</span>
          </div>

          <div className="ml-auto flex items-center gap-1 shrink-0">
            {state.gameOver ? (
              <Badge variant="destructive">GAME OVER</Badge>
            ) : (
              <TimeController />
            )}
            {/* Desktop-only quick actions */}
            <Button size="sm" variant="ghost" className="hidden md:inline-flex" onClick={() => downloadSave(state)}>Export</Button>
            <Button size="sm" variant="ghost" className="hidden md:inline-flex" onClick={() => fileRef.current?.click()}>Import</Button>
            <Button size="icon" variant="ghost" className="hidden md:inline-flex h-8 w-8" aria-label="Settings"
              onClick={() => { if (confirm("Abandon this studio?")) { reset(); navigate({ to: "/" }); } }}>
              <SettingsIcon className="h-4 w-4" />
            </Button>
            <input ref={fileRef} type="file" accept="application/json" hidden
              onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
          </div>
        </div>
        {/* Row 2 on mobile: compact KPIs */}
        <div className="lg:hidden px-3 pb-1.5 -mt-1 flex items-center gap-3 text-[11px] text-muted-foreground overflow-x-auto whitespace-nowrap">
          <span>Y{year}·W{wk}</span>
          <span className="font-mono text-foreground">${Math.round(state.player.cash).toLocaleString()}</span>
          <span>Energy {state.player.energy}/{state.player.energyMax}</span>
          <span>Rep {Math.round(state.player.reputation)}</span>
          <span>Burn ${burn.toLocaleString()}/w</span>
          <span>Runway {runway === 999 ? "unlimited" : `${runway}w`}</span>
        </div>
        {state.gameOver && (
          <div className="bg-destructive/10 border-t border-destructive/30 text-destructive px-4 py-1 text-xs text-center">
            {state.gameOver.reason} — week {state.gameOver.week}.
          </div>
        )}
      </header>

      {/* Sidebar (md+) */}
      <aside className="hidden md:block md:row-start-2 md:col-start-1 border-r border-border bg-sidebar text-sidebar-foreground overflow-y-auto">
        <nav className="p-2 space-y-0.5">
          {NAV.map((item) => <NavItem key={item.to} item={item} active={isActive(path, item.to)} />)}
        </nav>
      </aside>

      {/* Workspace */}
      <main className="flex-1 md:row-start-2 md:col-start-2 overflow-y-auto min-w-0 pb-16 md:pb-0">
        <div className="px-3 md:px-4 py-2.5 border-b border-border sticky top-0 bg-background/95 backdrop-blur z-10">
          <h1 className="text-sm md:text-base font-semibold tracking-tight">{title}</h1>
        </div>
        <div className="p-3 md:p-4 min-w-0">
          <PanelBoundary name={title}>{children}</PanelBoundary>
        </div>
      </main>

      {/* Bottom tab bar (mobile only) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-background/95 backdrop-blur grid grid-cols-5 h-14">
        {NAV.filter((n) => (MOBILE_PRIMARY as readonly string[]).includes(n.to)).map((item) => {
          const Icon = item.icon;
          const active = isActive(path, item.to);
          return (
            <Link key={item.to} to={item.to}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] ${active ? "text-foreground" : "text-muted-foreground"}`}>
              <Icon className={`h-5 w-5 ${active ? "" : "opacity-70"}`} />
              <span>{item.short}</span>
            </Link>
          );
        })}
        <button onClick={() => setMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] text-muted-foreground">
          <Menu className="h-5 w-5 opacity-70" />
          <span>More</span>
        </button>
      </nav>

      {/* Status bar (desktop) */}
      <footer className="hidden md:flex md:col-span-2 md:row-start-3 border-t border-border bg-background text-xs text-muted-foreground">
        <div className="px-4 h-7 flex items-center gap-4 min-w-0 w-full">
          <span>Burn ${burn.toLocaleString()}/wk</span>
          <span>Runway {runway === 999 ? "unlimited" : `${runway}w`}</span>
          <span>Staff {state.staff.length} ({state.staff.filter((s) => s.assignedProjectId).length} active)</span>
          <span>Projects {state.projects.filter((p) => p.ownerStudioId === state.player.id && p.stage !== "launched" && p.stage !== "postlaunch" && p.stage !== "cancelled").length} active</span>
          <span className="ml-auto truncate">Era {state.market.era}</span>
        </div>
      </footer>

      <Toaster position="top-right" />
      <EventToaster />
    </div>
  );
}

function isActive(path: string, to: string) {
  return path === to || (to === "/dashboard" && path === "/");
}

function NavItem({ item, active }: { item: typeof NAV[number]; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors min-w-0 ${
        active ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" : "hover:bg-sidebar-accent/50"
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{item.label}</span>
    </Link>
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
