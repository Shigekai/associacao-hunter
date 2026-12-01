import { describe, expect, it } from 'vitest';
import { newCondition } from '@/lib/registerForm';
import { createRegisterFormSchema } from '@/lib/registerFormSchema';
import { arcs } from './mocks/lists';
import { emptyValues, filledValues } from './mocks/registerValues';
import type { RegisterFormValues } from '@/lib/registerForm';

const schema = createRegisterFormSchema(arcs);

function issuesOf(values: RegisterFormValues) {
  const result = schema.safeParse(values);
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [
      issue.path.join('.'),
      issue.message,
    ]),
  );
}

describe('createRegisterFormSchema', () => {
  it('accepts a complete form and a form with only the name', () => {
    expect(schema.safeParse(filledValues()).success).toBe(true);
    expect(
      schema.safeParse({ ...emptyValues(), firstName: 'Gon' }).success,
    ).toBe(true);
  });

  it('reports every broken rule at once', () => {
    const values = filledValues();
    values.firstName = '  ';
    values.nenAffinities = [
      { categoryId: '1', affinityType: 'Principal' },
      { categoryId: '2', affinityType: 'Principal' },
    ];
    values.affiliations[0] = {
      ...values.affiliations[0],
      joinedArcId: '4',
      leftArcId: '1',
    };
    values.abilities[1] = {
      ...values.abilities[1],
      auraCost: '7',
      conditions: [{ ...newCondition(), description: 'Algo', type: '' }],
    };
    values.abilities[0] = { ...values.abilities[0], name: 'Palhaço Maluco' };
    values.items[0] = { ...values.items[0], isNen: false };

    expect(issuesOf(values)).toEqual({
      firstName: 'Informe o nome',
      'nenAffinities.1.affinityType': 'Só uma categoria pode ser Principal',
      'affiliations.0.leftArcId': 'A saída não pode ser antes da entrada',
      'abilities.1.name': 'Habilidade repetida',
      'abilities.1.auraCost': 'Use um valor de 1 a 5',
      'abilities.1.conditions.0.type': 'Opção inválida',
      'items.0.conjuredBy':
        'Apenas equipamentos de Nen podem ser conjurados por uma habilidade',
    });
  });

  it('requires the aura cost and the conditions only for Nen abilities', () => {
    const values = filledValues();
    values.abilities[1] = { ...values.abilities[1], auraCost: '' };
    values.abilities[0] = {
      ...values.abilities[0],
      auraCost: '9',
      conditions: [{ ...newCondition(), description: '', type: '' }],
    };

    expect(issuesOf(values)).toEqual({
      'abilities.1.auraCost': 'Informe o custo de aura',
    });
  });

  it('refuses a portrait that is not an image or is over 2 MB', () => {
    const text = new File(['x'], 'kite.png');

    expect(
      issuesOf({ ...filledValues(), portrait: { file: text, mimeType: null } }),
    ).toEqual({ portrait: 'Use JPEG, PNG ou WebP até 2 MB' });
  });

  it('flags repeated entries and empty required options', () => {
    const values = filledValues();
    values.nicknames = [
      { key: 'a', name: 'Caçador' },
      { key: 'b', name: ' Caçador ' },
    ];
    values.affiliations.push({
      ...values.affiliations[0],
      key: 'c',
      role: '',
      leftArcId: '',
    });
    values.items.push({ ...values.items[0], key: 'd' });
    values.birthDate = '2023-02-30';

    expect(issuesOf(values)).toEqual({
      'nicknames.1.name': 'Apelido repetido',
      'affiliations.1.affiliationId': 'Filiação repetida',
      'affiliations.1.role': 'Informe o cargo',
      'items.1.name': 'Equipamento repetido',
      birthDate: 'Data de nascimento inválida',
    });
  });

  it('points a conjured item to an ability that is not Nen as an invalid option', () => {
    const values = filledValues();
    values.items[0] = {
      ...values.items[0],
      conjuredBy: values.abilities[0].key,
    };

    expect(issuesOf(values)).toEqual({
      'items.0.conjuredBy': 'Opção inválida',
    });
  });
});
