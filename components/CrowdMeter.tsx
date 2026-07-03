// components/CrowdMeter.tsx
export function CrowdMeter({ leftWeight, rightWeight, big }: { leftWeight: number; rightWeight: number; big?: boolean; }) {
  const total = leftWeight + rightWeight;
  const leftPct = total === 0 ? 50 : (leftWeight / total) * 100;
  return (
    <div>
      <div className={`${big ? "h-5" : "h-3"} rounded-full overflow-hidden ab-panel2 flex`}>
        <div className="h-full bg-coral transition-all duration-700 ease-out" style={{ width: `${leftPct}%` }} />
        <div className="h-full bg-cyan transition-all duration-700 ease-out" style={{ width: `${100 - leftPct}%` }} />
      </div>
      <div className="flex justify-between ab-mono text-xs ab-faint mt-1">
        <span className="t-coral">{total === 0 ? "—" : `${Math.round(leftPct)}%`}</span>
        <span>crowd meter</span>
        <span className="t-cyan">{total === 0 ? "—" : `${Math.round(100 - leftPct)}%`}</span>
      </div>
    </div>
  );
}
