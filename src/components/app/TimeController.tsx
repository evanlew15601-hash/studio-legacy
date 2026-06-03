import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Play, Pause, FastForward, ChevronsRight } from "lucide-react";
import { useGame } from "@/game/store";

type Speed = 1 | 4 | 16;

const SPEED_INTERVAL_MS: Record<Speed, number> = {
  1: 1100,
  4: 380,
  16: 120,
};

// Log kinds that should auto-pause the simulation when they appear.
const PAUSE_KINDS = new Set(["bankrupt", "publisher", "event", "era", "review"]);

export function TimeController({ compact = false }: { compact?: boolean }) {
  const advanceWeek = useGame((s) => s.advanceWeek);
  const gameOver = useGame((s) => !!s.state?.gameOver);
  const lastLogWeek = useGame((s) => s.state?.log[0]?.week ?? -1);
  const lastLogKind = useGame((s) => s.state?.log[0]?.kind);
  const offerCount = useGame((s) => s.state?.publisherOffers.length ?? 0);

  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const tickRef = useRef<number | null>(null);
  const lastSeenLogWeek = useRef(lastLogWeek);

  // Auto-pause on critical events / new publisher offers / game over.
  useEffect(() => {
    if (gameOver) {
      setPlaying(false);
      return;
    }
    if (lastLogWeek !== lastSeenLogWeek.current) {
      lastSeenLogWeek.current = lastLogWeek;
      if (lastLogKind && PAUSE_KINDS.has(lastLogKind)) setPlaying(false);
    }
  }, [gameOver, lastLogWeek, lastLogKind]);

  useEffect(() => {
    if (offerCount > 0) setPlaying(false);
  }, [offerCount]);

  // Tick loop.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => advanceWeek(1), SPEED_INTERVAL_MS[speed]);
    tickRef.current = id;
    return () => {
      if (tickRef.current != null) window.clearInterval(tickRef.current);
      tickRef.current = null;
    };
  }, [playing, speed, advanceWeek]);

  const btnSize = compact ? "icon" : "sm";

  return (
    <div className="flex items-center gap-1">
      <Button
        size={btnSize}
        variant={playing ? "default" : "outline"}
        disabled={gameOver}
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? "Pause" : "Play"}
        title={playing ? "Pause" : "Play"}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        {!compact && <span className="ml-1">{playing ? "Pause" : "Play"}</span>}
      </Button>
      <SpeedButton current={speed} value={1} onSet={setSpeed} label="1x" />
      <SpeedButton current={speed} value={4} onSet={setSpeed} label="4x" />
      <SpeedButton current={speed} value={16} onSet={setSpeed} label="16x" />
      {!compact && (
        <>
          <Button size="sm" variant="ghost" disabled={gameOver} onClick={() => advanceWeek(1)} title="Advance 1 week">
            <ChevronsRight className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="ghost" disabled={gameOver} onClick={() => advanceWeek(4)} title="Advance 1 month">
            <FastForward className="h-4 w-4" />
          </Button>
        </>
      )}
    </div>
  );
}

function SpeedButton({
  current, value, onSet, label,
}: { current: Speed; value: Speed; onSet: (s: Speed) => void; label: string }) {
  const active = current === value;
  return (
    <Button
      size="sm"
      variant={active ? "secondary" : "ghost"}
      className="h-8 px-2 text-[11px] font-mono"
      onClick={() => onSet(value)}
      aria-pressed={active}
    >
      {label}
    </Button>
  );
}
