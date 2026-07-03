# AudioBattle — Go-Live Analyse (Ist → Soll)

> Ziel dieses Dokuments: ehrliche Bestandsaufnahme + priorisierter Weg zum
> Produktiv-Launch. Kernfrage ist nicht „was fehlt an Features", sondern „was
> hindert einen sicheren, rechtssicheren, stabilen öffentlichen Start".

---

## 0. Executive Summary & Empfehlung

Die **Produkt-Substanz steht**: Engine (simulationsvalidiert), Host-Dashboard,
Guest-Flow, OBS-Stream-Mode, Realtime + Polling-Fallback, sauberes
Server-Action-Sicherheitsmodell. Was zum Live-Gehen fehlt, liegt fast
ausschließlich in **Betrieb, Sicherheit, Recht und echten Zahlungen** — nicht im
Feature-Umfang.

**Empfehlung (wichtigste Entscheidung):**
**Soft-Launch als kostenlose Version zuerst.** Monetarisierung (Tiers, Hype,
Support) ausblenden, Produkt mit echten Streamern validieren, *dann* in Phase 2
Stripe + Recht + Payouts nachziehen. Das entfernt auf einen Schlag die größten
Blocker (Stripe-Integration, Umsatzsteuer/OSS, Creator-Payouts/KYC,
Widerrufsrecht) aus dem kritischen Pfad und macht einen Start in **2–3 Wochen**
statt Monaten realistisch.

**Der größte unterschätzte Risiko-Punkt:** Nutzer laden **Musik hoch, die live
auf einem öffentlichen Stream gespielt wird** → **Urheberrecht/GEMA/DMCA**. Das
ist rechtlich brisanter als die Zahlungen und muss vor jedem öffentlichen Start
adressiert sein (ToS-Haftungsübergang + Takedown-Prozess).

---

## 1. Ist-Zustand

**Stack:** Next.js 14 (App Router, TypeScript), Supabase (Postgres, Storage,
Realtime), Tailwind. Deploy-Ziel offen (empfohlen: Vercel + Supabase).

**Architektur (gut):**
- Alle Mutationen laufen über **Server Actions mit Service-Role-Key**; Clients
  sind per RLS **read-only**. Host-Verifikation, 1-Vote/Session (DB-Constraint),
  1-Submission/Gast (Index), signierte Uploads — serverseitig erzwungen.
- Battle-Lifecycle korrekt: `listening → open voting → vote → winner → champion`.
- Realtime-Subscriptions mit 2-Sekunden-Polling-Fallback.

**Features vorhanden:** Host-Control-Room, Sound Pool mit Tabs, Guest-Mobile-Flow,
OBS-Mode mit Cinematic-Sequenzen, Live-Feed, Reaktionen + Hype Bomb (ephemer),
Predictions + Battle Coins (client-seitig), Monetarisierungs-**Gerüst**.

**Bewusst NICHT vorhanden (Stand jetzt):**
- **Echte Zahlungen** — nur Mock-Ledger (`provider: "mock"`), Stripe-Naht ist
  vorbereitet, aber nicht angeschlossen.
- **Authentifizierung** — nur anonyme localStorage-Session, keine Accounts.
- Kein Rate-Limiting, keine Moderation, kein Error-Tracking, keine Tests außer
  der Engine-Simulation.
- **Noch nie `next build` in Produktion gelaufen** (Sandbox ohne Dependencies).

---

## 2. Gap-Analyse (Ist vs. Soll, nach Kategorie)

| Bereich | Ist | Soll für Live | Kritikalität |
|---|---|---|---|
| **Build/Deploy** | Nie gebaut, kein Hosting | Grüner `next build`+typecheck+lint, Vercel+Supabase-Prod, Domain, SSL | 🔴 Blocker |
| **Recht (DE/EU)** | Nichts | Impressum, Datenschutz (DSGVO), ToS, Cookie/Consent, **Copyright/DMCA** | 🔴 Blocker |
| **Abuse-Schutz** | Keine Limits | Rate-Limiting + Bot-Schutz (Turnstile) auf Room-Create/Submit/Vote | 🔴 Blocker |
| **Moderation** | Nur Host-DQ | Profanity-Filter, Report-Button, Block, Kill-Switch | 🔴 Blocker (Live-on-Stream!) |
| **Zahlungen** | Mock | Stripe Checkout + Webhooks; Payouts via Connect + KYC; USt/OSS; Widerruf | 🟠 (entfällt bei Free-Launch) |
| **Identität** | Anonym | Supabase Auth für Hosts/Creator (Voraussetzung für Payouts + Historie) | 🟠 (mit Phase 2) |
| **Timer-Robustheit** | Host-Tab treibt Auflösung | Host-unabhängig via pg_cron / Edge Function | 🟠 wichtig |
| **Realtime-Scale** | Refetch aller Tabellen pro Change | Snapshot-RPC (1 Call), Backoff, Lasttest 500–2000 Zuschauer | 🟠 wichtig |
| **Observability** | Keine | Sentry (Errors), Uptime-Monitor, Payment-Audit-Log | 🟠 wichtig |
| **Privacy (RLS)** | `payments` anon-lesbar | Payments nur Host (Server-Action); Alerts via Broadcast | 🟠 |
| **Tests** | Nur Engine-Sim | E2E (Playwright) Host/Guest/OBS, Integrationstests der Actions | 🟡 |
| **Performance** | @import-Fonts, volle Refetches | `next/font`, gezielte Updates, Bundle-Check | 🟡 |
| **i18n/Mobile-Host** | EN-only, Desktop-Host | DE-Lokalisierung, Host-Mobile-tauglich | 🟡 nice-to-have |

---

## 3. Soll-Zustand in Phasen

### Phase 0 — „Darf es überhaupt live?" (Launch-Blocker)
Ziel: kostenloser, sicherer, rechtssicherer öffentlicher Start.
1. **Produktion verifizieren:** `npm run build`, `tsc --noEmit`, `next lint`
   grün. Auf Vercel deployen, Supabase-Prod-Projekt, Env-Secrets, Domain + SSL.
2. **Migrationen sauber fahren:** `migration_all.sql` in Prod, danach auf
   Supabase-CLI-Migrationen umstellen (versioniert, reproduzierbar).
3. **Recht:** Impressum, Datenschutzerklärung (DSGVO — Supabase als
   Auftragsverarbeiter, AVV), Cookie/Consent-Hinweis für localStorage, **ToS mit
   Copyright-Haftungsübergang auf den Uploader + DMCA/Takedown-Prozess**.
4. **Abuse:** Rate-Limiting (z. B. Upstash Redis) auf `createRoom`, `submitDrop`,
   `castVote`, `mockPurchase`; Cloudflare **Turnstile** auf Room-Create + Submit.
5. **Moderation:** Wortfilter auf Titel/Name, „Melden"-Button, Host-Block,
   globaler Kill-Switch pro Raum. Wichtig, weil Inhalte **live gestreamt** werden.
6. **Privacy:** anon-SELECT auf `payments` entfernen; OBS-Alerts über Broadcast
   statt Tabellen-Read.
7. **Betrieb:** Sentry + Uptime-Monitoring, Supabase-PITR/Backups prüfen.
8. **Monetarisierung ausblenden** (Feature-Flag) → Stripe/USt/Payouts raus aus
   dem kritischen Pfad.

### Phase 1 — Zuverlässigkeit & Skalierung (echtes Event darf nicht brechen)
1. **Host-unabhängiger Timer:** Auto-Resolve bei Ablauf via `pg_cron`/Edge
   Function statt Host-Browser.
2. **Snapshot-RPC:** eine Postgres-Funktion liefert den ganzen Raum-State in
   einem Call; `useRoom` darauf umstellen (weniger Round-Trips, weniger DB-Last).
3. **Realtime-Last:** Polling mit Backoff, Verbindungs-Limits testen; Lasttest
   (k6/Artillery) für 500–2000 Zuschauer.
4. **CI/CD + Staging:** Pipeline (build → typecheck → test → deploy), separates
   Staging-Projekt.

### Phase 2 — Echte Monetarisierung (wenn Produkt validiert)
1. **Auth:** Supabase Auth für Hosts/Creator (anonyme Session → Account linkbar).
2. **Stripe:** Checkout + Webhooks an der bestehenden `mockPurchase`-Naht;
   Ledger-Form bleibt identisch. **Stripe Connect** für Creator-Auszahlungen (KYC).
3. **Steuer/Recht:** Stripe Tax (USt/OSS), Rechnungen, Refunds,
   Widerrufsrecht/Chargebacks.
4. Monetarisierungs-Flag anschalten.

### Phase 3 — Wachstum (aus Roadmap)
Profile, Follow, Creator-League, Hall of Fame, Battle Pass, öffentliche Events,
Battle-Royale-Modus, DE-Lokalisierung, Host-Mobile. Alles account-abhängig →
nach Phase 2.

---

## 4. Definition of Done — Live-Checkliste (Free-Launch)

- [ ] `next build` + `tsc --noEmit` + `next lint` grün, auf Vercel deployed
- [ ] Supabase-Prod: Migrationen gefahren, RLS geprüft, Backups/PITR aktiv
- [ ] Impressum, Datenschutz, ToS, Cookie-Hinweis online
- [ ] Copyright-/DMCA-Klausel + Takedown-Kontakt
- [ ] Rate-Limiting + Turnstile aktiv
- [ ] Wortfilter + Report + Block + Kill-Switch
- [ ] `payments` nicht mehr anon-lesbar
- [ ] Sentry + Uptime-Monitor scharf
- [ ] Monetarisierung per Flag aus
- [ ] 1 echter Test-Stream (Host + 20 Gäste + OBS) ohne Bruch durchgespielt

---

## 5. Konkrete nächste Schritte (diese Woche)

1. `next build` lokal grün bekommen (der einzige Punkt, den ich in der Sandbox
   nicht verifizieren konnte) — reale Blocker sichtbar machen.
2. Vercel + Supabase-Prod aufsetzen, `migration_all.sql` fahren, Smoke-Test.
3. Rechtstexte + Copyright-Klausel aufsetzen (ggf. mit Anwalt, wegen Musik-Live).
4. Rate-Limiting + Turnstile + Wortfilter einbauen (kleiner, klar umrissener PR).
5. Monetarisierungs-Feature-Flag einführen und für Launch auf „aus".

Danach: Phase 1 (Timer-Robustheit + Snapshot-RPC + Lasttest) als „macht das
Event stabil", bevor überhaupt an Stripe gedacht wird.
