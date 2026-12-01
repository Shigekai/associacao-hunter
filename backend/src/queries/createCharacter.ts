import { Binary } from 'mongodb';
import { getDb } from '../database.js';
import type { CreateCharacterInput, RegistrationCatalogs } from '../schemas/character.js';
import type {
  AffiliationDoc,
  ArcDoc,
  CharacterDoc,
  CharacterPortraitDoc,
  CounterDoc,
  LocationDoc,
  NenCategoryDoc,
} from '../seed.js';
import type { Portrait } from './portraits.js';

export type RegistrationConflicts = {
  characterExists: boolean;
  existingAbilities: string[];
};

export async function findRegistrationCatalogs(): Promise<RegistrationCatalogs> {
  const db = await getDb();
  const [locations, affiliations, categories, arcs] = await Promise.all([
    db.collection<LocationDoc>('locations').find({}, { projection: { _id: 1 } }).toArray(),
    db.collection<AffiliationDoc>('affiliations').find({}, { projection: { _id: 1 } }).toArray(),
    db.collection<NenCategoryDoc>('nen_categories').find({}, { projection: { _id: 1 } }).toArray(),
    db.collection<ArcDoc>('arcs').find({}, { projection: { _id: 1, startChapter: 1 } }).toArray(),
  ]);

  return {
    locationIds: new Set(locations.map((doc) => doc._id)),
    affiliationIds: new Set(affiliations.map((doc) => doc._id)),
    categoryIds: new Set(categories.map((doc) => doc._id)),
    arcStartChapters: new Map(arcs.map((doc) => [doc._id, doc.startChapter])),
  };
}

export async function findRegistrationConflicts(
  firstName: string,
  lastName: string | null,
  abilityNames: string[],
): Promise<RegistrationConflicts> {
  const db = await getDb();
  const [existingCharacter, charactersWithAbilities] = await Promise.all([
    db
      .collection<CharacterDoc>('characters')
      .findOne({ firstName, lastName }, { projection: { _id: 1 } }),
    abilityNames.length > 0
      ? db
          .collection<CharacterDoc>('characters')
          .find({ 'abilities.name': { $in: abilityNames } }, { projection: { 'abilities.name': 1 } })
          .toArray()
      : Promise.resolve([]),
  ]);

  const requestedNames = new Set(abilityNames);
  const existingAbilities = charactersWithAbilities
    .flatMap((c) => c.abilities.map((a) => a.name))
    .filter((name) => requestedNames.has(name));

  return {
    characterExists: existingCharacter !== null,
    existingAbilities,
  };
}

async function nextCharacterId(): Promise<number> {
  const db = await getDb();
  const counter = await db.collection<CounterDoc>('counters').findOneAndUpdate(
    { _id: 'characters' },
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true },
  );
  return counter!.seq;
}

export async function insertCharacter(
  data: CreateCharacterInput,
  portrait: Portrait | null,
): Promise<number> {
  const db = await getDb();
  const characterId = await nextCharacterId();

  const characterDoc: CharacterDoc = {
    _id: characterId,
    firstName: data.firstName,
    lastName: data.lastName,
    nicknames: data.nicknames,
    birthDate: data.birthDate,
    sex: data.sex,
    isAlive: data.isAlive,
    birthplaceId: data.birthplaceId,
    nenCategories: data.nenCategories,
    affiliations: data.affiliations,
    arcIds: data.arcIds,
    abilities: data.abilities.map((ability) => ({
      name: ability.name,
      description: ability.description,
      debutArcId: ability.debutArcId,
      isNen: ability.isNen,
      hatsuType: ability.isNen ? ability.hatsuType : null,
      auraCost: ability.isNen ? ability.auraCost : null,
      categoryIds: ability.isNen ? ability.categoryIds : [],
      conditions: ability.isNen ? ability.conditions : [],
    })),
    items: data.items.map((item) => ({
      name: item.name,
      description: item.description,
      isNen: item.isNen,
      conjuredBy: item.conjuredByIndex !== null ? data.abilities[item.conjuredByIndex].name : null,
      debutArcId: item.debutArcId,
    })),
  };

  await db.collection<CharacterDoc>('characters').insertOne(characterDoc);

  if (portrait) {
    try {
      await db.collection<CharacterPortraitDoc>('character_portraits').insertOne({
        _id: characterId,
        content: new Binary(portrait.content),
        mimeType: portrait.mimeType as CharacterPortraitDoc['mimeType'],
      });
    } catch (error) {
      await db.collection<CharacterDoc>('characters').deleteOne({ _id: characterId });
      throw error;
    }
  }

  return characterId;
}
