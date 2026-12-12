# PalcoReale — Piattaforma Prenotazioni Teatrali

Applicazione web full-stack multi-teatro e multi-sala per la gestione delle prenotazioni teatrali, progettata con separazione netta tra **logica applicativa/API** e **strato di presentazione UI** per consentire personalizzazioni grafiche sicure (es. tramite Antigravity).

## Stack & Target Cloud
- **Frontend (`frontend/`):** React 18 + TypeScript + Vite + Tailwind CSS + Zustand + React Query → **Vercel** (`frontend/vercel.json`)
- **Backend (`backend/`):** Node.js + Express + TypeScript + Prisma ORM + Zod → **Render** (`backend/render.yaml`)
- **Database:** PostgreSQL → **Neon** (in cloud) · **PGlite** (simulato in locale senza Docker né PostgreSQL installato)
- **Pagamenti:** Stripe (con simulatore locale automatico quando `STRIPE_SECRET_KEY` non è impostata)

## Avvio Locale (Modalità Simulata — Zero Docker / Zero Postgres)

1. **Installa le dipendenze:**
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```
2. **Inizializza e popola il DB PostgreSQL locale simulato (`PGlite`):**
   ```bash
   npm run db:init:local
   ```
3. **Avvia Backend e Frontend (in due terminali):**
   ```bash
   npm run dev:backend   # http://localhost:4000
   npm run dev:frontend  # http://localhost:5173
   ```

### Account Demo Precaricati (Seed)
- **Amministratore:** `admin@palcoreale.it` / `Admin123!`
- **Operatore Biglietteria:** `operatore@palcoreale.it` / `Operator123!`
- **Spettatore:** `spettatore@palcoreale.it` / `Spettatore123!`
- **Codici demo al checkout:** Promo `TEATRO20` (-20%), Voucher `GIFT50` (€50,00)

## Test Automatizzati & Build
```bash
npm test
npm run build
```

## Deploy Cloud (Vercel + Render + Neon)
1. **Neon:** crea un database PostgreSQL e copia la `DATABASE_URL` (`?sslmode=require`).
2. **Render (`backend/`):** collega il repository con root `backend/` (vedi `backend/render.yaml`), imposta `USE_LOCAL_PGLITE=false`, `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
3. **Vercel (`frontend/`):** collega il repository con root `frontend/`, imposta `VITE_API_URL=https://<tuo-backend>.onrender.com/api`.
