import type { PoolClient } from 'pg';
import { vi } from 'vitest';
import { pool } from '../../src/database.js';

export async function inRolledBackTransaction(run: (client: PoolClient) => Promise<void>) {
  const client = await pool.connect();
  let lastQuery: Promise<unknown> = Promise.resolve();
  let savepointNumber = 0;

  const enqueue = (text: string, values?: unknown[]) => {
    const result = lastQuery.then(() => client.query(text, values));
    lastQuery = result.catch(() => undefined);
    return result;
  };

  const appQuery = vi.spyOn(pool, 'query').mockImplementation(((text: string, values?: unknown[]) =>
    enqueue(text, values)) as typeof pool.query);

  const appConnect = vi.spyOn(pool, 'connect').mockImplementation((async () => {
    let activeSavepoint: string | null = null;
    return {
      query: (text: string, values?: unknown[]) => {
        const command = text.trim().toUpperCase();
        if (command === 'BEGIN') {
          savepointNumber += 1;
          activeSavepoint = `app_tx_${savepointNumber}`;
          return enqueue(`SAVEPOINT ${activeSavepoint}`);
        }
        if (command === 'COMMIT' && activeSavepoint) {
          const name = activeSavepoint;
          activeSavepoint = null;
          return enqueue(`RELEASE SAVEPOINT ${name}`);
        }
        if (command === 'ROLLBACK' && activeSavepoint) {
          const name = activeSavepoint;
          activeSavepoint = null;
          return enqueue(`ROLLBACK TO SAVEPOINT ${name}`);
        }
        return enqueue(text, values);
      },
      release: () => {},
    } as unknown as PoolClient;
  }) as typeof pool.connect);

  try {
    await client.query('BEGIN');
    await run(client);
  } finally {
    await lastQuery;
    appConnect.mockRestore();
    appQuery.mockRestore();
    await client.query('ROLLBACK');
    client.release();
  }
}
