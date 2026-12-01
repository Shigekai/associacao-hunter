import {
  emptyRegisterFormValues,
  newAbility,
  newAffiliation,
  newCondition,
  newItem,
  newNickname,
  type RegisterFormValues,
} from '@/lib/registerForm';
import { nenCategories } from './lists';

export function emptyValues(): RegisterFormValues {
  return emptyRegisterFormValues(nenCategories);
}

export function filledValues(): RegisterFormValues {
  const nenAbility = {
    ...newAbility(),
    name: 'Palhaço Maluco',
    description: 'Invoca um palhaço que gira uma roleta.',
    debutArcId: '4',
    isNen: true,
    hatsuType: 'Objeto materializado',
    auraCost: '3',
    categoryIds: ['2'],
    conditions: [
      { ...newCondition(), description: 'Girar a roleta', type: 'Gatilho' },
    ],
  };
  const plainAbility = {
    ...newAbility(),
    name: 'Olhar atento',
    description: 'Percebe detalhes.',
  };
  return {
    ...emptyValues(),
    firstName: 'Kite',
    lastName: '',
    nicknames: [{ ...newNickname(), name: 'Caçador' }],
    birthDate: '1990-05-12',
    sex: 'Masculino',
    birthplaceId: '5',
    nenAffinities: [
      { categoryId: '1', affinityType: 'Principal' },
      { categoryId: '2', affinityType: '' },
    ],
    affiliations: [
      {
        ...newAffiliation(),
        affiliationId: '1',
        role: 'Hunter',
        joinedArcId: '1',
        leftArcId: '4',
      },
    ],
    arcIds: ['1', '4'],
    abilities: [plainAbility, nenAbility],
    items: [
      {
        ...newItem(),
        name: 'Foice',
        description: 'Arma sorteada.',
        isNen: true,
        conjuredBy: nenAbility.key,
      },
    ],
  };
}
