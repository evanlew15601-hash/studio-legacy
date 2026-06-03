import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useGame } from "@/game/store";
import type { LogEntry } from "@/game/types";

const TOAST_KINDS = new Set<LogEntry["kind"]>([
  "ship", "review", "event", "bankrupt", "publisher", "era",
]);

// Watches for new log entries and surfaces high-signal ones as toasts.
export function EventToaster() {
  const log = useGame((s) => s.state?.log ?? []);
  const seen = useRef<{ week: number; text: string } | null>(null);
  const primed = useRef(false);

  useEffect(() => {
    if (!log.length) return;

    // First mount: don't replay history as toasts.
    if (!primed.current) {
      primed.current = true;
      seen.current = { week: log[0].week, text: log[0].text };
      return;
    }

    // Find new entries (log is most-recent-first).
    const newest: LogEntry[] = [];
    for (const e of log) {
      if (seen.current && e.week === seen.current.week && e.text === seen.current.text) break;
      newest.push(e);
      if (newest.length > 5) break;
    }
    if (!newest.length) return;
    seen.current = { week: log[0].week, text: log[0].text };

    // Surface in chronological order, only high-signal kinds.
    for (const e of newest.slice().reverse()) {
      if (!TOAST_KINDS.has(e.kind)) continue;
      const desc = `Week ${e.week}`;
      switch (e.kind) {
        case "ship": toast.success(e.text, { description: desc }); break;
        case "review": toast.message(e.text, { description: desc }); break;
        case "bankrupt": toast.error(e.text, { description: desc, duration: 10_000 }); break;
        case "publisher": toast.info(e.text, { description: desc }); break;
        case "event": toast.warning(e.text, { description: desc }); break;
        case "era": toast.info(e.text, { description: `Era shift · ${desc}` }); break;
      }
    }
  }, [log]);

  return null;
}
