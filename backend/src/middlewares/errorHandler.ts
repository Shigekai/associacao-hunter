import type { ErrorRequestHandler } from 'express';
import { translateDatabaseError } from '../databaseErrors.js';
import { HttpError } from '../httpError.js';

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  const httpError = error instanceof HttpError ? error : translateDatabaseError(error);
  if (httpError) {
    const body = httpError.fields ? { error: httpError.message, fields: httpError.fields } : { error: httpError.message };
    response.status(httpError.status).json(body);
    return;
  }
  if (error instanceof URIError) {
    response.status(400).json({ error: 'Parâmetro inválido' });
    return;
  }
  console.error('Unhandled error', error);
  response.status(500).json({ error: 'Erro interno do servidor' });
};
