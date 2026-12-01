import type { Db } from 'mongodb';
import { getDb } from '../../src/database.js';

export async function withDatabaseCleanup(run: (database: Db) => Promise<void>) {
  const db = await getDb();
  try {
    await run(db);
  } finally {
    await Promise.all([
      db.collection<{ _id: number }>('characters').deleteMany({ _id: { $gt: 9 } }),
      db.collection<{ _id: number }>('character_portraits').deleteMany({ _id: { $gt: 9 } }),
      db.collection<{ _id: string; seq: number }>('counters').updateOne(
        { _id: 'characters' },
        { $set: { seq: 9 } },
        { upsert: true },
      ),
    ]);
  }
}
