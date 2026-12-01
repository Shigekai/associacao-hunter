import { getDb } from '../database.js';
import type { NenCategoryDoc } from '../seed.js';

export type NenCategory = {
  id: number;
  name: string;
};

export async function findNenCategories(): Promise<NenCategory[]> {
  const db = await getDb();
  return db
    .collection<NenCategoryDoc>('nen_categories')
    .find({}, { projection: { _id: 0, id: '$_id', name: 1 } })
    .sort({ _id: 1 })
    .toArray() as unknown as Promise<NenCategory[]>;
}
