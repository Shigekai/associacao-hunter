import type { NenCategory } from '@/lib/api';
import type { PortraitValue } from '@/lib/portraitFile';

export const sexValues = ['Masculino', 'Feminino', 'Outro'] as const;
export const affinityTypes = ['Principal', 'Secundária'] as const;
export const hatsuTypes = [
  'Ataque',
  'Controle',
  'Estado ativado',
  'Objeto materializado',
  'Propriedade da aura',
] as const;
export const conditionTypes = [
  'Gatilho',
  'Restrição',
  'Custo',
  'Juramento',
] as const;

export type AffinityType = (typeof affinityTypes)[number];

export type NicknameValue = { key: string; name: string };

export type NenAffinityValue = {
  categoryId: string;
  affinityType: '' | AffinityType;
};

export type AffiliationValue = {
  key: string;
  affiliationId: string;
  role: string;
  joinedArcId: string;
  leftArcId: string;
};

export type ConditionValue = { key: string; description: string; type: string };

export type AbilityValue = {
  key: string;
  name: string;
  description: string;
  debutArcId: string;
  isNen: boolean;
  hatsuType: string;
  auraCost: number | '';
  categoryIds: string[];
  conditions: ConditionValue[];
};

export type ItemValue = {
  key: string;
  name: string;
  description: string;
  isNen: boolean;
  conjuredBy: string;
  conjuredByCleared: boolean;
  debutArcId: string;
};

export type RegisterFormValues = {
  portrait: PortraitValue | null;
  firstName: string;
  lastName: string;
  nicknames: NicknameValue[];
  birthDate: string;
  sex: string;
  isAlive: boolean;
  birthplaceId: string;
  nenAffinities: NenAffinityValue[];
  affiliations: AffiliationValue[];
  arcIds: string[];
  abilities: AbilityValue[];
  items: ItemValue[];
};

let lastKey = 0;

function newKey() {
  lastKey += 1;
  return `entry-${lastKey}`;
}

export function emptyRegisterFormValues(
  nenCategories: NenCategory[],
): RegisterFormValues {
  return {
    portrait: null,
    firstName: '',
    lastName: '',
    nicknames: [],
    birthDate: '',
    sex: '',
    isAlive: true,
    birthplaceId: '',
    nenAffinities: nenCategories.map((category) => ({
      categoryId: String(category.id),
      affinityType: '',
    })),
    affiliations: [],
    arcIds: [],
    abilities: [],
    items: [],
  };
}

export function newNickname(): NicknameValue {
  return { key: newKey(), name: '' };
}

export function newAffiliation(): AffiliationValue {
  return {
    key: newKey(),
    affiliationId: '',
    role: '',
    joinedArcId: '',
    leftArcId: '',
  };
}

export function newCondition(): ConditionValue {
  return { key: newKey(), description: '', type: '' };
}

export function newAbility(): AbilityValue {
  return {
    key: newKey(),
    name: '',
    description: '',
    debutArcId: '',
    isNen: false,
    hatsuType: '',
    auraCost: '',
    categoryIds: [],
    conditions: [],
  };
}

export function newItem(): ItemValue {
  return {
    key: newKey(),
    name: '',
    description: '',
    isNen: false,
    conjuredBy: '',
    conjuredByCleared: false,
    debutArcId: '',
  };
}

export function releaseConjuredItems(items: ItemValue[], abilityKey: string) {
  return items.map((item) =>
    item.conjuredBy === abilityKey
      ? { ...item, conjuredBy: '', conjuredByCleared: true }
      : item,
  );
}

function textOrNull(value: string) {
  return value.trim() === '' ? null : value;
}

function idOrNull(value: string) {
  return value === '' ? null : Number(value);
}

export function formValuesToCharacterPayload(values: RegisterFormValues) {
  return {
    firstName: values.firstName,
    lastName: textOrNull(values.lastName),
    nicknames: values.nicknames.map((nickname) => nickname.name),
    birthDate: textOrNull(values.birthDate),
    sex: textOrNull(values.sex),
    isAlive: values.isAlive,
    birthplaceId: idOrNull(values.birthplaceId),
    nenCategories: values.nenAffinities
      .filter((affinity) => affinity.affinityType !== '')
      .map((affinity) => ({
        categoryId: Number(affinity.categoryId),
        affinityType: affinity.affinityType,
      })),
    affiliations: values.affiliations.map((affiliation) => ({
      affiliationId: Number(affiliation.affiliationId),
      role: affiliation.role,
      joinedArcId: Number(affiliation.joinedArcId),
      leftArcId: idOrNull(affiliation.leftArcId),
    })),
    arcIds: values.arcIds.map(Number),
    abilities: values.abilities.map((ability) => {
      const base = {
        name: ability.name,
        description: ability.description,
        debutArcId: idOrNull(ability.debutArcId),
      };
      if (!ability.isNen) {
        return { ...base, isNen: false };
      }
      return {
        ...base,
        isNen: true,
        hatsuType: textOrNull(ability.hatsuType),
        auraCost: Number(ability.auraCost),
        categoryIds: ability.categoryIds.map(Number),
        conditions: ability.conditions.map((condition) => ({
          description: condition.description,
          type: condition.type,
        })),
      };
    }),
    items: values.items.map((item) => {
      const abilityIndex = values.abilities.findIndex(
        (ability) => ability.key === item.conjuredBy,
      );
      return {
        name: item.name,
        description: item.description,
        debutArcId: idOrNull(item.debutArcId),
        isNen: item.isNen,
        conjuredByIndex: item.isNen && abilityIndex >= 0 ? abilityIndex : null,
      };
    }),
  };
}
