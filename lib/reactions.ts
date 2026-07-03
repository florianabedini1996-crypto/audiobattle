// lib/reactions.ts
// Ephemeral live reactions + Hype Bomb effects over Supabase Realtime BROADCAST
// (no database writes, no persistence). Guests send; display + guests render.
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export type HypeKind = "confetti" | "fire" | "lightning" | "snow";
export interface FloatReaction { id: string; emoji: string; left: number; }
export interface ActiveHype { id: string; kind: HypeKind; }

const rid = () => Math.random().toString(36).slice(2);

export function useRoomFx(code: string) {
  const [reactions, setReactions] = useState<FloatReaction[]>([]);
  const [hype, setHype] = useState<ActiveHype | null>(null);
  const chanRef = useRef<ReturnType<ReturnType<typeof getSupabaseBrowserClient>["channel"]> | null>(null);

  useEffect(() => {
    const sb = getSupabaseBrowserClient();
    const channel = sb.channel(`fx:${code}`, { config: { broadcast: { self: true } } });
    channel
      .on("broadcast", { event: "reaction" }, ({ payload }) => {
        const r: FloatReaction = { id: rid(), emoji: String(payload.emoji || "🔥"), left: 8 + Math.random() * 84 };
        setReactions((prev) => [...prev.slice(-40), r]);
        setTimeout(() => setReactions((prev) => prev.filter((x) => x.id !== r.id)), 2700);
      })
      .on("broadcast", { event: "hype" }, ({ payload }) => {
        const h: ActiveHype = { id: rid(), kind: (payload.kind || "confetti") as HypeKind };
        setHype(h);
        setTimeout(() => setHype((cur) => (cur && cur.id === h.id ? null : cur)), 4500);
      })
      .subscribe();
    chanRef.current = channel;
    return () => { sb.removeChannel(channel); chanRef.current = null; };
  }, [code]);

  const sendReaction = useCallback((emoji: string) => {
    chanRef.current?.send({ type: "broadcast", event: "reaction", payload: { emoji } });
  }, []);
  const sendHype = useCallback((kind: HypeKind) => {
    chanRef.current?.send({ type: "broadcast", event: "hype", payload: { kind } });
  }, []);

  return { reactions, hype, sendReaction, sendHype };
}
