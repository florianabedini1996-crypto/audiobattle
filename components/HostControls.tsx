// components/HostControls.tsx
"use client";
import { useState } from "react";
import {
  ChevronsRight, Pause, PlayCircle, SkipForward, Check, Eye, EyeOff,
  Shuffle, ListOrdered, Hand, ShieldAlert, Settings2, ChevronDown, type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { Battle, Room, SelectionMode } from "@/types/audiobattle";
import { Toggle } from "./Toggle";

function Ctrl({ icon: Icon, label, onClick, accent, primary, full }: {
  icon: LucideIcon; label: string; onClick: () => void; accent?: boolean; primary?: boolean; full?: boolean;
}) {
  const cls = primary ? "bg-coral text-black font-semibold" : accent ? "soft-gold t-gold" : "ab-panel2";
  return (
    <button onClick={onClick} className={`ab-btn rounded-lg px-3 py-2.5 text-sm flex items-center gap-2 ${full ? "w-full justify-center" : ""} ${cls}`}>
      <Icon size={15} /> {label}
    </button>
  );
}

export function HostControls({
  room, battle, onResolve, onOpenVoting, onNext, onPause, onResume, onSkip, onToggleSubmissions, onSetSelection, onToggleBlind, onKill, style,
}: {
  room: Room;
  battle: Battle | null;
  onResolve: () => void;
  onOpenVoting: () => void;
  onNext: () => void;
  onPause: () => void;
  onResume: () => void;
  onSkip: () => void;
  onToggleSubmissions: () => void;
  onSetSelection: (m: SelectionMode) => void;
  onToggleBlind: () => void;
  onKill: () => void;
  style?: CSSProperties;
}) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [killModal, setKillModal] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const revealed = battle && battle.status === "winner_revealed";
  const tiePending = battle && battle.status === "tie_pending";
  const listening = battle && battle.status === "listening";

  return (
    <div className="space-y-3 anim-fadeup" style={style}>
      <div className="ab-panel rounded-2xl p-4">
        <div className="ab-mono text-xs ab-faint uppercase tracking-wider mb-3">Controls</div>
        <div className="space-y-2">
          {battle ? (
            listening ? (
              <>
                <button onClick={onOpenVoting} className="ab-btn motion-button motion-glow-pulse w-full bg-coral text-black font-semibold rounded-lg px-3 py-3 text-sm flex items-center justify-center gap-2">
                  <PlayCircle size={16} /> Open voting
                </button>
                <p className="ab-faint text-xs text-center px-1">Listen to both drops, then open voting. The timer starts only when you do.</p>
                <button onClick={onSkip} className="ab-btn w-full ab-panel2 rounded-lg px-3 py-2.5 text-sm flex items-center justify-center gap-2"><SkipForward size={15} /> Skip pair</button>
              </>
            ) : revealed ? (
              <Ctrl icon={ChevronsRight} label="Next battle" onClick={onNext} primary full />
            ) : tiePending ? (
              <div className="text-xs t-coral">Resolve the tie in the center panel.</div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {room.paused ? <Ctrl icon={PlayCircle} label="Resume" onClick={onResume} /> : <Ctrl icon={Pause} label="Pause" onClick={onPause} />}
                  <Ctrl icon={SkipForward} label="Skip" onClick={onSkip} />
                </div>
                <Ctrl icon={Check} label="End voting now" onClick={onResolve} accent full />
              </>
            )
          ) : (
            <div className="text-xs ab-faint">No active battle. Start one from the center panel.</div>
          )}
          <div className="h-px my-1" style={{ background: "var(--border)" }} />
          <Ctrl icon={room.submissions_open ? EyeOff : Eye} label={room.submissions_open ? "Close submissions" : "Reopen submissions"} onClick={onToggleSubmissions} full />
        </div>
        <div className="mt-3 pt-3" style={{ borderTop: "1px solid var(--border)" }}>
          <div className="ab-mono text-xs ab-faint uppercase mb-2">Pairing</div>
          <div className="grid grid-cols-3 gap-1.5">
            {([["random", Shuffle], ["oldest_first", ListOrdered], ["manual", Hand]] as const).map(([v, Icon]) => (
              <button key={v} onClick={() => onSetSelection(v)} className={`ab-btn rounded-lg py-1.5 text-xs flex flex-col items-center gap-1 ${room.selection_mode === v ? "soft-cyan t-cyan" : "ab-panel2 ab-dim"}`}>
                <Icon size={13} /> {v === "oldest_first" ? "oldest" : v}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs ab-dim flex items-center gap-1.5"><EyeOff size={12} /> Blind mode</span>
            <Toggle on={room.blind_mode} onClick={onToggleBlind} />
          </div>
        </div>

        {/* Advanced Host Controls (collapsed) — houses the Danger Zone */}
        <div className="mt-3 pt-3" style={{ borderTop: "1px solid var(--border)" }}>
          <button onClick={() => setAdvancedOpen((o) => !o)} className="ab-btn w-full flex items-center justify-between text-xs ab-faint uppercase tracking-wider ab-mono">
            <span className="flex items-center gap-1.5"><Settings2 size={12} /> Advanced Host Controls</span>
            <ChevronDown size={14} className={`transition-transform ${advancedOpen ? "rotate-180" : ""}`} />
          </button>
          {advancedOpen && (
            <div className="mt-3 anim-fadeup">
              <div className="ab-mono text-[11px] t-danger uppercase mb-2 flex items-center gap-1.5"><ShieldAlert size={12} /> Danger Zone</div>
              {room.killed ? (
                <div className="text-xs t-danger flex items-center gap-1.5"><ShieldAlert size={13} /> Event ended. Guests can no longer submit or vote.</div>
              ) : (
                <button onClick={() => { setKillModal(true); setConfirmText(""); }} className="ab-btn w-full soft-danger t-danger rounded-lg py-2 text-xs flex items-center justify-center gap-1.5" style={{ border: "1px solid var(--danger)" }}>
                  <ShieldAlert size={13} /> End event immediately
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Confirmation modal */}
      {killModal && !room.killed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop" onClick={() => setKillModal(false)}>
          <div className="ab-panel rounded-2xl p-5 max-w-sm w-full modal-pop" style={{ border: "1px solid var(--danger)", boxShadow: "0 0 60px -12px var(--danger)" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 mb-2"><ShieldAlert size={18} className="t-danger" /><span className="ab-h font-extrabold text-lg">End this event?</span></div>
            <p className="ab-dim text-sm mb-4">This will close submissions, stop battles and show guests that the event has ended.</p>
            <label className="ab-faint text-[11px] uppercase tracking-wider">Type <span className="t-danger font-bold">END</span> to confirm</label>
            <input autoFocus value={confirmText} onChange={(e) => setConfirmText(e.target.value.toUpperCase())} placeholder="END" className="w-full rounded-lg px-3 py-2 text-sm mt-1 mb-4" />
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => setKillModal(false)} className="ab-btn ab-panel2 rounded-lg py-2.5 text-sm font-medium">Cancel</button>
              <button
                disabled={confirmText !== "END"}
                onClick={() => { setKillModal(false); onKill(); }}
                className="ab-btn rounded-lg py-2.5 text-sm font-semibold"
                style={{ background: confirmText === "END" ? "var(--danger)" : "var(--panel2)", color: confirmText === "END" ? "#fff" : "var(--faint)", cursor: confirmText === "END" ? "pointer" : "not-allowed" }}
              >
                End Event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
