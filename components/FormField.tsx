// components/FormField.tsx
import type { ReactNode } from "react";
export function FormField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="text-xs ab-dim uppercase tracking-wider ab-mono mb-1.5 block">{label}</label>
      {children}
    </div>
  );
}
