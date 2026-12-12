import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getLocalPglite, initDatabase } from './prisma.js';
import { seedDatabaseIfEmpty } from './seedData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function ensureSchemaAndSeed(skipSeed = false) {
  const localPglite = getLocalPglite();
  if (localPglite) {
    const check = await localPglite.query<{ exists: boolean }>(
      `SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'User'
      ) AS exists;`
    );

    if (!check.rows[0]?.exists) {
      const migrationPath = path.resolve(
        __dirname,
        '../../prisma/migrations/0001_init/migration.sql'
      );
      const sql = fs.readFileSync(migrationPath, 'utf8');
      await localPglite.exec(sql);
    }
  }

  if (!skipSeed) {
    await seedDatabaseIfEmpty();
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  initDatabase()
    .then(() => ensureSchemaAndSeed(false))
    .then(() => {
      console.log('Database PGlite locale inizializzato e popolato con successo.');
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
