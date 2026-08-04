import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { getPlatformHolder, getPlatformConfig } from "@/game/data";
import { Platform } from "@/game/types";

export function PlatformsPanel() {
  const state = useGame((s) => s.state)!;
  const devKits = state.player.devKits;
  const buyDevKit = useGame((s) => s.buyDevKit);
  const acceptOffer = useGame((s) => s.acceptPlatformOffer);
  const rejectOffer = useGame((s) => s.rejectPlatformOffer);
  const cash = state.player.cash;

  const offers = state.platformOffers;

  return (
    <div className="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3 min-w-0">
      {state.platformHolders.map((holder) => {
        const main = holder.platforms[0] as Platform;
        const config = getPlatformConfig(main);
        const owned = devKits.includes(main);
        const rel = holder.relationship;
        const share = holder.marketShare;
        return (
          <Card key={holder.id} className="p-4 min-w-0 flex flex-col gap-3">
            <div className="flex items-start justify-between min-w-0">
              <div className="min-w-0">
                <h3 className="font-semibold text-sm truncate">{holder.name}</h3>
                <p className="text-xs text-muted-foreground">{holder.archetype.replace("-", " ")}</p>
              </div>
              {owned ? (
                <Badge variant="default" className="shrink-0">Dev kit owned</Badge>
              ) : (
                <Badge variant="outline" className="shrink-0">Kit ${holder.devKitCost.toLocaleString()}</Badge>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Relationship</span>
                <span className="font-medium">{Math.round(rel)}/100</span>
              </div>
              <Progress value={rel} className="h-1.5" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Market share</span>
                <span className="font-medium">{share}%</span>
              </div>
              <Progress value={share} className="h-1.5" />
            </div>

            <div className="text-xs text-muted-foreground">
              <div>Platforms: {holder.platforms.map((p) => getPlatformConfig(p as Platform).name).join(", ")}</div>
              <div>Install base: {holder.platforms.reduce((a, p) => a + getPlatformConfig(p as Platform).installBase, 0).toLocaleString()}</div>
            </div>

            {!owned && (
              <Button
                size="sm"
                className="w-full"
                disabled={cash < holder.devKitCost}
                onClick={() => buyDevKit(main)}
              >
                Buy dev kit
              </Button>
            )}
          </Card>
        );
      })}

      <Card className="p-4 md:col-span-2 xl:col-span-3 min-w-0">
        <h3 className="font-semibold text-sm mb-2">Platform offers</h3>
        {offers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active platform offers. Build games and keep relationships high to attract deals.</p>
        ) : (
          <ul className="space-y-2">
            {offers.map((o) => {
              const holder = state.platformHolders.find((h) => h.id === o.holderId);
              const proj = state.projects.find((p) => p.id === o.projectId);
              if (!holder || !proj) return null;
              return (
                <li key={o.id} className="border border-border rounded p-3 min-w-0">
                  <div className="flex justify-between items-start gap-2 min-w-0">
                    <div className="min-w-0">
                      <div className="font-medium text-sm truncate">
                        {holder.name} — {o.kind.replace("-", " ")}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">For {proj.title} · {getPlatformConfig(o.platform).name}</div>
                    </div>
                    <div className="text-xs text-right shrink-0">
                      <div className="font-medium">${o.cashAdvance.toLocaleString()}</div>
                      <div className="text-muted-foreground">Mkt ${o.marketingCommit.toLocaleString()}</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    Expires w{o.expiresWeek} · Rel +{o.relationshipGain}
                    {o.weeksExclusive > 0 && ` · ${o.weeksExclusive}w timed exclusive`}
                  </div>
                  <div className="flex gap-2 mt-2">
                    <Button size="sm" className="flex-1" onClick={() => acceptOffer(o.id)}>
                      Accept
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => rejectOffer(o.id)}>
                      Decline
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
