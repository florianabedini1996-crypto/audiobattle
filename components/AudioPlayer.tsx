// components/AudioPlayer.tsx
// Custom AudioBattle player shell. Keeps the UI consistent across sources:
//  - YouTube  -> thumbnail + custom play button, reveals the embed on click
//  - SoundCloud -> branded shell, reveals embed on click
//  - Audio file -> fully custom transport (play/pause, seekable progress,
//                  elapsed/duration, animated waveform, glow while playing)
//  - Other link -> branded shell with a fallback open-link button
"use client";
import { useRef, useState, type MouseEvent } from "react";
import { Play, Pause, Link2, Youtube, Music2, ExternalLink } from "lucide-react";
import { Waveform } from "./Waveform";

type Kind = "youtube" | "soundcloud" | "audio" | "link";
function detect(url: string): { kind: Kind; id?: string } {
  const yt = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{6,})/);
  if (/youtube\.com|youtu\.be/.test(url) && yt) return { kind: "youtube", id: yt[1] };
  if (/soundcloud\.com/.test(url)) return { kind: "soundcloud" };
  if (/\.(mp3|wav|ogg|m4a|aac|webm|flac)(\?|$)/i.test(url) || url.startsWith("data:audio")) return { kind: "audio" };
  return { kind: "link" };
}
const fmt = (s: number) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

function Badge({ kind }: { kind: Kind }) {
  const map: Record<Kind, [typeof Youtube, string, string]> = {
    youtube: [Youtube, "YouTube", "t-danger"],
    soundcloud: [Music2, "SoundCloud", "t-coral"],
    audio: [Music2, "Audio", "t-cyan"],
    link: [Link2, "Link", "ab-dim"],
  };
  const [Icon, label, col] = map[kind];
  return (
    <span className={`ab-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ab-panel3 flex items-center gap-1 ${col}`}>
      <Icon size={11} /> {label}
    </span>
  );
}

export function AudioPlayer({ url, compact, large }: { url: string | null; compact?: boolean; large?: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [errored, setErrored] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  if (!url) return null;
  const { kind, id } = detect(url);

  // ---- YouTube ----
  if (kind === "youtube") {
    if (revealed) {
      return <iframe className="w-full aspect-video rounded-xl" src={`https://www.youtube.com/embed/${id}?autoplay=1`} title="audio" allow="autoplay; encrypted-media" />;
    }
    return (
      <button onClick={() => setRevealed(true)} className="ab-btn group relative w-full rounded-xl overflow-hidden art block" style={{ aspectRatio: compact ? "16/7" : "16/9" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`https://img.youtube.com/vi/${id}/hqdefault.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover opacity-90"
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
        <div className="absolute inset-0 flex items-center justify-center" style={{ background: "linear-gradient(0deg, rgba(7,9,16,.5), transparent)" }}>
          <div className={`rounded-full bg-coral text-black flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform ${large ? "w-16 h-16" : "w-12 h-12"}`}>
            <Play size={large ? 26 : 20} className="ml-0.5" fill="currentColor" />
          </div>
        </div>
        <div className="absolute top-2 left-2"><Badge kind="youtube" /></div>
      </button>
    );
  }

  // ---- SoundCloud ----
  if (kind === "soundcloud") {
    if (revealed) {
      return <iframe className="w-full rounded-xl" height={compact ? 80 : large ? 140 : 110} src={`https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23ff5a2c&auto_play=true&show_user=true&visual=false`} title="audio" />;
    }
    return (
      <button onClick={() => setRevealed(true)} className="ab-btn w-full rounded-xl p-3 ab-panel2 flex items-center gap-3">
        <span className="w-10 h-10 rounded-lg soft-coral flex items-center justify-center shrink-0"><Play size={16} className="t-coral ml-0.5" fill="currentColor" /></span>
        <div className="flex-1 h-6 opacity-70"><Waveform seed={url} bars={30} className="t-coral" height={24} /></div>
        <Badge kind="soundcloud" />
      </button>
    );
  }

  // ---- other link (not directly playable) ----
  if (kind === "link" || errored) {
    return (
      <a href={url} target="_blank" rel="noreferrer" className="ab-btn w-full rounded-xl p-3 ab-panel2 flex items-center gap-3">
        <span className="w-10 h-10 rounded-lg ab-panel3 flex items-center justify-center shrink-0"><ExternalLink size={16} className="ab-dim" /></span>
        <div className="flex-1 h-6 opacity-50"><Waveform seed={url} bars={28} className="ab-dim" height={24} /></div>
        <Badge kind="link" />
      </a>
    );
  }

  // ---- audio file: fully custom transport ----
  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) { a.play().then(() => setPlaying(true)).catch(() => setErrored(true)); }
    else { a.pause(); setPlaying(false); }
  };
  const pct = dur ? (cur / dur) * 100 : 0;
  const seek = (e: MouseEvent<HTMLDivElement>) => {
    const a = audioRef.current;
    if (!a || !dur) return;
    const rect = e.currentTarget.getBoundingClientRect();
    a.currentTime = ((e.clientX - rect.left) / rect.width) * dur;
  };

  return (
    <div className="rounded-xl p-3 transition-shadow duration-300"
      style={{ background: "var(--panel2)", boxShadow: playing ? "0 0 34px -10px var(--coral), inset 0 0 0 1px rgba(255,90,44,.45)" : "inset 0 0 0 1px var(--border)" }}>
      <div className="flex items-center gap-3">
        <button onClick={toggle} className={`ab-btn rounded-full flex items-center justify-center shrink-0 ${playing ? "bg-coral text-black" : "soft-coral t-coral"} ${large ? "w-14 h-14" : "w-11 h-11"}`}>
          {playing ? <Pause size={large ? 22 : 18} fill="currentColor" /> : <Play size={large ? 22 : 18} className="ml-0.5" fill="currentColor" />}
        </button>
        <div className="flex-1 min-w-0">
          {!compact && <div className={`${large ? "h-8" : "h-5"} mb-1.5`}><Waveform seed={url} bars={large ? 56 : 40} playing={playing} className={playing ? "t-coral" : "ab-faint"} height={large ? 32 : 20} /></div>}
          <div className="h-1.5 rounded-full ab-panel3 cursor-pointer overflow-hidden" onClick={seek}>
            <div className="vbar bg-coral rounded-full" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex justify-between ab-mono text-[10px] ab-faint mt-1">
            <span>{fmt(cur)}</span>
            <Badge kind="audio" />
            <span>{fmt(dur)}</span>
          </div>
        </div>
      </div>
      <audio
        ref={audioRef} src={url} preload="metadata" className="hidden"
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onTimeUpdate={(e) => setCur(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setCur(0); }} onError={() => setErrored(true)}
      />
    </div>
  );
}
