import { LegalShell } from "@/components/LegalShell";
export const metadata = { title: "Datenschutz · AudioBattle" };

export default function DatenschutzPage() {
  return (
    <LegalShell title="Datenschutzerklärung" subtitle="Informationen nach Art. 13/14 DSGVO">
      <p><strong className="text-white">Verantwortlicher</strong><br />[Name / Firma], [Anschrift], [E-Mail]. Siehe auch Impressum.</p>
      <p><strong className="text-white">Welche Daten wir verarbeiten</strong><br />AudioBattle funktioniert bewusst ohne Nutzerkonto. Wir verarbeiten: eine zufällige, lokal in deinem Browser erzeugte Session-ID (localStorage), deinen frei gewählten Anzeigenamen, eingereichte Track-Titel und Audio-Links/Uploads, Stimmen sowie technische Server-Logs (z. B. IP-Adresse, gekürzt/temporär, zur Abwehr von Missbrauch).</p>
      <p><strong className="text-white">Zwecke &amp; Rechtsgrundlagen</strong><br />Bereitstellung des Dienstes und Durchführung der Battles (Art. 6 Abs. 1 lit. b DSGVO), Sicherheit/Missbrauchsabwehr inkl. Rate-Limiting und Bot-Schutz (Art. 6 Abs. 1 lit. f DSGVO), Moderation gemeldeter Inhalte (Art. 6 Abs. 1 lit. f DSGVO).</p>
      <p><strong className="text-white">localStorage</strong><br />Wir verwenden ausschließlich technisch notwendigen lokalen Speicher (Session-ID, Anzeigename, Einstellungen). Es werden keine Tracking- oder Werbe-Cookies gesetzt.</p>
      <p><strong className="text-white">Auftragsverarbeiter / Hosting</strong><br />Hosting/Datenbank/Storage: Supabase und [Vercel] als Auftragsverarbeiter (Art. 28 DSGVO). Bot-Schutz optional über Cloudflare Turnstile. Bei Drittlandtransfers gelten Standardvertragsklauseln. [AVV-Status ergänzen.]</p>
      <p><strong className="text-white">Speicherdauer</strong><br />Eventbezogene Daten werden für die Dauer des Events und darüber hinaus nur so lange gespeichert, wie es für Betrieb, Nachweis und Missbrauchsabwehr erforderlich ist. [Konkrete Fristen ergänzen.]</p>
      <p><strong className="text-white">Deine Rechte</strong><br />Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO) sowie Beschwerde bei einer Aufsichtsbehörde. Anfragen an: [kontakt@deine-domain.tld].</p>
      <p className="ab-faint">Stand: [Datum]. Dies ist eine Vorlage und ersetzt keine Rechtsberatung.</p>
    </LegalShell>
  );
}
