// components/Toggle.tsx
"use client";
export function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="ab-btn relative w-10 h-6 rounded-full transition-colors shrink-0"
      style={{ background: on ? "var(--cyan)" : "var(--panel3)" }}
      aria-pressed={on}
    >
      <span
        className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all"
        style={{ left: on ? "18px" : "2px" }}
      />
    </button>
  );
}
