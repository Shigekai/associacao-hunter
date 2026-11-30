import type { PoolClient } from 'pg';
import { vi } from 'vitest';
import { pool } from '../../src/database.js';

export async function inRolledBackTransaction(run: (client: PoolClient) => Promise<void>) {
  const client = await pool.connect();
  let lastQuery: Promise<unknown> = Promise.resolve();
  const appQuery = vi.spyOn(pool, 'query').mockImplementation(((text: string, values?: unknown[]) => {
    const result = lastQuery.then(() => client.query(text, values));
    lastQuery = result.catch(() => undefined);
    return result;
  }) as typeof pool.query);
  try {
    await client.query('BEGIN');
    await run(client);
  } finally {
    await lastQuery;
    appQuery.mockRestore();
    await client.query('ROLLBACK');
    client.release();
  }
}
