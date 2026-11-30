import { timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { config } from '../config.js';
import { HttpError } from '../httpError.js';

const expectedToken = Buffer.from(config.adminToken);

function hasValidToken(authorization: string | undefined) {
  const match = /^Bearer (\S+)$/i.exec(authorization ?? '');
  if (!match) {
    return false;
  }
  const receivedToken = Buffer.from(match[1]);
  return receivedToken.length === expectedToken.length && timingSafeEqual(receivedToken, expectedToken);
}

export const requireToken: RequestHandler = (request, response, next) => {
  if (!hasValidToken(request.get('Authorization'))) {
    response.set('WWW-Authenticate', 'Bearer');
    next(new HttpError(401, 'Token inválido'));
    return;
  }
  next();
};
