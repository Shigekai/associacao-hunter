import type { PoolClient } from 'pg';
import { pool } from '../../src/database.js';

export async function inRolledBackTransaction(run: (client: PoolClient) => Promise<void>) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await run(client);
  } finally {
    await client.query('ROLLBACK');
    client.release();
  }
}
