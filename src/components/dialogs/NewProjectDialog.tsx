import { useEffect, useMemo, useState } from "react";
import { useGame } from "@/game/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { GENRES, type Genre, type ScopeTier, type Platform } from "@/game/types";
import {
  FEATURE_CATALOG, baseFeaturesFor, researchableFeaturesFor,
  getPlatformConfig, platformsAvailableInEra, STAGE_WORK_BUDGET,
} from "@/game/data";

export function NewProjectDialog() {
  const startProject = useGame((s) => s.startProject);
  const energy = useGame((s) => s.state?.player.energy ?? 0);
  const cash = useGame((s) => s.state?.player.cash ?? 0);
  const era = useGame((s) => s.state?.market.era ?? "16bit") as any;
  const staff = useGame((s) => s.state?.staff ?? []);
  const engines = useGame((s) => s.state?.engines ?? []);
  const devKits = useGame((s) => s.state?.player.devKits ?? ["pc"]);
  const readyEngines = useMemo(() => engines.filter((e) => e.status === "ready" && !e.retired), [engines]);

  const [open, setOpen] = useState(false);
  const [genre, setGenre] = useState<Genre>("rpg");
  const [scope, setScope] = useState<ScopeTier>("small");
  const [title, setTitle] = useState<string>("");
  const [extras, setExtras] = useState<Set<string>>(new Set());
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [engineId, setEngineId] = useState<string>("");

  const availablePlatforms = useMemo(() => platformsAvailableInEra(era).filter((p) => devKits.includes(p)), [era, devKits]);
  const baseDefs = useMemo(() => baseFeaturesFor(genre, scope, era), [genre, scope, era]);
  const extraDefs = useMemo(
    () => researchableFeaturesFor(genre, era, baseDefs.map((d) => d.id)),
    [genre, era, baseDefs],
  );
  const upfrontTotal = useMemo(
    () => Array.from(extras).reduce((a, id) => {
      const d = FEATURE_CATALOG.find((f) => f.id === id);
      return a + Math.round((d?.researchCost ?? 0) * 0.5);
    }, 0),
    [extras],
  );

  // Difficulty / feasibility preview
  const feasibility = useMemo(() => {
    const budget = STAGE_WORK_BUDGET[scope];
    const totalStaffWeeks = Object.values(budget).reduce((a, b) => a + b, 0);
    const idle = staff.filter((s) => !s.assignedProjectId);
    const autoAssign = Math.min(idle.length, scope === "small" ? 2 : scope === "medium" ? 4 : scope === "large" ? 6 : 8);
    const teamPower = idle.slice(0, autoAssign).reduce((sum, s) => {
      const skill = Object.values(s.skills).reduce((a, b) => a + b, 0) / 10;
      return sum + 0.4 + skill / 100;
    }, 0) || 0.01;
    const expectedWeeks = Math.ceil(totalStaffWeeks / teamPower);
    const engine = readyEngines.find((e) => e.id === engineId);
    const engineCost = engine?.licenseFee ?? 0;
    const platformCostMult = platforms.reduce((a, p) => a + getPlatformConfig(p).devCost, 0) || 1;
    const featureComplexity = baseDefs.reduce((a, f) => a + f.complexity, 0) +
      Array.from(extras).reduce((a, id) => a + (FEATURE_CATALOG.find((f) => f.id === id)?.complexity ?? 0), 0);
    // Risk scoring
    const risks: { label: string; tone: "warn" | "danger" | "info" }[] = [];
    if (autoAssign === 0) risks.push({ label: "No idle staff to auto-assign", tone: "danger" });
    if (autoAssign > 0 && autoAssign < (scope === "large" ? 6 : scope === "epic" ? 8 : scope === "medium" ? 4 : 2))
      risks.push({ label: "Under-staffed for scope", tone: "warn" });
    if (platforms.length >= 3) risks.push({ label: "Multi-platform overhead", tone: "warn" });
    if (featureComplexity > 20) risks.push({ label: "High feature complexity", tone: "warn" });
    if (!engineId && readyEngines.length > 0) risks.push({ label: "No engine selected — falling back to first ready", tone: "info" });
    if (readyEngines.length === 0) risks.push({ label: "No ready engine — build or license one first", tone: "danger" });
    if (engine && engine.capability < 40 && scope !== "small") risks.push({ label: `${engine.name} may cap quality at this scope`, tone: "warn" });
    if (expectedWeeks > 120) risks.push({ label: "Multi-year production timeline", tone: "warn" });
    const overheadPerWeek = staff.reduce((a, s) => a + s.salary, 0);
    const projectedBurn = expectedWeeks * overheadPerWeek + engineCost + upfrontTotal + platformCostMult * 5000;
    return { totalStaffWeeks, teamPower, expectedWeeks, autoAssign, engineCost, projectedBurn, featureComplexity, risks };
  }, [scope, staff, engineId, platforms, baseDefs, extras, readyEngines, upfrontTotal]);

  useEffect(() => {
    if (!open) return;
    setPlatforms((current) => {
      const valid = current.filter((p) => availablePlatforms.includes(p));
      if (valid.length > 0) return valid;
      return availablePlatforms.includes("pc") ? ["pc"] : availablePlatforms.slice(0, 1);
    });
    setEngineId((current) => {
      if (readyEngines.some((e) => e.id === current)) return current;
      return readyEngines[0]?.id ?? "";
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function toggleFeature(id: string) {
    const n = new Set(extras);
    if (n.has(id)) n.delete(id); else n.add(id);
    setExtras(n);
  }
  function togglePlatform(p: Platform, checked: boolean) {
    setPlatforms((prev) => checked ? (prev.includes(p) ? prev : [...prev, p]) : prev.filter((x) => x !== p));
  }

  const canSubmit = upfrontTotal <= cash && platforms.length > 0 && readyEngines.length > 0;

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setExtras(new Set()); }}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={energy < 2}>+ New Project</Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Start a new project</DialogTitle>
          <DialogDescription>
            Everything from genre to engine to launch platforms locks in when you commit. Choices you can't afford this era simply won't appear.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 min-w-0">
          <div>
            <Label>Title (leave blank for a random one)</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Neon Citadel" maxLength={60} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Genre</Label>
              <Select value={genre} onValueChange={(v) => { setGenre(v as Genre); setExtras(new Set()); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{GENRES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Scope</Label>
              <Select value={scope} onValueChange={(v) => { setScope(v as ScopeTier); setExtras(new Set()); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["small","medium","large","epic"] as ScopeTier[]).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Engine</Label>
            {readyEngines.length === 0 ? (
              <p className="text-xs text-destructive mt-1">
                No ready engine. Build or license one in the Engines tab before starting a project.
              </p>
            ) : (
              <Select value={engineId} onValueChange={setEngineId}>
                <SelectTrigger><SelectValue placeholder="Choose engine" /></SelectTrigger>
                <SelectContent>
                  {readyEngines.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.name} — cap {e.capability} / stab {e.stability} / tool {e.tooling}
                      {e.licenseFee > 0 ? ` · $${e.licenseFee.toLocaleString()}/proj` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <Label className="text-xs uppercase text-muted-foreground">Target platforms</Label>
              <span className="text-[11px] text-muted-foreground">Only owned dev kits are selectable</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              {availablePlatforms.map((p) => {
                const config = getPlatformConfig(p);
                const owned = devKits.includes(p);
                return (
                  <label key={p} className={`flex items-start gap-3 rounded border p-2.5 cursor-pointer hover:bg-muted min-w-0 ${owned ? "border-border" : "border-border/50 opacity-60"}`}>
                    <Checkbox checked={platforms.includes(p)} disabled={!owned} onCheckedChange={(c) => togglePlatform(p, Boolean(c))} />
                    <div className="min-w-0">
                      <div className="font-medium text-sm flex items-center gap-1.5">
                        {config.name}
                        {!owned && <Badge variant="outline" className="text-[9px] h-4">No dev kit</Badge>}
                      </div>
                      <div className="text-xs text-muted-foreground">Dev cost x{config.devCost.toFixed(1)}, cert {config.certificationDays}d</div>
                    </div>
                  </label>
                );
              })}
            </div>
            {availablePlatforms.length === 0 && (
              <p className="text-xs text-destructive mt-2">No dev kits available for this era. Buy a kit in the Platforms tab.</p>
            )}
          </div>
          <div>
            <Label className="text-xs uppercase text-muted-foreground">
              Base features <span className="normal-case text-muted-foreground/70">— era-appropriate defaults</span>
            </Label>
            <ul className="text-xs mt-1 space-y-0.5 border border-border rounded p-2 max-h-32 overflow-auto">
              {baseDefs.map((d) => (
                <li key={d.id} className="break-words">
                  <strong>{d.name}</strong>
                  <span className="text-muted-foreground"> cx{d.complexity} · +{d.qualityBonus}q</span>
                  {d.description && <div className="text-muted-foreground/80 text-[11px]">{d.description}</div>}
                </li>
              ))}
              {baseDefs.length === 0 && <li className="text-muted-foreground">No base features fit this era + scope — pick a bigger scope or newer era.</li>}
            </ul>
          </div>
          <div>
            <Label className="text-xs uppercase text-muted-foreground">Optional features (50% off if committed upfront)</Label>
            <ul className="text-xs mt-1 space-y-0.5 border border-border rounded p-2 max-h-44 overflow-auto">
              {extraDefs.map((d) => {
                const upfront = Math.round(d.researchCost * 0.5);
                return (
                  <li key={d.id} className="flex items-start gap-2 py-0.5 min-w-0">
                    <Checkbox id={`f_${d.id}`} checked={extras.has(d.id)} onCheckedChange={() => toggleFeature(d.id)} className="mt-0.5" />
                    <label htmlFor={`f_${d.id}`} className="flex-1 cursor-pointer min-w-0 break-words">
                      <strong>{d.name}</strong>
                      <span className="text-muted-foreground ml-2">cx{d.complexity} · +{d.qualityBonus}q · ${upfront.toLocaleString()}</span>
                      {d.description && <div className="text-muted-foreground/80 text-[11px]">{d.description}</div>}
                    </label>
                  </li>
                );
              })}
              {extraDefs.length === 0 && <li className="text-muted-foreground">None available for this genre/era.</li>}
            </ul>
            <p className="text-xs text-muted-foreground mt-1">Upfront cost: ${upfrontTotal.toLocaleString()} (cash ${Math.round(cash).toLocaleString()})</p>
          </div>

          <div className="rounded border border-border bg-muted/40 p-3 space-y-2">
            <div className="flex items-baseline justify-between">
              <h4 className="text-sm font-semibold">Feasibility preview</h4>
              <span className="text-[11px] text-muted-foreground">Rough — final production varies with events.</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div><div className="text-muted-foreground">Auto-assign</div><div className="font-medium">{feasibility.autoAssign} staff</div></div>
              <div><div className="text-muted-foreground">Est. weeks</div><div className="font-medium">{feasibility.expectedWeeks}</div></div>
              <div><div className="text-muted-foreground">Feature load</div><div className="font-medium">cx{feasibility.featureComplexity}</div></div>
              <div><div className="text-muted-foreground">Projected burn</div><div className="font-medium">${Math.round(feasibility.projectedBurn).toLocaleString()}</div></div>
            </div>
            {feasibility.risks.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {feasibility.risks.map((r, i) => (
                  <Badge key={i} variant={r.tone === "danger" ? "destructive" : r.tone === "warn" ? "secondary" : "outline"} className="text-[10px]">
                    {r.label}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button disabled={!canSubmit}
            onClick={() => {
              startProject(null as any, {
                title: title.trim() || undefined,
                genre, scope,
                extraFeatureIds: Array.from(extras),
                platforms,
                engineId: engineId || null,
              });
              setOpen(false);
              setExtras(new Set());
              setTitle("");
              setPlatforms([]);
            }}>
            Start
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
