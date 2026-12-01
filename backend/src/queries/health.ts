import { getDb } from '../database.js';

export async function pingDatabase() {
  const db = await getDb();
  await db.command({ ping: 1 });
}
