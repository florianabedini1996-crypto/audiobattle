// components/HostDashboard.tsx
"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Copy, Link2, Maximize2, LogOut, Flame, Mic2, AlertCircle, ChevronsRight,
  Hourglass, UserX, Eye, Layers, Swords, Radio,
} from "lucide-react";
import type { RoomSnapshot, SelectionMode } from "@/types/audiobattle";
import { Logo } from "./Logo";
import { Pill } from "./Pill";
import { StatCard } from "./StatCard";
import { SyncIndicator } from "./SyncIndicator";
import { CopyButton } from "./CopyButton";
import { Confetti } from "./Confetti";
import { QueuePanel } from "./QueuePanel";
import { HostControls } from "./HostControls";
import { LiveFeed } from "./LiveFeed";
import { BattleStage, ChampionScreen } from "./BattleStage";
import { SfxToggle } from "./SfxToggle";
import { DevTools } from "./DevTools";
import { RevenuePanel } from "./RevenuePanel";
import { MONETIZATION_ENABLED } from "@/lib/flags";
import { linkFor } from "@/lib/format";

function statusLabel(snapshot: RoomSnapshot): [string, "gold" | "coral" | "green" | "dim" | "danger"] {
  const { room, battles } = snapshot;
  if (room.killed) return ["Event ended", "danger"];
  if (room.status === "finished") return ["Finished", "gold"];
  if (room.paused) return ["Paused", "coral"];
  const b = room.current_battle_id ? battles.find((x) => x.id === room.current_battle_id) : null;
  if (b && b.status === "active") return ["Battle is live", "coral"];
  if (b && b.status === "winner_revealed") return ["Voting closed", "gold"];
  if (room.submissions_open) return ["Accepting drops", "green"];
  return ["Submissions closed", "dim"];
}

export interface HostHandlers {
  startBattle: () => void;
  startManual: (ids: string[]) => void;
  openVoting: () => void;
  nextBattle: () => void;
  resolve: () => void;
  pickWinner: (battleId: string, id: string) => void;
  disqualifyInBattle: (battleId: string, id: string) => void;
  disqualify: (id: string) => void;
  vote: (battleId: string, id: string) => void;
  pin: (id: string) => void;
  skip: () => void;
  pause: () => void;
  resume: () => void;
  toggleSubmissions: () => void;
  toggleBlind: () => void;
  setSelectionMode: (m: SelectionMode) => void;
  blockSession: (sessionId: string) => void;
  killRoom: () => void;
}

export function HostDashboard({
  snapshot, sessionId, connected, liveViewers, handlers, showDisplay, setShowDisplay,
}: {
  snapshot: RoomSnapshot;
  sessionId: string;
  connected: boolean;
  liveViewers: number;
  handlers: HostHandlers;
  showDisplay: boolean;
  setShowDisplay: (v: boolean) => void;
}) {
  const { room, submissions, battles } = snapshot;
  const [manualPick, setManualPick] = useState<string[]>([]);
  const battle = room.current_battle_id ? battles.find((b) => b.id === room.current_battle_id) ?? null : null;
  const activeBattle = battle && battle.status === "active";
  const listening = battle && battle.status === "listening";
  const revealed = battle && battle.status === "winner_revealed";
  const tiePending = battle && battle.status === "tie_pending";
  const code = room.code;
  const count = submissions.length;
  const curPool = submissions.filter((s) => s.status === "in_pool" && s.round_number === room.current_round);
  const nextPool = submissions.filter((s) => s.status === "in_pool" && s.round_number === room.current_round + 1);
  const eliminated = submissions.filter((s) => s.status === "eliminated" || s.status === "disqualified");
  const [label, tone] = statusLabel(snapshot);
  const canStartRandom = !battle && room.status !== "finished" && count >= room.min_submissions && (curPool.length >= 2 || nextPool.length >= 1);
  const needMore = !battle && room.status !== "finished" && count < room.min_submissions;
  const showConfetti = revealed ? battle!.id : room.status === "finished" ? "final" : null;

  const toggleManual = (id: string) =>
    setManualPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 2 ? [...p, id] : [p[1], id]));
  const startManual = () => { if (manualPick.length === 2) { handlers.startManual(manualPick); setManualPick([]); } };

  if (showDisplay) {
    // Stream Mode rendered inline; the dedicated /display route is the OBS source.
    return (
      <div className="motion-route-enter">
        <Confetti fire={showConfetti} />
        <button onClick={() => setShowDisplay(false)} className="fixed top-3 left-3 z-40 ab-panel rounded-full p-2.5 ab-btn"><LogOut size={16} /></button>
        {/* lazy import avoided; reuse Stream layout */}
        <StreamInline snapshot={snapshot} sessionId={sessionId} liveViewers={liveViewers} />
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-3 sm:px-4 py-5 pb-10 page-in">
      <Confetti fire={showConfetti} />
      {/* top bar */}
      <div className="ab-panel rounded-2xl p-3 sm:p-4 flex flex-wrap items-center gap-3 justify-between mb-4 anim-fadeup">
        <div className="flex items-center gap-3 min-w-0">
          <Logo size="text-lg" />
          <div className="hidden md:block h-6 w-px" style={{ background: "var(--border)" }} />
          <div className="min-w-0 hidden md:block"><div className="ab-h font-extrabold truncate">{room.title}</div></div>
          <Pill tone={tone}>{label}</Pill>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <SyncIndicator connected={connected} />
          <div className="ab-panel2 rounded-lg px-3 py-2 ab-mono text-base tracking-widest t-gold" style={{ letterSpacing: "0.18em" }}>{code}</div>
          <CopyButton value={code} label="Code" icon={Copy} />
          <CopyButton value={linkFor(code)} label="Link" icon={Link2} />
          <Link href={`/r/${code}/display`} target="_blank" className="ab-btn bg-coral text-black rounded-lg px-3 py-2 text-sm font-semibold flex items-center gap-1.5">
            <Maximize2 size={14} /> Stream Mode
          </Link>
          <SfxToggle compact />
          <Link href="/" className="ab-faint text-xs flex items-center gap-1 hover:text-white px-1"><LogOut size={14} /></Link>
        </div>
      </div>

      <div className="mb-4 space-y-3">
        <DevTools code={code} battleId={activeBattle ? battle!.id : null} />
        {MONETIZATION_ENABLED && <RevenuePanel code={code} />}
      </div>

      {/* status cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
        <StatCard label="Waiting" value={curPool.length} tone="cyan" icon={Hourglass} />
        <StatCard label={`Round ${room.current_round + 1}`} value={nextPool.length} tone="gold" icon={ChevronsRight} />
        <StatCard label="Eliminated" value={eliminated.length} tone="dim" icon={UserX} />
        <StatCard label="Live viewers" value={liveViewers} tone="green" icon={Eye} />
        <StatCard label="Round" value={room.status === "finished" ? "Final" : room.current_round} tone="coral" icon={Layers} />
        <StatCard label="Battle" value={room.battle_number || 0} tone="dim" icon={Swords} />
      </div>

      {/* 3-column control room */}
      <div className="grid lg:grid-cols-[320px_1fr_300px] gap-4">
        <QueuePanel
          snapshot={snapshot} manualPick={manualPick} onToggleManual={toggleManual}
          onPin={handlers.pin} onRemove={handlers.disqualify} onBlock={handlers.blockSession}
          style={{ animationDelay: ".05s" }}
        />

        {/* center */}
        <div className="space-y-4 anim-fadeup" style={{ animationDelay: ".12s" }}>
          {room.status === "finished" ? (
            <div className="ab-panel rounded-2xl b-gold glow-gold" style={{ borderWidth: 1 }}><ChampionScreen snapshot={snapshot} /></div>
          ) : battle ? (
            <div className="ab-panel rounded-2xl p-4 sm:p-5">
              <BattleStage
                snapshot={snapshot} battle={battle} sessionId={sessionId}
                onVote={(id) => handlers.vote(battle.id, id)} big
                hostActions={!!(activeBattle || tiePending)}
                onPickWinner={(id) => handlers.pickWinner(battle.id, id)}
                onDisqualify={(id) => handlers.disqualifyInBattle(battle.id, id)}
              />
              {listening && <div className="text-sm t-cyan flex items-center gap-2 mt-4"><Radio size={15} className="anim-pulse" /> Listening phase — press <span className="t-coral font-semibold">Open voting</span> in the controls when the crowd has heard both.</div>}
              {tiePending && <div className="text-sm t-coral flex items-center gap-2 mt-4"><AlertCircle size={15} /> Pick a winner above to resolve the tie.</div>}
            </div>
          ) : (
            <div className="ab-panel rounded-2xl p-6 min-h-[300px] flex flex-col items-center justify-center text-center">
              {count === 0 ? (
                <><Mic2 size={26} className="ab-faint mb-3" /><div className="ab-h font-extrabold text-xl">Waiting for sounds</div><p className="ab-dim text-sm mt-1">Share code <span className="ab-mono t-gold">{code}</span> or the link. Drops appear here live.</p></>
              ) : needMore ? (
                <><div className="ab-h font-extrabold text-xl">Collecting drops</div><p className="ab-dim text-sm mt-1">{count} of {room.min_submissions} minimum. Start once you hit the minimum.</p></>
              ) : room.selection_mode === "manual" ? (
                <div className="w-full text-left">
                  <div className="ab-h font-extrabold text-xl mb-1 text-center">Pick the Main Battle</div>
                  <p className="ab-dim text-sm mb-3 text-center">Select two drops from the Sound Pool (left), or pick below.</p>
                  <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto mb-3">
                    {curPool.map((s) => (
                      <button key={s.id} onClick={() => toggleManual(s.id)} className={`ab-btn text-left rounded-xl p-2.5 ${manualPick.includes(s.id) ? "soft-cyan b-cyan" : "ab-panel2"}`} style={{ borderWidth: 1 }}>
                        <div className="text-sm font-semibold truncate">{s.title}</div>
                        <div className="ab-faint text-xs truncate">{s.submitter_name}</div>
                      </button>
                    ))}
                  </div>
                  <button disabled={manualPick.length !== 2} onClick={startManual} className="ab-btn w-full bg-coral text-black font-semibold rounded-xl py-3 flex items-center justify-center gap-2"><Flame size={16} /> Start battle ({manualPick.length}/2)</button>
                </div>
              ) : (
                <><div className="ab-h font-extrabold text-xl">Ready to battle</div><p className="ab-dim text-sm mt-1 mb-4">Minimum reached. Start the next 1-vs-1 whenever you're ready.</p>
                  <button disabled={!canStartRandom} onClick={handlers.startBattle} className="ab-btn bg-coral text-black font-semibold rounded-xl py-3 px-6 inline-flex items-center gap-2"><Flame size={16} /> {room.battle_number ? "Next battle" : "Start battle"}</button></>
              )}
            </div>
          )}
        </div>

        <HostControls
          room={room} battle={battle}
          onResolve={handlers.resolve} onOpenVoting={handlers.openVoting} onNext={handlers.nextBattle}
          onPause={handlers.pause} onResume={handlers.resume} onSkip={handlers.skip}
          onToggleSubmissions={handlers.toggleSubmissions}
          onSetSelection={handlers.setSelectionMode} onToggleBlind={handlers.toggleBlind}
          onKill={handlers.killRoom}
          style={{ animationDelay: ".19s" }}
        />
      </div>

      <div className="mt-4 anim-fadeup" style={{ animationDelay: ".26s" }}><LiveFeed feed={snapshot.feed} /></div>
    </div>
  );
}

// Inline Stream Mode preview (the canonical OBS source is /r/[code]/display)
function StreamInline({ snapshot, sessionId, liveViewers }: { snapshot: RoomSnapshot; sessionId: string; liveViewers: number }) {
  const { room, submissions, battles } = snapshot;
  const battle = room.current_battle_id ? battles.find((b) => b.id === room.current_battle_id) ?? null : null;
  const poolCount = submissions.filter((s) => s.status === "in_pool" && s.round_number === room.current_round).length;
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 sm:px-12 py-10">
      <div className="w-full max-w-6xl">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
          <Logo size="text-lg" />
          <div className="flex items-center gap-2">
            <Pill tone="coral"><span className="w-1.5 h-1.5 rounded-full bg-coral anim-pulse inline-block" /> LIVE</Pill>
            <Pill tone="green">{liveViewers} watching</Pill>
            <Pill tone="gold">Round {room.status === "finished" ? "final" : room.current_round}</Pill>
          </div>
        </div>
        <div className="ab-h font-extrabold text-2xl sm:text-4xl mb-6 text-center">{room.title}</div>
        {room.status === "finished" ? (
          <ChampionScreen snapshot={snapshot} big />
        ) : battle ? (
          <BattleStage snapshot={snapshot} battle={battle} sessionId={sessionId} onVote={null} big />
        ) : (
          <div className="text-center py-20"><div className="ab-h text-4xl font-extrabold">Next battle coming up</div><div className="ab-mono text-sm ab-faint mt-3">{submissions.length} drops · {poolCount} in the pool</div></div>
        )}
      </div>
    </div>
  );
}
