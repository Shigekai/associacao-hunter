import { describe, expect, it } from 'vitest';
import {
  formValuesToCharacterPayload,
  newItem,
  releaseConjuredItems,
} from '@/lib/registerForm';
import { emptyValues, filledValues } from './mocks/registerValues';

describe('formValuesToCharacterPayload', () => {
  it('converts the form values into the API JSON', () => {
    const values = filledValues();
    values.abilities[0] = {
      ...values.abilities[0],
      hatsuType: 'Ataque',
      auraCost: '2',
    };

    expect(formValuesToCharacterPayload(values)).toEqual({
      firstName: 'Kite',
      lastName: null,
      nicknames: ['Caçador'],
      birthDate: '1990-05-12',
      sex: 'Masculino',
      isAlive: true,
      birthplaceId: 5,
      nenCategories: [{ categoryId: 1, affinityType: 'Principal' }],
      affiliations: [
        { affiliationId: 1, role: 'Hunter', joinedArcId: 1, leftArcId: 4 },
      ],
      arcIds: [1, 4],
      abilities: [
        {
          name: 'Olhar atento',
          description: 'Percebe detalhes.',
          debutArcId: null,
          isNen: false,
        },
        {
          name: 'Palhaço Maluco',
          description: 'Invoca um palhaço que gira uma roleta.',
          debutArcId: 4,
          isNen: true,
          hatsuType: 'Objeto materializado',
          auraCost: 3,
          categoryIds: [2],
          conditions: [{ description: 'Girar a roleta', type: 'Gatilho' }],
        },
      ],
      items: [
        {
          name: 'Foice',
          description: 'Arma sorteada.',
          debutArcId: null,
          isNen: true,
          conjuredByIndex: 1,
        },
      ],
    });
  });

  it('turns empty optional fields into null and sends a minimal body', () => {
    expect(
      formValuesToCharacterPayload({ ...emptyValues(), firstName: 'Gon' }),
    ).toEqual({
      firstName: 'Gon',
      lastName: null,
      nicknames: [],
      birthDate: null,
      sex: null,
      isAlive: true,
      birthplaceId: null,
      nenCategories: [],
      affiliations: [],
      arcIds: [],
      abilities: [],
      items: [],
    });
  });

  it('follows the conjuring ability by its key after earlier abilities are removed', () => {
    const values = filledValues();
    const shifted = { ...values, abilities: values.abilities.slice(1) };

    expect(formValuesToCharacterPayload(shifted).items[0].conjuredByIndex).toBe(
      0,
    );
  });

  it('drops the conjuring ability of an item that is not Nen', () => {
    const values = filledValues();
    values.items[0] = { ...values.items[0], isNen: false };

    expect(
      formValuesToCharacterPayload(values).items[0].conjuredByIndex,
    ).toBeNull();
  });
});

describe('releaseConjuredItems', () => {
  it('clears and flags only the items conjured by the given ability', () => {
    const conjured = { ...newItem(), conjuredBy: 'a' };
    const other = { ...newItem(), conjuredBy: 'b' };

    expect(releaseConjuredItems([conjured, other], 'a')).toEqual([
      { ...conjured, conjuredBy: '', conjuredByCleared: true },
      other,
    ]);
  });
});
