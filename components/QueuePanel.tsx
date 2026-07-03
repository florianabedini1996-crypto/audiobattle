// components/QueuePanel.tsx
"use client";
import { useState, type CSSProperties } from "react";
import { Mic2, Search, Pin, X, Ban } from "lucide-react";
import type { RoomSnapshot, Submission } from "@/types/audiobattle";
import { Pill } from "./Pill";
import { Artwork } from "./Artwork";
import { Waveform } from "./Waveform";
import { TierBadge } from "./TierBadge";
import { AudioPlayer } from "./AudioPlayer";
import { relTime } from "@/lib/format";

type PoolTab = "all" | "priority" | "pinned" | "waiting" | "live" | "out";

export function QueuePanel({
  snapshot, manualPick, onToggleManual, onPin, onRemove, onBlock, style,
}: {
  snapshot: RoomSnapshot;
  manualPick: string[];
  onToggleManual: (id: string) => void;
  onPin: (id: string) => void;
  onRemove: (id: string) => void;
  onBlock: (sessionId: string) => void;
  style?: CSSProperties;
}) {
  const { room, submissions } = snapshot;
  const [query, setQuery] = useState("");
  const [poolTab, setPoolTab] = useState<PoolTab>("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");

  const matchesTab = (s: Submission): boolean => {
    switch (poolTab) {
      case "priority": return s.tier === "priority" || s.tier === "featured";
      case "pinned": return s.pinned;
      case "waiting": return s.status === "in_pool";
      case "live": return s.status === "active";
      case "out": return s.status === "eliminated" || s.status === "disqualified" || s.status === "winner";
      default: return true;
    }
  };
  let subs = submissions.filter(
    (s) =>
      (!query || s.title.toLowerCase().includes(query.toLowerCase()) || s.submitter_name.toLowerCase().includes(query.toLowerCase())) &&
      matchesTab(s)
  );
  subs = [...subs].sort((a, b) =>
    sortBy === "oldest"
      ? Date.parse(a.created_at) - Date.parse(b.created_at)
      : Date.parse(b.created_at) - Date.parse(a.created_at)
  );

  const count = (tab: PoolTab) => submissions.filter((s) => {
    switch (tab) {
      case "priority": return s.tier === "priority" || s.tier === "featured";
      case "pinned": return s.pinned;
      case "waiting": return s.status === "in_pool";
      case "live": return s.status === "active";
      case "out": return s.status === "eliminated" || s.status === "disqualified" || s.status === "winner";
      default: return true;
    }
  }).length;

  const tone = (s: Submission) =>
    s.status === "winner" ? "gold" : s.status === "active" ? "coral" : s.status === "in_pool" ? "cyan" : "dim";

  const TABS: [PoolTab, string][] = [
    ["all", "All"], ["priority", "Priority"], ["pinned", "Pinned"], ["waiting", "Waiting"], ["live", "Live"], ["out", "Out"],
  ];

  return (
    <div className="ab-panel rounded-2xl p-4 flex flex-col anim-fadeup" style={{ maxHeight: "78vh", ...style }}>
      <div className="flex items-center justify-between mb-3">
        <div className="ab-h font-extrabold flex items-center gap-1.5"><Mic2 size={16} className="t-cyan" /> Sound Pool</div>
        <Pill tone="dim">{submissions.length}</Pill>
      </div>
      <div className="flex gap-1.5 mb-2 overflow-x-auto pb-1 -mx-1 px-1">
        {TABS.map(([t, label]) => (
          <button key={t} onClick={() => setPoolTab(t)} className={`ab-btn shrink-0 rounded-full px-2.5 py-1 text-xs flex items-center gap-1 ${poolTab === t ? "soft-cyan t-cyan" : "ab-panel2 ab-dim"}`}>
            {label}<span className="ab-faint">{count(t)}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 ab-faint" />
          <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" className="w-full rounded-lg pl-9 pr-3 py-2 text-sm" />
        </div>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value as "newest" | "oldest")} className="rounded-lg px-2 py-1.5 text-xs">
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
        </select>
      </div>
      <div className="space-y-2 overflow-y-auto pr-1 flex-1">
        {subs.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-10 gap-2">
            <div className="w-12 h-12 rounded-2xl soft-cyan flex items-center justify-center"><Mic2 size={22} className="t-cyan anim-pulse" /></div>
            <div className="text-sm ab-dim">No drops{query || poolTab !== "all" ? " match this view" : " yet"}.</div>
            {!query && poolTab === "all" && <div className="ab-faint text-xs">They&apos;ll appear here live as guests submit.</div>}
          </div>
        ) : (
          subs.map((s) => {
            const fresh = Date.now() - Date.parse(s.created_at) < 6000;
            const barColor = s.status === "active" ? "t-coral" : s.status === "winner" ? "t-gold" : "t-cyan";
            return (
              <div key={s.id} className={`relative ab-panel2 card-hover rounded-xl p-3 ${fresh ? "new-glow motion-panel-enter" : ""} ${s.tier === "featured" ? "featured-glow" : ""}`}>
                {fresh && <span className="new-drop-badge absolute -top-1.5 -right-1.5 z-10 bg-cyan text-black ab-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full">New drop</span>}
                <div className="flex items-center gap-3">
                  <Artwork seed={s.title} size={46} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5"><div className="text-sm font-semibold truncate">{s.title}</div><TierBadge tier={s.tier} /></div>
                    <div className="ab-faint text-xs truncate">{s.submitter_name} · {s.source_type}</div>
                    <div className="mt-1.5 h-3.5"><Waveform seed={s.id} bars={30} playing={s.status === "active"} className={barColor} height={14} /></div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Pill tone={tone(s)}>{s.status.replace("_", " ")}</Pill>
                    <span className="ab-faint ab-mono text-[10px]">{relTime(s.created_at)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 mt-2.5">
                  {s.status === "in_pool" && (
                    <button onClick={() => onPin(s.id)} className={`ab-btn rounded-md px-2 py-1 text-xs flex items-center gap-1 ${s.pinned ? "soft-gold t-gold" : "ab-panel3 ab-dim"}`}>
                      <Pin size={11} /> {s.pinned ? "Pinned" : "Pin"}
                    </button>
                  )}
                  {s.status === "in_pool" && room.selection_mode === "manual" && (
                    <button onClick={() => onToggleManual(s.id)} className={`ab-btn rounded-md px-2 py-1 text-xs ${manualPick.includes(s.id) ? "soft-cyan t-cyan" : "ab-panel3 ab-dim"}`}>Select</button>
                  )}
                  {s.status !== "winner" && s.status !== "eliminated" && s.status !== "disqualified" && (
                    <button onClick={() => onRemove(s.id)} className="ab-btn rounded-md px-2 py-1 text-xs ab-panel3 ab-dim hover:t-danger ml-auto flex items-center gap-1">
                      <X size={11} /> Remove
                    </button>
                  )}
                  <button onClick={() => { if (confirm(`Block ${s.submitter_name}? They won't be able to submit or vote again in this event.`)) onBlock(s.guest_session_id); }} className="ab-btn rounded-md px-2 py-1 text-xs ab-panel3 ab-dim hover:t-danger flex items-center gap-1" title="Block this participant">
                    <Ban size={11} /> Block
                  </button>
                </div>
                <details className="mt-1.5">
                  <summary className="ab-mono text-xs ab-faint cursor-pointer">preview</summary>
                  <div className="mt-2"><AudioPlayer url={s.audio_url} compact /></div>
                </details>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
