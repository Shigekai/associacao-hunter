import { getDb } from '../database.js';
import type {
  AffiliationDoc,
  ArcDoc,
  CharacterDoc,
  CharacterPortraitDoc,
  LocationDoc,
  NenCategoryDoc,
} from '../seed.js';

type CharacterDetails = {
  id: number;
  firstName: string;
  lastName: string | null;
  nicknames: string[];
  birthDate: string | null;
  sex: string | null;
  isAlive: boolean;
  birthplace: string | null;
  isLicensedHunter: boolean;
  hasPortrait: boolean;
};

type CharacterNenCategory = {
  name: string;
  affinityType: string;
};

type CategoryEfficiency = {
  category: string;
  percent: number | null;
};

type CharacterAbility = {
  name: string;
  description: string;
  hatsuType: string | null;
  auraCost: number | null;
  categories: string[];
  conditions: { description: string; type: string }[];
};

type CharacterItem = {
  name: string;
  description: string;
  isNen: boolean;
  conjuredBy: string | null;
  categories: string[];
};

type Membership = {
  name: string;
  type: string;
  role: string;
  joinedArc: string;
  leftArc: string | null;
  isActive: boolean;
};

type CharacterArc = {
  number: number;
  name: string;
  startChapter: number;
  endChapter: number | null;
};

export type CharacterSheet = {
  character: CharacterDetails;
  nen: {
    categories: CharacterNenCategory[];
    efficiency: CategoryEfficiency[];
  };
  abilities: CharacterAbility[];
  items: CharacterItem[];
  affiliations: Membership[];
  arcs: CharacterArc[];
};

const ptBrCollator = new Intl.Collator('pt-BR');

export async function findCharacterSheet(characterId: number): Promise<CharacterSheet | null> {
  const db = await getDb();
  const [doc, portraitDoc, locations, nenCategories, affiliations, arcs] = await Promise.all([
    db.collection<CharacterDoc>('characters').findOne({ _id: characterId }),
    db
      .collection<CharacterPortraitDoc>('character_portraits')
      .findOne({ _id: characterId }, { projection: { _id: 1 } }),
    db.collection<LocationDoc>('locations').find().toArray(),
    db.collection<NenCategoryDoc>('nen_categories').find().sort({ _id: 1 }).toArray(),
    db.collection<AffiliationDoc>('affiliations').find().toArray(),
    db.collection<ArcDoc>('arcs').find().sort({ startChapter: 1, _id: 1 }).toArray(),
  ]);

  if (!doc) {
    return null;
  }

  const locationMap = new Map(locations.map((l) => [l._id, l.name]));
  const categoryMap = new Map(nenCategories.map((c) => [c._id, c]));
  const affiliationMap = new Map(affiliations.map((a) => [a._id, a]));
  const arcMap = new Map(arcs.map((a) => [a._id, a]));

  const isLicensedHunter = doc.affiliations.some(
    (m) => affiliationMap.get(m.affiliationId)?.name === 'Associação Hunter' && m.leftArcId === null,
  );

  const character: CharacterDetails = {
    id: doc._id,
    firstName: doc.firstName,
    lastName: doc.lastName,
    nicknames: [...doc.nicknames].sort(ptBrCollator.compare),
    birthDate: doc.birthDate,
    sex: doc.sex,
    isAlive: doc.isAlive,
    birthplace: doc.birthplaceId !== null ? (locationMap.get(doc.birthplaceId) ?? null) : null,
    isLicensedHunter,
    hasPortrait: portraitDoc !== null,
  };

  const sortedCategories = [...doc.nenCategories].sort((a, b) => {
    const aPrincipal = a.affinityType === 'Principal' ? 1 : 0;
    const bPrincipal = b.affinityType === 'Principal' ? 1 : 0;
    if (aPrincipal !== bPrincipal) {
      return bPrincipal - aPrincipal;
    }
    return a.categoryId - b.categoryId;
  });

  const categories: CharacterNenCategory[] = sortedCategories.map((c) => ({
    name: categoryMap.get(c.categoryId)?.name ?? '',
    affinityType: c.affinityType,
  }));

  const principalEntry = sortedCategories.find((c) => c.affinityType === 'Principal');
  const principalDoc = principalEntry ? categoryMap.get(principalEntry.categoryId) : undefined;
  const affinityByTarget = new Map(
    principalDoc?.affinities.map((a) => [a.targetCategoryId, a.efficiencyPercent]) ?? [],
  );

  const efficiency: CategoryEfficiency[] = nenCategories.map((nc) => ({
    category: nc.name,
    percent: principalDoc
      ? nc._id === principalDoc._id
        ? 100
        : (affinityByTarget.get(nc._id) ?? null)
      : null,
  }));

  const abilityByName = new Map(doc.abilities.map((a) => [a.name, a]));

  const abilities: CharacterAbility[] = [...doc.abilities]
    .sort((a, b) => ptBrCollator.compare(a.name, b.name))
    .map((a) => ({
      name: a.name,
      description: a.description,
      hatsuType: a.isNen ? a.hatsuType : null,
      auraCost: a.isNen ? a.auraCost : null,
      categories: a.isNen
        ? [...a.categoryIds].sort((x, y) => x - y).map((id) => categoryMap.get(id)?.name ?? '')
        : [],
      conditions: a.isNen
        ? [...a.conditions].sort((x, y) => ptBrCollator.compare(x.description, y.description))
        : [],
    }));

  const items: CharacterItem[] = [...doc.items]
    .sort((a, b) => ptBrCollator.compare(a.name, b.name))
    .map((item) => {
      const conjuringAbility = item.conjuredBy ? abilityByName.get(item.conjuredBy) : undefined;
      return {
        name: item.name,
        description: item.description,
        isNen: item.isNen,
        conjuredBy: item.conjuredBy,
        categories: conjuringAbility
          ? [...conjuringAbility.categoryIds]
              .sort((x, y) => x - y)
              .map((id) => categoryMap.get(id)?.name ?? '')
          : [],
      };
    });

  const sortedAffiliations: Membership[] = [...doc.affiliations]
    .map((m) => {
      const af = affiliationMap.get(m.affiliationId);
      const joined = arcMap.get(m.joinedArcId);
      const left = m.leftArcId !== null ? arcMap.get(m.leftArcId) : undefined;
      return {
        name: af?.name ?? '',
        type: af?.type ?? '',
        role: m.role,
        joinedArc: joined?.name ?? '',
        leftArc: left?.name ?? null,
        isActive: m.leftArcId === null,
        _joinedStart: joined?.startChapter ?? 0,
      };
    })
    .sort((a, b) => a._joinedStart - b._joinedStart || ptBrCollator.compare(a.name, b.name))
    .map(({ _joinedStart: _, ...rest }) => rest);

  const characterArcSet = new Set(doc.arcIds);
  const characterArcs: CharacterArc[] = arcs
    .map((arc, index) => ({
      id: arc._id,
      number: index + 1,
      name: arc.name,
      startChapter: arc.startChapter,
      endChapter: arc.endChapter,
    }))
    .filter((arc) => characterArcSet.has(arc.id))
    .map(({ id: _, ...rest }) => rest);

  return {
    character,
    nen: { categories, efficiency },
    abilities,
    items,
    affiliations: sortedAffiliations,
    arcs: characterArcs,
  };
}
