// components/LegalShell.tsx
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "./Logo";

export function LegalShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-10 anim-fadeup">
      <Link href="/" className="ab-dim text-sm flex items-center gap-1 mb-6 hover:text-white w-fit"><ArrowLeft size={15} /> Back</Link>
      <div className="mb-6"><Logo /></div>
      <h1 className="ab-h text-3xl font-extrabold mb-1">{title}</h1>
      {subtitle && <p className="ab-dim text-sm mb-6">{subtitle}</p>}
      <div className="ab-panel rounded-2xl p-5 sm:p-6 space-y-4 text-sm leading-relaxed ab-dim legal-body">
        {children}
      </div>
      <div className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-xs ab-faint">
        <Link href="/impressum" className="hover:text-white">Impressum</Link>
        <Link href="/datenschutz" className="hover:text-white">Datenschutz</Link>
        <Link href="/terms" className="hover:text-white">Terms</Link>
        <Link href="/copyright" className="hover:text-white">Copyright</Link>
        <Link href="/takedown" className="hover:text-white">Takedown</Link>
      </div>
      <p className="ab-faint text-[11px] mt-6">
        Template — bitte vor dem Live-Gang anwaltlich prüfen und Platzhalter (in eckigen Klammern) ersetzen.
      </p>
    </div>
  );
}
