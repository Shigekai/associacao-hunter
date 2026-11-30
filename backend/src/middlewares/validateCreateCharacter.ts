import type { RequestHandler } from 'express';
import { HttpError } from '../httpError.js';
import { findRegistrationCatalogs } from '../queries/createCharacter.js';
import type { Portrait } from '../queries/portraits.js';
import { createCharacterSchema, type CreateCharacterInput, validateCharacterRules } from '../schemas/character.js';
import { detectPortraitMimeType } from '../schemas/portrait.js';

export type ValidatedCharacterRegistration = {
  data: CreateCharacterInput;
  portrait: Portrait | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const validateCreateCharacter: RequestHandler = async (request, response, next) => {
  const fields: Record<string, string> = {};

  let portrait: Portrait | null = null;
  if (request.file) {
    const mimeType = detectPortraitMimeType(request.file.buffer);
    if (!mimeType) {
      fields.portrait = 'O retrato deve ser JPEG, PNG ou WebP';
    } else {
      portrait = { content: request.file.buffer, mimeType };
    }
  }

  const rawData = request.body?.data;
  if (typeof rawData !== 'string' || rawData.trim() === '') {
    fields.data = 'Dados do personagem ausentes';
    next(new HttpError(400, 'Dados inválidos', fields));
    return;
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawData);
  } catch {
    fields.data = 'JSON inválido';
    next(new HttpError(400, 'Dados inválidos', fields));
    return;
  }

  const parsed = createCharacterSchema.safeParse(parsedJson);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'data';
      if (!(path in fields)) {
        fields[path] = issue.message;
      }
    }
  }

  if (isRecord(parsedJson)) {
    const catalogs = await findRegistrationCatalogs();
    validateCharacterRules(parsedJson, catalogs, fields);
  }

  if (Object.keys(fields).length > 0 || !parsed.success) {
    next(new HttpError(400, 'Dados inválidos', fields));
    return;
  }

  response.locals.registration = {
    data: parsed.data,
    portrait,
  } satisfies ValidatedCharacterRegistration;
  next();
};
