// components/CreateRoomForm.tsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Flame, ChevronDown, ArrowLeft, Loader2, AlertCircle,
  Shuffle, ListOrdered, Hand, EyeOff,
} from "lucide-react";
import { Logo } from "./Logo";
import { FormField } from "./FormField";
import { Toggle } from "./Toggle";
import { Turnstile } from "./Turnstile";
import { createRoom } from "@/lib/actions";
import { getSessionId, rememberHostedRoom } from "@/lib/session";
import { clamp } from "@/lib/format";
import { SUBMISSION_TYPES } from "@/lib/constants";
import type { CreateRoomInput } from "@/types/audiobattle";

const DEFAULTS: CreateRoomInput = {
  title: "", theme: "", maxSubmissions: 32, subType: "both", minSubmissions: 4,
  submissionMode: "limited", oneSubmissionPerGuest: true, votingDurationSeconds: 60,
  hostVoteWeight: 2, guestVoteWeight: 1, tieBehavior: "host_decides", selectionMode: "random", blindMode: false,
};

export function CreateRoomForm() {
  const router = useRouter();
  const [adv, setAdv] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [tsToken, setTsToken] = useState("");
  const [f, setF] = useState<CreateRoomInput>(DEFAULTS);
  const set = <K extends keyof CreateRoomInput>(k: K, v: CreateRoomInput[K]) =>
    setF((p) => ({ ...p, [k]: v }));

  const errors: string[] = [];
  if (!f.title.trim()) errors.push("Event name is required.");
  if (f.maxSubmissions < f.minSubmissions) errors.push("Max entries can't be lower than min submissions.");
  if (f.minSubmissions < 2) errors.push("Min submissions must be at least 2.");
  const valid = errors.length === 0;

  const submit = async () => {
    setBusy(true); setServerError(null);
    const res = await createRoom(f, getSessionId(), tsToken);
    if (res.ok) {
      rememberHostedRoom(res.data.code);
      router.push(`/r/${res.data.code}/host`);
    } else {
      setServerError(res.error);
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8 sm:py-14 motion-route-enter">
      <Link href="/" className="ab-dim text-sm flex items-center gap-1 mb-6 hover:text-white w-fit"><ArrowLeft size={15} /> Back</Link>
      <div className="mb-6"><Logo /></div>
      <h1 className="ab-h text-3xl font-extrabold mb-1">Create a Battle Event</h1>
      <p className="ab-dim text-sm mb-8">Set up your live event. Everything is adjustable later from the control room.</p>

      <div className="space-y-5">
        <FormField label="Quick presets">
          <div className="flex flex-wrap gap-2">
            {([
              ["Beat Battle", "Beat Battle", "Beats"],
              ["Song Review", "Song Review Night", "Song Review"],
              ["Producer Night", "Producer Night", "Producers"],
              ["Freestyle Battle", "Freestyle Battle", "Freestyle"],
              ["Demo Feedback", "Demo Feedback Session", "Demos"],
            ] as const).map(([label, title, theme]) => (
              <button key={label} onClick={() => setF((p) => ({ ...p, title, theme }))}
                className="ab-btn press ab-panel2 rounded-full px-3 py-1.5 text-xs">{label}</button>
            ))}
          </div>
        </FormField>
        <FormField label="Event name *"><input type="text" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Friday Night AudioBattle" maxLength={80} className="w-full rounded-lg px-3 py-2.5 text-sm" /></FormField>
        <FormField label="Theme"><input type="text" value={f.theme} onChange={(e) => set("theme", e.target.value)} placeholder="Afro House · Beat Battle · Freestyle Night" maxLength={60} className="w-full rounded-lg px-3 py-2.5 text-sm" /></FormField>
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Max entries"><input type="number" min={2} max={256} value={f.maxSubmissions} onChange={(e) => set("maxSubmissions", clamp(parseInt(e.target.value) || 2, 2, 256))} className="w-full rounded-lg px-3 py-2.5 text-sm" /></FormField>
          <FormField label="Submission type"><select value={f.subType} onChange={(e) => set("subType", e.target.value as CreateRoomInput["subType"])} className="w-full rounded-lg px-3 py-2.5 text-sm">{SUBMISSION_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></FormField>
        </div>

        <button onClick={() => setAdv((a) => !a)} className="ab-btn w-full ab-panel2 rounded-lg px-3 py-2.5 text-sm flex items-center justify-between">
          <span className="ab-dim">Advanced settings</span>
          <ChevronDown size={16} className={`ab-dim transition-transform ${adv ? "rotate-180" : ""}`} />
        </button>

        <div className={`collapse-grid ${adv ? "open" : ""}`}>
          <div className="collapse-inner">
          <div className="space-y-4 ab-panel rounded-xl p-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Min submissions"><input type="number" min={2} max={256} value={f.minSubmissions} onChange={(e) => set("minSubmissions", clamp(parseInt(e.target.value) || 2, 2, 256))} className="w-full rounded-lg px-3 py-2 text-sm" /></FormField>
              <FormField label="Vote timer (seconds)"><input type="number" min={15} max={600} value={f.votingDurationSeconds} onChange={(e) => set("votingDurationSeconds", clamp(parseInt(e.target.value) || 15, 15, 600))} className="w-full rounded-lg px-3 py-2 text-sm" /></FormField>
            </div>
            <FormField label="Event type">
              <div className="grid grid-cols-2 gap-2">
                {([["limited", "Curated Event", "Host controls submissions & flow"], ["open_pool", "Open Event", "Guests keep submitting into the live pool"]] as const).map(([v, l, desc]) => (
                  <button key={v} onClick={() => set("submissionMode", v)} className={`ab-btn text-left rounded-lg p-2.5 ${f.submissionMode === v ? "soft-cyan t-cyan b-cyan" : "ab-panel2"}`} style={{ borderWidth: 1 }}>
                    <div className="text-sm font-semibold">{l}</div>
                    <div className="ab-faint text-[11px] mt-0.5 leading-snug">{desc}</div>
                  </button>
                ))}
              </div>
            </FormField>
            <FormField label="Default pairing">
              <div className="grid grid-cols-3 gap-2">
                {([["random", "Random", Shuffle], ["oldest_first", "Oldest", ListOrdered], ["manual", "Manual", Hand]] as const).map(([v, l, Icon]) => (
                  <button key={v} onClick={() => set("selectionMode", v)} className={`ab-btn rounded-lg py-2 text-xs flex flex-col items-center gap-1 ${f.selectionMode === v ? "soft-cyan t-cyan b-cyan" : "ab-panel2"}`} style={{ borderWidth: 1 }}><Icon size={14} /> {l}</button>
                ))}
              </div>
            </FormField>
            <div className="flex items-center justify-between"><span className="text-sm ab-dim flex items-center gap-1.5"><EyeOff size={14} /> Blind mode <span className="ab-faint text-xs">(hide names until reveal)</span></span><Toggle on={f.blindMode} onClick={() => set("blindMode", !f.blindMode)} /></div>
            <div className="flex items-center justify-between"><span className="text-sm ab-dim">One submission per guest</span><Toggle on={f.oneSubmissionPerGuest} onClick={() => set("oneSubmissionPerGuest", !f.oneSubmissionPerGuest)} /></div>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Host vote weight"><input type="number" min={1} max={10} value={f.hostVoteWeight} onChange={(e) => set("hostVoteWeight", clamp(parseInt(e.target.value) || 1, 1, 10))} className="w-full rounded-lg px-3 py-2 text-sm" /></FormField>
              <FormField label="Guest vote weight"><input type="number" min={1} max={10} value={f.guestVoteWeight} onChange={(e) => set("guestVoteWeight", clamp(parseInt(e.target.value) || 1, 1, 10))} className="w-full rounded-lg px-3 py-2 text-sm" /></FormField>
            </div>
            <FormField label="Tie behavior">
              <select value={f.tieBehavior} onChange={(e) => set("tieBehavior", e.target.value as CreateRoomInput["tieBehavior"])} className="w-full rounded-lg px-3 py-2 text-sm">
                <option value="host_decides">Host decides</option>
                <option value="sudden_death_vote">Sudden death vote</option>
                <option value="random_winner">Random winner</option>
              </select>
            </FormField>
          </div>
          </div>
        </div>

        {errors.length > 0 && <div className="text-xs t-danger space-y-0.5">{errors.map((e) => <div key={e}>• {e}</div>)}</div>}
        {serverError && (
          <div className="soft-danger rounded-lg p-3 text-xs anim-fadeup flex items-center gap-2 t-danger" style={{ border: "1px solid var(--danger)" }}>
            <AlertCircle size={14} /> {serverError}
          </div>
        )}
        <Turnstile onToken={setTsToken} />
        <button disabled={!valid || busy} onClick={submit} className="ab-btn motion-button w-full bg-coral text-black font-semibold rounded-xl py-3.5 flex items-center justify-center gap-2 mt-1">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Flame size={18} />} Create event
        </button>
      </div>
    </div>
  );
}
