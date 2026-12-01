import express from 'express';
import { HttpError } from '../../src/httpError.js';
import { errorHandler } from '../../src/middlewares/errorHandler.js';
import { requireToken } from '../../src/middlewares/requireToken.js';
import { validateIds } from '../../src/middlewares/validateIds.js';

function mongoError(code: number, keyPattern?: Record<string, unknown>) {
  return Object.assign(new Error(`mongo error ${code}`), { code, keyPattern });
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
testApp.get('/mongo-unique-character', () => {
  throw mongoError(11000, { firstName: 1, lastName: 1 });
});
testApp.get('/mongo-unique-ability', () => {
  throw mongoError(11000, { 'abilities.name': 1 });
});
testApp.get('/mongo-unmapped', () => {
  throw mongoError(11000, { unknownField: 1 });
});
testApp.get('/crash', () => {
  throw new Error('detalhe interno do banco');
});
testApp.use(errorHandler);
