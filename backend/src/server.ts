import { env } from './config/env.js';
import { initDatabase, closeDatabase } from './db/prisma.js';
import { ensureSchemaAndSeed } from './db/localPushAndSeed.js';
import { createApp } from './app.js';

async function bootstrap() {
  await initDatabase();
  if (env.useLocalPglite) {
    await ensureSchemaAndSeed();
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(
      `Teatro Backend avviato su http://localhost:${env.port} (localPglite=${env.useLocalPglite})`
    );
  });

  const shutdown = async () => {
    server.close();
    await closeDatabase();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('Errore avvio server:', err);
  process.exit(1);
});
