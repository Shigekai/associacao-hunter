import type { PoolClient } from 'pg';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { config } from '../src/config.js';
import { maxPortraitBytes } from '../src/middlewares/uploadPortrait.js';
import { inRolledBackTransaction } from './mocks/database.js';
import { affiliationIds, arcIds, categoryIds, locationIds } from './mocks/seed.js';

const validToken = `Bearer ${config.adminToken}`;
const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const webpBytes = Buffer.from('RIFF\x24\x00\x00\x00WEBPVP8 ', 'latin1');

const registrationTables = [
  'characters',
  'character_nicknames',
  'character_portraits',
  'affiliation_members',
  'character_arcs',
  'character_nen_categories',
  'abilities',
  'nen_abilities',
  'nen_conditions',
  'nen_ability_categories',
  'ability_arcs',
  'items',
  'item_arcs',
] as const;

async function countAllTables(client: PoolClient) {
  const counts: Record<string, number> = {};
  for (const table of registrationTables) {
    const { rows } = await client.query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM ${table}`);
    counts[table] = rows[0].count;
  }
  return counts;
}

function fullCharacterPayload() {
  return {
    firstName: '  Kite  ',
    lastName: '  ',
    nicknames: ['Caçador de Feras', 'Discípulo de Ging'],
    birthDate: '1974-01-01',
    sex: 'Masculino',
    isAlive: true,
    birthplaceId: locationIds['Ilha da Baleia'],
    nenCategories: [
      { categoryId: categoryIds['Materialização'], affinityType: 'Principal' },
      { categoryId: categoryIds['Intensificação'], affinityType: 'Secundária' },
    ],
    affiliations: [
      {
        affiliationId: affiliationIds['Associação Hunter'],
        role: 'Hunter de Contrato',
        joinedArcId: arcIds['Exame Hunter'],
        leftArcId: arcIds['Formigas Quimera'],
      },
    ],
    arcIds: [arcIds['Exame Hunter'], arcIds['Formigas Quimera']],
    abilities: [
      {
        name: 'Palhaço Maluco',
        description: 'Roleta que conjura uma entre nove armas aleatórias',
        debutArcId: arcIds['Formigas Quimera'],
        isNen: true,
        hatsuType: 'Objeto materializado',
        auraCost: 3,
        categoryIds: [categoryIds['Materialização'], categoryIds['Intensificação']],
        conditions: [
          { description: 'Arma escolhida aleatoriamente', type: 'Restrição' },
          { description: 'Desaparece apenas após o uso', type: 'Custo' },
        ],
      },
      {
        name: 'Rastreamento em Floresta',
        description: 'Localiza animais raros sem uso de Nen',
        debutArcId: arcIds['Exame Hunter'],
        isNen: false,
      },
    ],
    items: [
      {
        name: 'Foice da Morte Silenciosa',
        description: 'Arma número 2 conjurada pela roleta',
        isNen: true,
        conjuredByIndex: 0,
        debutArcId: arcIds['Formigas Quimera'],
      },
    ],
  };
}

describe('POST /characters', () => {
  it('requires a valid Bearer token and writes nothing on 401', async () => {
    await inRolledBackTransaction(async (client) => {
      const before = await countAllTables(client);

      const missing = await request(app)
        .post('/characters')
        .field('data', JSON.stringify({ firstName: 'Wing' }));
      const wrong = await request(app)
        .post('/characters')
        .set('Authorization', `Bearer ${'f'.repeat(64)}`)
        .field('data', JSON.stringify({ firstName: 'Wing' }));

      expect(missing.status).toBe(401);
      expect(missing.body).toEqual({ error: 'Token inválido' });
      expect(wrong.status).toBe(401);
      expect(wrong.body).toEqual({ error: 'Token inválido' });
      expect(await countAllTables(client)).toEqual(before);
    });
  });

  it('creates a full character across all 13 tables with a PNG portrait', async () => {
    await inRolledBackTransaction(async (client) => {
      const response = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field('data', JSON.stringify(fullCharacterPayload()))
        .attach('portrait', pngBytes, { filename: 'kite.png', contentType: 'image/png' });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({ id: expect.any(Number) });

      const characterId = response.body.id as number;
      const sheet = await request(app).get(`/characters/${characterId}`);
      expect(sheet.status).toBe(200);
      expect(sheet.body.character).toMatchObject({
        id: characterId,
        firstName: 'Kite',
        lastName: null,
        nicknames: ['Caçador de Feras', 'Discípulo de Ging'],
        birthDate: '1974-01-01',
        sex: 'Masculino',
        isAlive: true,
        birthplace: 'Ilha da Baleia',
        hasPortrait: true,
      });
      expect(sheet.body.nen.categories).toEqual([
        { name: 'Materialização', affinityType: 'Principal' },
        { name: 'Intensificação', affinityType: 'Secundária' },
      ]);
      expect(sheet.body.affiliations).toEqual([
        {
          name: 'Associação Hunter',
          type: 'Organização',
          role: 'Hunter de Contrato',
          joinedArc: 'Exame Hunter',
          leftArc: 'Formigas Quimera',
          isActive: false,
        },
      ]);
      expect(sheet.body.arcs.map((arc: { name: string }) => arc.name)).toEqual(['Exame Hunter', 'Formigas Quimera']);
      expect(sheet.body.abilities).toEqual([
        {
          name: 'Palhaço Maluco',
          description: 'Roleta que conjura uma entre nove armas aleatórias',
          hatsuType: 'Objeto materializado',
          auraCost: 3,
          categories: ['Intensificação', 'Materialização'],
          conditions: [
            { description: 'Arma escolhida aleatoriamente', type: 'Restrição' },
            { description: 'Desaparece apenas após o uso', type: 'Custo' },
          ],
        },
        {
          name: 'Rastreamento em Floresta',
          description: 'Localiza animais raros sem uso de Nen',
          hatsuType: null,
          auraCost: null,
          categories: [],
          conditions: [],
        },
      ]);
      expect(sheet.body.items).toEqual([
        {
          name: 'Foice da Morte Silenciosa',
          description: 'Arma número 2 conjurada pela roleta',
          isNen: true,
          conjuredBy: 'Palhaço Maluco',
          categories: ['Intensificação', 'Materialização'],
        },
      ]);

      const portrait = await request(app).get(`/characters/${characterId}/portrait`);
      expect(portrait.status).toBe(200);
      expect(portrait.headers['content-type']).toBe('image/png');
      expect(portrait.body).toEqual(pngBytes);

      const abilityArcs = await client.query(
        `
        SELECT a.name, aa.arc_id AS "arcId"
        FROM ability_arcs aa
        JOIN abilities a ON a.id = aa.ability_id
        WHERE a.owner_id = $1
        ORDER BY a.name
        `,
        [characterId],
      );
      expect(abilityArcs.rows).toEqual([
        { name: 'Palhaço Maluco', arcId: arcIds['Formigas Quimera'] },
        { name: 'Rastreamento em Floresta', arcId: arcIds['Exame Hunter'] },
      ]);

      const itemArcs = await client.query(
        `
        SELECT i.name, ia.arc_id AS "arcId"
        FROM item_arcs ia
        JOIN items i ON i.id = ia.item_id
        WHERE i.owner_id = $1
        `,
        [characterId],
      );
      expect(itemArcs.rows).toEqual([{ name: 'Foice da Morte Silenciosa', arcId: arcIds['Formigas Quimera'] }]);
    });
  });

  it('creates a minimal character with only firstName', async () => {
    await inRolledBackTransaction(async () => {
      const response = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field('data', JSON.stringify({ firstName: 'Wing' }));

      expect(response.status).toBe(201);
      expect(response.body).toEqual({ id: expect.any(Number) });

      const sheet = await request(app).get(`/characters/${response.body.id}`);
      expect(sheet.status).toBe(200);
      expect(sheet.body).toMatchObject({
        character: {
          firstName: 'Wing',
          lastName: null,
          nicknames: [],
          birthDate: null,
          sex: null,
          isAlive: true,
          birthplace: null,
          hasPortrait: false,
        },
        nen: { categories: [] },
        abilities: [],
        items: [],
        affiliations: [],
        arcs: [],
      });
    });
  });

  it('reports all validation errors together in fields by path', async () => {
    await inRolledBackTransaction(async (client) => {
      const before = await countAllTables(client);

      const response = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field(
          'data',
          JSON.stringify({
            firstName: '   ',
            nenCategories: [
              { categoryId: categoryIds['Intensificação'], affinityType: 'Principal' },
              { categoryId: categoryIds['Transmutação'], affinityType: 'Principal' },
            ],
            affiliations: [
              {
                affiliationId: affiliationIds['Associação Hunter'],
                role: 'Membro',
                joinedArcId: arcIds['Formigas Quimera'],
                leftArcId: arcIds['Exame Hunter'],
              },
            ],
            abilities: [
              {
                name: 'Golpe Duplicado',
                description: 'Primeira versão',
                isNen: true,
                auraCost: 7,
                conditions: [{ description: 'Algo', type: 'Inexistente' }],
              },
              {
                name: 'Golpe Duplicado',
                description: 'Segunda versão',
                isNen: false,
              },
            ],
            items: [
              {
                name: 'Espada',
                description: 'Lâmina comum',
                isNen: false,
                conjuredByIndex: 0,
              },
            ],
          }),
        );

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Dados inválidos');
      expect(Object.keys(response.body.fields).sort()).toEqual([
        'abilities.0.auraCost',
        'abilities.0.conditions.0.type',
        'abilities.1.name',
        'affiliations.0.leftArcId',
        'firstName',
        'items.0.conjuredByIndex',
        'nenCategories.1.affinityType',
      ]);
      expect(response.body.fields).toMatchObject({
        'abilities.0.auraCost': 'Use um valor de 1 a 5',
        'affiliations.0.leftArcId': 'A saída não pode ser antes da entrada',
        'nenCategories.1.affinityType': 'Só uma categoria pode ser Principal',
      });
      expect(await countAllTables(client)).toEqual(before);
    });
  });

  it('rejects NUL bytes, invalid calendar dates, Nen fields on non-Nen abilities, and invalid conjuredByIndex', async () => {
    await inRolledBackTransaction(async () => {
      const response = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field(
          'data',
          JSON.stringify({
            firstName: 'Kite\0Extra',
            birthDate: '2024-02-30',
            nicknames: ['A', 'A'],
            abilities: [
              {
                name: 'Sem Nen',
                description: 'Com campo de Nen indevido',
                isNen: false,
                auraCost: 2,
                hatsuType: 'Ataque',
              },
            ],
            items: [
              {
                name: 'Arco',
                description: 'Aponta para habilidade que não é de Nen',
                isNen: true,
                conjuredByIndex: 0,
              },
              {
                name: 'Arco',
                description: 'Nome repetido e índice fora da lista',
                isNen: true,
                conjuredByIndex: 5,
              },
            ],
          }),
        );

      expect(response.status).toBe(400);
      expect(response.body.fields).toMatchObject({
        firstName: expect.any(String),
        birthDate: expect.any(String),
        'nicknames.1': expect.any(String),
        'abilities.0.auraCost': expect.any(String),
        'abilities.0.hatsuType': expect.any(String),
        'items.0.conjuredByIndex': 'Opção inválida',
        'items.1.name': expect.any(String),
        'items.1.conjuredByIndex': 'Opção inválida',
      });
    });
  });

  it('rejects non-multipart requests and malformed JSON in data', async () => {
    const nonMultipart = await request(app)
      .post('/characters')
      .set('Authorization', validToken)
      .send({ firstName: 'Wing' });
    const badJson = await request(app)
      .post('/characters')
      .set('Authorization', validToken)
      .field('data', '{not-json');

    expect(nonMultipart.status).toBe(400);
    expect(nonMultipart.body.fields).toHaveProperty('data');
    expect(badJson.status).toBe(400);
    expect(badJson.body.fields).toHaveProperty('data');
  });

  it('rejects portraits larger than 2 MB and disguised text files, and accepts JPEG and WebP by signature', async () => {
    await inRolledBackTransaction(async () => {
      const oversized = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field('data', JSON.stringify({ firstName: 'Oversized' }))
        .attach('portrait', Buffer.alloc(maxPortraitBytes + 1, 0xff), {
          filename: 'big.jpg',
          contentType: 'image/jpeg',
        });

      expect(oversized.status).toBe(400);
      expect(oversized.body.fields.portrait).toBe('Use JPEG, PNG ou WebP até 2 MB');

      const fakePng = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field('data', JSON.stringify({ firstName: 'Disguised' }))
        .attach('portrait', Buffer.from('not really a png'), {
          filename: 'fake.png',
          contentType: 'image/png',
        });

      expect(fakePng.status).toBe(400);
      expect(fakePng.body.fields.portrait).toBe('Use JPEG, PNG ou WebP até 2 MB');

      const highBitNonWebp = Buffer.from([0xd2, 0xc9, 0xc6, 0xc6, 0x00, 0x00, 0x00, 0x00, 0xd7, 0xc5, 0xc2, 0xd0]);
      const fakeWebp = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field('data', JSON.stringify({ firstName: 'DisguisedWebp' }))
        .attach('portrait', highBitNonWebp, {
          filename: 'fake.webp',
          contentType: 'image/webp',
        });

      expect(fakeWebp.status).toBe(400);
      expect(fakeWebp.body.fields).toHaveProperty('portrait');

      const jpeg = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field('data', JSON.stringify({ firstName: 'Biscuit' }))
        .attach('portrait', jpegBytes, { filename: 'photo.bin', contentType: 'application/octet-stream' });

      expect(jpeg.status).toBe(201);
      const jpegPortrait = await request(app).get(`/characters/${jpeg.body.id}/portrait`);
      expect(jpegPortrait.headers['content-type']).toBe('image/jpeg');
      expect(jpegPortrait.body).toEqual(jpegBytes);

      const webp = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field('data', JSON.stringify({ firstName: 'Morel', birthDate: '0050-01-01' }))
        .attach('portrait', webpBytes, { filename: 'morel.webp', contentType: 'image/webp' });

      expect(webp.status).toBe(201);
      const webpPortrait = await request(app).get(`/characters/${webp.body.id}/portrait`);
      expect(webpPortrait.headers['content-type']).toBe('image/webp');
      expect(webpPortrait.body).toEqual(webpBytes);
    });
  });

  it('returns 409 with all character and ability name conflicts at once', async () => {
    await inRolledBackTransaction(async () => {
      const response = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field(
          'data',
          JSON.stringify({
            firstName: 'Gon',
            lastName: 'Freecss',
            abilities: [
              { name: 'Jajanken', description: 'Conflito 1', isNen: false },
              { name: 'Bungee Gum', description: 'Conflito 2', isNen: false },
            ],
          }),
        );

      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        error: 'Conflito de dados',
        fields: {
          firstName: 'Já existe um hunter com esse nome',
          'abilities.0.name': 'Já existe uma habilidade com esse nome',
          'abilities.1.name': 'Já existe uma habilidade com esse nome',
        },
      });

      const nullLastName = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field('data', JSON.stringify({ firstName: 'Kurapika', lastName: null }));

      expect(nullLastName.status).toBe(409);
      expect(nullLastName.body.fields).toEqual({
        firstName: 'Já existe um hunter com esse nome',
      });
    });
  });

  it('returns 400 Opção inválida for non-existent catalog options before 409 and writes nothing', async () => {
    await inRolledBackTransaction(async (client) => {
      const before = await countAllTables(client);

      const response = await request(app)
        .post('/characters')
        .set('Authorization', validToken)
        .field(
          'data',
          JSON.stringify({
            firstName: 'Gon',
            lastName: 'Freecss',
            birthplaceId: 9999,
            nenCategories: [{ categoryId: 9999, affinityType: 'Principal' }],
            affiliations: [
              {
                affiliationId: 9999,
                role: 'Membro',
                joinedArcId: 9999,
              },
            ],
            arcIds: [9999],
          }),
        );

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Dados inválidos',
        fields: {
          birthplaceId: 'Opção inválida',
          'nenCategories.0.categoryId': 'Opção inválida',
          'affiliations.0.affiliationId': 'Opção inválida',
          'affiliations.0.joinedArcId': 'Opção inválida',
          'arcIds.0': 'Opção inválida',
        },
      });
      expect(await countAllTables(client)).toEqual(before);
    });
  });

  it('rolls back all 13 tables when an error happens mid-transaction', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await inRolledBackTransaction(async (client) => {
        const before = await countAllTables(client);
        const originalQuery = client.query.bind(client);
        const querySpy = vi.spyOn(client, 'query').mockImplementation(((text: unknown, values?: unknown) => {
          if (typeof text === 'string' && text.includes('INSERT INTO items')) {
            return Promise.reject(new Error('simulated failure mid-transaction'));
          }
          return originalQuery(text as never, values as never);
        }) as typeof client.query);

        try {
          const response = await request(app)
            .post('/characters')
            .set('Authorization', validToken)
            .field('data', JSON.stringify(fullCharacterPayload()))
            .attach('portrait', pngBytes, { filename: 'kite.png', contentType: 'image/png' });

          expect(response.status).toBe(500);
          expect(response.body).toEqual({ error: 'Erro interno do servidor' });
        } finally {
          querySpy.mockRestore();
        }

        expect(await countAllTables(client)).toEqual(before);
      });
    } finally {
      consoleError.mockRestore();
    }
  });
});
