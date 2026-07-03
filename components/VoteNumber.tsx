// components/VoteNumber.tsx
"use client";
import { useEffect, useRef, useState } from "react";

export function VoteNumber({ value, accent }: { value: number; accent: "coral" | "cyan" }) {
  const [bump, setBump] = useState(false);
  const prev = useRef(value);
  useEffect(() => {
    if (value !== prev.current) {
      setBump(true);
      prev.current = value;
      const t = setTimeout(() => setBump(false), 360);
      return () => clearTimeout(t);
    }
  }, [value]);
  return <span className={`t-${accent} font-semibold inline-block ${bump ? "anim-numpop" : ""}`}>{value}</span>;
}
