import { HttpError } from './httpError.js';

const uniqueViolations: Record<string, { field: string; message: string }> = {
  characters_first_name_last_name_key: {
    field: 'firstName',
    message: 'Já existe um personagem com esse nome',
  },
  abilities_name_key: {
    field: 'abilities',
    message: 'Já existe uma habilidade com esse nome',
  },
  items_owner_id_name_key: {
    field: 'items',
    message: 'Já existe um equipamento com esse nome',
  },
  nen_conditions_nen_ability_id_description_key: {
    field: 'abilities',
    message: 'Já existe uma condição com essa descrição',
  },
};

const foreignKeyFields: Record<string, string> = {
  characters_birthplace_id_fkey: 'birthplaceId',
  character_nen_categories_category_id_fkey: 'nenCategories',
  affiliation_members_affiliation_id_fkey: 'affiliations',
  affiliation_members_joined_arc_id_fkey: 'affiliations',
  affiliation_members_left_arc_id_fkey: 'affiliations',
  character_arcs_arc_id_fkey: 'arcIds',
  ability_arcs_arc_id_fkey: 'abilities',
  nen_ability_categories_category_id_fkey: 'abilities',
  item_arcs_arc_id_fkey: 'items',
};

type DatabaseErrorLike = {
  code?: unknown;
  constraint?: unknown;
};

export function translateDatabaseError(error: unknown): HttpError | null {
  if (typeof error !== 'object' || error === null) {
    return null;
  }

  const { code, constraint } = error as DatabaseErrorLike;
  if (typeof code !== 'string' || typeof constraint !== 'string') {
    return null;
  }

  if (code === '23505') {
    const match = uniqueViolations[constraint];
    if (match) {
      return new HttpError(409, 'Conflito de dados', { [match.field]: match.message });
    }
  }

  if (code === '23503') {
    const field = foreignKeyFields[constraint];
    if (field) {
      return new HttpError(400, 'Dados inválidos', { [field]: 'Opção inválida' });
    }
  }

  return null;
}
