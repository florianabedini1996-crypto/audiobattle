// components/Predictions.tsx
// Battle Predictions: pick a winner during the listening phase to earn Battle
// Coins (cosmetic, client-side). Prediction is stored per battle in
// localStorage; coins are awarded once on a correct call.
"use client";
import { useEffect, useState } from "react";
import { Sparkles, Check } from "lucide-react";
import type { Battle, RoomSnapshot } from "@/types/audiobattle";
import { addCoins } from "@/lib/coins";

const PREDICT_REWARD = 10;

export function Predictions({ snapshot, battle }: { snapshot: RoomSnapshot; battle: Battle }) {
  const left = snapshot.submissions.find((s) => s.id === battle.left_submission_id);
  const right = snapshot.submissions.find((s) => s.id === battle.right_submission_id);
  const key = `ab_pred_${battle.id}`;
  const doneKey = `ab_pred_done_${battle.id}`;
  const [pick, setPick] = useState<string | null>(null);
  const [result, setResult] = useState<"correct" | "wrong" | null>(null);

  useEffect(() => {
    setPick(typeof window !== "undefined" ? localStorage.getItem(key) : null);
  }, [key]);

  // award on reveal
  useEffect(() => {
    if (battle.status !== "winner_revealed" || !battle.winner_submission_id) return;
    const myPick = localStorage.getItem(key);
    if (!myPick) return;
    const correct = myPick === battle.winner_submission_id;
    setResult(correct ? "correct" : "wrong");
    if (correct && localStorage.getItem(doneKey) !== "1") {
      localStorage.setItem(doneKey, "1");
      addCoins(PREDICT_REWARD);
    }
  }, [battle.status, battle.winner_submission_id, key, doneKey]);

  const choose = (id: string) => {
    if (pick) return;
    localStorage.setItem(key, id);
    setPick(id);
  };

  if (battle.status === "winner_revealed") {
    if (!result) return null;
    return (
      <div className="ab-panel rounded-2xl p-3 text-center text-sm">
        {result === "correct"
          ? <span className="t-gold font-semibold flex items-center justify-center gap-1.5"><Sparkles size={14} /> Prediction correct! +{PREDICT_REWARD} coins</span>
          : <span className="ab-dim">Prediction missed — better luck next battle.</span>}
      </div>
    );
  }
  if (battle.status !== "listening") return null;

  return (
    <div className="ab-panel rounded-2xl p-3">
      <div className="ab-mono text-[11px] ab-faint uppercase tracking-wider mb-2 flex items-center gap-1.5"><Sparkles size={12} className="t-gold" /> Predict the winner · earn coins</div>
      <div className="grid grid-cols-2 gap-2">
        {[{ id: battle.left_submission_id, s: left, a: "coral" }, { id: battle.right_submission_id, s: right, a: "cyan" }].map(({ id, s, a }) => (
          <button key={id} onClick={() => choose(id)} disabled={!!pick}
            className={`ab-btn press rounded-xl p-2.5 text-left ${pick === id ? `soft-${a} b-${a}` : "ab-panel2"} ${pick && pick !== id ? "opacity-50" : ""}`} style={{ borderWidth: 1 }}>
            <div className="text-sm font-semibold truncate flex items-center gap-1">{pick === id && <Check size={13} className={`t-${a}`} />}{s?.submitter_name}</div>
            <div className="ab-faint text-xs truncate">{s?.title}</div>
          </button>
        ))}
      </div>
      {pick && <div className="ab-faint text-[11px] mt-2 text-center">Locked in — coins awarded if you&apos;re right.</div>}
    </div>
  );
}
