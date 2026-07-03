// components/Pill.tsx
import type { ReactNode } from "react";

type Tone = "dim" | "gold" | "coral" | "cyan" | "green" | "danger";
const MAP: Record<Tone, [string, string]> = {
  dim: ["var(--dim)", "var(--panel2)"],
  gold: ["var(--gold)", "var(--gold-dim)"],
  coral: ["var(--coral)", "var(--coral-dim)"],
  cyan: ["var(--cyan)", "var(--cyan-dim)"],
  green: ["var(--green)", "rgba(57,217,138,.12)"],
  danger: ["var(--danger)", "var(--danger-dim)"],
};

export function Pill({ children, tone = "dim" }: { children: ReactNode; tone?: Tone }) {
  const [c, bg] = MAP[tone];
  return (
    <span
      className="ab-mono text-xs uppercase tracking-wider px-2.5 py-1 rounded-full inline-flex items-center gap-1.5"
      style={{ color: c, background: bg }}
    >
      {children}
    </span>
  );
}
