// app/r/[code]/page.tsx
"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { LogOut, Radio, Flag } from "lucide-react";
import { useRoom } from "@/lib/useRoom";
import { getSessionId, getDisplayName } from "@/lib/session";
import { castVote, heartbeat, reportSubmission } from "@/lib/actions";
import { Logo } from "@/components/Logo";
import { Pill } from "@/components/Pill";
import { SyncIndicator } from "@/components/SyncIndicator";
import { Confetti } from "@/components/Confetti";
import { JoinNameForm } from "@/components/JoinNameForm";
import { GuestSubmissionForm } from "@/components/GuestSubmissionForm";
import { ChampionScreen } from "@/components/BattleStage";
import { CinematicBattle } from "@/components/CinematicBattle";
import { LoadingScreen } from "@/components/LoadingScreen";
import { FloatingFx } from "@/components/FloatingFx";
import { InteractBar } from "@/components/InteractBar";
import { Predictions } from "@/components/Predictions";
import { CoinsChip } from "@/components/CoinsChip";
import { useRoomFx } from "@/lib/reactions";
import { Toast, type ToastData } from "@/components/Toast";

export default function GuestPage({ params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const { snapshot, loading, notFound, connected, refetch } = useRoom(code, "guest");
  const fx = useRoomFx(code);
  const [sessionId, setSessionId] = useState("");
  const [name, setName] = useState("");
  const [joined, setJoined] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const beatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setSessionId(getSessionId());
    const saved = getDisplayName();
    if (saved) setName(saved);
  }, []);

  // presence heartbeat fallback (Realtime Presence is primary)
  useEffect(() => {
    if (!joined || !sessionId) return;
    const beat = () => heartbeat(code, sessionId, "guest", name);
    beat();
    beatRef.current = setInterval(beat, 8000);
    return () => { if (beatRef.current) clearInterval(beatRef.current); };
  }, [joined, sessionId, code, name]);

  if (loading) return <LoadingScreen label="Joining the event" />;
  if (notFound || !snapshot) return <Center><div className="text-center"><Logo /><p className="ab-dim mt-4">Room <span className="ab-mono t-gold">{code}</span> not found.</p><Link href="/" className="t-cyan text-sm underline mt-2 inline-block">Back home</Link></div></Center>;

  const { room, submissions, battles } = snapshot;
  const mine = submissions.find((s) => s.guest_session_id === sessionId) ?? null;
  const alreadyJoined = joined || submissions.some((s) => s.guest_session_id === sessionId);

  if (room.killed) {
    return <Center><div className="text-center max-w-sm"><Logo /><div className="ab-h text-2xl font-extrabold mt-5">This event has ended.</div><p className="ab-dim mt-2 text-sm">Submissions and voting are closed. Thanks for coming out.</p><Link href="/" className="t-cyan text-sm underline mt-4 inline-block">Back home</Link></div></Center>;
  }

  if (!alreadyJoined) {
    return <JoinNameForm room={room} onJoined={(n) => { setName(n); setJoined(true); refetch(); }} />;
  }

  const battle = room.current_battle_id ? battles.find((b) => b.id === room.current_battle_id) ?? null : null;
  const showConfetti = battle && battle.status === "winner_revealed" ? battle.id : room.status === "finished" ? "final" : null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 pb-16 page-in">
      <Confetti fire={showConfetti} />
      <FloatingFx reactions={fx.reactions} hype={fx.hype} />
      <div className="flex items-center justify-between mb-5">
        <Logo />
        <div className="flex items-center gap-3">
          <CoinsChip />
          <SyncIndicator connected={connected} />
          <Link href="/" className="ab-faint text-xs flex items-center gap-1 hover:text-white"><LogOut size={14} /> Leave</Link>
        </div>
      </div>

      <div className="ab-panel rounded-2xl p-5 mb-5 relative overflow-hidden">
        <div className="stage-glow" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            {battle && battle.status === "active" ? (
              <Pill tone="coral"><span className="w-1.5 h-1.5 rounded-full bg-coral anim-pulse inline-block" /> LIVE NOW</Pill>
            ) : room.status === "finished" ? (
              <Pill tone="gold">Event finished</Pill>
            ) : (
              <Pill tone="green"><span className="w-1.5 h-1.5 rounded-full bg-green-400 anim-pulse inline-block" style={{ background: "var(--green)" }} /> Accepting submissions</Pill>
            )}
            {room.theme && <Pill tone="cyan">{room.theme}</Pill>}
          </div>
          {/* 1. Where am I? */}
          <div className="ab-h font-black text-2xl sm:text-3xl leading-tight">🔥 {room.title}</div>
          {/* 2. What happens here? 3. Why join? */}
          <p className="ab-dim text-sm mt-1.5">Drop your best song. Fight for the crown. Your beat could be played <span className="t-cyan font-semibold">LIVE on stream</span>.</p>
          <div className="flex items-center gap-x-4 gap-y-1 mt-3 flex-wrap text-[13px]">
            <span className="ab-faint">Hosted by <span className="ab-dim font-medium">the creator</span></span>
            <span className="t-gold font-semibold">{submissions.length}{room.max_submissions ? ` / ${room.max_submissions}` : ""} entries</span>
            <span className="ab-faint">Round {room.status === "finished" ? "final" : room.current_round}</span>
          </div>
        </div>
      </div>

      {room.status === "finished" ? (
        <div className="ab-panel rounded-2xl b-gold glow-gold" style={{ borderWidth: 1 }}><ChampionScreen snapshot={snapshot} /></div>
      ) : battle ? (
        <div className="space-y-4">
          <div className="ab-panel rounded-xl px-4 py-3 text-center anim-fadeup">
            <div className="ab-h font-bold text-base">
              {battle.status === "listening"
                ? "🎧 Listen first"
                : battle.status === "active"
                ? "Who wins this battle?"
                : battle.status === "winner_revealed"
                ? "🏆 Winner revealed"
                : "Battle in progress"}
            </div>
            <div className="ab-dim text-xs mt-0.5">
              {battle.status === "listening"
                ? "Voting opens after both tracks play."
                : battle.status === "active"
                ? "Tap your winner below — one vote."
                : battle.status === "winner_revealed"
                ? "Next battle coming up soon."
                : ""}
            </div>
          </div>
          <div className="ab-panel rounded-2xl p-4">
            <CinematicBattle
              snapshot={snapshot} battle={battle} sessionId={sessionId}
              onVote={async (id) => {
                const res = await castVote(code, sessionId, battle.id, id);
                if (!res.ok) setToast({ msg: res.error, type: "error" });
                refetch();
              }}
            />
            <p className="ab-faint text-xs text-center mt-3 ab-mono">
              {battle.status === "listening"
                ? "Listen first. Voting opens soon."
                : battle.status === "winner_revealed"
                ? "Voting closed."
                : snapshot.votes.some((v) => v.battle_id === battle.id && v.voter_session_id === sessionId)
                ? "Your vote is locked in."
                : "You have one vote in this battle."}
            </p>
          </div>
          <Predictions snapshot={snapshot} battle={battle} />
          <InteractBar code={code} onReaction={fx.sendReaction} onHype={fx.sendHype} />
          <div className="text-center">
            <button
              onClick={async () => {
                const reason = window.prompt("Report this battle (e.g. copyright, offensive, spam). Optional details:");
                if (reason === null) return;
                const res = await reportSubmission(code, sessionId, battle.left_submission_id, reason || "reported");
                setToast({ msg: res.ok ? "Thanks — the host has been notified." : res.error, type: res.ok ? "success" : "error" });
              }}
              className="ab-faint text-[11px] hover:t-danger inline-flex items-center gap-1"
            >
              <Flag size={11} /> Report this battle
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="ab-panel rounded-xl p-4 text-center anim-fadeup">
            <Radio size={18} className="t-cyan mx-auto mb-2 anim-pulse" />
            <div className="text-sm ab-dim">Main Battle coming up — get your Drop in.</div>
          </div>
          <GuestSubmissionForm snapshot={snapshot} mySubmission={mine} onResult={(msg, type) => { setToast({ msg, type }); refetch(); }} />
        </div>
      )}

      <Toast toast={toast} onDone={() => setToast(null)} />
    </div>
  );
}

function Center({ children }: { children: ReactNode }) {
  return <div className="flex items-center justify-center min-h-screen px-4">{children}</div>;
}
