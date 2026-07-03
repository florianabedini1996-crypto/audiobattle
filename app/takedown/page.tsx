// app/takedown/page.tsx
"use client";
import { useState } from "react";
import { Loader2, Check, ShieldAlert } from "lucide-react";
import { LegalShell } from "@/components/LegalShell";
import { submitTakedown } from "@/lib/actions";

export default function TakedownPage() {
  const [f, setF] = useState({ claimantName: "", claimantEmail: "", roomCode: "", infringingUrl: "", workDescription: "", statement: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  const ready = f.claimantName.trim() && f.claimantEmail.trim() && f.workDescription.trim();

  const submit = async () => {
    setBusy(true); setErr("");
    const res = await submitTakedown(f);
    setBusy(false);
    if (res.ok) setDone(true);
    else setErr(res.error);
  };

  if (done) {
    return (
      <LegalShell title="Takedown" subtitle="Copyright / Notice-and-Takedown">
        <div className="text-center py-6">
          <div className="w-12 h-12 rounded-2xl soft-cyan mx-auto flex items-center justify-center mb-3"><Check className="t-cyan" /></div>
          <div className="ab-h font-bold text-lg text-white">Request received</div>
          <p className="mt-1">We&apos;ve logged your notice and will review it. We may contact you at the email you provided.</p>
        </div>
      </LegalShell>
    );
  }

  const input = "w-full rounded-lg px-3 py-2.5 text-sm";
  return (
    <LegalShell title="Takedown" subtitle="Copyright / Notice-and-Takedown">
      <p className="flex items-start gap-2"><ShieldAlert size={16} className="t-gold mt-0.5 shrink-0" /> Melde hier mutmaßlich rechtsverletzende Inhalte. Angaben mit * sind erforderlich. Missbräuchliche Meldungen können rechtliche Folgen haben.</p>
      <div className="space-y-3 mt-2">
        <div className="grid sm:grid-cols-2 gap-3">
          <input className={input} placeholder="Dein Name *" value={f.claimantName} onChange={(e) => set("claimantName", e.target.value)} />
          <input className={input} placeholder="E-Mail *" value={f.claimantEmail} onChange={(e) => set("claimantEmail", e.target.value)} />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <input className={input} placeholder="Event-Code (optional)" value={f.roomCode} onChange={(e) => set("roomCode", e.target.value)} />
          <input className={input} placeholder="Link zum Inhalt (optional)" value={f.infringingUrl} onChange={(e) => set("infringingUrl", e.target.value)} />
        </div>
        <textarea className={`${input} min-h-[90px]`} placeholder="Beschreibung des geschützten Werks und der Rechtsverletzung *" value={f.workDescription} onChange={(e) => set("workDescription", e.target.value)} />
        <textarea className={`${input} min-h-[70px]`} placeholder="Erklärung, z. B.: Ich handle gutgläubig und bin zur Meldung berechtigt." value={f.statement} onChange={(e) => set("statement", e.target.value)} />
        {err && <div className="text-xs t-danger">{err}</div>}
        <button disabled={!ready || busy} onClick={submit} className="ab-btn press w-full bg-coral text-black font-semibold rounded-xl py-3 flex items-center justify-center gap-2">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <ShieldAlert size={16} />} Meldung senden
        </button>
      </div>
    </LegalShell>
  );
}
