import type { Request, Response } from 'express';

export function checkToken(_request: Request, response: Response) {
  response.sendStatus(204);
}
