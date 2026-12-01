import { getDb } from '../database.js';
import type { AffiliationDoc } from '../seed.js';

export type Affiliation = {
  id: number;
  name: string;
  type: string;
};

const ptBrCollator = new Intl.Collator('pt-BR');

export async function findAffiliations(): Promise<Affiliation[]> {
  const db = await getDb();
  const rows = (await db
    .collection<AffiliationDoc>('affiliations')
    .find({}, { projection: { _id: 0, id: '$_id', name: 1, type: 1 } })
    .toArray()) as unknown as Affiliation[];
  return rows.sort((a, b) => ptBrCollator.compare(a.name, b.name));
}
