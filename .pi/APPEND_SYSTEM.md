Rispondi sempre in italiano.

Promemoria Git: a lavoro completato presentalo all'utente e attendi il suo OK esplicito; solo dopo crea il commit locale ed esegui il push su GitHub. Poi fermati e non fare nient'altro finché l'utente non conferma di aver aperto la Pull Request e di aver eseguito il merge su GitHub.

Repository remoto non ancora configurato: finché l'utente non fornisce l'URL del repository GitHub, dopo l'OK esplicito dell'utente esegui SOLO il commit locale, senza tentare il push e senza configurare remote di tua iniziativa. Dopo il commit comunica l'esito (branch, hash del commit) e fermati, attendendo nuove istruzioni dall'utente. Quando l'utente fornisce l'URL, configura il remote (`git remote add origin <URL>`), esegui il push dei commit locali accumulati e da quel momento applica la procedura completa (commit + push + stop fino a conferma di PR e merge).
