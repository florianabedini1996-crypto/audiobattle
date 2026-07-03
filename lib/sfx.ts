// lib/sfx.ts
// Optional UI sound effects. MUTED BY DEFAULT and only ever start after the
// user explicitly enables them (which also satisfies browser autoplay rules).
// Tones are synthesized with the WebAudio API, so there are zero audio assets
// and zero dependencies. All instances stay in sync via a custom event.
"use client";
import { useCallback, useEffect, useState } from "react";

export type SfxEvent =
  | "battle_intro" | "countdown_tick" | "drop" | "vote_received" | "winner_reveal" | "champion_reveal";

const KEY = "ab_sfx";
const EVT = "ab_sfx_change";
let ctx: AudioContext | null = null;

function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

function beep(freq: number, dur: number, type: OscillatorType = "sine", gain = 0.05, delay = 0) {
  const c = ensureCtx();
  if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function render(e: SfxEvent) {
  switch (e) {
    case "battle_intro": beep(440, 0.18, "sawtooth", 0.04); beep(660, 0.22, "sawtooth", 0.035, 0.12); break;
    case "countdown_tick": beep(880, 0.08, "square", 0.045); break;
    case "drop": beep(180, 0.35, "sawtooth", 0.06); beep(90, 0.5, "sine", 0.05, 0.02); break;
    case "vote_received": beep(1200, 0.06, "sine", 0.03); break;
    case "winner_reveal": [523, 659, 784].forEach((f, i) => beep(f, 0.3, "triangle", 0.05, i * 0.09)); break;
    case "champion_reveal": [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.4, "triangle", 0.055, i * 0.11)); break;
  }
}

export function useSfx() {
  const [enabled, setEnabledState] = useState(false);
  useEffect(() => {
    setEnabledState(typeof window !== "undefined" && localStorage.getItem(KEY) === "1");
    const sync = () => setEnabledState(localStorage.getItem(KEY) === "1");
    window.addEventListener(EVT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVT, sync); window.removeEventListener("storage", sync); };
  }, []);
  const setEnabled = useCallback((v: boolean) => {
    localStorage.setItem(KEY, v ? "1" : "0");
    if (v) ensureCtx();
    window.dispatchEvent(new Event(EVT));
    setEnabledState(v);
  }, []);
  const play = useCallback((e: SfxEvent) => { if (enabled) render(e); }, [enabled]);
  return { enabled, setEnabled, play };
}
