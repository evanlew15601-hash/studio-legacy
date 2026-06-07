import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import {
  ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";

const axisProps = {
  stroke: "var(--muted-foreground)",
  tick: { fontSize: 10, fill: "var(--muted-foreground)" },
};
const tooltipStyle = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 6,
    fontSize: 12,
  },
  labelStyle: { color: "var(--foreground)" },
};

function compact(n: number) {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(0)}k`;
  return `${Math.round(n)}`;
}

export function FinanceCharts() {
  const state = useGame((s) => s.state)!;
  let data = state.weeklyHistory.slice(-156); // last 3 years
  // Recharts needs at least 2 points to draw a line; pad a synthetic origin if needed.
  if (data.length === 1) {
    const d = data[0];
    data = [{ ...d, week: Math.max(0, d.week - 1), revenue: 0, expenses: 0, units: 0 }, d];
  }
  if (data.length === 0) {
    return (
      <Card className="p-4 md:col-span-2 xl:col-span-4">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Charts</div>
        <p className="text-sm text-muted-foreground">Advance a week to see trends.</p>
      </Card>
    );
  }

  return (
    <>
      <Card className="p-3 md:col-span-2 xl:col-span-2 min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 px-1">Cash over time</div>
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="week" {...axisProps} />
            <YAxis tickFormatter={compact} {...axisProps} width={48} />
            <Tooltip formatter={(v: number) => `$${v.toLocaleString()}`} {...tooltipStyle} />
            <Area type="monotone" dataKey="cash" stroke="var(--primary)" fill="color-mix(in oklab, var(--primary) 22%, transparent)" />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      <Card className="p-3 md:col-span-2 xl:col-span-2 min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 px-1">Revenue vs expenses</div>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="week" {...axisProps} />
            <YAxis tickFormatter={compact} {...axisProps} width={48} />
            <Tooltip formatter={(v: number) => `$${v.toLocaleString()}`} {...tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 10 }} />
            <Line type="monotone" dataKey="revenue" stroke="hsl(142 70% 45%)" dot={false} strokeWidth={2} />
            <Line type="monotone" dataKey="expenses" stroke="hsl(0 70% 55%)" dot={false} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <Card className="p-3 md:col-span-2 xl:col-span-2 min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 px-1">Units sold per week</div>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="week" {...axisProps} />
            <YAxis tickFormatter={compact} {...axisProps} width={48} />
            <Tooltip formatter={(v: number) => `${v.toLocaleString()} units`} {...tooltipStyle} />
            <Bar dataKey="units" fill="color-mix(in oklab, var(--primary) 70%, transparent)" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card className="p-3 md:col-span-2 xl:col-span-2 min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 px-1">Reputation & staff</div>
        <ResponsiveContainer width="100%" height={160}>
          <LineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="week" {...axisProps} />
            <YAxis yAxisId="left" {...axisProps} width={36} />
            <YAxis yAxisId="right" orientation="right" {...axisProps} width={28} />
            <Tooltip {...tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 10 }} />
            <Line yAxisId="left" type="monotone" dataKey="reputation" stroke="var(--primary)" dot={false} strokeWidth={2} />
            <Line yAxisId="right" type="monotone" dataKey="staffCount" stroke="hsl(38 90% 55%)" dot={false} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </Card>
    </>
  );
}

export function MarketCharts() {
  const state = useGame((s) => s.state)!;
  let data = state.weeklyHistory.slice(-156);
  if (data.length === 1) data = [{ ...data[0], week: Math.max(0, data[0].week - 1) }, data[0]];

  // Rival score histogram (last 30 launched rival games)
  const rivalScores = state.projects
    .filter((p) => p.ownerStudioId !== state.player.id && p.reviewScore != null)
    .slice(-30)
    .map((p) => p.reviewScore!);
  const buckets = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90].map((lo) => ({
    band: `${lo}-${lo + 9}`,
    count: rivalScores.filter((s) => s >= lo && s < lo + 10).length,
  }));

  return (
    <>
      <Card className="p-3 xl:col-span-2 min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 px-1">Rival review average (rolling)</div>
        {data.length < 2 ? (
          <p className="text-sm text-muted-foreground">No data yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="week" {...axisProps} />
              <YAxis domain={[0, 100]} {...axisProps} width={32} />
              <Tooltip {...tooltipStyle} />
              <Line type="monotone" dataKey="rivalAvgReview" stroke="var(--primary)" dot={false} strokeWidth={2} name="Rival avg" />
              <Line type="monotone" dataKey="reputation" stroke="hsl(38 90% 55%)" dot={false} strokeWidth={2} name="Your rep" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      <Card className="p-3 xl:col-span-2 min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5 px-1">Rival review distribution (last 30)</div>
        {rivalScores.length === 0 ? (
          <p className="text-sm text-muted-foreground">No rival releases yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={buckets} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="band" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} width={28} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="count" fill="color-mix(in oklab, var(--primary) 70%, transparent)" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Card>
    </>
  );
}
