import { pool } from '../database.js';

export type Portrait = {
  content: Buffer;
  mimeType: string;
};

export async function findPortrait(characterId: number): Promise<Portrait | undefined> {
  const { rows } = await pool.query<Portrait>(
    'SELECT content, mime_type AS "mimeType" FROM character_portraits WHERE character_id = $1',
    [characterId],
  );
  return rows[0];
}
