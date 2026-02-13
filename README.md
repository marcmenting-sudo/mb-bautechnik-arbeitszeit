# MB Bautechnik – Arbeitszeit App (Magic Link)

MVP-Web-App (Next.js) mit **Supabase Magic Link**.

## Features
- **Admin**: nur `info@mbbautechnik.de` (änderbar via `ADMIN_EMAIL`)
- Admin kann **Mitarbeiter anlegen** (Einladung per Magic Link)
- Mitarbeiter erfassen **Start/Ende**, **Baustelle als Freitext**
- Pause wird nach **ArbZG automatisch vorgeschlagen**: >6–9h = 30 min, >9h = 45 min
- **Wöchentliche + monatliche Reports** (API Endpoints) mit einfachem PDF (pdf-lib) und Versand per Resend

## Quickstart (lokal)
1. ZIP entpacken
2. In dem Ordner:
   ```bash
   npm install
   cp .env.example .env.local
   ```
3. `.env.local` ausfüllen (siehe unten)
4. Start:
   ```bash
   npm run dev
   ```
5. Öffnen: http://localhost:3000

## Supabase Setup
1. Neues Supabase Projekt erstellen
2. **SQL Editor** → `supabase/schema.sql` ausführen
3. **Authentication → Providers → Email**:
   - Magic Link aktivieren
4. **URL Configuration**:
   - Site URL: lokal `http://localhost:3000` (später deine Vercel URL)
   - Redirect URLs: `http://localhost:3000/**` und später `https://<dein-domain>/**`

## Env Variablen
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_ADMIN_EMAIL=info@mbbautechnik.de` (für Client-Routing)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (nur serverseitig, nicht in den Browser!)
- `ADMIN_EMAIL=info@mbbautechnik.de`
- Resend:
  - `RESEND_API_KEY`
  - `REPORT_FROM_EMAIL` (z.B. `reports@mbbautechnik.de`)
- `CRON_SECRET` optional: schützt Cron Endpoints

## Hosting (Vercel)
1. Projekt zu GitHub hochladen
2. Vercel → neues Projekt → Repo auswählen
3. Env Variablen in Vercel setzen (aus `.env.local`)
4. Deploy → du bekommst eine URL, die du weiterleiten kannst

## Cron (wöchentlich/monatlich)
Die Endpoints:
- `POST /api/cron/weekly`
- `POST /api/cron/monthly`

Empfohlen: Vercel Cron → ruft diese URLs auf, mit Header `x-cron-secret: <CRON_SECRET>`.

## Admin Flow
- Admin loggt sich ein (Magic Link)
- Admin öffnet `/app` → wird automatisch nach `/app/admin` geroutet
- Dort: Mitarbeiter einladen (Name + E-Mail), Report-Empfänger setzen

