import { pool } from '../database.js';

export type Location = {
  id: number;
  name: string;
};

export async function findLocations() {
  const { rows } = await pool.query<Location>(`
    SELECT id, name
    FROM locations
    ORDER BY name
  `);
  return rows;
}
