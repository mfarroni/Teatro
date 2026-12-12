# Registro Test Funzionali e Non-Regressione

**Esecuzione automatica:** `npm --prefix backend test` e `npm --prefix frontend test`  
**Esito ultimo run:** SUPERATO (20/20 test Backend + 3/3 test Frontend UI/WCAG)

| ID Test | Requisito | Descrizione | File di Test | Esito |
|---|---|---|---|---|
| `TF-01` | RF-01 | Registrazione, login Email/Password e lettura profilo `/auth/me` | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-02` | RF-02 | Login OAuth Google (simulatore locale dev) | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-03` | RF-05, RF-06, RF-07, RF-08 | Admin crea Teatro, Sala e configura Mappa con settori, immagine sala, posti disabili e posti riservati | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-04` | RF-09, RF-10, RF-11 | Admin crea Spettacolo e Replica con prezzi custom; catalogo filtra per genere e città | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-05` | RF-08, RF-12 | Posti riservati dall'admin risultano `ADMIN_RESERVED` e non prenotabili | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-06` | RF-13 | Lock temporaneo di 15 minuti impedisce selezione simultanea ad altro utente (409) | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-07` | RF-13 | Scadenza automatica lock dopo 15 minuti e riapertura posto | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-08` | RF-14 | Applicazione Codice Promo, Voucher e Abbonamento con riduzione corretta | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-09` | RF-03, RF-15, RF-16, RF-17 | Checkout Ospite con Stripe e generazione biglietti nominativi individuali | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-10` | RF-14, RF-16 | Acquisto Abbonamento e prenotazione con Capogruppo unico (`GROUP_LEADER`) | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-11` | RF-15, RF-20, RF-21 | Prenotazione al Botteghino resta riservata; Operatore ricerca e conferma incasso | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-12` | RF-22 | Operatore valida biglietto QR (check-in) e blocca doppio ingresso (409) | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-13` | RF-18 | Annullamento/rimborso entro 10 giorni dall'acquisto sullo stesso canale | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-14` | RF-18 | Rifiuto rimborso oltre 10 giorni dall'acquisto | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-15` | RF-18, RF-23 | Rimborso al botteghino sullo stesso canale `BOX_OFFICE` e rilascio posti | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-16` | RF-19 | Generazione notifiche in-app e log email simulate (`DevEmailLog`) | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-17` | RF-24, RF-25 | Report incassi aggregati Admin ed export CSV | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-18` | RF-26 | Elenco utenti Admin senza esposizione password hash | `backend/tests/functional.test.ts` | SUPERATO |
| `TF-UI-01` | RNF-01 | Cambio lingua dinamico `IT`/`EN` tramite `LanguageSwitcher` | `frontend/src/tests/ui.test.tsx` | SUPERATO |
| `TF-UI-02` | RNF-03 | Accessibilità WCAG mappa posti `SeatMapViewer` e blocco posti riservati admin | `frontend/src/tests/ui.test.tsx` | SUPERATO |
| `TF-UI-03` | RF-17 | Rendering biglietto digitale `TicketCard` con nominativo e QR SVG | `frontend/src/tests/ui.test.tsx` | SUPERATO |
