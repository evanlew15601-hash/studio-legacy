import { useEffect, useMemo, useState } from "react";
import { useGame } from "@/game/store";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { type Platform } from "@/game/types";
import { getPlatformConfig, platformsAvailableInEra } from "@/game/data";

export function PlatformDialog({ projectId }: { projectId: string }) {
  const project = useGame((s) => s.state?.projects.find((p) => p.id === projectId));
  const era = useGame((s) => s.state?.market.era ?? "16bit") as any;
  const selectPlatforms = useGame((s) => s.selectPlatforms);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Platform[]>([]);
  const available = useMemo(() => platformsAvailableInEra(era), [era]);

  useEffect(() => {
    if (!open || !project) return;
    const valid = project.selectedPlatforms?.filter((p) => available.includes(p)) ?? [];
    setSelected(valid.length > 0 ? valid : available.includes("pc") ? ["pc"] : available.slice(0, 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function toggle(p: Platform, on: boolean) {
    setSelected((prev) => on ? (prev.includes(p) ? prev : [...prev, p]) : prev.filter((x) => x !== p));
  }
  if (!project) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline">Platforms</Button></DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{project.title} — Platforms</DialogTitle>
          <DialogDescription>Choose which platforms this project will ship on.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0">
          {available.map((p) => {
            const config = getPlatformConfig(p);
            return (
              <label key={p} className="flex items-start gap-3 rounded border border-border p-2.5 cursor-pointer hover:bg-muted min-w-0">
                <Checkbox checked={selected.includes(p)} onCheckedChange={(c) => toggle(p, Boolean(c))} />
                <div className="min-w-0">
                  <div className="font-medium text-sm">{config.name}</div>
                  <div className="text-xs text-muted-foreground">Dev cost x{config.devCost.toFixed(1)}, cert {config.certificationDays}d</div>
                </div>
              </label>
            );
          })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button disabled={selected.length === 0} onClick={() => { selectPlatforms(projectId, selected); setOpen(false); }}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
