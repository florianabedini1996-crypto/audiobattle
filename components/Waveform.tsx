// components/Waveform.tsx
// Decorative deterministic waveform. Heights are seeded so SSR/CSR match.
// `playing` toggles the animation (respects prefers-reduced-motion via CSS).
export function Waveform({ seed = "wave", bars = 28, playing = false, className = "t-coral", height = 28 }: {
  seed?: string; bars?: number; playing?: boolean; className?: string; height?: number;
}) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  const rand = (i: number) => {
    const x = Math.sin((Math.abs(h) % 1000) + i * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  };
  return (
    <div className={`wave ${playing ? "playing" : ""} ${className}`} style={{ height }} aria-hidden>
      {Array.from({ length: bars }, (_, i) => {
        const base = 0.25 + rand(i) * 0.75;
        return <i key={i} style={{ height: `${base * 100}%`, animationDelay: `${(i % 7) * 0.09}s` }} />;
      })}
    </div>
  );
}
