# Piano di lavoro (Ciclo 1)

## Task atomici
1. **Backend - API DELETE /teatri/:id** (eliminazione logica con cascade, controlli autorizzazione) - Backend Specialist
2. **Backend - API POST /teatri** (ricreazione teatro con stessa piantina) - Backend Specialist
3. **Backend - Middleware di autorizzazione admin** - Backend Specialist
4. **Frontend - Componente amministratore: elenco teatri con pulsante elimina e ricrea** - Frontend Specialist
5. **Frontend - Modale di conferma eliminazione** - Frontend Specialist
6. **Frontend - UI spettatore: lista teatri disponibili (escludere cancellati) e storico prenotazioni** - Frontend Specialist
7. **Database - Aggiunta colonna `deleted_at` (soft delete) oppure flag `active` nella tabella `teatri`; gestione cascade su posti e spettacoli** - Database Specialist
8. **Database - Migrazione SQL per aggiungere colonna e impostare valori di default** - Database Specialist
9. **UI/UX - Wireframe flusso amministratore (eliminazione, conferma, ricreazione)** - UI/UX Designer
10. **UI/UX - Wireframe spettatore (lista teatri, storico prenotazioni)** - UI/UX Designer
11. **QA - Casi di test: eliminazione admin riuscita, tentativo non admin, verifica posti non visibili, storico prenotazioni mantenuto** - QA Tester
12. **DevOps - Aggiornare Dockerfile se necessario, aggiungere step di migrazione al pipeline** - DevOps Engineer
13. **Security - Verifica OWASP: autorizzazione, SQL injection, data exposure** - Security Specialist

## Dipendenze critiche
- Le API frontend dipendono dagli endpoint definiti dal backend.
- Il frontend deve sapere se un teatro è `deleted_at` null o no per filtrarlo.
- Il database migration deve essere eseguita prima che il backend utilizzi la nuova colonna.
- I test di sicurezza presuppongono l'esistenza degli endpoint.

## Prime decisioni architetturali
- Usiamo soft delete (`deleted_at TIMESTAMP NULL`) anziché hard delete per mantenere riferimento nelle prenotazioni esistenti.
- Stato globale gestito con React Query (per dati teatri e prenotazioni).
- Autenticazione JWT con ruolo `admin` verificato via middleware Express.
- Le mappe posti sono gestite nella tabella `posti` con chiave esterna a `teatri`; la ricreazione duplica i posti dal teatro sorgente (se esiste) o da un template.
