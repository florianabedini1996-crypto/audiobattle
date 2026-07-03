// lib/useRoom.ts
// Realtime room state for the client. Subscribes to postgres_changes on the
// room's tables and refetches on any change. If the channel fails to subscribe
// (or drops), it transparently falls back to 2-second polling and flips
// `connected` to false so the UI can show "Reconnecting". Live-viewer count
// uses Realtime Presence (no DB write spam).
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSessionId } from "@/lib/session";
import type {
  Battle,
  FeedEvent,
  Room,
  RoomSnapshot,
  Submission,
  Vote,
} from "@/types/audiobattle";

interface UseRoomResult {
  snapshot: RoomSnapshot | null;
  loading: boolean;
  notFound: boolean;
  connected: boolean;
  liveViewers: number;
  refetch: () => void;
}

export function useRoom(code: string, role: "host" | "guest" | "viewer" = "viewer"): UseRoomResult {
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [connected, setConnected] = useState(false);
  const [liveViewers, setLiveViewers] = useState(0);
  const roomIdRef = useRef<string | null>(null);
  const fetchingRef = useRef(false);

  const fetchAll = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    const sb = getSupabaseBrowserClient();
    try {
      const { data: room } = await sb.from("rooms").select("*").eq("code", code).maybeSingle();
      if (!room) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      roomIdRef.current = room.id;
      const [{ data: submissions }, { data: battles }, { data: votes }, { data: feed }] =
        await Promise.all([
          sb.from("submissions").select("*").eq("room_id", room.id),
          sb.from("battles").select("*").eq("room_id", room.id),
          sb.from("votes").select("*").eq("room_id", room.id),
          sb.from("feed_events").select("*").eq("room_id", room.id).order("created_at", { ascending: false }).limit(50),
        ]);
      setSnapshot({
        room: room as Room,
        submissions: (submissions ?? []) as Submission[],
        battles: (battles ?? []) as Battle[],
        votes: (votes ?? []) as Vote[],
        feed: (feed ?? []) as FeedEvent[],
      });
      setLoading(false);
    } finally {
      fetchingRef.current = false;
    }
  }, [code]);

  // initial load
  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // realtime + polling fallback + presence
  useEffect(() => {
    const sb = getSupabaseBrowserClient();
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let debounce: ReturnType<typeof setTimeout> | null = null;
    let guard: ReturnType<typeof setTimeout> | null = null;
    let channel: ReturnType<typeof sb.channel> | null = null;
    let cancelled = false;

    const startPolling = () => {
      if (pollTimer) return;
      pollTimer = setInterval(fetchAll, 2000);
    };
    const stopPolling = () => {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = null;
    };
    const onChange = () => {
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(fetchAll, 150);
    };

    // We can't filter the channel by room_id until we know it, so wait for the
    // first fetch to resolve the id, then subscribe.
    const wait = setInterval(() => {
      if (!roomIdRef.current || cancelled) return;
      clearInterval(wait);
      const roomId = roomIdRef.current;
      channel = sb.channel(`room:${roomId}`, {
        config: { presence: { key: getSessionId() } },
      });

      for (const table of ["rooms", "submissions", "battles", "votes", "feed_events"]) {
        channel.on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table,
            filter: table === "rooms" ? `id=eq.${roomId}` : `room_id=eq.${roomId}`,
          },
          onChange
        );
      }

      channel.on("presence", { event: "sync" }, () => {
        const st = channel!.presenceState();
        setLiveViewers(Object.keys(st).length);
      });

      channel.subscribe((status) => {
        if (cancelled) return;
        if (status === "SUBSCRIBED") {
          setConnected(true);
          stopPolling();
          channel!.track({ role, at: Date.now() });
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setConnected(false);
          startPolling();
        }
      });

      // safety: if not subscribed within 4s, poll anyway
      guard = setTimeout(() => {
        if (!cancelled) startPolling();
      }, 4000);
    }, 100);

    return () => {
      cancelled = true;
      clearInterval(wait);
      if (debounce) clearTimeout(debounce);
      if (guard) clearTimeout(guard);
      stopPolling();
      if (channel) sb.removeChannel(channel);
    };
  }, [fetchAll, role]);

  return { snapshot, loading, notFound, connected, liveViewers, refetch: fetchAll };
}
