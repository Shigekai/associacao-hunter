import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { locations } from './mocks/seed.js';

describe('GET /locations', () => {
  it('lists the 9 locations by name', async () => {
    const response = await request(app).get('/locations');

    expect(response.status).toBe(200);
    expect(response.body).toEqual(locations);
  });
});
