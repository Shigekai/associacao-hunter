import { HttpError } from './httpError.js';

type MongoErrorLike = {
  code?: unknown;
  keyPattern?: Record<string, unknown>;
};

export function translateDatabaseError(error: unknown): HttpError | null {
  if (typeof error !== 'object' || error === null) {
    return null;
  }

  const { code, keyPattern } = error as MongoErrorLike;
  if (code === 11000 && keyPattern && typeof keyPattern === 'object') {
    if ('firstName' in keyPattern) {
      return new HttpError(409, 'Conflito de dados', {
        firstName: 'Já existe um hunter com esse nome',
      });
    }
    if ('abilities.name' in keyPattern) {
      return new HttpError(409, 'Conflito de dados', {
        abilities: 'Já existe uma habilidade com esse nome',
      });
    }
  }

  return null;
}
