# Specifiche di Progetto — Piattaforma Prenotazioni Teatrali

**Stato:** Consolidato da intervista strutturata  
**Versione:** 1.0  
**Target Deploy:** Vercel (Frontend) · Render (Backend) · Neon (PostgreSQL)  
**Ambiente Locale:** Simulato (nessuna dipendenza obbligatoria da Docker o PostgreSQL locale)

---

## 1. Visione e Contesto
Applicazione web responsive, multilingua e ad alta accessibilità per la gestione completa delle prenotazioni teatrali multi-teatro e multi-sala.  
La piattaforma consente agli spettatori (registrati o ospiti) di esplorare spettacoli, visualizzare la mappa interattiva della sala, selezionare i posti con blocco temporaneo, pagare tramite Stripe (con codici sconto, voucher o abbonamenti) oppure prenotare con pagamento al botteghino, ottenere biglietti digitali nominativi o di gruppo con QR code e richiedere annullamento/rimborso.  
Consente inoltre agli Operatori di biglietteria di verificare prenotazioni, incassare al botteghino e validare i biglietti, e agli Amministratori di configurare teatri, sale, mappe personalizzate (anche con immagine complessiva di riferimento), spettacoli, repliche, listini prezzi, posti riservati, utenti, promozioni e report incassi.

---

## 2. Architettura Target e Principi Strutturali

### 2.1 Stack Tecnologico
- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Zustand / TanStack React Query + i18n (`react-i18next`).
- **Backend:** Node.js + Express + TypeScript + Prisma ORM + Zod (validazione).
- **Database:** PostgreSQL (Neon in cloud).
- **Pagamenti:** Stripe (Checkout / PaymentIntent + Webhook + Refund API).
- **Autenticazione:** JWT (Access + Refresh token / HttpOnly cookie o Bearer sicuro), OAuth 2.0 (Google), Guest checkout via token/codice ordine sicuro.
- **Test e Qualità:** Vitest (unit/integration), Supertest (API), Playwright (E2E/accessibilità), ESLint + Prettier.
- **CI/CD:** GitHub Actions + configurazioni deploy per Vercel e Render.

### 2.2 Modalità Ambiente Locale Simulato (Zero Docker / Zero Postgres locale)
- **Database locale:** PostgreSQL emulato in locale (es. `@electric-sql/pglite` o adattatore compatibile Prisma) avviabile con un solo comando `npm run dev` senza installare PostgreSQL o Docker, mantenendo pieno allineamento con lo schema PostgreSQL destinato a Neon.
- **Servizi esterni simulati in dev (switch via `.env`):**
  - **Stripe Mock / Sandbox:** simulatore locale completo di pagamento, webhook e rimborso quando le chiavi Stripe reali non sono configurate.
  - **OAuth Mock:** provider di sviluppo per testare il flusso di login Google in locale.
  - **Notifiche Email Mock:** log strutturato + endpoint/anteprima locale delle email inviate + notifiche in-app persistenti su DB.

### 2.3 Principio di Disaccoppiamento Grafico (Modificabilità UI sicura)
- **Separazione rigorosa tra logica e presentazione:**
  - La logica di business, le chiamate API (`services/`), lo stato globale (`store/`), gli hook (`hooks/`), le traduzioni (`i18n/`) e i contratti tipizzati (`types/`) devono risiedere in moduli indipendenti dal markup grafico.
  - I componenti di presentazione (`components/ui/`, `components/layout/`, `pages/`) ricevono dati e callback tipizzati e usano design token centralizzati (Tailwind CSS + variabili CSS).
  - Obiettivo: permettere restyling grafici futuri (anche tramite strumenti esterni come Antigravity) sostituendo stili o viste senza compromettere API, stato, validazioni o flussi di prenotazione.

---

## 3. Ruoli e Permessi

| Ruolo | Descrizione | Permessi principali |
|---|---|---|
| **Ospite (Visitatore anonimo)** | Utente non autenticato | Sfoglia catalogo spettacoli/teatri, visualizza mappe e disponibilità, effettua prenotazioni/acquisti come ospite (con email di contatto), visualizza ordine via link/codice sicuro. |
| **Spettatore** | Utente registrato (Email+Password o Google OAuth) | Tutto ciò che fa l'Ospite + area personale con storico prenotazioni, visualizzazione posti prenotati, download/visualizzazione biglietti QR, richiesta annullamento/rimborso, gestione abbonamenti, notifiche in-app. |
| **Operatore** | Personale di sala / botteghino | Ricerca e verifica prenotazioni, conferma pagamento al botteghino (passaggio a pagato), validazione biglietti/QR all'ingresso (check-in), eventuale gestione rimborso al botteghino. |
| **Amministratore** | Gestore completo della piattaforma | CRUD Teatri, CRUD Sale, editor mappa posti (settori, prezzi, posti disabili, immagine complessiva sala, posti riservati/bloccati dall'admin), CRUD Spettacoli e Repliche, listini custom per replica, gestione Utenti e Ruoli, gestione Codici sconto / Voucher / Abbonamenti, Report incassi con filtri ed export CSV/PDF. |

---

## 4. Requisiti Funzionali (RF)

### 4.1 Autenticazione e Profilo
- **RF-01 Registrazione e Login Email/Password:** registrazione con verifica formato email, password robusta (hash Argon2/bcrypt), login con JWT.
- **RF-02 Login Social (OAuth):** supporto Google OAuth (con simulatore locale in dev).
- **RF-03 Prenotazione come Ospite:** acquisto senza registrazione obbligatoria fornendo nome, cognome ed email per consegna biglietti e ricevuta.
- **RF-04 Gestione Ruoli e RBAC:** controllo accessi lato API e UI per Spettatore, Operatore, Amministratore.

### 4.2 Gestione Teatri, Sale e Mappe (Admin)
- **RF-05 Gestione Multi-Teatro:** l'amministratore crea, modifica ed elimina teatri (nome, indirizzo, città, descrizione, contatti).
- **RF-06 Gestione Multi-Sala:** ogni teatro può avere una o più sale (nome sala, capienza, note di accessibilità).
- **RF-07 Configurazione Mappa Sala:** l'amministratore configura la mappa dei posti per ciascuna sala:
  - definizione file/colonne o posizionamento in griglia/coordinate dei posti (fila, numero/etichetta);
  - assegnazione a **settori / fasce di prezzo** (es. Platea, Palchi, Galleria) con colori distintivi;
  - marcatura dei **posti dedicati disabili** (e accompagnatori);
  - caricamento/associazione di un'**immagine complessiva della sala** (planimetria o vista di riferimento visualizzabile sia in editor sia agli utenti).
- **RF-08 Posti Riservati dall'Amministratore:** l'amministratore può contrassegnare specifici posti (a livello di sala o singola replica) come *riservati/bloccati* (es. omaggi, stampa, uso interno); tali posti risultano **non acquistabili / occupati** agli occhi degli spettatori.

### 4.3 Catalogo Spettacoli, Repliche e Listini
- **RF-09 Gestione Spettacoli e Repliche:** CRUD spettacoli (titolo, descrizione multilingua, genere, durata, cast/regia, locandina) e relative repliche (teatro, sala, data/ora inizio).
- **RF-10 Listini Prezzi Customizzabili:** l'amministratore può personalizzare il prezzo di ciascun settore per la sala e sovrascriverlo per la singola replica/spettacolo.
- **RF-11 Catalogo Pubblico con Ricerca e Filtri:** ricerca per titolo/artista, filtro per teatro, città, genere, intervallo date, accessibilità; caricamento rapido e viste responsive.

### 4.4 Selezione Posti, Blocco Temporaneo e Checkout
- **RF-12 Mappa Interattiva Spettatore:** visualizzazione dei posti liberi, occupati (inclusi quelli riservati dall'admin), bloccati temporaneamente, per settore e posti disabili, con legenda chiara e accessibile da tastiera/screen reader.
- **RF-13 Lock Temporaneo di 15 Minuti:** alla selezione/avvio checkout, i posti vengono riservati temporaneamente per **15 minuti** (`expires_at`), con countdown visibile all'utente e rilascio automatico alla scadenza o all'annullamento del carrello; prevenzione di doppie prenotazioni (concorrenza/transazioni atomiche DB).
- **RF-14 Codici Sconto, Voucher e Abbonamenti:**
  - applicazione di **codici promozionali** (percentuale o importo fisso, validità temporale, limite utilizzi);
  - utilizzo di **voucher** (credito/valore residuo);
  - utilizzo di **abbonamenti** (pass/carnet a numero di ingressi scalabili su più spettacoli, acquistabili e gestibili dall'utente e configurabili dall'admin).
- **RF-15 Modalità di Pagamento:**
  - **Pagamento online con Stripe:** supporto pagamento carta tramite Stripe (e mock locale in dev) con gestione webhook per conferma asincrona sicura.
  - **Pagamento al botteghino:** lo spettatore conferma la prenotazione scegliendo il pagamento in cassa; i posti passano allo stato *riservato in attesa di pagamento al botteghino* e **restano riservati fino allo spettacolo** (non scadono dopo 15 minuti).
- **RF-16 Intestazione Biglietti:** prima dell'emissione, lo spettatore sceglie:
  - **Nominativi individuali:** un nome/cognome distinto per ciascun biglietto acquistato; oppure
  - **Capogruppo unico:** un unico nome/cognome riportato su tutti i biglietti della prenotazione.

### 4.5 Biglietti, Annullamenti, Rimborsi e Notifiche
- **RF-17 Generazione Biglietti Digitali:** emissione di biglietti dopo conferma pagamento (o anteprima prenotazione botteghino con stato *Da pagare*), completi di codice univoco, QR code, teatro, sala, data/ora, settore, fila/posto, nome spettatore/capogruppo; pagina dedicata e versione stampabile/PDF.
- **RF-18 Regola di Annullamento e Rimborso (10 giorni dall'acquisto):**
  - lo spettatore può annullare una prenotazione e richiedere rimborso **entro 10 giorni dalla data di acquisto** (purché la richiesta avvenga **prima dell'inizio dello spettacolo**).
  - Il rimborso avviene **sullo stesso canale del pagamento**: rimborso automatico/tracciato tramite **Stripe** per ordini pagati con Stripe; rimborso registrato al **botteghino** per ordini pagati in cassa.
  - A rimborso/annullamento completato, i posti tornano immediatamente disponibili (salvo eventuali blocchi admin).
- **RF-19 Notifiche:** invio notifiche (email mock in locale / SMTP o provider in cloud + centro notifiche in-app) per conferma prenotazione, emissione biglietti, promemoria/stato pagamento botteghino, conferma annullamento e rimborso.

### 4.6 Pannello Operatore (Biglietteria e Accessi)
- **RF-20 Verifica Prenotazioni:** ricerca rapida per codice ordine, email, nome spettatore o scansione/inserimento codice QR.
- **RF-21 Conferma Pagamento al Botteghino:** l'operatore registra l'avvenuto incasso in cassa (contanti/POS fisico), sbloccando l'emissione definitiva dei biglietti validi.
- **RF-22 Validazione Biglietti (Check-in):** l'operatore valida il biglietto/QR all'ingresso (prevenzione doppio ingresso, segnalazione biglietto annullato o non pagato).
- **RF-23 Gestione Rimborso Botteghino:** l'operatore può registrare l'erogazione del rimborso al botteghino per ordini pagati in cassa entro i termini di legge/regolamento (10 giorni dall'acquisto prima dello spettacolo).

### 4.7 Pannello Amministratore e Reportistica
- **RF-24 Dashboard e Report Incassi:** visualizzazione incassi totali e per periodo, per teatro, per sala, per spettacolo e per canale di pagamento (Stripe vs Botteghino), tasso di occupazione e rimborsi emessi.
- **RF-25 Esportazione Report:** esportazione dei report incassi e liste presenze in formato **CSV** (e vista/stampa **PDF**).
- **RF-26 Gestione Utenti e Promozioni:** elenco utenti, cambio ruolo, attivazione/disattivazione, creazione e monitoraggio codici sconto, voucher e piani di abbonamento.

---

## 5. Requisiti Non Funzionali (RNF)

- **RNF-01 Multilingua (i18n):** interfaccia completa in **Italiano (`it`)** e **Inglese (`en`)** con selettore lingua persistente e struttura file dizionari facilmente estendibile ad altre lingue.
- **RNF-02 Design e UX:** grafica teatrale moderna, curata ed estremamente accattivante, responsive (mobile-first: smartphone, tablet, desktop), feedback chiari su timer, stati posti e checkout.
- **RNF-03 Accessibilità (WCAG 2.1 AA):** navigazione completa da tastiera (inclusa la selezione dei posti), contrasto colori conforme, etichette ARIA corrette, testi alternativi e gestione focus su modali/drawer.
- **RNF-04 Sicurezza (OWASP Top 10):**
  - protezione contro SQL Injection (Prisma parametrizzato), XSS, CSRF;
  - validazione rigorosa input lato server (Zod);
  - rate limiting su login, checkout e API pubbliche;
  - header di sicurezza (`helmet`), gestione sicura CORS e segreti in `.env` (mai committati);
  - verifica firma webhook Stripe e prevenzione IDOR (controllo proprietà ordine/biglietto);
  - transazioni DB atomiche con controllo concorrenza per impedire race condition sui posti.
- **RNF-05 Prestazioni:** caricamento pagine principali < 2 secondi, query ottimizzate con indici DB su repliche/posti/prenotazioni, paginazione catalogo e report.
- **RNF-06 Manutenibilità e Modularità UI:** codice TypeScript strict, separazione netta tra UI e logica applicativa, test automatizzati di non-regressione etichettati.

---

## 6. Criteri di Accettazione Trasversali
1. Ogni flusso critico (registrazione/OAuth/guest, configurazione teatro-sala-mappa, lock 15', pagamento Stripe e botteghino, biglietti nominali/capogruppo con QR, rimborso entro 10 gg sullo stesso canale, validazione operatore, report admin) è coperto da test funzionali etichettati (`TF-*`) e test di sicurezza (`TS-*`).
2. L'app si avvia completamente in locale con database simulato senza richiedere Docker né PostgreSQL installato, ed è predisposta tramite variabili d'ambiente per il deploy su Vercel (Frontend), Render (Backend) e Neon (PostgreSQL).
3. Le modifiche future al solo strato visivo/CSS/componenti di presentazione possono essere effettuate senza toccare i servizi API, gli store o gli schemi dati.

---

## 7. Convenzione di Approvazione Utente
Ogni volta che il Team Leader richiede all'utente un'approvazione o una conferma (es. approvazione del piano di lavoro, approvazione di un aggiornamento del piano o OK al commit/push finale), deve sempre indicare in modo esplicito **come e cosa scrivere** per confermare (ad esempio: `scrivi APPROVO IL PIANO` oppure `scrivi OK AL COMMIT`).
