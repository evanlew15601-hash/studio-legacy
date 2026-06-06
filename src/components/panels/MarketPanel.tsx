import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { MarketCharts } from "./Charts";

export function MarketPanel() {
  const state = useGame((s) => s.state)!;
  const rivals = state.aiStudios.filter((a) => a.alive).sort((a, b) => b.reputation - a.reputation);
  const recentRivalGames = state.projects
    .filter((p) => p.ownerStudioId !== state.player.id && p.stage === "launched")
    .sort((a, b) => b.weeksSinceLaunch - a.weeksSinceLaunch).slice(0, 12);

  return (
    <div className="grid gap-3 grid-cols-1 xl:grid-cols-2 min-w-0">
      <MarketCharts />
      <Card className="p-4 min-w-0">
        <h3 className="font-semibold mb-2 text-sm">Genre demand · {state.market.era}</h3>
        <div className="space-y-1.5">
          {Object.entries(state.market.genreDemand).map(([g, v]) => (
            <div key={g} className="flex items-center gap-2 text-sm min-w-0">
              <span className="w-24 text-xs text-muted-foreground truncate">{g}</span>
              <div className="flex-1 h-1.5 bg-muted rounded min-w-0">
                <div className="h-1.5 bg-primary rounded" style={{ width: `${Math.min(100, v * 50)}%` }} />
              </div>
              <span className="w-10 text-right text-xs font-mono text-muted-foreground">{v.toFixed(2)}x</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-0 min-w-0 overflow-x-auto">
        <div className="p-3 border-b border-border"><h3 className="font-semibold text-sm">Rival studios ({rivals.length})</h3></div>
        <Table>
          <TableHeader>
            <TableRow><TableHead>Studio</TableHead><TableHead>Rep</TableHead><TableHead>Staff</TableHead><TableHead>Genre</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {rivals.slice(0, 12).map((a) => (
              <TableRow key={a.id}>
                <TableCell>{a.name}</TableCell>
                <TableCell>{Math.round(a.reputation)}</TableCell>
                <TableCell>{a.staffCount}</TableCell>
                <TableCell><Badge variant="outline" className="text-xs">{a.prefersGenre}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Card className="p-0 xl:col-span-2 min-w-0 overflow-x-auto">
        <div className="p-3 border-b border-border flex items-baseline justify-between">
          <h3 className="font-semibold text-sm">Weekly bestsellers — top 15</h3>
          <span className="text-xs text-muted-foreground">
            {state.charts.length ? `W${state.charts[state.charts.length - 1].week}` : "—"}
          </span>
        </div>
        {(() => {
          const chart = state.charts[state.charts.length - 1];
          if (!chart || chart.entries.length === 0) {
            return <p className="p-4 text-sm text-muted-foreground">No games on sale yet.</p>;
          }
          return (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">#</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Studio</TableHead>
                  <TableHead>Genre</TableHead>
                  <TableHead className="text-right">Review</TableHead>
                  <TableHead className="text-right">Weekly units</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {chart.entries.slice(0, 15).map((e, i) => (
                  <TableRow key={e.projectId} className={e.isPlayer ? "bg-primary/5" : ""}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{i + 1}</TableCell>
                    <TableCell className={e.isPlayer ? "font-semibold" : "font-medium"}>
                      {e.title}{e.isPlayer && <Badge variant="secondary" className="ml-2 text-[10px]">you</Badge>}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{e.studioName}</TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{e.genre}</Badge></TableCell>
                    <TableCell className="text-right font-mono text-xs">{e.reviewScore ?? "—"}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{e.weeklyUnits.toLocaleString()}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground">{e.totalUnits.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          );
        })()}
      </Card>

      <Card className="p-4 xl:col-span-2 min-w-0">
        <h3 className="font-semibold mb-2 text-sm">Industry awards</h3>
        {state.awards.length === 0 ? (
          <p className="text-sm text-muted-foreground">Year-end awards are handed out every 52 weeks.</p>
        ) : (
          <ul className="text-sm space-y-1.5 max-h-64 overflow-auto">
            {state.awards.slice(0, 12).map((a) => {
              const label = a.category === "goty" ? "GOTY" : a.category === "commercial" ? "Commercial" : "Breakout";
              return (
                <li key={a.id} className={`flex items-baseline gap-2 min-w-0 ${a.isPlayer ? "text-foreground" : ""}`}>
                  <span className="text-muted-foreground font-mono text-xs shrink-0 w-12">{a.year}</span>
                  <Badge variant="outline" className="text-[10px] shrink-0">{label}</Badge>
                  <span className={`truncate ${a.isPlayer ? "font-semibold" : "font-medium"}`}>{a.title}</span>
                  {a.isPlayer && <Badge variant="secondary" className="text-[9px] shrink-0">you</Badge>}
                  <span className="ml-auto text-xs text-muted-foreground shrink-0">{a.studioName}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="p-4 xl:col-span-2 min-w-0">
        <h3 className="font-semibold mb-2 text-sm">Recent rival releases</h3>
        {recentRivalGames.length ? (
          <ul className="text-sm space-y-1">
            {recentRivalGames.map((p) => {
              const studio = state.aiStudios.find((a) => a.id === p.ownerStudioId);
              return (
                <li key={p.id} className="flex justify-between gap-2 min-w-0 border-b border-border py-1 last:border-0">
                  <span className="truncate"><strong>{p.title}</strong> <span className="text-muted-foreground">({p.genre})</span></span>
                  <span className="text-xs text-muted-foreground shrink-0">{studio?.name ?? "—"}</span>
                </li>
              );
            })}
          </ul>
        ) : <p className="text-sm text-muted-foreground">No rival releases yet.</p>}
      </Card>

    </div>
  );
}
