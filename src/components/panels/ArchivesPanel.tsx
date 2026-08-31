import { useMemo, useState } from "react";
import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

export function ArchivesPanel() {
  const state = useGame((s) => s.state)!;
  const [tab, setTab] = useState<"timeline" | "studios">("timeline");
  const [query, setQuery] = useState("");

  const years = useMemo(() => [...state.archive].sort((a, b) => b.year - a.year), [state.archive]);
  const filteredYears = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return years;
    return years.filter((y) =>
      String(y.year).includes(q) ||
      y.goty?.title.toLowerCase().includes(q) ||
      y.goty?.studioName.toLowerCase().includes(q) ||
      y.commercial?.title.toLowerCase().includes(q) ||
      y.headlines.some((h) => h.toLowerCase().includes(q)),
    );
  }, [years, query]);

  const studios = useMemo(
    () => [...state.aiStudios].sort((a, b) => Number(b.alive) - Number(a.alive) || b.reputation - a.reputation),
    [state.aiStudios],
  );
  const filteredStudios = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return studios;
    return studios.filter((a) => a.name.toLowerCase().includes(q) || (a.archetype ?? "").includes(q));
  }, [studios, query]);

  return (
    <div className="space-y-3 min-w-0">
      <Card className="p-3 flex flex-wrap items-center gap-2">
        <div className="flex gap-1">
          <TabButton active={tab === "timeline"} onClick={() => setTab("timeline")}>Timeline</TabButton>
          <TabButton active={tab === "studios"} onClick={() => setTab("studios")}>Studio dossiers</TabButton>
        </div>
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search years, games, studios"
          className="h-8 text-xs max-w-xs ml-auto"
        />
      </Card>

      {tab === "timeline" ? (
        <div className="space-y-2">
          {filteredYears.length === 0 && (
            <Card className="p-6 text-center text-sm text-muted-foreground">Nothing recorded yet.</Card>
          )}
          {filteredYears.map((y) => (
            <Card key={y.year} className="p-3 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-lg font-semibold">{y.year}</span>
                <Badge variant="outline" className="text-[10px]">{y.era}</Badge>
                {y.synthetic
                  ? <Badge variant="secondary" className="text-[10px]">before your studio</Badge>
                  : <Badge className="text-[10px]">lived through</Badge>}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <Slot label="Game of the Year" game={y.goty} />
                <Slot label="Best seller" game={y.commercial} />
              </div>

              {y.note && <p className="text-xs italic text-muted-foreground">{y.note}</p>}

              {y.headlines.length > 0 && (
                <ul className="text-xs text-muted-foreground space-y-1">
                  {y.headlines.map((h, i) => (
                    <li key={i}>
                      <span className="text-foreground">{h}</span>
                      {y.loreBodies[i] ? <span> — {y.loreBodies[i]}</span> : null}
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                {y.studiosFounded.length > 0 && <span>Founded: {y.studiosFounded.join(", ")}</span>}
                {y.studiosClosed.length > 0 && <span>Closed: {y.studiosClosed.join(", ")}</span>}
                {y.playerNote && (
                  <span className="text-foreground">
                    {y.playerNote}
                    {y.playerBestScore != null && ` Best review ${y.playerBestScore}/100.`}
                    {y.playerUnits > 0 && ` ${y.playerUnits.toLocaleString()} units.`}
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-2 md:grid-cols-2">
          {filteredStudios.map((a) => (
            <Card key={a.id} className="p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{a.name}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {a.archetype ?? "studio"} · {a.tier} · founded {a.foundedYear ?? "?"}
                    {a.closedYear ? ` · closed ${a.closedYear}` : ""}
                  </div>
                </div>
                <Badge variant={a.alive ? "secondary" : "outline"} className="text-[10px] shrink-0">
                  {a.alive ? "active" : a.parentStudioName ? `absorbed by ${a.parentStudioName}` : "defunct"}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <Meter label="Reputation" value={a.reputation} />
                <Meter label="Rivalry with you" value={a.rivalry ?? 0} />
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                <span>Focus: {a.prefersGenre}</span>
                <span>Staff: {a.staffCount}</span>
                <span>Form: {formLabel(a.form ?? 0)}</span>
                <span>Range: {a.qualityFloor ?? "?"}-{a.qualityCeiling ?? "?"}</span>
              </div>

              {(a.notableGames?.length ?? 0) > 0 && (
                <div className="text-[11px]">
                  <div className="text-muted-foreground mb-0.5">Remembered for</div>
                  <ul className="space-y-0.5">
                    {a.notableGames!.map((g, i) => (
                      <li key={i} className="truncate">
                        {g.year} · {g.title} — {g.score}/100, {g.units.toLocaleString()} units
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          ))}

          {state.defunctStudios.length > 0 && (
            <Card className="p-3 md:col-span-2">
              <div className="font-semibold text-sm mb-1">Closed studios</div>
              <ul className="text-[11px] text-muted-foreground space-y-0.5">
                {state.defunctStudios.map((d, i) => (
                  <li key={i}>{d.name} ({d.foundedYear}-{d.closedYear}) — {d.note}</li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function formLabel(form: number) {
  if (form > 0.35) return "hot streak";
  if (form > 0.1) return "rising";
  if (form < -0.35) return "in crisis";
  if (form < -0.1) return "slumping";
  return "steady";
}

function Slot({ label, game }: { label: string; game: import("@/game/types").HistoricalGame | null }) {
  return (
    <div className="rounded border border-border p-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      {game ? (
        <>
          <div className="text-sm font-medium truncate">{game.title}</div>
          <div className="text-[11px] text-muted-foreground truncate">
            {game.studioName} · {game.genre} · {game.score}/100 · {game.units.toLocaleString()} units
          </div>
        </>
      ) : (
        <div className="text-sm text-muted-foreground">Not awarded</div>
      )}
    </div>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
        <span>{label}</span><span>{Math.round(value)}</span>
      </div>
      <Progress value={value} className="h-1.5" />
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`h-8 px-3 rounded text-xs border ${active ? "border-primary bg-accent text-foreground" : "border-border text-muted-foreground hover:bg-muted"}`}
    >
      {children}
    </button>
  );
}
