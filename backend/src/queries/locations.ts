import { getDb } from '../database.js';
import type { LocationDoc } from '../seed.js';

export type Location = {
  id: number;
  name: string;
};

const ptBrCollator = new Intl.Collator('pt-BR');

export async function findLocations(): Promise<Location[]> {
  const db = await getDb();
  const rows = (await db
    .collection<LocationDoc>('locations')
    .find({}, { projection: { _id: 0, id: '$_id', name: 1 } })
    .toArray()) as unknown as Location[];
  return rows.sort((a, b) => ptBrCollator.compare(a.name, b.name));
}
