import Link from "next/link";
import { LegalShell } from "@/components/LegalShell";
export const metadata = { title: "Copyright · AudioBattle" };

export default function CopyrightPage() {
  return (
    <LegalShell title="Copyright-Richtlinie" subtitle="Urheberrecht & Notice-and-Takedown">
      <p><strong className="text-white">Grundsatz</strong><br />AudioBattle respektiert geistiges Eigentum und erwartet dasselbe von allen Nutzern. Wer Inhalte einreicht, muss die dafür erforderlichen Rechte besitzen. Beiträge können live auf öffentlichen Streams wiedergegeben werden — reiche nur Material ein, für das du die Rechte hast.</p>
      <p><strong className="text-white">Haftung der Uploader</strong><br />Die Verantwortung für eingereichte Inhalte liegt beim jeweiligen Uploader. AudioBattle ist ein Host-/Plattformdienst und macht sich fremde Inhalte nicht zu eigen.</p>
      <p><strong className="text-white">Meldung von Rechtsverletzungen</strong><br />Rechteinhaber können mutmaßliche Verletzungen über unser <Link href="/takedown" className="t-cyan">Takedown-Formular</Link> melden. Nach Eingang einer berechtigten Meldung entfernen wir betroffene Inhalte zeitnah und können Wiederholungstäter sperren.</p>
      <p><strong className="text-white">Erforderliche Angaben einer Meldung</strong><br />Bezeichnung des geschützten Werks, Fundstelle des mutmaßlich rechtsverletzenden Inhalts (Event-Code/Link), deine Kontaktdaten sowie eine Erklärung, dass du gutgläubig handelst und zur Meldung berechtigt bist.</p>
      <p className="ab-faint">Vorlage — an dein Rechtsgebiet (z. B. DMCA / DSA / UrhG) anpassen lassen.</p>
    </LegalShell>
  );
}
