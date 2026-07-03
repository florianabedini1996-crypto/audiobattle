import Link from "next/link";
import { LegalShell } from "@/components/LegalShell";
export const metadata = { title: "Terms of Service · AudioBattle" };

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service" subtitle="Nutzungsbedingungen">
      <p><strong className="text-white">1. Dienst</strong><br />AudioBattle ist eine Plattform für Live-Audio-Battles. Hosts erstellen Events, Gäste reichen Beiträge („Drops") ein, das Publikum stimmt ab. Die Nutzung erfolgt aktuell kostenlos und ohne Nutzerkonto.</p>
      <p><strong className="text-white">2. Verantwortung für Inhalte</strong><br />Du bist allein verantwortlich für die von dir eingereichten Inhalte (Audio, Links, Titel, Name). Du sicherst zu, dass du über alle erforderlichen Rechte verfügst und keine Rechte Dritter (insbesondere Urheber-, Marken- oder Persönlichkeitsrechte) verletzt. Details siehe <Link href="/copyright" className="t-cyan">Copyright-Richtlinie</Link>.</p>
      <p><strong className="text-white">3. Verbotene Inhalte</strong><br />Nicht erlaubt sind u. a. rechtswidrige, beleidigende, diskriminierende, gewaltverherrlichende, jugendgefährdende oder rechteverletzende Inhalte. Wir dürfen Inhalte moderieren, Beiträge entfernen, Teilnehmer blockieren und Events schließen.</p>
      <p><strong className="text-white">4. Live-Streaming</strong><br />Dir ist bewusst, dass eingereichte Inhalte in einem öffentlichen Live-Stream des Hosts wiedergegeben werden können. Du erteilst dem Host und AudioBattle die dafür nötige, einfache, widerrufliche Lizenz zur Wiedergabe im Rahmen des Events.</p>
      <p><strong className="text-white">5. Keine Garantie</strong><br />Der Dienst wird „wie besehen" bereitgestellt. Keine Gewähr für ununterbrochene Verfügbarkeit. Haftung nach Maßgabe des anwendbaren Rechts; für Vorsatz und grobe Fahrlässigkeit sowie nach Produkthaftungsgesetz bleibt die Haftung unberührt.</p>
      <p><strong className="text-white">6. Änderungen</strong><br />Wir können diese Bedingungen anpassen. Die jeweils aktuelle Fassung gilt.</p>
      <p className="ab-faint">Stand: [Datum]. Vorlage — anwaltlich prüfen lassen.</p>
    </LegalShell>
  );
}
