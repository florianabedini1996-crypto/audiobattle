// lib/coins.ts
// Battle Coins — a purely cosmetic, client-side currency (localStorage). Earned
// from predictions/participation, spent on cosmetics only. Not money, not
// server-authoritative; intentionally lightweight until accounts exist.
"use client";
const KEY = "ab_coins";
const EVT = "ab_coins_change";

export function getCoins(): number {
  if (typeof window === "undefined") return 0;
  return parseInt(localStorage.getItem(KEY) || "0", 10) || 0;
}
export function setCoins(n: number) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, String(Math.max(0, n)));
  window.dispatchEvent(new Event(EVT));
}
export const addCoins = (n: number) => setCoins(getCoins() + n);
export const spendCoins = (n: number): boolean => {
  if (getCoins() < n) return false;
  setCoins(getCoins() - n);
  return true;
};
export const COINS_EVENT = EVT;
