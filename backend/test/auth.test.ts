import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { config } from '../src/config.js';

describe('GET /auth', () => {
  it('accepts the admin token with no body', async () => {
    const response = await request(app).get('/auth').set('Authorization', `Bearer ${config.adminToken}`);

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
  });

  it('requires the token', async () => {
    const response = await request(app).get('/auth');

    expect(response.status).toBe(401);
  });
});
