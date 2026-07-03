// app/r/[code]/display/page.tsx
"use client";
import { useEffect, useState } from "react";
import { useRoom } from "@/lib/useRoom";
import { getSessionId } from "@/lib/session";
import { Logo } from "@/components/Logo";
import { Confetti } from "@/components/Confetti";
import { StreamDisplay } from "@/components/StreamDisplay";
import { LoadingScreen } from "@/components/LoadingScreen";
import { FloatingFx } from "@/components/FloatingFx";
import { useRoomFx } from "@/lib/reactions";

export default function DisplayPage({ params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const { snapshot, loading, notFound, liveViewers } = useRoom(code, "viewer");
  const fx = useRoomFx(code);
  const [sessionId, setSessionId] = useState("");
  useEffect(() => { setSessionId(getSessionId()); }, []);

  if (loading)
    return <LoadingScreen label="Connecting to broadcast" />;
  if (notFound || !snapshot)
    return <div className="flex items-center justify-center min-h-screen"><div className="text-center"><Logo /><p className="ab-dim mt-4">Room {code} not found.</p></div></div>;

  const { room, battles } = snapshot;
  if (room.killed) {
    return <div className="flex items-center justify-center h-screen overflow-hidden"><div className="text-center px-6"><Logo /><p className="ab-h text-5xl font-black mt-6">Event ended</p><p className="ab-dim mt-3 text-xl">Thanks for joining AudioBattle.</p><p className="ab-faint mt-1">Follow the creator for the next battle.</p></div></div>;
  }
  const battle = room.current_battle_id ? battles.find((b) => b.id === room.current_battle_id) ?? null : null;
  const showConfetti = battle && battle.status === "winner_revealed" ? battle.id : room.status === "finished" ? "final" : null;

  return (
    <>
      <Confetti fire={showConfetti} />
      <FloatingFx reactions={fx.reactions} hype={fx.hype} />
      <StreamDisplay snapshot={snapshot} sessionId={sessionId} liveViewers={liveViewers} />
    </>
  );
}
