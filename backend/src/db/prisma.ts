import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PrismaClient } from '@prisma/client';
import { PrismaPGlite } from 'pglite-prisma-adapter';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { env } from '../config/env.js';

let prismaInstance: PrismaClient | null = null;
let pgliteInstance: PGlite | null = null;
let pgPool: pg.Pool | null = null;

export async function initDatabase(overrideDataDir?: string): Promise<PrismaClient> {
  if (prismaInstance) {
    return prismaInstance;
  }

  if (env.useLocalPglite || overrideDataDir) {
    const dir = overrideDataDir ?? env.pgliteDataDir;
    if (!dir || dir === 'memory://') {
      pgliteInstance = new PGlite();
    } else {
      const resolved = path.resolve(dir);
      fs.mkdirSync(resolved, { recursive: true });
      pgliteInstance = new PGlite(resolved);
    }
    await pgliteInstance.waitReady;
    const adapter = new PrismaPGlite(pgliteInstance);
    prismaInstance = new PrismaClient({ adapter });
  } else {
    pgPool = new pg.Pool({ connectionString: env.databaseUrl });
    const adapter = new PrismaPg(pgPool);
    prismaInstance = new PrismaClient({ adapter });
  }

  await prismaInstance.$connect();
  return prismaInstance;
}

export function getPrisma(): PrismaClient {
  if (!prismaInstance) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return prismaInstance;
}

export function getLocalPglite(): PGlite | null {
  return pgliteInstance;
}

export async function closeDatabase(): Promise<void> {
  if (prismaInstance) {
    await prismaInstance.$disconnect();
    prismaInstance = null;
  }
  if (pgliteInstance) {
    await pgliteInstance.close();
    pgliteInstance = null;
  }
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
}
