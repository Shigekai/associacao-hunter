import { MongoClient, type Db } from 'mongodb';
import { config } from './config.js';

let client: MongoClient | null = null;
let connectPromise: Promise<MongoClient> | null = null;

function isTopologyClosed(mongoClient: MongoClient): boolean {
  const topology = (mongoClient as unknown as { topology?: { isDestroyed?: () => boolean } }).topology;
  return Boolean(topology?.isDestroyed?.());
}

export async function getDb(): Promise<Db> {
  if (client && !isTopologyClosed(client)) {
    if (connectPromise) {
      await connectPromise;
    }
    return client.db();
  }

  const nextClient = new MongoClient(
    config.databaseUrl,
    config.databaseUrl.includes('serverSelectionTimeoutMS') ? {} : { serverSelectionTimeoutMS: 5000 },
  );
  client = nextClient;
  connectPromise = nextClient.connect().catch(async (error) => {
    client = null;
    connectPromise = null;
    await nextClient.close().catch(() => undefined);
    throw error;
  });

  await connectPromise;
  return nextClient.db();
}

export async function closeDatabase(): Promise<void> {
  const activeClient = client;
  client = null;
  connectPromise = null;
  if (activeClient) {
    await activeClient.close();
  }
}
