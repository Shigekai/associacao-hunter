import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { testApp } from '../mocks/testApp.js';

describe('errorHandler', () => {
  it('answers an HttpError with its status and message', async () => {
    const response = await request(testApp).get('/http-error');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Item não encontrado' });
  });

  it('includes fields when an HttpError carries them', async () => {
    const response = await request(testApp).get('/http-error-fields');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Dados inválidos',
      fields: { firstName: 'Informe o nome' },
    });
  });

  it('answers a route param Express cannot decode with 400', async () => {
    const response = await request(testApp).get('/items/%ZZ');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Parâmetro inválido' });
  });

  it('translates a MongoDB 11000 on character name to 409', async () => {
    const response = await request(testApp).get('/mongo-unique-character');

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: 'Conflito de dados',
      fields: { firstName: 'Já existe um hunter com esse nome' },
    });
  });

  it('translates a MongoDB 11000 on ability name to 409', async () => {
    const response = await request(testApp).get('/mongo-unique-ability');

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: 'Conflito de dados',
      fields: { abilities: 'Já existe uma habilidade com esse nome' },
    });
  });

  it('hides unmapped MongoDB constraints behind a generic 500', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await request(testApp).get('/mongo-unmapped');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Erro interno do servidor' });
    consoleError.mockRestore();
  });

  it('logs an unexpected error and answers a generic 500 without its message', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await request(testApp).get('/crash');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Erro interno do servidor' });
    expect(consoleError).toHaveBeenCalledWith(
      'Unhandled error',
      expect.objectContaining({ message: 'detalhe interno do banco' }),
    );
    consoleError.mockRestore();
  });
});
