// components/DevTools.tsx
// Development-only host tooling. Renders nothing in production (the env check is
// inlined at build time so it tree-shakes away, and the server actions it calls
// are independently gated to non-production). Lets a solo host seed 4 demo drops
// and simulate votes to exercise the battle/voting visuals without other people.
"use client";
import { useState } from "react";
import Link from "next/link";
import { Sparkles, Vote, Eye, Loader2, FlaskConical } from "lucide-react";
import { seedDemoDrops, simulateVotes } from "@/lib/actions";
import { getSessionId } from "@/lib/session";

export function DevTools(props: { code: string; battleId: string | null }) {
  if (process.env.NODE_ENV === "production") return null;
  return <DevToolsInner {...props} />;
}

function DevToolsInner({ code, battleId }: { code: string; battleId: string | null }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  const seed = async () => {
    setBusy("seed"); setMsg("");
    const r = await seedDemoDrops(code, getSessionId());
    setMsg(r.ok ? `Seeded ${r.data.inserted} demo drops` : r.error);
    setBusy(null);
  };
  const sim = async () => {
    if (!battleId) return;
    setBusy("sim"); setMsg("");
    const r = await simulateVotes(code, getSessionId(), battleId);
    setMsg(r.ok ? `Added ${r.data.inserted} votes` : r.error);
    setBusy(null);
  };

  return (
    <div className="rounded-xl p-2.5 flex items-center gap-2 flex-wrap" style={{ border: "1px dashed var(--border2)", background: "rgba(245,180,0,.04)" }}>
      <span className="ab-mono text-[10px] t-gold uppercase tracking-wider px-1.5 flex items-center gap-1"><FlaskConical size={12} /> Dev</span>
      <button onClick={seed} disabled={busy === "seed"} className="ab-btn soft-cyan t-cyan rounded-lg px-2.5 py-1.5 text-xs flex items-center gap-1">
        {busy === "seed" ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />} Seed 4 demo drops
      </button>
      <button onClick={sim} disabled={!battleId || busy === "sim"} className="ab-btn soft-coral t-coral rounded-lg px-2.5 py-1.5 text-xs flex items-center gap-1">
        {busy === "sim" ? <Loader2 size={12} className="animate-spin" /> : <Vote size={12} />} Simulate votes
      </button>
      <Link href="/preview" target="_blank" className="ab-btn ab-panel2 rounded-lg px-2.5 py-1.5 text-xs flex items-center gap-1">
        <Eye size={12} /> Preview display states
      </Link>
      {msg && <span className="ab-faint text-xs">{msg}</span>}
    </div>
  );
}
