import { readFile } from 'node:fs/promises';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { withDatabaseCleanup } from './mocks/database.js';
import { characterIds } from './mocks/seed.js';

const gonPortraitPath = `/characters/${characterIds['Gon']}/portrait`;

describe('GET /characters/:characterId/portrait', () => {
  it('returns the stored image with its type, a day of cache and nosniff', async () => {
    const response = await request(app).get(gonPortraitPath);

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toBe('image/jpeg');
    expect(response.headers['cache-control']).toBe('public, max-age=86400');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers.etag).toBeDefined();
    expect(response.body).toEqual(
      await readFile(new URL('../../frontend/public/characters/gon-freecss.jpg', import.meta.url)),
    );
  });

  it('answers 304 when the cached copy is still current', async () => {
    const { headers } = await request(app).get(gonPortraitPath);

    const response = await request(app).get(gonPortraitPath).set('If-None-Match', headers.etag);

    expect(response.status).toBe(304);
  });

  it('answers 404 for a character without a portrait', async () => {
    await withDatabaseCleanup(async (database) => {
      await database.collection('characters').insertOne({
        _id: 100,
        firstName: 'Teste',
        lastName: null,
        nicknames: [],
        birthDate: null,
        sex: null,
        isAlive: true,
        birthplaceId: null,
        nenCategories: [],
        affiliations: [],
        arcIds: [],
        abilities: [],
        items: [],
      });
      expect((await request(app).get('/characters/100')).status).toBe(200);

      const response = await request(app).get('/characters/100/portrait');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Retrato não encontrado' });
    });
  });

  it('answers 404 for a character that does not exist', async () => {
    const response = await request(app).get('/characters/9999/portrait');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Retrato não encontrado' });
  });

  it('validates the character id', async () => {
    const response = await request(app).get('/characters/abc/portrait');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Parâmetro inválido: characterId' });
  });
});
