import { z } from 'zod';
import type { Arc } from '@/lib/api';
import { isAcceptedPortrait, type PortraitValue } from '@/lib/portraitFile';
import { conditionTypes, type RegisterFormValues } from '@/lib/registerForm';

export const registerMessages = {
  portrait: 'Use JPEG, PNG ou WebP até 2 MB',
  firstName: 'Informe o nome',
  nickname: 'Informe o apelido',
  repeatedNickname: 'Apelido repetido',
  birthDate: 'Data de nascimento inválida',
  onePrincipal: 'Só uma categoria pode ser Principal',
  invalidOption: 'Opção inválida',
  role: 'Informe o cargo',
  repeatedAffiliation: 'Filiação repetida',
  leftBeforeJoined: 'A saída não pode ser antes da entrada',
  abilityName: 'Informe o nome da habilidade',
  abilityDescription: 'Informe a descrição da habilidade',
  repeatedAbility: 'Habilidade repetida',
  auraCostMissing: 'Informe o custo de aura',
  auraCostRange: 'Use um valor de 1 a 5',
  conditionDescription: 'Informe a descrição da condição',
  repeatedCondition: 'Condição repetida',
  itemName: 'Informe o nome do equipamento',
  itemDescription: 'Informe a descrição do equipamento',
  repeatedItem: 'Equipamento repetido',
  conjuredWithoutNen:
    'Apenas equipamentos de Nen podem ser conjurados por uma habilidade',
} as const;

function maxMessage(max: number) {
  return `Máximo de ${max} caracteres`;
}

function requiredText(max: number, emptyMessage: string) {
  return z
    .string()
    .trim()
    .min(1, { error: emptyMessage })
    .max(max, { error: maxMessage(max) });
}

function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max, { error: maxMessage(max) });
}

const requiredOption = z
  .string()
  .min(1, { error: registerMessages.invalidOption });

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
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

type Issue = { path: (string | number)[]; message: string };

function findRepeated<T>(
  entries: T[],
  readName: (entry: T) => string,
): number[] {
  const seen = new Set<string>();
  const repeated: number[] = [];
  entries.forEach((entry, index) => {
    const name = readName(entry).trim();
    if (name === '') {
      return;
    }
    if (seen.has(name)) {
      repeated.push(index);
    } else {
      seen.add(name);
    }
  });
  return repeated;
}

function crossFieldIssues(
  values: RegisterFormValues,
  arcStartChapters: Map<string, number>,
): Issue[] {
  const issues: Issue[] = [];

  findRepeated(values.nicknames, (nickname) => nickname.name).forEach((index) =>
    issues.push({
      path: ['nicknames', index, 'name'],
      message: registerMessages.repeatedNickname,
    }),
  );

  values.nenAffinities
    .map((affinity, index) => ({ affinity, index }))
    .filter(({ affinity }) => affinity.affinityType === 'Principal')
    .slice(1)
    .forEach(({ index }) =>
      issues.push({
        path: ['nenAffinities', index, 'affinityType'],
        message: registerMessages.onePrincipal,
      }),
    );

  findRepeated(
    values.affiliations,
    (affiliation) => affiliation.affiliationId,
  ).forEach((index) =>
    issues.push({
      path: ['affiliations', index, 'affiliationId'],
      message: registerMessages.repeatedAffiliation,
    }),
  );
  values.affiliations.forEach((affiliation, index) => {
    const joined = arcStartChapters.get(affiliation.joinedArcId);
    const left = arcStartChapters.get(affiliation.leftArcId);
    if (joined !== undefined && left !== undefined && left < joined) {
      issues.push({
        path: ['affiliations', index, 'leftArcId'],
        message: registerMessages.leftBeforeJoined,
      });
    }
  });

  findRepeated(values.abilities, (ability) => ability.name).forEach((index) =>
    issues.push({
      path: ['abilities', index, 'name'],
      message: registerMessages.repeatedAbility,
    }),
  );
  values.abilities.forEach((ability, index) => {
    if (!ability.isNen) {
      return;
    }
    const { auraCost } = ability;
    if (auraCost === '') {
      issues.push({
        path: ['abilities', index, 'auraCost'],
        message: registerMessages.auraCostMissing,
      });
    } else if (!Number.isInteger(auraCost) || auraCost < 1 || auraCost > 5) {
      issues.push({
        path: ['abilities', index, 'auraCost'],
        message: registerMessages.auraCostRange,
      });
    }
    ability.conditions.forEach((condition, conditionIndex) => {
      const description = condition.description.trim();
      if (description === '') {
        issues.push({
          path: [
            'abilities',
            index,
            'conditions',
            conditionIndex,
            'description',
          ],
          message: registerMessages.conditionDescription,
        });
      } else if (description.length > 255) {
        issues.push({
          path: [
            'abilities',
            index,
            'conditions',
            conditionIndex,
            'description',
          ],
          message: maxMessage(255),
        });
      }
      if (!(conditionTypes as readonly string[]).includes(condition.type)) {
        issues.push({
          path: ['abilities', index, 'conditions', conditionIndex, 'type'],
          message: registerMessages.invalidOption,
        });
      }
    });
    findRepeated(
      ability.conditions,
      (condition) => condition.description,
    ).forEach((conditionIndex) =>
      issues.push({
        path: ['abilities', index, 'conditions', conditionIndex, 'description'],
        message: registerMessages.repeatedCondition,
      }),
    );
  });

  findRepeated(values.items, (item) => item.name).forEach((index) =>
    issues.push({
      path: ['items', index, 'name'],
      message: registerMessages.repeatedItem,
    }),
  );
  values.items.forEach((item, index) => {
    if (item.conjuredBy === '') {
      return;
    }
    if (!item.isNen) {
      issues.push({
        path: ['items', index, 'conjuredBy'],
        message: registerMessages.conjuredWithoutNen,
      });
      return;
    }
    const ability = values.abilities.find(
      (candidate) => candidate.key === item.conjuredBy,
    );
    if (!ability?.isNen) {
      issues.push({
        path: ['items', index, 'conjuredBy'],
        message: registerMessages.invalidOption,
      });
    }
  });

  return issues;
}

export function createRegisterFormSchema(arcs: Arc[]) {
  const arcStartChapters = new Map(
    arcs.map((arc) => [String(arc.id), arc.startChapter]),
  );
  const key = z.string();

  return z
    .object({
      portrait: z
        .custom<PortraitValue | null>()
        .refine(
          (portrait) => portrait === null || isAcceptedPortrait(portrait),
          {
            error: registerMessages.portrait,
          },
        ),
      firstName: requiredText(100, registerMessages.firstName),
      lastName: optionalText(100),
      nicknames: z.array(
        z.object({ key, name: requiredText(100, registerMessages.nickname) }),
      ),
      birthDate: z
        .string()
        .refine((value) => value === '' || isValidCalendarDate(value), {
          error: registerMessages.birthDate,
        }),
      sex: z.string(),
      isAlive: z.boolean(),
      birthplaceId: z.string(),
      nenAffinities: z.array(
        z.object({ categoryId: z.string(), affinityType: z.string() }),
      ),
      affiliations: z.array(
        z.object({
          key,
          affiliationId: requiredOption,
          role: requiredText(50, registerMessages.role),
          joinedArcId: requiredOption,
          leftArcId: z.string(),
        }),
      ),
      arcIds: z.array(z.string()),
      abilities: z.array(
        z.object({
          key,
          name: requiredText(100, registerMessages.abilityName),
          description: requiredText(255, registerMessages.abilityDescription),
          debutArcId: z.string(),
          isNen: z.boolean(),
          hatsuType: z.string(),
          auraCost: z.union([z.number(), z.literal('')]),
          categoryIds: z.array(z.string()),
          conditions: z.array(
            z.object({ key, description: z.string(), type: z.string() }),
          ),
        }),
      ),
      items: z.array(
        z.object({
          key,
          name: requiredText(100, registerMessages.itemName),
          description: requiredText(255, registerMessages.itemDescription),
          isNen: z.boolean(),
          conjuredBy: z.string(),
          conjuredByCleared: z.boolean(),
          debutArcId: z.string(),
        }),
      ),
    })
    .superRefine((values, context) => {
      crossFieldIssues(values as RegisterFormValues, arcStartChapters).forEach(
        (issue) =>
          context.addIssue({
            code: 'custom',
            path: issue.path,
            message: issue.message,
          }),
      );
    });
}
