import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { config } from '../../src/config.js';
import { testApp } from '../mocks/testApp.js';

const wrongToken = 'f'.repeat(64);

describe('requireToken', () => {
  it.each([
    ['no Authorization header', undefined],
    ['another scheme', `Basic ${config.adminToken}`],
    ['Bearer without a token', 'Bearer '],
    ['a token of another length', `Bearer ${config.adminToken}0`],
    ['a wrong token of the same length', `Bearer ${wrongToken}`],
  ])('rejects %s', async (_, authorization) => {
    const call = request(testApp).get('/protected');
    const response = await (authorization ? call.set('Authorization', authorization) : call);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Token inválido' });
    expect(response.headers['www-authenticate']).toBe('Bearer');
  });

  it.each(['Bearer', 'bearer'])('accepts the right token with the scheme %s', async (scheme) => {
    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `${scheme} ${config.adminToken}`);

    expect(response.status).toBe(200);
  });
});
