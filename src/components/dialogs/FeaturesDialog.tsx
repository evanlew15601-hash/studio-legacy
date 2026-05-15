import { useState } from "react";
import { useGame } from "@/game/store";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { researchableFeaturesFor } from "@/game/data";

export function FeaturesDialog({ projectId }: { projectId: string }) {
  const project = useGame((s) => s.state?.projects.find((p) => p.id === projectId));
  const era = useGame((s) => s.state?.market.era ?? "16bit") as any;
  const cash = useGame((s) => s.state?.player.cash ?? 0);
  const cutFeature = useGame((s) => s.cutFeature);
  const researchFeature = useGame((s) => s.researchFeature);
  const [open, setOpen] = useState(false);
  if (!project) return null;
  const research = researchableFeaturesFor(project.genre, era, project.plannedFeatures.map((f) => f.catalogId));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline">Features</Button></DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{project.title} — Features</DialogTitle>
          <DialogDescription>Manage features, cut scope, and research upgrades.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 min-w-0">
          <section>
            <h4 className="text-sm font-semibold mb-2">Planned ({project.plannedFeatures.length})</h4>
            <ul className="text-sm space-y-1 max-h-56 overflow-auto">
              {project.plannedFeatures.map((f) => {
                const cut = project.cutFeatureIds.includes(f.id);
                return (
                  <li key={f.id} className={`flex justify-between items-center gap-2 border-b border-border py-1 min-w-0 ${cut ? "opacity-50 line-through" : ""}`}>
                    <span className="flex-1 min-w-0 break-words">
                      <strong>{f.name}</strong>
                      <span className="text-xs text-muted-foreground ml-2">cx{f.complexity} · +{f.qualityBonus}q</span>
                      {!f.researched && <span className="text-xs text-muted-foreground ml-2">researching {Math.round(f.researchProgress * 100)}%</span>}
                    </span>
                    {!cut && <Button size="sm" variant="ghost" onClick={() => cutFeature(project.id, f.id)}>Cut</Button>}
                  </li>
                );
              })}
            </ul>
          </section>
          <section>
            <h4 className="text-sm font-semibold mb-2">Research new feature</h4>
            <ul className="text-sm space-y-1 max-h-56 overflow-auto">
              {research.map((d) => (
                <li key={d.id} className="flex justify-between items-center gap-2 border-b border-border py-1 min-w-0">
                  <span className="flex-1 min-w-0 break-words">
                    <strong>{d.name}</strong>
                    <span className="text-xs text-muted-foreground ml-2">cx{d.complexity} · +{d.qualityBonus}q · ${d.researchCost.toLocaleString()} · {d.researchWeeks}w</span>
                  </span>
                  <Button size="sm" variant="outline" disabled={cash < d.researchCost} onClick={() => researchFeature(project.id, d.id)}>Research</Button>
                </li>
              ))}
              {research.length === 0 && <li className="text-muted-foreground text-xs">No features available to research.</li>}
            </ul>
          </section>
        </div>
        <DialogFooter><Button onClick={() => setOpen(false)}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
