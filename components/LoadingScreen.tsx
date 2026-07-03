// components/LoadingScreen.tsx
export function LoadingScreen({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-5 page-in">
      <div className="loader-eq"><i /><i /><i /><i /><i /></div>
      <div className="ab-h font-extrabold tracking-tight text-lg">AUDIO<span className="t-cyan">BATTLE</span></div>
      <div className="ab-mono text-xs ab-faint">{label}…</div>
    </div>
  );
}
