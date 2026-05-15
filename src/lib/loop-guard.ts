// Dev-only render counter. Logs a warning if a component renders too fast,
// which usually means a useEffect → setState loop or unstable selector deps.
import { useRef } from "react";

export function useRenderGuard(name: string, limitPerSec = 30) {
  if (!import.meta.env.DEV) return;
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const ref = useRef<{ count: number; t: number; warned: boolean }>({ count: 0, t: performance.now(), warned: false });
  ref.current.count++;
  const dt = performance.now() - ref.current.t;
  if (dt > 1000) {
    ref.current = { count: 0, t: performance.now(), warned: false };
  } else if (ref.current.count > limitPerSec && !ref.current.warned) {
    ref.current.warned = true;
    // eslint-disable-next-line no-console
    console.warn(`[loop-guard] ${name} rendered ${ref.current.count}× in ${dt.toFixed(0)}ms — likely render loop`);
  }
}

// Shallow array equality for comparing computed arrays in dependency lists.
export function shallowArrayEq<T>(a: readonly T[], b: readonly T[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
