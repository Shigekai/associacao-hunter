import type { RequestHandler } from 'express';
import multer from 'multer';
import { HttpError } from '../httpError.js';

export const maxPortraitBytes = 2 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: maxPortraitBytes,
    files: 1,
    fields: 10,
    fieldSize: 1024 * 1024,
  },
}).single('portrait');

function mapMulterError(error: unknown): HttpError {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return new HttpError(400, 'Dados inválidos', { portrait: 'O retrato deve ter no máximo 2 MB' });
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE' || error.code === 'LIMIT_FILE_COUNT') {
      return new HttpError(400, 'Dados inválidos', { portrait: 'Envie apenas um retrato no campo portrait' });
    }
    if (error.code === 'LIMIT_FIELD_VALUE' || error.code === 'LIMIT_FIELD_COUNT') {
      return new HttpError(400, 'Dados inválidos', { data: 'Dados excedem o tamanho permitido' });
    }
    return new HttpError(400, 'Dados inválidos', { data: 'Requisição multipart inválida' });
  }
  return new HttpError(400, 'Dados inválidos', { data: 'Requisição multipart inválida' });
}

export const uploadPortrait: RequestHandler = (request, response, next) => {
  if (!request.is('multipart/form-data')) {
    next(new HttpError(400, 'Dados inválidos', { data: 'Corpo deve ser multipart/form-data' }));
    return;
  }

  upload(request, response, (error) => {
    if (error) {
      next(mapMulterError(error));
      return;
    }
    next();
  });
};
