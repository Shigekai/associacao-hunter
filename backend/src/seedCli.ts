import 'dotenv/config';
import { MongoClient } from 'mongodb';
import { seedDatabase } from './seed.js';

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('Missing environment variable: DATABASE_URL');
    process.exit(1);
  }

  const client = new MongoClient(databaseUrl, { serverSelectionTimeoutMS: 10000 });

  try {
    await client.connect();
    const db = client.db();
    await seedDatabase(db);
    console.log(`Seeded MongoDB database "${db.databaseName}" successfully.`);
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
