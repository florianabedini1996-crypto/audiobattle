// components/SyncIndicator.tsx
import { Wifi, WifiOff } from "lucide-react";

export function SyncIndicator({ connected }: { connected: boolean }) {
  return (
    <span
      className="ab-mono text-xs flex items-center gap-1.5"
      style={{ color: connected ? "var(--green)" : "var(--gold)" }}
    >
      {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
      <span className="hidden sm:inline">{connected ? "Live" : "Reconnecting…"}</span>
    </span>
  );
}
