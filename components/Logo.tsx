// components/Logo.tsx
import { Flame } from "lucide-react";

export function Logo({ size = "text-xl" }: { size?: string }) {
  return (
    <div className={`flex items-center gap-2 ${size} ab-h font-extrabold tracking-tight`}>
      <Flame size={20} className="t-coral" /> AUDIO<span className="t-cyan">BATTLE</span>
    </div>
  );
}
