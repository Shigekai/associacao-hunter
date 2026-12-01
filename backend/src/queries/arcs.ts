import { getDb } from '../database.js';
import type { ArcDoc } from '../seed.js';

export type Arc = {
  id: number;
  name: string;
  startChapter: number;
  endChapter: number | null;
};

export async function findArcs(): Promise<Arc[]> {
  const db = await getDb();
  return db
    .collection<ArcDoc>('arcs')
    .find({}, { projection: { _id: 0, id: '$_id', name: 1, startChapter: 1, endChapter: 1 } })
    .sort({ startChapter: 1, _id: 1 })
    .toArray() as unknown as Promise<Arc[]>;
}
