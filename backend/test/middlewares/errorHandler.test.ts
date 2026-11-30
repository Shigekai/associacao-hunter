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

  it('translates a PostgreSQL 23505 on character name to 409', async () => {
    const response = await request(testApp).get('/pg-unique-character');

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: 'Conflito de dados',
      fields: { firstName: 'Já existe um personagem com esse nome' },
    });
  });

  it('translates a PostgreSQL 23505 on ability name to 409', async () => {
    const response = await request(testApp).get('/pg-unique-ability');

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: 'Conflito de dados',
      fields: { abilities: 'Já existe uma habilidade com esse nome' },
    });
  });

  it('translates PostgreSQL 23503 foreign key errors to 400 with Opção inválida', async () => {
    const birthplace = await request(testApp).get('/pg-fk-birthplace');
    const affiliation = await request(testApp).get('/pg-fk-affiliation');

    expect(birthplace.status).toBe(400);
    expect(birthplace.body).toEqual({
      error: 'Dados inválidos',
      fields: { birthplaceId: 'Opção inválida' },
    });
    expect(affiliation.status).toBe(400);
    expect(affiliation.body).toEqual({
      error: 'Dados inválidos',
      fields: { affiliations: 'Opção inválida' },
    });
  });

  it('hides unmapped PostgreSQL constraints behind a generic 500', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await request(testApp).get('/pg-unmapped');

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
