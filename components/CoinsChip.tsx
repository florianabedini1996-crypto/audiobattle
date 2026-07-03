// components/CoinsChip.tsx
"use client";
import { useEffect, useState } from "react";
import { Coins } from "lucide-react";
import { getCoins, COINS_EVENT } from "@/lib/coins";

export function CoinsChip() {
  const [coins, setCoins] = useState(0);
  useEffect(() => {
    const sync = () => setCoins(getCoins());
    sync();
    window.addEventListener(COINS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(COINS_EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);
  return (
    <span className="coin-chip ab-mono text-xs rounded-full px-2.5 py-1 inline-flex items-center gap-1.5 t-gold">
      <Coins size={12} /> {coins}
    </span>
  );
}
