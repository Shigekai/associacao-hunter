import type { Request, Response } from 'express';
import { findLocations } from '../queries/locations.js';

export async function listLocations(_request: Request, response: Response) {
  response.json(await findLocations());
}
