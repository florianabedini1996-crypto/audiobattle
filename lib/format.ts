// lib/format.ts
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));

export const linkFor = (code: string) =>
  (typeof window !== "undefined" ? window.location.origin : "https://audiobattle.app") +
  `/r/${code}`;

export function parseCode(raw: string): string {
  let s = (raw || "").trim();
  const m = s.match(/\/r\/([A-Za-z0-9]+)/);
  if (m) s = m[1];
  return s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

export function formatClock(msLeft: number): string {
  const s = Math.max(0, Math.ceil(msLeft / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function relTime(iso: string | number | null): string {
  if (!iso) return "—";
  const t = typeof iso === "number" ? iso : Date.parse(iso);
  const d = Math.round((Date.now() - t) / 1000);
  if (d < 2) return "now";
  if (d < 60) return `${d}s`;
  if (d < 3600) return `${Math.floor(d / 60)}m`;
  return `${Math.floor(d / 3600)}h`;
}

export const reduceMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function isValidAudioLink(url: string): boolean {
  if (!/^https?:\/\/.+/i.test(url.trim())) return false;
  try {
    // eslint-disable-next-line no-new
    new URL(url);
    return true;
  } catch {
    return false;
  }
}
