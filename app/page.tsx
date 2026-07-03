// app/page.tsx
"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Flame, Users, ChevronRight, Upload, Check, Crown } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Pill } from "@/components/Pill";
import { parseCode } from "@/lib/format";

const GUEST_STEPS: [string, typeof Users][] = [
  ["Join", Users], ["Drop", Upload], ["Battle", Flame], ["Vote", Check], ["Win", Crown],
];

// static-ish bar heights so SSR and client match (no hydration mismatch)
const BAR_DELAYS = Array.from({ length: 28 }, (_, i) => ((i * 137) % 100) / 100);

export default function LandingPage() {
  const router = useRouter();
  const [val, setVal] = useState("");
  const code = parseCode(val);

  return (
    <div className="relative px-4 overflow-hidden motion-route-enter">
      {/* animated equalizer background + hero glow */}
      <div className="ab-eqbg" aria-hidden>
        {BAR_DELAYS.map((d, i) => (
          <i key={i} style={{ animationDelay: `${d * 2.6}s`, animationDuration: `${2.2 + (i % 5) * 0.25}s` }} />
        ))}
      </div>

      <div className="relative z-10 max-w-5xl mx-auto pt-12 pb-8 sm:pt-20 sm:pb-12 text-center">
        <div className="hero-glow" aria-hidden />
        <div className="relative">
          <div className="flex justify-center mb-7 anim-fadeup"><Logo size="text-2xl" /></div>
          <h1 className="ab-h font-black leading-tight text-4xl sm:text-7xl mb-5 anim-fadeup" style={{ animationDelay: ".06s" }}>
            DROP YOUR <span className="t-coral">SOUND.</span><br />LET THE <span className="t-cyan">CROWD</span> DECIDE.
          </h1>
          <p className="ab-dim text-base sm:text-lg max-w-2xl mx-auto anim-fadeup" style={{ animationDelay: ".13s" }}>
            Spin up a Battle Event, collect Drops from your audience, and run live 1-vs-1 battles on stream.
          </p>
        </div>
      </div>

      {/* Host / Guest cards — separate, individually hover-liftable */}
      <div className="relative z-10 max-w-3xl mx-auto grid sm:grid-cols-2 gap-4 anim-fadeup" style={{ animationDelay: ".2s" }}>
        <div className="ab-panel hover-lift lift-coral rounded-2xl p-6 sm:p-8 soft-coral flex flex-col gap-4">
          <Pill tone="coral"><Flame size={12} /> Host</Pill>
          <div className="ab-h text-2xl font-extrabold">Create a Battle Event</div>
          <p className="ab-dim text-sm flex-1">Set the rules, share the link, run the battles from your control room.</p>
          <Link href="/create" className="ab-btn press bg-coral text-black font-semibold rounded-xl py-3 flex items-center justify-center gap-2">
            Create event <ChevronRight size={16} />
          </Link>
        </div>

        <div className="ab-panel hover-lift lift-cyan rounded-2xl p-6 sm:p-8 soft-cyan flex flex-col gap-4">
          <Pill tone="cyan"><Users size={12} /> Guest</Pill>
          <div className="ab-h text-2xl font-extrabold">Join an event</div>
          <p className="ab-dim text-sm">Enter a room code or paste a battle link to drop your sound and vote.</p>
          <input
            type="text" value={val} placeholder="CODE or paste link"
            onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && code.length === 6) router.push(`/r/${code}`); }}
            className="w-full rounded-lg px-3 py-2.5 text-sm ab-mono text-center" style={{ letterSpacing: "0.18em" }}
          />
          <button disabled={code.length < 6} onClick={() => router.push(`/r/${code}`)} className="ab-btn press bg-cyan text-black font-semibold rounded-xl py-3 flex items-center justify-center gap-2">
            Join event <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="relative z-10 max-w-3xl mx-auto mt-8 mb-14 anim-fadeup" style={{ animationDelay: ".28s" }}>
        <div className="ab-mono text-xs ab-faint text-center mb-3 uppercase tracking-widest">How it works for guests</div>
        <div className="flex items-center justify-between gap-1 sm:gap-2">
          {GUEST_STEPS.map(([label, Icon], i) => (
            <React.Fragment key={label}>
              <div className="ab-panel hover-lift rounded-xl px-2 py-3 sm:px-4 flex-1 flex flex-col items-center gap-1.5">
                <Icon size={18} className={i === 4 ? "t-gold" : "t-cyan"} />
                <span className="text-xs sm:text-sm font-medium">{label}</span>
              </div>
              {i < 4 && <ChevronRight size={14} className="ab-faint shrink-0" />}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="relative z-10 text-center ab-faint text-xs ab-mono pb-3">
        Live audio battles · real-time sync · OBS-ready Stream Mode
      </div>
      <div className="relative z-10 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs ab-faint pb-8">
        <Link href="/impressum" className="hover:text-white">Impressum</Link>
        <Link href="/datenschutz" className="hover:text-white">Datenschutz</Link>
        <Link href="/terms" className="hover:text-white">Terms</Link>
        <Link href="/copyright" className="hover:text-white">Copyright</Link>
        <Link href="/takedown" className="hover:text-white">Takedown</Link>
      </div>
    </div>
  );
}
