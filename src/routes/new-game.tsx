import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGame } from "@/game/store";
import { ORIGIN_PRESETS } from "@/game/data";
import type { StudioOrigin } from "@/game/types";

export const Route = createFileRoute("/new-game")({
  component: NewGame,
  head: () => ({ meta: [{ title: "New Studio — GameDev Sim" }] }),
});

const ORIGINS: StudioOrigin[] = ["solo","friends-startup","former-aaa","publisher-funded","mod-team"];

// The default is the present day: four decades of fictional industry history already happened,
// and the archives are pre-populated with it. Earlier starts let you live through that history.
const CURRENT_ERA_YEAR = 2026;

const START_PRESETS: { year: number; label: string; blurb: string }[] = [
  { year: CURRENT_ERA_YEAR, label: "Present day", blurb: "Four decades of industry history in the archives. AI tooling, live service, digital storefronts." },
  { year: 2010, label: "Mobile rise", blurb: "App stores are printing money and console budgets are ballooning." },
  { year: 1996, label: "Early 3D", blurb: "Polygons, CD-ROM, and the first true blockbuster budgets." },
  { year: 1984, label: "Home computer boom", blurb: "Bedroom coders, cassette tapes, and a market still recovering from the crash." },
];

function NewGame() {
  const navigate = useNavigate();
  const newGame = useGame((s) => s.newGame);
  const [name, setName] = useState("Northforge Studios");
  const [year, setYear] = useState(CURRENT_ERA_YEAR);
  const [origin, setOrigin] = useState<StudioOrigin>("friends-startup");

  function start() {
    newGame({ studioName: name.trim() || "Studio", origin, startYear: year });
    navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <h1 className="text-3xl font-bold tracking-tight">Found Your Studio</h1>
          <p className="text-sm text-muted-foreground mt-1">
            A text-based simulation of running a game development company across decades.
          </p>
        </header>

        <Card className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="studio-name">Studio name</Label>
              <Input id="studio-name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="start-year">Start year</Label>
              <Input id="start-year" type="number" min={1982} max={2030} value={year}
                onChange={(e) => setYear(parseInt(e.target.value || String(CURRENT_ERA_YEAR), 10))} className="mt-1" />
              <p className="text-[11px] text-muted-foreground mt-1">
                Starting later means a deeper archive: past winners, best sellers, closed studios and rivalries are all pre-written.
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Starting era</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {START_PRESETS.map((preset) => (
                <button
                  key={preset.year}
                  onClick={() => setYear(preset.year)}
                  className={`text-left rounded-lg border p-3 transition-colors ${
                    year === preset.year ? "border-primary bg-accent" : "border-border hover:bg-muted"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-sm">{preset.label}</span>
                    <span className="text-xs font-mono text-muted-foreground">{preset.year}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{preset.blurb}</p>
                </button>
              ))}
            </div>
          </div>
        </Card>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">Origin</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ORIGINS.map((o) => {
              const p = ORIGIN_PRESETS[o];
              const selected = origin === o;
              return (
                <button
                  key={o}
                  onClick={() => setOrigin(o)}
                  className={`text-left rounded-lg border p-4 transition-colors ${
                    selected ? "border-primary bg-accent" : "border-border hover:bg-muted"
                  }`}
                >
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-semibold">{p.label}</h3>
                    <span className="text-xs text-muted-foreground">${p.cash.toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{p.desc}</p>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-xs text-muted-foreground">
                    <span>Staff: {p.staffCount}</span>
                    <span>Rep: {p.reputation}</span>
                    <span>Energy: {p.energyMax}</span>
                    <span>Burn: ${p.weeklyOverhead}/wk</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => navigate({ to: "/" })}>Cancel</Button>
          <Button onClick={start}>Found Studio</Button>
        </div>
      </div>
    </div>
  );
}
