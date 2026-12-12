Rispondi sempre in italiano.

Promemoria Git: a lavoro completato presentalo all'utente e attendi il suo OK esplicito; solo dopo crea il commit locale ed esegui il push su GitHub. Poi fermati e non fare nient'altro finché l'utente non conferma di aver aperto la Pull Request e di aver eseguito il merge su GitHub.

Repository remoto non ancora configurato: finché l'utente non fornisce l'URL del repository GitHub, dopo l'OK esplicito dell'utente esegui SOLO il commit locale, senza tentare il push e senza configurare remote di tua iniziativa. Dopo il commit comunica l'esito (branch, hash del commit) e fermati, attendendo nuove istruzioni dall'utente. Quando l'utente fornisce l'URL, configura il remote (`git remote add origin <URL>`), esegui il push dei commit locali accumulati e da quel momento applica la procedura completa (commit + push + stop fino a conferma di PR e merge).

Acquisizione delle specifiche e avanzamento dei lavori:
1. Il Team Leader acquisisce le specifiche dall'utente utilizzando il metodo dell'intervista strutturata (domande mirate per chiarire requisiti funzionali, non funzionali, vincoli, priorità e criteri di accettazione).
2. Al termine dell'intervista, tutte le specifiche raccolte devono essere salvate e caricate in un file dedicato (es. `docs/specifiche.md`).
3. Solo dopo aver completato e salvato le specifiche nel file dedicato, il Team Leader può passare alla definizione del PIANO di lavoro da sottoporre all'approvazione dell'utente.
4. Una volta ottenuto l'OK esplicito dell'utente sul PIANO, i lavori procedono in autonomia secondo il workflow previsto fino al completamento del terzo ciclo (Ciclo 3/3) e alla presentazione finale del lavoro all'utente (seguita poi dalla procedura Git di consegna).
5. Ogni volta che chiedi un'approvazione o un OK all'utente, indica sempre esplicitamente come e cosa deve scrivere per confermare (es. `scrivi APPROVO IL PIANO`, `scrivi OK AL COMMIT`).
