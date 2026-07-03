// app/r/[code]/host/page.tsx
"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRoom } from "@/lib/useRoom";
import { getSessionId } from "@/lib/session";
import { castVote, hostAction, heartbeat } from "@/lib/actions";
import { Logo } from "@/components/Logo";
import { HostDashboard, type HostHandlers } from "@/components/HostDashboard";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Toast, type ToastData } from "@/components/Toast";
import type { HostActionType, SelectionMode } from "@/types/audiobattle";

export default function HostPage({ params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const { snapshot, loading, notFound, connected, liveViewers, refetch } = useRoom(code, "host");
  const [sessionId, setSessionId] = useState("");
  const [showDisplay, setShowDisplay] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);
  const resolving = useRef(false);

  useEffect(() => { setSessionId(getSessionId()); }, []);

  // host presence
  useEffect(() => {
    if (!sessionId) return;
    const beat = () => heartbeat(code, sessionId, "host", "Host");
    beat();
    const id = setInterval(beat, 8000);
    return () => clearInterval(id);
  }, [sessionId, code]);

  const run = useCallback(
    async (action: HostActionType, payload?: Parameters<typeof hostAction>[3]) => {
      const res = await hostAction(code, sessionId, action, payload);
      if (!res.ok) setToast({ msg: res.error, type: "error" });
      refetch();
    },
    [code, sessionId, refetch]
  );

  const isHost = snapshot ? snapshot.room.host_session_id === sessionId : false;
  const battle = snapshot?.room.current_battle_id
    ? snapshot.battles.find((b) => b.id === snapshot.room.current_battle_id) ?? null
    : null;

  // host-side timer: auto-resolve when voting_ends_at passes (host is the clock)
  useEffect(() => {
    if (!isHost || !battle || battle.status !== "active" || !snapshot || snapshot.room.paused) return;
    const ends = battle.voting_ends_at ? Date.parse(battle.voting_ends_at) : 0;
    const msLeft = ends - Date.now();
    const fire = async () => {
      if (resolving.current) return;
      resolving.current = true;
      await run("resolve", { battleId: battle.id });
      resolving.current = false;
    };
    if (msLeft <= 150) { fire(); return; }
    const t = setTimeout(fire, msLeft + 150);
    return () => clearTimeout(t);
  }, [isHost, battle, snapshot, run]);

  const handlers: HostHandlers = useMemo(
    () => ({
      startBattle: () => run("start_battle"),
      startManual: (ids) => run("start_manual", { manualIds: ids }),
      openVoting: () => run("open_voting"),
      nextBattle: () => run("next_battle"),
      resolve: () => run("resolve", { battleId: battle?.id }),
      pickWinner: (battleId, id) => run("pick_winner", { battleId, winnerId: id }),
      disqualifyInBattle: (battleId, id) => run("disqualify_in_battle", { battleId, subId: id }),
      disqualify: (id) => run("disqualify", { subId: id }),
      vote: async (battleId, id) => {
        const res = await castVote(code, sessionId, battleId, id);
        if (!res.ok) setToast({ msg: res.error, type: "error" });
        refetch();
      },
      pin: (id) => run("pin", { subId: id }),
      skip: () => run("skip"),
      pause: () => run("pause"),
      resume: () => run("resume"),
      toggleSubmissions: () => run("toggle_submissions"),
      toggleBlind: () => run("toggle_blind"),
      setSelectionMode: (m: SelectionMode) => run("set_selection_mode", { selectionMode: m }),
      blockSession: (blockSessionId: string) => run("block_session", { blockSessionId }),
      killRoom: () => run("kill_room"),
    }),
    [run, battle, code, sessionId, refetch]
  );

  if (loading) return <LoadingScreen label="Opening control room" />;
  if (notFound || !snapshot)
    return <Center><div className="text-center"><Logo /><p className="ab-dim mt-4">Room <span className="ab-mono t-gold">{code}</span> not found.</p><Link href="/" className="t-cyan text-sm underline mt-2 inline-block">Back home</Link></div></Center>;

  if (sessionId && !isHost) {
    return (
      <Center>
        <div className="text-center max-w-sm">
          <Logo />
          <p className="ab-dim mt-4">This control room belongs to another host. Only the device that created the event can run it.</p>
          <Link href={`/r/${code}`} className="ab-btn inline-block mt-4 bg-cyan text-black font-semibold rounded-xl py-2.5 px-5">Join as a guest</Link>
        </div>
      </Center>
    );
  }

  return (
    <>
      <HostDashboard
        snapshot={snapshot} sessionId={sessionId} connected={connected} liveViewers={liveViewers}
        handlers={handlers} showDisplay={showDisplay} setShowDisplay={setShowDisplay}
      />
      <Toast toast={toast} onDone={() => setToast(null)} />
    </>
  );
}

function Center({ children }: { children: ReactNode }) {
  return <div className="flex items-center justify-center min-h-screen px-4">{children}</div>;
}
