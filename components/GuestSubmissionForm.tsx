// components/GuestSubmissionForm.tsx
"use client";
import { useState } from "react";
import { Link2, Upload, Loader2, AlertCircle, Check } from "lucide-react";
import type { RoomSnapshot, Submission, SubmissionTier } from "@/types/audiobattle";
import { Pill } from "./Pill";
import { AudioPlayer } from "./AudioPlayer";
import { TierBadge } from "./TierBadge";
import { Turnstile } from "./Turnstile";
import { createSignedUpload, mockPurchase, publicAudioUrl, submitDrop } from "@/lib/actions";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSessionId } from "@/lib/session";
import { isValidAudioLink } from "@/lib/format";
import { MAX_UPLOAD_BYTES } from "@/lib/constants";
import { TIERS, fmtUsd } from "@/lib/pricing";
import { MONETIZATION_ENABLED } from "@/lib/flags";

const TIER_ORDER: SubmissionTier[] = ["standard", "priority", "featured", "super"];

export function GuestSubmissionForm({
  snapshot, mySubmission, onResult,
}: {
  snapshot: RoomSnapshot;
  mySubmission: Submission | null;
  onResult: (msg: string, type: "success" | "error") => void;
}) {
  const room = snapshot.room;
  const allowLinks = room.allow_links;
  const allowUploads = room.allow_uploads;
  const [tab, setTab] = useState<"link" | "upload">(allowLinks ? "link" : "upload");
  const [d, setD] = useState({ title: "", name: "", handle: "", url: "" });
  const [tier, setTier] = useState<SubmissionTier>("standard");
  const [tsToken, setTsToken] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof d, v: string) => setD((p) => ({ ...p, [k]: v }));

  const count = snapshot.submissions.length;
  const atMax = room.max_submissions ? count >= room.max_submissions : false;
  const closed = !room.submissions_open || atMax;

  if (mySubmission && room.one_submission_per_guest) {
    const sc: Record<string, [string, "cyan" | "gold" | "dim" | "danger"]> = {
      in_pool: ["In the Sound Pool", "cyan"], active: ["Battling right now!", "gold"],
      eliminated: ["Eliminated — gg", "dim"], disqualified: ["Disqualified", "danger"], winner: ["Champion!", "gold"],
    };
    const [text, tone] = sc[mySubmission.status] || ["Submitted", "dim"];
    // queue position within the current-round pool, priority tiers first
    const pool = snapshot.submissions
      .filter((s) => s.status === "in_pool" && s.round_number === mySubmission.round_number)
      .sort((a, b) => ((b.tier === "featured" || b.tier === "priority" ? 2 : 0) + (b.pinned ? 1 : 0)) - ((a.tier === "featured" || a.tier === "priority" ? 2 : 0) + (a.pinned ? 1 : 0)));
    const pos = pool.findIndex((s) => s.id === mySubmission.id);
    const queuePos = pos >= 0 ? pos + 1 : null;
    const etaMin = queuePos ? Math.max(1, Math.ceil((queuePos * (room.voting_duration_seconds + 30)) / 60)) : null;
    const shareText = `I just dropped "${mySubmission.title}" in ${room.title} on AudioBattle 🔥 vote for me!`;
    const shareUrl = typeof window !== "undefined" ? window.location.href : "";
    return (
      <div className="ab-panel rounded-2xl p-5 motion-success-pop relative overflow-hidden" role="status" aria-live="polite">
        <div className="stage-glow" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-1"><Check size={18} className="t-green" /><span className="ab-h font-extrabold text-lg">Your Drop is in!</span></div>
          <div className="flex items-center gap-2 mb-3"><Pill tone={tone}>{text}</Pill><TierBadge tier={mySubmission.tier} size="sm" /></div>
          <div className="ab-h text-xl font-extrabold">{mySubmission.title}</div>
          <div className="ab-dim text-sm mb-3">by {mySubmission.submitter_name}{mySubmission.social_handle ? ` · ${mySubmission.social_handle}` : " · @anonymous"}</div>

          {mySubmission.status === "in_pool" && (
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="ab-panel2 rounded-lg p-2.5 text-center"><div className="ab-faint text-[10px] ab-mono uppercase">Queue</div><div className="ab-h font-bold t-cyan">{queuePos ? `#${queuePos}` : "—"}</div></div>
              <div className="ab-panel2 rounded-lg p-2.5 text-center"><div className="ab-faint text-[10px] ab-mono uppercase">Tier</div><div className="ab-h font-bold t-gold">{TIERS[mySubmission.tier].label.split(" ")[0]}</div></div>
              <div className="ab-panel2 rounded-lg p-2.5 text-center"><div className="ab-faint text-[10px] ab-mono uppercase">~Battle in</div><div className="ab-h font-bold">{etaMin ? `${etaMin}m` : "soon"}</div></div>
            </div>
          )}

          <AudioPlayer url={mySubmission.audio_url} />

          <div className="mt-3">
            <div className="ab-faint text-[11px] ab-mono uppercase tracking-wider mb-1.5">Share &amp; rally votes</div>
            <ShareRow text={shareText} url={shareUrl} />
          </div>
        </div>
      </div>
    );
  }
  if (closed) {
    return (
      <div className="ab-panel rounded-2xl p-5 text-center">
        <AlertCircle size={20} className="ab-faint mx-auto mb-2" />
        <div className="text-sm ab-dim">Submissions are closed for now. Hang tight for the battle.</div>
      </div>
    );
  }

  const handleFile = (file: File | undefined) => {
    setErr("");
    if (!file) return;
    if (!file.type.startsWith("audio/")) { setErr("Please choose an audio file."); return; }
    if (file.size > MAX_UPLOAD_BYTES) { setErr("Max 15 MB. Paste a link for larger tracks."); return; }
    setFile(file); setFileName(file.name);
  };
  const linkValid = !d.url || isValidAudioLink(d.url);
  const ready = d.title.trim() && d.name.trim() &&
    ((tab === "link" && d.url.trim() && linkValid) || (tab === "upload" && file));

  const submit = async () => {
    setBusy(true); setErr("");
    const sessionId = getSessionId();
    try {
      let audioUrl = d.url.trim();
      if (tab === "upload" && file) {
        const signed = await createSignedUpload(room.code, sessionId, file.name);
        if (!signed.ok) { setErr(signed.error); setBusy(false); return; }
        const sb = getSupabaseBrowserClient();
        const up = await sb.storage.from("audio").uploadToSignedUrl(signed.data.path, signed.data.token, file);
        if (up.error) { setErr(up.error.message); setBusy(false); return; }
        audioUrl = await publicAudioUrl(signed.data.path);
      }
      // paid tier: mock checkout first, then attach the payment to the drop
      let paymentId: string | undefined;
      const paidTier = MONETIZATION_ENABLED && tier !== "standard";
      if (paidTier) {
        const pay = await mockPurchase(room.code, sessionId, tier, TIERS[tier].priceCents);
        if (!pay.ok) { setErr(pay.error); onResult(pay.error, "error"); setBusy(false); return; }
        paymentId = pay.data.paymentId;
      }
      const res = await submitDrop(room.code, sessionId, {
        title: d.title.trim(), submitterName: d.name.trim(), socialHandle: d.handle.trim(),
        sourceType: tab === "upload" ? "upload" : "link", audioUrl,
        tier: paidTier ? tier : "standard", paymentId,
      }, tsToken);
      if (res.ok) onResult(paidTier ? `${TIERS[tier].label} live! Good luck.` : "Dropped! Good luck out there.", "success");
      else { setErr(res.error); onResult(res.error, "error"); }
    } catch (e) {
      const m = e instanceof Error ? e.message : "Upload failed.";
      setErr(m); onResult(m, "error");
    }
    setBusy(false);
  };

  return (
    <div className="ab-panel rounded-2xl p-5 anim-fadeup">
      <div className="ab-h text-lg font-extrabold">Drop your sound</div>
      <p className="ab-dim text-sm">Your beat could be played <span className="t-cyan font-semibold">LIVE on stream</span>. Drop your best song now.</p>
      <p className="ab-faint text-[11px] mt-1 mb-4">Supported: MP3, WAV, YouTube, Spotify, SoundCloud · max 20 MB</p>
      {allowLinks && allowUploads && (
        <div className="flex gap-2 mb-4">
          <button onClick={() => setTab("link")} className={`ab-btn flex-1 rounded-lg py-2 text-sm flex items-center justify-center gap-1.5 ${tab === "link" ? "soft-cyan t-cyan" : "ab-panel2 ab-dim"}`}><Link2 size={14} /> Link</button>
          <button onClick={() => setTab("upload")} className={`ab-btn flex-1 rounded-lg py-2 text-sm flex items-center justify-center gap-1.5 ${tab === "upload" ? "soft-cyan t-cyan" : "ab-panel2 ab-dim"}`}><Upload size={14} /> Upload</button>
        </div>
      )}
      <div className="space-y-3">
        <input type="text" placeholder="Track title" value={d.title} onChange={(e) => set("title", e.target.value)} maxLength={60} className="w-full rounded-lg px-3 py-2.5 text-sm" />
        <input type="text" placeholder="Your name / artist" value={d.name} onChange={(e) => set("name", e.target.value)} maxLength={40} className="w-full rounded-lg px-3 py-2.5 text-sm" />
        <input type="text" placeholder="Social handle (optional, defaults to @anonymous)" value={d.handle} onChange={(e) => set("handle", e.target.value)} maxLength={40} className="w-full rounded-lg px-3 py-2.5 text-sm" />
        {tab === "link" && allowLinks && <input type="url" placeholder="https://… MP3/WAV, YouTube, Spotify or SoundCloud" value={d.url} onChange={(e) => set("url", e.target.value)} className="w-full rounded-lg px-3 py-2.5 text-sm" />}
        {tab === "upload" && allowUploads && (
          <label className="w-full rounded-lg px-3 py-3 text-sm ab-panel2 flex items-center justify-center gap-2 cursor-pointer ab-dim">
            <Upload size={14} /> {fileName || "Choose an audio file"}
            <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
          </label>
        )}
        {!linkValid && <div className="text-xs t-danger">Links must start with http:// or https://</div>}

        {/* boost tier — visibility/cosmetics only, never voting power. Hidden for the Free Soft Launch. */}
        {MONETIZATION_ENABLED && (
        <div>
          <div className="ab-mono text-xs ab-faint uppercase tracking-wider mb-2">Boost your drop <span className="ab-faint">(optional)</span></div>
          <div className="grid grid-cols-2 gap-2">
            {TIER_ORDER.map((t) => {
              const info = TIERS[t];
              const active = tier === t;
              return (
                <button key={t} onClick={() => setTier(t)} className={`ab-btn press text-left rounded-xl p-2.5 ${active ? "b-cyan soft-cyan" : "ab-panel2"}`} style={{ borderWidth: 1 }}>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm font-semibold flex items-center gap-1.5">
                      {active ? <Check size={13} className="t-cyan" /> : <span>{info.emoji}</span>}{info.label}
                    </span>
                    <span className={`ab-mono text-xs ${info.paid ? "t-gold" : "ab-faint"}`}>{info.paid ? fmtUsd(info.priceCents) : "Free"}</span>
                  </div>
                  <div className="ab-faint text-[11px] mt-0.5 leading-snug">{info.blurb}</div>
                </button>
              );
            })}
          </div>
          <div className="ab-faint text-[11px] mt-1.5">
            {TIERS[tier].paid ? "Mock payment — no real charge. " : ""}
            Paid drops get visibility, never vote power. <span className="t-gold">85% supports the creator</span>, 15% keeps AudioBattle running.
          </div>
        </div>
        )}

        {/* live preview above submit */}
        {(d.title.trim() || d.name.trim()) && (
          <div className="ab-panel2 rounded-xl p-3 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="ab-faint text-[10px] ab-mono uppercase mb-0.5">Preview</div>
              <div className="text-sm font-semibold truncate">{d.title.trim() || "Untitled"}</div>
              <div className="ab-faint text-xs truncate">{d.name.trim() || "You"} · {tab === "upload" ? "file" : "link"}</div>
            </div>
            <TierBadge tier={tier} size="sm" />
          </div>
        )}

        {err && <div className="text-xs t-danger">{err}</div>}
        <Turnstile onToken={setTsToken} />
        <button disabled={!ready || busy} onClick={submit} className="ab-btn motion-button press w-full bg-coral text-black font-semibold rounded-xl py-3 flex items-center justify-center gap-2">
          {busy ? <><Loader2 size={16} className="animate-spin" /> Uploading your Drop…</> : <><span>🔥</span> {TIERS[tier].paid ? `Submit Drop · ${fmtUsd(TIERS[tier].priceCents)}` : "Submit Drop"}</>}
        </button>
        <div className="ab-faint text-xs text-center ab-mono">{count}{room.max_submissions ? ` / ${room.max_submissions}` : ""} drops</div>
      </div>
    </div>
  );
}
// Share row for the success card. X + WhatsApp open share intents; Discord +
// Instagram (no web share intent) copy the link to paste.
function ShareRow({ text, url }: { text: string; url: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  const enc = encodeURIComponent;
  const open = (u: string) => window.open(u, "_blank", "noopener,noreferrer");
  const copy = async (label: string) => {
    try { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(label); setTimeout(() => setCopied(null), 1600); } catch {}
  };
  const btn = "ab-btn press ab-panel2 rounded-lg px-2.5 py-2 text-xs flex items-center justify-center gap-1.5 flex-1";
  return (
    <div className="flex gap-2 flex-wrap">
      <button className={btn} onClick={() => open(`https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`)}>𝕏 Post</button>
      <button className={btn} onClick={() => open(`https://wa.me/?text=${enc(text + " " + url)}`)}>WhatsApp</button>
      <button className={btn} onClick={() => copy("Discord")}>{copied === "Discord" ? "Copied!" : "Discord"}</button>
      <button className={btn} onClick={() => copy("Instagram")}>{copied === "Instagram" ? "Copied!" : "Instagram"}</button>
    </div>
  );
}
