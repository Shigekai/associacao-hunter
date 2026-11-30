import { describe, expect, it } from 'vitest';
import { pool } from '../src/database.js';
import { inRolledBackTransaction } from './mocks/database.js';
import { characterIds } from './mocks/seed.js';

describe('database', () => {
  it('returns DATE values as YYYY-MM-DD text', async () => {
    const { rows } = await pool.query(`SELECT '1987-05-05'::date AS day`);

    expect(rows[0].day).toBe('1987-05-05');
  });
});

describe('character_portraits', () => {
  it('holds a JPEG portrait for each seeded character', async () => {
    const { rows } = await pool.query(
      'SELECT p.mime_type FROM characters c LEFT JOIN character_portraits p ON p.character_id = c.id',
    );

    expect(rows.map((row) => row.mime_type)).toEqual(Array(9).fill('image/jpeg'));
  });

  it('rejects a MIME type outside JPEG, PNG and WebP', async () => {
    await inRolledBackTransaction(async (client) => {
      await expect(
        client.query(`UPDATE character_portraits SET mime_type = 'image/gif' WHERE character_id = $1`, [
          characterIds['Gon'],
        ]),
      ).rejects.toMatchObject({ code: '23514' });
    });
  });

  it('deletes the portrait with its character', async () => {
    await inRolledBackTransaction(async (client) => {
      const { rows } = await client.query(`INSERT INTO characters (first_name) VALUES ('Teste') RETURNING id`);
      const characterId = rows[0].id;
      await client.query(
        `INSERT INTO character_portraits (character_id, content, mime_type) VALUES ($1, '\\x00', 'image/png')`,
        [characterId],
      );

      await client.query('DELETE FROM characters WHERE id = $1', [characterId]);

      const portraits = await client.query('SELECT 1 FROM character_portraits WHERE character_id = $1', [characterId]);
      expect(portraits.rowCount).toBe(0);
    });
  });
});
