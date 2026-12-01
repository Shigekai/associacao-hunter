import { MongoClient } from 'mongodb';
import { seedDatabase } from '../src/seed.js';

export async function setup() {
  const databaseUrl = new URL(process.env.TEST_DATABASE_URL!);
  const databaseName = databaseUrl.pathname.slice(1);
  // The database is dropped below, so refuse anything that is not a test database.
  if (!databaseName.endsWith('_test')) {
    throw new Error(`TEST_DATABASE_URL must name a database ending in _test, got "${databaseName}"`);
  }

  const client = new MongoClient(databaseUrl.href, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  try {
    const db = client.db(databaseName);
    await db.dropDatabase();
    await seedDatabase(db);
  } finally {
    await client.close();
  }
}
