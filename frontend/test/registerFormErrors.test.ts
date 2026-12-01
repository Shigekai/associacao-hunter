import { describe, expect, it } from 'vitest';
import {
  apiFieldErrorsToFormikErrors,
  fieldId,
  formikErrorsToSummaryItems,
  formikErrorsWithoutPath,
  mergeFormikErrors,
  pathSection,
  zodIssuesToFormikErrors,
} from '@/lib/registerFormErrors';

describe('zodIssuesToFormikErrors', () => {
  it('nests dotted paths into objects and arrays, keeping the first message', () => {
    expect(
      zodIssuesToFormikErrors([
        {
          path: ['abilities', 1, 'name'],
          message: 'Informe o nome da habilidade',
        },
        { path: ['abilities', 1, 'name'], message: 'Habilidade repetida' },
        { path: ['firstName'], message: 'Informe o nome' },
      ]),
    ).toEqual({
      abilities: [undefined, { name: 'Informe o nome da habilidade' }],
      firstName: 'Informe o nome',
    });
  });
});

describe('apiFieldErrorsToFormikErrors', () => {
  it('maps API paths to form fields and leaves data to the general notice', () => {
    expect(
      apiFieldErrorsToFormikErrors({
        firstName: 'Já existe um hunter com esse nome',
        'nicknames.0': 'Apelido repetido',
        'nenCategories.1.categoryId': 'Opção inválida',
        'arcIds.2': 'Opção inválida',
        'abilities.0.categoryIds.1': 'Categoria repetida',
        'items.0.conjuredByIndex': 'Opção inválida',
        data: 'JSON inválido',
      }),
    ).toEqual({
      firstName: 'Já existe um hunter com esse nome',
      nicknames: [{ name: 'Apelido repetido' }],
      nenAffinities: 'Opção inválida',
      arcIds: 'Opção inválida',
      abilities: [{ categoryIds: 'Categoria repetida' }],
      items: [{ conjuredBy: 'Opção inválida' }],
    });
  });

  it('keeps a section-wide conflict on the section', () => {
    expect(
      apiFieldErrorsToFormikErrors({
        abilities: 'Já existe uma habilidade com esse nome',
      }),
    ).toEqual({ abilities: 'Já existe uma habilidade com esse nome' });
  });
});

describe('mergeFormikErrors and formikErrorsWithoutPath', () => {
  it('prefers the first set and drops a path with its ancestors and children', () => {
    const merged = mergeFormikErrors(
      { firstName: 'Informe o nome' },
      {
        firstName: 'Já existe um hunter com esse nome',
        abilities: [{ name: 'Já existe uma habilidade com esse nome' }],
      },
    );

    expect(merged).toEqual({
      firstName: 'Informe o nome',
      abilities: [{ name: 'Já existe uma habilidade com esse nome' }],
    });
    expect(formikErrorsWithoutPath(merged, 'abilities.0.name')).toEqual({
      firstName: 'Informe o nome',
    });
    expect(
      formikErrorsWithoutPath({ abilities: 'Conflito' }, 'abilities.3.name'),
    ).toEqual({});
  });
});

describe('formikErrorsToSummaryItems', () => {
  it('lists the errors in form order with readable labels and links', () => {
    const items = formikErrorsToSummaryItems({
      items: [{ conjuredBy: 'Opção inválida' }],
      abilities: [
        {
          conditions: [{}, { description: 'Condição repetida' }],
          auraCost: 'Use um valor de 1 a 5',
          name: 'Já existe uma habilidade com esse nome',
        },
      ],
      affiliations: [{ leftArcId: 'A saída não pode ser antes da entrada' }],
      nenAffinities: 'Opção inválida',
      nicknames: [{}, { name: 'Apelido repetido' }],
      firstName: 'Informe o nome',
      portrait: 'Use JPEG, PNG ou WebP até 2 MB',
    });

    expect(items.map((item) => [item.label, item.href])).toEqual([
      ['Retrato', '#register-portrait'],
      ['Nome', '#register-firstName'],
      ['Apelido 2', '#register-nicknames-1-name'],
      ['Categorias de Nen', '#register-section-nen'],
      ['Arco de saída · filiação 1', '#register-affiliations-0-leftArcId'],
      ['Nome · habilidade 1', '#register-abilities-0-name'],
      ['Custo de aura · habilidade 1', '#register-abilities-0-auraCost'],
      [
        'Descrição · condição 2 · habilidade 1',
        '#register-abilities-0-conditions-1-description',
      ],
      ['Conjurado por · equipamento 1', '#register-items-0-conjuredBy'],
    ]);
  });

  it.each(['affiliations', 'abilities', 'items'])(
    'links a section-wide %s error to its section',
    (section) => {
      expect(
        formikErrorsToSummaryItems({ [section]: 'Opção inválida' })[0].href,
      ).toBe(`#register-section-${section}`);
    },
  );
});

describe('field and section helpers', () => {
  it('builds element ids and sections from a path', () => {
    expect(fieldId('items.0.name')).toBe('register-items-0-name');
    expect(pathSection('birthDate')).toBe('identity');
    expect(pathSection('arcIds')).toBe('arcs');
    expect(pathSection('abilities.0.conditions.1.type')).toBe('abilities');
  });
});
