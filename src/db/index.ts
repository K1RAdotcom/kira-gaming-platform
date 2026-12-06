import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = (): Pool => {
  if (!global._postgresPool) {
    const rawHost = process.env.SQL_HOST?.trim();
    const isSocketPath = Boolean(rawHost?.startsWith('/'));

    let host = rawHost;
    let port: number | undefined;
    if (rawHost && !isSocketPath) {
      const lastColon = rawHost.lastIndexOf(':');
      if (lastColon > 0) {
        const candidatePort = Number(rawHost.slice(lastColon + 1));
        if (Number.isInteger(candidatePort) && candidatePort > 0 && candidatePort <= 65535) {
          host = rawHost.slice(0, lastColon);
          port = candidatePort;
        }
      }
    }

    const isRemoteTcpHost =
      Boolean(host) && !isSocketPath && host !== 'localhost' && host !== '127.0.0.1';

    global._postgresPool = new Pool({
      host,
      ...(port ? { port } : {}),
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      ...(isRemoteTcpHost ? { ssl: { rejectUnauthorized: false } } : {}),
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });
