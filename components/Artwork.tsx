// components/Artwork.tsx
import { Music2 } from "lucide-react";

// Deterministic gradient "album art" derived from a seed (submission title), so
// server and client render identically. Pure, no state.
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
const PALETTE: [string, string][] = [
  ["#FF5A2C", "#F5B400"], ["#22D3EE", "#3B82F6"], ["#F5B400", "#FF5A2C"],
  ["#39D98A", "#22D3EE"], ["#FF496B", "#FF5A2C"], ["#8B5CF6", "#22D3EE"],
];

export function Artwork({ seed, size = 44, rounded = "rounded-lg", showIcon = true }: {
  seed: string; size?: number; rounded?: string; showIcon?: boolean;
}) {
  const h = hash(seed || "x");
  const [a, b] = PALETTE[h % PALETTE.length];
  const angle = (h % 8) * 45;
  const initials = (seed || "?").trim().slice(0, 2).toUpperCase();
  return (
    <div className={`art ${rounded} shrink-0 flex items-center justify-center`}
      style={{ width: size, height: size, background: `linear-gradient(${angle}deg, ${a}, ${b})` }}>
      {showIcon
        ? <Music2 size={size * 0.42} color="rgba(0,0,0,.55)" />
        : <span className="ab-h font-black" style={{ color: "rgba(0,0,0,.6)", fontSize: size * 0.36 }}>{initials}</span>}
    </div>
  );
}
