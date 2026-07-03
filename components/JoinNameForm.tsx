// components/JoinNameForm.tsx
"use client";
import { useState } from "react";
import { ChevronRight, Loader2 } from "lucide-react";
import type { Room } from "@/types/audiobattle";
import { Logo } from "./Logo";
import { Pill } from "./Pill";
import { joinRoom } from "@/lib/actions";
import { getSessionId, setDisplayName } from "@/lib/session";

export function JoinNameForm({ room, onJoined }: { room: Room; onJoined: (name: string) => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const join = async () => {
    setBusy(true); setErr("");
    const res = await joinRoom(room.code, getSessionId(), name.trim());
    if (res.ok) { setDisplayName(name.trim()); onJoined(name.trim()); }
    else { setErr(res.error); setBusy(false); }
  };

  return (
    <div className="max-w-sm mx-auto px-4 py-16 text-center anim-fadeup">
      <div className="flex justify-center"><Logo /></div>
      {room.theme && <div className="mt-4"><Pill tone="coral">{room.theme}</Pill></div>}
      <div className="mt-5 ab-h text-2xl font-extrabold">{room.title}</div>
      <p className="ab-dim text-sm mt-1 mb-6">Enter a display name so the crowd knows who dropped what.</p>
      <input type="text" value={name} maxLength={30} placeholder="Your name" onChange={(e) => setName(e.target.value)} className="w-full rounded-lg px-3 py-2.5 text-sm text-center mb-3" />
      {err && <div className="text-xs t-danger mb-3">{err}</div>}
      <button disabled={!name.trim() || busy} onClick={join} className="ab-btn w-full bg-cyan text-black font-semibold rounded-xl py-3 flex items-center justify-center gap-2">
        {busy ? <Loader2 size={16} className="animate-spin" /> : <>Join event <ChevronRight size={16} /></>}
      </button>
    </div>
  );
}
