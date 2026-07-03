import { LegalShell } from "@/components/LegalShell";
export const metadata = { title: "Impressum · AudioBattle" };

export default function ImpressumPage() {
  return (
    <LegalShell title="Impressum" subtitle="Angaben gemäß § 5 TMG / § 5 DDG">
      <p><strong className="text-white">Diensteanbieter</strong><br />[Vorname Nachname / Firma]<br />[Straße Nr.]<br />[PLZ Ort]<br />[Land]</p>
      <p><strong className="text-white">Kontakt</strong><br />E-Mail: [kontakt@deine-domain.tld]<br />Telefon: [optional]</p>
      <p><strong className="text-white">Vertretungsberechtigt</strong><br />[Name, falls juristische Person]</p>
      <p><strong className="text-white">Umsatzsteuer-ID</strong><br />[falls vorhanden, § 27a UStG]</p>
      <p><strong className="text-white">Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</strong><br />[Name, Anschrift]</p>
      <p><strong className="text-white">EU-Streitschlichtung</strong><br />Plattform der EU-Kommission zur Online-Streitbeilegung: https://ec.europa.eu/consumers/odr. Wir sind nicht verpflichtet und nicht bereit, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
    </LegalShell>
  );
}
