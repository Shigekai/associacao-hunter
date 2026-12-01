import express from 'express';
import { HttpError } from '../../src/httpError.js';
import { errorHandler } from '../../src/middlewares/errorHandler.js';
import { requireToken } from '../../src/middlewares/requireToken.js';
import { validateIds } from '../../src/middlewares/validateIds.js';

function databaseError(code: string, constraint: string) {
  return Object.assign(new Error(`pg error ${code}`), { code, constraint });
}

export const testApp = express();

testApp.get('/protected', requireToken, (_request, response) => {
  response.json({ ok: true });
});

testApp.get('/items', validateIds('itemId'), (_request, response) => {
  response.json({ ok: true });
});
testApp.get('/items/:itemId', validateIds('itemId'), (_request, response) => {
  response.json({ ok: true });
});
testApp.get('/http-error', () => {
  throw new HttpError(404, 'Item não encontrado');
});
testApp.get('/http-error-fields', () => {
  throw new HttpError(400, 'Dados inválidos', { firstName: 'Informe o nome' });
});
testApp.get('/pg-unique-character', () => {
  throw databaseError('23505', 'characters_first_name_last_name_key');
});
testApp.get('/pg-unique-ability', () => {
  throw databaseError('23505', 'abilities_name_key');
});
testApp.get('/pg-fk-birthplace', () => {
  throw databaseError('23503', 'characters_birthplace_id_fkey');
});
testApp.get('/pg-fk-affiliation', () => {
  throw databaseError('23503', 'affiliation_members_affiliation_id_fkey');
});
testApp.get('/pg-unmapped', () => {
  throw databaseError('23505', 'unknown_internal_constraint');
});
testApp.get('/crash', () => {
  throw new Error('detalhe interno do banco');
});
testApp.use(errorHandler);
