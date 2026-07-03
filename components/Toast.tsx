// components/Toast.tsx
"use client";
import { useEffect } from "react";

export interface ToastData { msg: string; type?: "info" | "success" | "error"; }

export function Toast({ toast, onDone }: { toast: ToastData | null; onDone: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [toast, onDone]);
  if (!toast) return null;
  const c = toast.type === "error" ? "var(--danger)" : toast.type === "success" ? "var(--gold)" : "var(--cyan)";
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 anim-fadeup" style={{ maxWidth: "92vw" }}>
      <div className="ab-panel rounded-xl px-4 py-3 text-sm flex items-center gap-3 shadow-2xl" style={{ borderColor: c }}>
        <span style={{ color: c }}>●</span>
        <span>{toast.msg}</span>
      </div>
    </div>
  );
}
