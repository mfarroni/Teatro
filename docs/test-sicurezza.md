# Report Test di Sicurezza (OWASP Top 10 & CIS)

**Esecuzione automatica:** `npm --prefix backend test` (`tests/security.test.ts`)  
**Esito ultimo run:** SUPERATO (9/9 test di sicurezza)

| ID Test | Categoria OWASP / CIS | Verifica Eseguita | Esito |
|---|---|---|---|
| `TS-01` | A01 Broken Access Control | Verifica RBAC su `/api/admin/*` e `/api/operator/*` per utenti anonimi (401) e Spettatori (403) | SUPERATO |
| `TS-02` | A01 IDOR | Impedito accesso e rimborso di ordini di altri utenti o ordini ospite senza `guestAccessToken` | SUPERATO |
| `TS-03` | A04 Insecure Design | Prezzi e sconti ricalcolati esclusivamente lato server da DB; campi `totalCents`/`discountCents` del client ignorati | SUPERATO |
| `TS-04` | Race Condition / Concorrenza | Richieste parallele sullo stesso posto producono esattamente `200` + `409` tramite transazione atomica | SUPERATO |
| `TS-05` | A02 / A07 Auth & Crypto | Password salvate con `bcrypt` (mai in chiaro, mai esposte in JSON), JWT manomesso rifiutato (`401`) | SUPERATO |
| `TS-06` | A03 Injection / XSS | Schema Zod rifiuta URL `javascript:alert(1)` nell'upload/associazione immagine sala (`400`) | SUPERATO |
| `TS-07` | CSV Formula Injection | Celle inizianti per `=`, `+`, `-`, `@` neutralizzate con prefisso sicuro `'` nell'export CSV | SUPERATO |
| `TS-08` | A05 Security Misconfiguration | Header `Helmet` (`x-content-type-options: nosniff`, `x-frame-options`) verificati | SUPERATO |
| `TS-09` | A08 Data Integrity | Endpoint webhook Stripe rifiuta chiamate prive di firma valida (`400`) | SUPERATO |
