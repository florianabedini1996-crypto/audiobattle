// components/AnimatedCounter.tsx
"use client";
import { useEffect, useRef, useState } from "react";
import { reduceMotion } from "@/lib/format";

// Counts up to `value`. SSR renders the final value (no hydration mismatch);
// on the client it animates from the previous value on change. GPU-cheap: only
// updates text content, no layout animation.
export function AnimatedCounter({ value, className }: { value: number | string; className?: string }) {
  const numeric = typeof value === "number" ? value : null;
  const [display, setDisplay] = useState<number | string>(value);
  const prev = useRef<number>(typeof value === "number" ? value : 0);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    if (numeric === null) { setDisplay(value); return; }
    if (reduceMotion()) { setDisplay(numeric); prev.current = numeric; return; }
    const from = prev.current;
    const to = numeric;
    if (from === to) { setDisplay(to); return; }
    const start = performance.now();
    const dur = 600;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      setDisplay(Math.round(from + (to - from) * ease(p)));
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else prev.current = to;
    };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [numeric, value]);

  return <span className={className}>{display}</span>;
}
