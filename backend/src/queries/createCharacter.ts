import { pool } from '../database.js';
import type { CreateCharacterInput, RegistrationCatalogs } from '../schemas/character.js';
import type { Portrait } from './portraits.js';

export type RegistrationConflicts = {
  characterExists: boolean;
  existingAbilities: string[];
};

export async function findRegistrationCatalogs(): Promise<RegistrationCatalogs> {
  const [locations, affiliations, categories, arcs] = await Promise.all([
    pool.query<{ id: number }>('SELECT id FROM locations'),
    pool.query<{ id: number }>('SELECT id FROM affiliations'),
    pool.query<{ id: number }>('SELECT id FROM nen_categories'),
    pool.query<{ id: number; startChapter: number }>('SELECT id, start_chapter AS "startChapter" FROM arcs'),
  ]);

  return {
    locationIds: new Set(locations.rows.map((row) => row.id)),
    affiliationIds: new Set(affiliations.rows.map((row) => row.id)),
    categoryIds: new Set(categories.rows.map((row) => row.id)),
    arcStartChapters: new Map(arcs.rows.map((row) => [row.id, row.startChapter])),
  };
}

export async function findRegistrationConflicts(
  firstName: string,
  lastName: string | null,
  abilityNames: string[],
): Promise<RegistrationConflicts> {
  const { rows } = await pool.query<RegistrationConflicts>(
    `
    SELECT
      EXISTS (
        SELECT 1
        FROM characters
        WHERE first_name = $1 AND last_name IS NOT DISTINCT FROM $2
      ) AS "characterExists",
      ARRAY(
        SELECT name
        FROM abilities
        WHERE name = ANY($3::text[])
      ) AS "existingAbilities"
    `,
    [firstName, lastName, abilityNames],
  );
  return rows[0];
}

export async function insertCharacter(data: CreateCharacterInput, portrait: Portrait | null): Promise<number> {
  const client = await pool.connect();
  let destroyClient = false;
  try {
    await client.query('BEGIN');

    const { rows: characterRows } = await client.query<{ id: number }>(
      `
      INSERT INTO characters (first_name, last_name, birth_date, sex, is_alive, birthplace_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id
      `,
      [data.firstName, data.lastName, data.birthDate, data.sex, data.isAlive, data.birthplaceId],
    );
    const characterId = characterRows[0].id;

    if (portrait) {
      await client.query(
        'INSERT INTO character_portraits (character_id, content, mime_type) VALUES ($1, $2, $3)',
        [characterId, portrait.content, portrait.mimeType],
      );
    }

    for (const nickname of data.nicknames) {
      await client.query('INSERT INTO character_nicknames (character_id, nickname) VALUES ($1, $2)', [
        characterId,
        nickname,
      ]);
    }

    for (const category of data.nenCategories) {
      await client.query(
        'INSERT INTO character_nen_categories (character_id, category_id, affinity_type) VALUES ($1, $2, $3)',
        [characterId, category.categoryId, category.affinityType],
      );
    }

    for (const affiliation of data.affiliations) {
      await client.query(
        `
        INSERT INTO affiliation_members (character_id, affiliation_id, role, joined_arc_id, left_arc_id)
        VALUES ($1, $2, $3, $4, $5)
        `,
        [characterId, affiliation.affiliationId, affiliation.role, affiliation.joinedArcId, affiliation.leftArcId],
      );
    }

    for (const arcId of data.arcIds) {
      await client.query('INSERT INTO character_arcs (character_id, arc_id) VALUES ($1, $2)', [characterId, arcId]);
    }

    const abilityIds: number[] = [];
    for (const ability of data.abilities) {
      const { rows: abilityRows } = await client.query<{ id: number }>(
        'INSERT INTO abilities (name, description, owner_id) VALUES ($1, $2, $3) RETURNING id',
        [ability.name, ability.description, characterId],
      );
      const abilityId = abilityRows[0].id;
      abilityIds.push(abilityId);

      if (ability.debutArcId !== null) {
        await client.query('INSERT INTO ability_arcs (ability_id, arc_id) VALUES ($1, $2)', [
          abilityId,
          ability.debutArcId,
        ]);
      }

      if (ability.isNen) {
        await client.query('INSERT INTO nen_abilities (ability_id, hatsu_type, aura_cost) VALUES ($1, $2, $3)', [
          abilityId,
          ability.hatsuType,
          ability.auraCost,
        ]);

        for (const categoryId of ability.categoryIds) {
          await client.query('INSERT INTO nen_ability_categories (nen_ability_id, category_id) VALUES ($1, $2)', [
            abilityId,
            categoryId,
          ]);
        }

        for (const condition of ability.conditions) {
          await client.query(
            'INSERT INTO nen_conditions (description, type, nen_ability_id) VALUES ($1, $2, $3)',
            [condition.description, condition.type, abilityId],
          );
        }
      }
    }

    for (const item of data.items) {
      const conjuredById = item.conjuredByIndex !== null ? abilityIds[item.conjuredByIndex] : null;
      const { rows: itemRows } = await client.query<{ id: number }>(
        `
        INSERT INTO items (name, description, is_nen, owner_id, conjured_by_id)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id
        `,
        [item.name, item.description, item.isNen, characterId, conjuredById],
      );
      const itemId = itemRows[0].id;

      if (item.debutArcId !== null) {
        await client.query('INSERT INTO item_arcs (item_id, arc_id) VALUES ($1, $2)', [itemId, item.debutArcId]);
      }
    }

    await client.query('COMMIT');
    return characterId;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      destroyClient = true;
    }
    throw error;
  } finally {
    client.release(destroyClient);
  }
}
