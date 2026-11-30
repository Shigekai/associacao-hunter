import type { Request, Response } from 'express';
import { HttpError } from '../httpError.js';
import type { ValidatedCharacterRegistration } from '../middlewares/validateCreateCharacter.js';
import { findCharacterSheet } from '../queries/characterSheet.js';
import { findCharacters } from '../queries/characters.js';
import { findRegistrationConflicts, insertCharacter } from '../queries/createCharacter.js';
import { findPortrait } from '../queries/portraits.js';

const portraitCacheControl = 'public, max-age=86400';

// validateIds already rejected anything but a valid id, an empty value or no value.
function optionalId(value: unknown) {
  return typeof value === 'string' && value !== '' ? Number(value) : null;
}

export async function listCharacters(request: Request, response: Response) {
  const { name, arcId, categoryId, affiliationId } = request.query;
  // A repeated ?name= arrives as an array; PostgreSQL text cannot hold a NUL byte.
  if (name !== undefined && (typeof name !== 'string' || name.includes('\0'))) {
    throw new HttpError(400, 'Parâmetro inválido: name');
  }

  response.json(
    await findCharacters({
      name: name?.trim() || null,
      arcId: optionalId(arcId),
      categoryId: optionalId(categoryId),
      affiliationId: optionalId(affiliationId),
    }),
  );
}

export async function showCharacterSheet(request: Request, response: Response) {
  // validateIds already rejected anything but a valid id.
  const sheet = await findCharacterSheet(Number(request.params.characterId));
  if (!sheet) {
    throw new HttpError(404, 'Personagem não encontrado');
  }
  response.json(sheet);
}

export async function showCharacterPortrait(request: Request, response: Response) {
  const portrait = await findPortrait(Number(request.params.characterId));
  if (!portrait) {
    throw new HttpError(404, 'Retrato não encontrado');
  }
  response
    .type(portrait.mimeType)
    .set({ 'Cache-Control': portraitCacheControl, 'X-Content-Type-Options': 'nosniff' })
    .send(portrait.content);
}

export async function createCharacter(_request: Request, response: Response) {
  const { data, portrait } = response.locals.registration as ValidatedCharacterRegistration;
  const conflicts = await findRegistrationConflicts(
    data.firstName,
    data.lastName,
    data.abilities.map((ability) => ability.name),
  );

  const fields: Record<string, string> = {};
  if (conflicts.characterExists) {
    fields.firstName = 'Já existe um personagem com esse nome';
  }
  const existingAbilityNames = new Set(conflicts.existingAbilities);
  data.abilities.forEach((ability, index) => {
    if (existingAbilityNames.has(ability.name)) {
      fields[`abilities.${index}.name`] = 'Já existe uma habilidade com esse nome';
    }
  });

  if (Object.keys(fields).length > 0) {
    throw new HttpError(409, 'Conflito de dados', fields);
  }

  const id = await insertCharacter(data, portrait);
  response.status(201).json({ id });
}
