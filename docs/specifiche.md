# Specifiche raccolte per lo script di setup sviluppo (Windows PowerShell)

## 1. Linguaggio/piattaforma
- File batch (Windows PowerShell) `.ps1`

## 2. Percorso di salvatamento
- `scripts/setup-dev.ps1` (relativo alla radice del progetto)

## 3. Contenuto desiderato
- Indicare quale modello OpenRouter usare (es. `nemotron-3-super-120b-a12b`)
- Comandi per installare le dipendenze (Node.js, Python, Docker, ecc.)
- Passi per clonare il repository (se necessario) – al momento non richiesto, ma includeremo placeholder
- Creare il file `.env` con le variabili necessarie (chiavi OpenRouter, Stripe, ecc.) – al momento non richiesto, ma includeremo placeholder
- Comandi per avviare il frontend e il backend in modalità sviluppo
- Eventuali controlli di versione (es. `node --version`, `docker version`) – **NO** (non richiesto)
- Suggerire altri modelli OpenRouter gratuiti oltre a `nemotron-3-super-120b-a12b` (es. `mistralai/mixtral-8x7b-instruct`, `google/gemma-7b-it`)
- Livello di dettaglio: script molto commentato (ogni riga spiegata)
- Vincoli: verificare se strumenti come Docker, Git sono già presenti e saltare l’installazione se già presenti (l’utente ha già Git)

## 4. Modelli OpenRouter da menzionare
- `nemotron-3-super-120b-a12b` (preferito per non consumare credito)
- `mistralai/mixtral-8x7b-instruct`
- `google/gemma-7b-it`

## 5. Note aggiuntive
- Lo script deve essere eseguibile in PowerShell con privilegi di amministratore se necessario per l’installazione di software.
- Deve fornire messaggi chiari all’utente su ogni passo.
- Deve uscire con codice di errore appropriato se qualche passo fondamentale fallisce.
