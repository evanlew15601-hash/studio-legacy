import { useEffect, useMemo, useState } from "react";
import { useGame } from "@/game/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { GENRES, type Genre, type ScopeTier, type Platform } from "@/game/types";
import { FEATURE_CATALOG, baseFeaturesFor, researchableFeaturesFor, getPlatformConfig, platformsAvailableInEra } from "@/game/data";

export function NewProjectDialog() {
  const startProject = useGame((s) => s.startProject);
  const energy = useGame((s) => s.state?.player.energy ?? 0);
  const cash = useGame((s) => s.state?.player.cash ?? 0);
  const era = useGame((s) => s.state?.market.era ?? "16bit") as any;

  const [open, setOpen] = useState(false);
  const [genre, setGenre] = useState<Genre>("rpg");
  const [scope, setScope] = useState<ScopeTier>("small");
  const [title, setTitle] = useState<string>("");
  const [extras, setExtras] = useState<Set<string>>(new Set());
  const [platforms, setPlatforms] = useState<Platform[]>([]);

  // Memoize derived arrays so they're stable references (era/genre/scope are primitives).
  const availablePlatforms = useMemo(() => platformsAvailableInEra(era), [era]);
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

  // Initialize platform selection ONCE per open. No deps that change every render.
  useEffect(() => {
    if (!open) return;
    setPlatforms((current) => {
      const valid = current.filter((p) => availablePlatforms.includes(p));
      if (valid.length > 0) return valid;
      return availablePlatforms.includes("pc") ? ["pc"] : availablePlatforms.slice(0, 1);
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

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setExtras(new Set()); }}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={energy < 2}>+ New Project</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Start a new project</DialogTitle>
          <DialogDescription>Configure your next game with genre, scope, platforms, and optional features.</DialogDescription>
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
            <Label className="text-xs uppercase text-muted-foreground">Target platforms</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              {availablePlatforms.map((p) => {
                const config = getPlatformConfig(p);
                return (
                  <label key={p} className="flex items-start gap-3 rounded border border-border p-2.5 cursor-pointer hover:bg-muted min-w-0">
                    <Checkbox checked={platforms.includes(p)} onCheckedChange={(c) => togglePlatform(p, Boolean(c))} />
                    <div className="min-w-0">
                      <div className="font-medium text-sm">{config.name}</div>
                      <div className="text-xs text-muted-foreground">Dev cost x{config.devCost.toFixed(1)}, cert {config.certificationDays}d</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
          <div>
            <Label className="text-xs uppercase text-muted-foreground">Base features</Label>
            <ul className="text-xs mt-1 space-y-0.5 border border-border rounded p-2 max-h-28 overflow-auto">
              {baseDefs.map((d) => (
                <li key={d.id} className="break-words"><strong>{d.name}</strong> <span className="text-muted-foreground">cx{d.complexity} · +{d.qualityBonus}q</span></li>
              ))}
            </ul>
          </div>
          <div>
            <Label className="text-xs uppercase text-muted-foreground">Optional features (50% off if committed upfront)</Label>
            <ul className="text-xs mt-1 space-y-0.5 border border-border rounded p-2 max-h-40 overflow-auto">
              {extraDefs.map((d) => {
                const upfront = Math.round(d.researchCost * 0.5);
                return (
                  <li key={d.id} className="flex items-center gap-2 py-0.5 min-w-0">
                    <Checkbox id={`f_${d.id}`} checked={extras.has(d.id)} onCheckedChange={() => toggleFeature(d.id)} />
                    <label htmlFor={`f_${d.id}`} className="flex-1 cursor-pointer min-w-0 break-words">
                      <strong>{d.name}</strong>
                      <span className="text-muted-foreground ml-2">cx{d.complexity} · +{d.qualityBonus}q · ${upfront.toLocaleString()}</span>
                    </label>
                  </li>
                );
              })}
              {extraDefs.length === 0 && <li className="text-muted-foreground">None available for this genre/era.</li>}
            </ul>
            <p className="text-xs text-muted-foreground mt-1">Upfront cost: ${upfrontTotal.toLocaleString()} (cash ${Math.round(cash).toLocaleString()})</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button disabled={upfrontTotal > cash || platforms.length === 0}
            onClick={() => {
              startProject(null as any, { title: title.trim() || undefined, genre, scope, extraFeatureIds: Array.from(extras), platforms });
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
