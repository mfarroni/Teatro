# Piano di Lavoro — Piattaforma Prenotazioni Teatrali

**Versione:** 1.1  
**Stato:** Da approvare  
**Basato su:** Specifiche consolidate in `docs/specifiche.md`

## Obiettivo Generale
Realizzare l'applicazione web completa per la gestione delle prenotazioni teatrali, coprendo tutti i ruoli (Ospite, Spettatore, Operatore, Amministratore) e rispettando i requisiti non funzionali (responsive, WCAG 2.1, sicurezza OWASP, prestazioni <2s, scalabilità).

## Suddivisione in Task Atomici (gruppati per dominio)

### 1. Frontend (React + TS + Tailwind)
1.1. **UI Catalogo Spettacoli** – pagina HomeCatalogPage con filtri genere/città, card spettacolo, lazy loading.  
1.2. **UI Mappa Posti** – componente SeatMapViewer interattivo, selezione posti, tooltip, gestione lock temporaneo; **nascondere posti riservati admin** (mostrare linea vuota/placeholder) per spettatore.  
1.3. **UI Carrello & Checkout** – CheckoutPage con riepilogo ordine dettagliato (nome/cognome acquirente, email, posti/data/ora per biglietto, campo sconto/voucher/abbonamento), tre azioni (annulla, conferma con scelta pagamento, modifica), selezione metodo di pagamento (botteghino vs carta di credito) basata sulle configurazioni dello spettacolo/replica, integrazione Stripe Elements.  
1.4. **UI Autenticazione** – LoginRegisterPage (email/password, OAuth Google), protezione rotte (ProtectedRoute).  
1.5. **UI Area Utente** – MyBookingsPage con elenco prenotazioni, download biglietto QR, richiesta rimborso, visualizzazione metodo di pagamento utilizzato.  
1.6. **UI Operatore** – OperatorPage con ricerca prenotazioni (aggiunto filtro per numero di cellulare), conferma pagamento botteghino, validazione QR.  
1.7. **UI Admin** – AdminPage con CRUD teatri, sale, mappa posti, spettacoli, repliche, listini, utenti, report incassi, export CSV; **gestione abbonamenti con validità data/ora**, **configurazione modalità di pagamento per spettacolo/replica** (due checkbox: botteghino, carta di credito).  
1.8. **Componenti UI condivisi** – Button, Input, Select, Modal, Badge, LoadingSpinner, ToastContainer, LanguageSwitcher.  
1.9. **Gestione Stato** – Zustand store per auth, carrello, filtri, notifiche in-app, metodo di pagamento selezionato.  
1.10. **Internazionalizzazione** – i18next con supporto IT/EN, switch lingua.  
1.11. **Test UI** – Vitest + Playwright per unit/UI e WCAG (axe-core).  
1.12. **Optimizzazione** – code splitting, lazy routes, prestazioni <2s (Lighthouse).  

### 2. Backend (Node.js/TS + Express + Prisma)
2.1. **Auth Service** – registrazione, login email/password, OAuth Google, JWT (access/refresh), middleware RBAC.  
2.2. **Teatro & Sala CRUD** – endpoints /api/teatri, /api/sale, gestione mappa posti (settori, prezzi, posti disabili/riservati).  
2.3. **Spettacolo & Replica CRUD** – endpoints /api/spettacoli, /api/repliche; **aggiunta campi**: `paymentMethods` (bitmask o JSON per botteghino e carta di credito), default botteghino=true; **abbonamenti**: tabella con `validFrom`, `validTo` (data/ora).  
2.4. **Booking Service** – lock posto (15min), creazione prenotazione ospite/utente, applicazione sconti, gestione pagamento Stripe (PaymentIntent + webhook); **memorizzare metodo di pagamento scelto**, **nome acquirente (singolo o per biglietto)**, **email**, **eventuali sconto/voucher/abbonamento applicati**.  
2.5. **Pagamenti Stripe** – route webhook, gestione successful pagamento, rimborso, gestione coupon/voucher/abbonamento.  
2.6. **Operatore Endpoints** – ricerca prenotazioni (filtro per cellulare), conferma pagamento botteghino, validazione QR, blocco doppio ingresso.  
2.7. **Admin Endpoints** – report incassi (aggregati per data, teatro, spettacolo), export CSV con neutralizzazione formula injection; endpoint per gestire abbonamenti e modalità di pagamento.  
2.8. **Notifiche** – provider in-app + email mock (DevEmailLog) per dev, integrazione reale in prod (SendGrid/SMTP opzionale).  
2.9. **Middleware di Sicurezza** – Helmet, rate limiting, CORS, validation con Zod, sanitization input.  
2.10. **Test Funzionali** – Vitest + Supertest per tutti gli endpoint, copertura >90%.  
2.11. **Test di Sicurezza** – OWASP Top 10 (access control, IDOR, injection, auth misconfig, ecc.) con script dedicato.  
2.12. **Documentazione API** – Swagger/OpenAPI autogenerata (opzionale).  

### 3. Database (PostgreSQL + Prisma)
3.1. **Schema DB** – tabelle: Teatri, Sale, Posti (con settore, prezzo, disabile, riservato), Spettacoli, Repliche, Prenotazioni, Pagamenti, Utenti, Ruoli, CodiciPromo, Voucher, Abbonamenti (con `validFrom`, `validTo`), Notifiche.  
3.2. **Migrazioni Prisma** – file di migrazione per creazione schema, seed iniziale (teatri di esempio, ruoli base).  
3.3. **Indici & Ottimizzazioni** – indice su posti disponibili per replica, su prenotazioni per utente/data, su pagamenti per webhook idempotent, indice su cellulare in tabella prenotazioni (per ricerca operatore).  
3.4. **Scripts di Seed** – dati di demo per sviluppo e testing.  
3.5. **Backup & Migrazione** – procedura di dump/ripristino per Neon, script di migrazione automatica in CI.  

### 4. UI/UX & Accessibilità
4.1. **Wireframe** – flussi utente: catalog → mappa posti → checkout → conferma (Figma o sketch); includere nuovo riepilogo ordine con campi nome/email per biglietto, selezione pagamento, azioni annulla/conferma/modifica.  
4.2. **Stile & Design Token** – Tailwind configurazione colori, tipografia, spaziature, dark mode.  
4.3. **WCAG 2.1 AA** – audit con axe-core su tutti i componenti principali (SeatMapViewer, CheckoutPage, Admin forms), correzioni di contraste, focus order, ARIA labels.  
4.4. **Responsive** – breakpoint mobile/tablet/desktop, test su dispositivi reali.  
4.5. **Usabilità** – test di pensiero ad alta voce (script) su flusso prenotazione ospite e utente, includendo scelta pagamento e riepilogo ordine.  

### 5. QA & Testing
5.1. **Piano Test** – definizione casi di test funzionali (aggiornati per nuovi requisiti: posti riservati nascosti, modalità pagamento per replica, riepilogo ordine, ricerca cellulare operatore) e di sicurezza (docs/test-sicurezza.md).  
5.2. **Automazione** – script npm test per backend e frontend, CI su GitHub Actions.  
5.3. **Report** – generazione report di cobertura (nyc) e di test UI (Playwright report).  
5.4. **Regressione** – mantenimento di suite di test per evitare regressioni su nuovi feature.  

### 6. DevOps & CI/CD
6.1. **Dockerfile** – immagini multi‑stage per frontend (vite build) e backend (node produzione).  
6.2. **GitHub Actions** – workflow: lint → test → build → deploy preview (Vercel for frontend, Render for backend).  
6.3. **Environment Variabili** – gestione segreti (Stripe keys, JWT secret, DB URL) tramite GitHub Secrets.  
6.4. **Monitoraggio** – health check endpoint, log strutturato (pino), integrazione con Sentry (opzionale).  
6.5. **Deploy** – produzione su Vercel (frontend) e Render (backend) con DNS custom.  

## Dipendenze Critiche
- Il **frontend** dipende dagli endpoint API definiti dal backend (es. `/api/spettacoli?genre=&city=` per catalogo, `/api/posti/lock` per selezione posti, `/api/payment/create-intent` per checkout, `/api/repliche/:id` per leggere modalità di pagamento consentite).  
- Il **backend** richiede lo schema DB definitivo (migrazioni Prisma) prima di poter eseguire i test di sicurezza e funzionali.  
- Il **UI/UX** necessita dei mockup dei componenti (SeatMapViewer con placeholder per posti riservati, CheckoutPage con riepilogo dettagliato, Admin form per spettacolo/replica con checkbox pagamento, form abbonamento con date/time).  
- Il **DevOps** aspetta che sia frontend che backend siano buildabili e testabili prima di attivare la pipeline CI/CD.  

## Stime di Sforzo (giorni-uomo indicative)
| Area | Effort (gg) |
|------|-------------|
| Frontend | 14 (+2 per nuovi UI e logica di riepilogo ordine) |
| Backend | 12 (+2 per nuovi campi DB, logica pagamento, ricerca cellulare) |
| Database | 4 (+1 per nuovi indici e tabella abbonamenti estesa) |
| UI/UX | 5 (+1 per audit aggiuntivi sui nuovi flussi) |
| QA/Test | 6 (+1 per casi di test nuovi) |
| DevOps | 3 |
| **Totale** | **44** |

## Prossimi Passi
1. **Approvazione del Piano** – chiedere conferma scritta all'utente (`APPROVO IL PIANO`).  
2. **Avvio Ciclo 1** – esplosione e allineamento degli obiettivi (task assegnati, rischi, dipendenze).  
3. **Proseguire con Cicli 2 e 3** secondo il workflow obbligatorio.  
---
*Nota: Questo piano è soggetto a revisione dopo l'approvazione dell'utente e dopo eventuali osservazioni emerse nei cicli di elaborazione.*