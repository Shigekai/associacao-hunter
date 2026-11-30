import { z } from 'zod';

const maxPgInt = 2147483647;

export const sexValues = ['Masculino', 'Feminino', 'Outro'] as const;
export const affinityTypes = ['Principal', 'Secundária'] as const;
export const hatsuTypes = [
  'Ataque',
  'Controle',
  'Estado ativado',
  'Objeto materializado',
  'Propriedade da aura',
] as const;
export const conditionTypes = ['Gatilho', 'Restrição', 'Custo', 'Juramento'] as const;

export type RegistrationCatalogs = {
  locationIds: Set<number>;
  affiliationIds: Set<number>;
  categoryIds: Set<number>;
  arcStartChapters: Map<number, number>;
};

function hasNoNulByte(value: string) {
  return !value.includes('\0');
}

function isValidCalendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1) {
    return false;
  }
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function isPgId(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= maxPgInt;
}

function requiredText(max: number, emptyMessage: string) {
  return z
    .string({ error: emptyMessage })
    .trim()
    .refine(hasNoNulByte, { error: 'Caractere inválido' })
    .min(1, { error: emptyMessage })
    .max(max, { error: `Máximo de ${max} caracteres` });
}

function optionalText(max: number) {
  return z
    .string({ error: 'Texto inválido' })
    .trim()
    .refine(hasNoNulByte, { error: 'Caractere inválido' })
    .max(max, { error: `Máximo de ${max} caracteres` })
    .transform((value) => (value === '' ? null : value))
    .nullable()
    .optional()
    .transform((value) => value ?? null);
}

const pgIdSchema = z
  .number({ error: 'Opção inválida' })
  .int({ error: 'Opção inválida' })
  .min(1, { error: 'Opção inválida' })
  .max(maxPgInt, { error: 'Opção inválida' });

const optionalPgIdSchema = pgIdSchema
  .nullable()
  .optional()
  .transform((value) => value ?? null);

const birthDateSchema = z
  .string({ error: 'Data de nascimento inválida' })
  .refine(isValidCalendarDate, { error: 'Data de nascimento inválida' })
  .nullable()
  .optional()
  .transform((value) => value ?? null);

const nenCategorySchema = z.object(
  {
    categoryId: pgIdSchema,
    affinityType: z.enum(affinityTypes, { error: 'Opção inválida' }),
  },
  { error: 'Categoria de Nen inválida' },
);

const affiliationSchema = z.object(
  {
    affiliationId: pgIdSchema,
    role: requiredText(50, 'Informe o cargo'),
    joinedArcId: pgIdSchema,
    leftArcId: optionalPgIdSchema,
  },
  { error: 'Filiação inválida' },
);

const conditionSchema = z.object(
  {
    description: requiredText(255, 'Informe a descrição da condição'),
    type: z.enum(conditionTypes, { error: 'Opção inválida' }),
  },
  { error: 'Condição inválida' },
);

const abilitySchema = z.object(
  {
    name: requiredText(100, 'Informe o nome da habilidade'),
    description: requiredText(255, 'Informe a descrição da habilidade'),
    debutArcId: optionalPgIdSchema,
    isNen: z.boolean({ error: 'Valor inválido' }).optional().default(false),
    hatsuType: z
      .enum(hatsuTypes, { error: 'Opção inválida' })
      .nullable()
      .optional()
      .transform((value) => value ?? null),
    auraCost: z
      .number({ error: 'Custo de aura deve ser entre 1 e 5' })
      .int({ error: 'Custo de aura deve ser entre 1 e 5' })
      .min(1, { error: 'Custo de aura deve ser entre 1 e 5' })
      .max(5, { error: 'Custo de aura deve ser entre 1 e 5' })
      .nullable()
      .optional()
      .transform((value) => value ?? null),
    categoryIds: z
      .array(pgIdSchema, { error: 'Lista de categorias inválida' })
      .max(6, { error: 'Máximo de 6 categorias' })
      .optional()
      .default([]),
    conditions: z.array(conditionSchema, { error: 'Lista de condições inválida' }).optional().default([]),
  },
  { error: 'Habilidade inválida' },
);

const itemSchema = z.object(
  {
    name: requiredText(100, 'Informe o nome do equipamento'),
    description: requiredText(255, 'Informe a descrição do equipamento'),
    isNen: z.boolean({ error: 'Valor inválido' }).optional().default(false),
    conjuredByIndex: z
      .number({ error: 'Opção inválida' })
      .int({ error: 'Opção inválida' })
      .min(0, { error: 'Opção inválida' })
      .nullable()
      .optional()
      .transform((value) => value ?? null),
    debutArcId: optionalPgIdSchema,
  },
  { error: 'Equipamento inválido' },
);

export const createCharacterSchema = z.object(
  {
    firstName: requiredText(100, 'Informe o nome'),
    lastName: optionalText(100),
    nicknames: z
      .array(requiredText(100, 'Informe o apelido'), { error: 'Lista de apelidos inválida' })
      .optional()
      .default([]),
    birthDate: birthDateSchema,
    sex: z
      .enum(sexValues, { error: 'Opção inválida' })
      .nullable()
      .optional()
      .transform((value) => value ?? null),
    isAlive: z.boolean({ error: 'Valor inválido' }).optional().default(true),
    birthplaceId: optionalPgIdSchema,
    nenCategories: z
      .array(nenCategorySchema, { error: 'Lista de categorias inválida' })
      .max(6, { error: 'Máximo de 6 categorias' })
      .optional()
      .default([]),
    affiliations: z.array(affiliationSchema, { error: 'Lista de filiações inválida' }).optional().default([]),
    arcIds: z
      .array(pgIdSchema, { error: 'Lista de arcos inválida' })
      .max(7, { error: 'Máximo de 7 arcos' })
      .optional()
      .default([]),
    abilities: z.array(abilitySchema, { error: 'Lista de habilidades inválida' }).optional().default([]),
    items: z.array(itemSchema, { error: 'Lista de equipamentos inválida' }).optional().default([]),
  },
  { error: 'Dados inválidos' },
);

export type CreateCharacterInput = z.output<typeof createCharacterSchema>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function setFieldError(fields: Record<string, string>, path: string, message: string) {
  if (!(path in fields)) {
    fields[path] = message;
  }
}

export function validateCharacterRules(
  raw: Record<string, unknown>,
  catalogs: RegistrationCatalogs,
  fields: Record<string, string>,
) {
  if (isPgId(raw.birthplaceId) && !catalogs.locationIds.has(raw.birthplaceId)) {
    setFieldError(fields, 'birthplaceId', 'Opção inválida');
  }

  if (Array.isArray(raw.nicknames)) {
    const seen = new Set<string>();
    raw.nicknames.forEach((nickname, index) => {
      if (typeof nickname !== 'string') {
        return;
      }
      const trimmed = nickname.trim();
      if (trimmed === '') {
        return;
      }
      if (seen.has(trimmed)) {
        setFieldError(fields, `nicknames.${index}`, 'Apelido repetido');
      } else {
        seen.add(trimmed);
      }
    });
  }

  if (Array.isArray(raw.nenCategories)) {
    const seenCategories = new Set<number>();
    let principalCount = 0;
    raw.nenCategories.forEach((entry, index) => {
      if (!isRecord(entry)) {
        return;
      }
      if (isPgId(entry.categoryId)) {
        if (!catalogs.categoryIds.has(entry.categoryId)) {
          setFieldError(fields, `nenCategories.${index}.categoryId`, 'Opção inválida');
        } else if (seenCategories.has(entry.categoryId)) {
          setFieldError(fields, `nenCategories.${index}.categoryId`, 'Categoria repetida');
        } else {
          seenCategories.add(entry.categoryId);
        }
      }
      if (entry.affinityType === 'Principal') {
        principalCount += 1;
        if (principalCount > 1) {
          setFieldError(fields, `nenCategories.${index}.affinityType`, 'Só é possível ter uma categoria Principal');
        }
      }
    });
  }

  if (Array.isArray(raw.affiliations)) {
    const seenAffiliations = new Set<number>();
    raw.affiliations.forEach((entry, index) => {
      if (!isRecord(entry)) {
        return;
      }
      if (isPgId(entry.affiliationId)) {
        if (!catalogs.affiliationIds.has(entry.affiliationId)) {
          setFieldError(fields, `affiliations.${index}.affiliationId`, 'Opção inválida');
        } else if (seenAffiliations.has(entry.affiliationId)) {
          setFieldError(fields, `affiliations.${index}.affiliationId`, 'Filiação repetida');
        } else {
          seenAffiliations.add(entry.affiliationId);
        }
      }

      const joinedStart = isPgId(entry.joinedArcId) ? catalogs.arcStartChapters.get(entry.joinedArcId) : undefined;
      if (isPgId(entry.joinedArcId) && joinedStart === undefined) {
        setFieldError(fields, `affiliations.${index}.joinedArcId`, 'Opção inválida');
      }

      const leftStart = isPgId(entry.leftArcId) ? catalogs.arcStartChapters.get(entry.leftArcId) : undefined;
      if (isPgId(entry.leftArcId) && leftStart === undefined) {
        setFieldError(fields, `affiliations.${index}.leftArcId`, 'Opção inválida');
      } else if (joinedStart !== undefined && leftStart !== undefined && leftStart < joinedStart) {
        setFieldError(fields, `affiliations.${index}.leftArcId`, 'O arco de saída não pode ser anterior ao arco de entrada');
      }
    });
  }

  if (Array.isArray(raw.arcIds)) {
    const seenArcs = new Set<number>();
    raw.arcIds.forEach((arcId, index) => {
      if (!isPgId(arcId)) {
        return;
      }
      if (!catalogs.arcStartChapters.has(arcId)) {
        setFieldError(fields, `arcIds.${index}`, 'Opção inválida');
      } else if (seenArcs.has(arcId)) {
        setFieldError(fields, `arcIds.${index}`, 'Arco repetido');
      } else {
        seenArcs.add(arcId);
      }
    });
  }

  const rawAbilities = Array.isArray(raw.abilities) ? raw.abilities : [];
  const seenAbilityNames = new Set<string>();
  rawAbilities.forEach((entry, index) => {
    if (!isRecord(entry)) {
      return;
    }
    if (typeof entry.name === 'string') {
      const trimmed = entry.name.trim();
      if (trimmed !== '') {
        if (seenAbilityNames.has(trimmed)) {
          setFieldError(fields, `abilities.${index}.name`, 'Habilidade repetida');
        } else {
          seenAbilityNames.add(trimmed);
        }
      }
    }

    if (isPgId(entry.debutArcId) && !catalogs.arcStartChapters.has(entry.debutArcId)) {
      setFieldError(fields, `abilities.${index}.debutArcId`, 'Opção inválida');
    }

    const isNen = entry.isNen === true;
    if (isNen) {
      if (entry.auraCost === undefined || entry.auraCost === null) {
        setFieldError(fields, `abilities.${index}.auraCost`, 'Informe o custo de aura');
      }
      if (Array.isArray(entry.categoryIds)) {
        const seenAbilityCategories = new Set<number>();
        entry.categoryIds.forEach((categoryId, catIndex) => {
          if (!isPgId(categoryId)) {
            return;
          }
          if (!catalogs.categoryIds.has(categoryId)) {
            setFieldError(fields, `abilities.${index}.categoryIds.${catIndex}`, 'Opção inválida');
          } else if (seenAbilityCategories.has(categoryId)) {
            setFieldError(fields, `abilities.${index}.categoryIds.${catIndex}`, 'Categoria repetida');
          } else {
            seenAbilityCategories.add(categoryId);
          }
        });
      }
      if (Array.isArray(entry.conditions)) {
        const seenConditions = new Set<string>();
        entry.conditions.forEach((condition, condIndex) => {
          if (!isRecord(condition) || typeof condition.description !== 'string') {
            return;
          }
          const trimmed = condition.description.trim();
          if (trimmed === '') {
            return;
          }
          if (seenConditions.has(trimmed)) {
            setFieldError(fields, `abilities.${index}.conditions.${condIndex}.description`, 'Condição repetida');
          } else {
            seenConditions.add(trimmed);
          }
        });
      }
    } else if (entry.isNen === false || entry.isNen === undefined) {
      if (entry.hatsuType !== undefined && entry.hatsuType !== null) {
        setFieldError(fields, `abilities.${index}.hatsuType`, 'Disponível apenas para habilidades de Nen');
      }
      if (entry.auraCost !== undefined && entry.auraCost !== null) {
        setFieldError(fields, `abilities.${index}.auraCost`, 'Disponível apenas para habilidades de Nen');
      }
      if (Array.isArray(entry.categoryIds) && entry.categoryIds.length > 0) {
        setFieldError(fields, `abilities.${index}.categoryIds`, 'Disponível apenas para habilidades de Nen');
      }
      if (Array.isArray(entry.conditions) && entry.conditions.length > 0) {
        setFieldError(fields, `abilities.${index}.conditions`, 'Disponível apenas para habilidades de Nen');
      }
    }
  });

  if (Array.isArray(raw.items)) {
    const seenItemNames = new Set<string>();
    raw.items.forEach((entry, index) => {
      if (!isRecord(entry)) {
        return;
      }
      if (typeof entry.name === 'string') {
        const trimmed = entry.name.trim();
        if (trimmed !== '') {
          if (seenItemNames.has(trimmed)) {
            setFieldError(fields, `items.${index}.name`, 'Equipamento repetido');
          } else {
            seenItemNames.add(trimmed);
          }
        }
      }

      if (isPgId(entry.debutArcId) && !catalogs.arcStartChapters.has(entry.debutArcId)) {
        setFieldError(fields, `items.${index}.debutArcId`, 'Opção inválida');
      }

      if (entry.conjuredByIndex !== undefined && entry.conjuredByIndex !== null) {
        if (entry.isNen !== true) {
          setFieldError(
            fields,
            `items.${index}.conjuredByIndex`,
            'Apenas equipamentos de Nen podem ser conjurados por uma habilidade',
          );
        } else if (typeof entry.conjuredByIndex === 'number' && Number.isInteger(entry.conjuredByIndex)) {
          const targetAbility = rawAbilities[entry.conjuredByIndex];
          if (!isRecord(targetAbility) || targetAbility.isNen !== true) {
            setFieldError(fields, `items.${index}.conjuredByIndex`, 'Opção inválida');
          }
        }
      }
    });
  }
}
