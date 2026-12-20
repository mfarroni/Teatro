# Specifiche per la gestione dei teatri

## Requisito funzionale
- L'amministratore deve poter cancellare un teatro e tutte le informazioni relative (spettacoli, prenotazioni, posti, ecc.).
- Dopo la cancellazione, l'amministratore deve poter ricreare la piantina esatta delle poltrone (teatro con stessa configurazione).
- Gli spettatori non devono vedere i posti dei teatri cancellati quando navigano l'applicazione.
- Se uno spettatore ha riservato posti in un teatro che successivamente viene cancellato, la prenotazione deve rimanere visibile allo spettatore (storico) ma i posti non devono essere più disponibili per nuove prenotazioni.

## Requisiti non funzionali
- Operazioni di cancellazione devono essere atomiche e rispettare l'integrità referenziale del database.
- L'accesso alla funzione di cancellazione è riservato agli amministratori (controllo tramite ruolo/autorizzazione).
- La risposta all'utente deve essere tempestiva (< 2s).
- La soluzione deve essere testata con unit test, integration test e test di sicurezza (OWASP).
- Il design deve essere responsive e accessibile (WCAG 2.1).

## Attori
- Amministratore/Teatro: gestisce teatri, spettacoli, posti, prenotazioni.
- Spettatore: visualizza spettacoli disponibili, prenota posti, vede storico prenotazioni.

## Accettazione
1. L'amministratore può selezionare un teatro e confermare la cancellazione; tutti i dati correlati vengono rimossi dal DB.
2. Dopo cancellazione, il teatro non appare più nella lista dei teatri disponibili per la prenotazione.
3. L'amministratore può ricreare un teatro con la stessa piantina posti (stesso numero di fila e posti per fila).
4. Gli spettatori che avevano prenotato posti in un teatro cancellato vedono ancora la prenotazione nello storico, ma i posti non sono più selezionabili per nuove prenotazioni.
5. Le API di cancellazione restituiscono appropriate codici di stato (200 OK, 403 Forbidden per non admin, 404 Not Found se teatro inesistente).