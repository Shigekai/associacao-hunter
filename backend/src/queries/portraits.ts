import { getDb } from '../database.js';
import type { CharacterPortraitDoc } from '../seed.js';

export type Portrait = {
  content: Buffer;
  mimeType: string;
};

export async function findPortrait(characterId: number): Promise<Portrait | undefined> {
  const db = await getDb();
  const doc = await db
    .collection<CharacterPortraitDoc>('character_portraits')
    .findOne({ _id: characterId }, { projection: { _id: 0, content: 1, mimeType: 1 } });

  if (!doc) {
    return undefined;
  }

  return {
    content: Buffer.from(doc.content.buffer.subarray(0, doc.content.position)),
    mimeType: doc.mimeType,
  };
}
