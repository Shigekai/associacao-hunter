import { getDb } from '../database.js';
import type { AffiliationDoc, ArcDoc, CharacterDoc, LocationDoc, NenCategoryDoc } from '../seed.js';

export type CharacterSummary = {
  id: number;
  firstName: string;
  lastName: string | null;
  birthDate: string | null;
  sex: string | null;
  birthplace: string | null;
  nenCategory: string | null;
  affiliations: string[];
  hatsus: string[];
  isLicensedHunter: boolean;
  hasPortrait: boolean;
};

export type CharacterFilters = {
  name: string | null;
  arcId: number | null;
  categoryId: number | null;
  affiliationId: number | null;
};

const ptBrCollator = new Intl.Collator('pt-BR');

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function findCharacters({
  name,
  arcId,
  categoryId,
  affiliationId,
}: CharacterFilters): Promise<CharacterSummary[]> {
  const db = await getDb();
  const [locations, arcs, nenCategories, affiliations] = await Promise.all([
    db.collection<LocationDoc>('locations').find().toArray(),
    db.collection<ArcDoc>('arcs').find().toArray(),
    db.collection<NenCategoryDoc>('nen_categories').find().toArray(),
    db.collection<AffiliationDoc>('affiliations').find().toArray(),
  ]);

  const locationMap = new Map(locations.map((l) => [l._id, l.name]));
  const arcMap = new Map(arcs.map((a) => [a._id, a]));
  const categoryMap = new Map(nenCategories.map((c) => [c._id, c.name]));
  const affiliationMap = new Map(affiliations.map((a) => [a._id, a]));

  const pipeline: Record<string, unknown>[] = [];

  if (name !== null) {
    const regex = new RegExp(escapeRegExp(name), 'i');
    pipeline.push({
      $addFields: {
        _fullName: {
          $cond: [
            { $ne: ['$lastName', null] },
            { $concat: ['$firstName', ' ', '$lastName'] },
            '$firstName',
          ],
        },
      },
    });
    pipeline.push({
      $match: {
        $or: [{ _fullName: regex }, { nicknames: regex }],
      },
    });
  }

  const match: Record<string, unknown> = {};
  if (arcId !== null) {
    match.arcIds = arcId;
  }
  if (categoryId !== null) {
    match['nenCategories.categoryId'] = categoryId;
  }
  if (affiliationId !== null) {
    if (arcId === null) {
      match['affiliations.affiliationId'] = affiliationId;
    } else {
      const targetArc = arcMap.get(arcId);
      if (!targetArc) {
        return [];
      }
      const validJoinedArcIds = arcs
        .filter((a) => a.startChapter <= targetArc.startChapter)
        .map((a) => a._id);
      const validLeftArcIds = arcs
        .filter((a) => a.startChapter >= targetArc.startChapter)
        .map((a) => a._id);

      match.affiliations = {
        $elemMatch: {
          affiliationId,
          joinedArcId: { $in: validJoinedArcIds },
          $or: [{ leftArcId: null }, { leftArcId: { $in: validLeftArcIds } }],
        },
      };
    }
  }

  if (Object.keys(match).length > 0) {
    pipeline.push({ $match: match });
  }

  pipeline.push(
    { $sort: { firstName: 1, lastName: 1 } },
    {
      $lookup: {
        from: 'character_portraits',
        let: { charId: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$_id', '$$charId'] } } },
          { $project: { _id: 1 } },
        ],
        as: '_portraitDocs',
      },
    },
    {
      $addFields: {
        hasPortrait: { $gt: [{ $size: '$_portraitDocs' }, 0] },
      },
    },
    { $project: { _portraitDocs: 0, _fullName: 0 } },
  );

  const docs = await db
    .collection<CharacterDoc>('characters')
    .aggregate<CharacterDoc & { hasPortrait: boolean }>(pipeline)
    .toArray();

  docs.sort((a, b) => {
    const first = ptBrCollator.compare(a.firstName, b.firstName);
    if (first !== 0) {
      return first;
    }
    if (a.lastName === null && b.lastName === null) {
      return 0;
    }
    if (a.lastName === null) {
      return 1;
    }
    if (b.lastName === null) {
      return -1;
    }
    return ptBrCollator.compare(a.lastName, b.lastName);
  });

  return docs.map((doc) => {
    const principal = [...doc.nenCategories]
      .filter((c) => c.affinityType === 'Principal')
      .sort((a, b) => a.categoryId - b.categoryId)[0];

    const activeAffiliations = doc.affiliations
      .filter((m) => m.leftArcId === null)
      .map((m) => ({
        name: affiliationMap.get(m.affiliationId)?.name ?? '',
        startChapter: arcMap.get(m.joinedArcId)?.startChapter ?? 0,
      }))
      .sort((a, b) => a.startChapter - b.startChapter || ptBrCollator.compare(a.name, b.name))
      .map((a) => a.name);

    const hatsus = doc.abilities
      .filter((a) => a.isNen)
      .map((a) => a.name)
      .sort(ptBrCollator.compare);

    const isLicensedHunter = doc.affiliations.some(
      (m) => affiliationMap.get(m.affiliationId)?.name === 'Associação Hunter' && m.leftArcId === null,
    );

    return {
      id: doc._id,
      firstName: doc.firstName,
      lastName: doc.lastName,
      birthDate: doc.birthDate,
      sex: doc.sex,
      birthplace: doc.birthplaceId !== null ? (locationMap.get(doc.birthplaceId) ?? null) : null,
      nenCategory: principal ? (categoryMap.get(principal.categoryId) ?? null) : null,
      affiliations: activeAffiliations,
      hatsus,
      isLicensedHunter,
      hasPortrait: doc.hasPortrait,
    };
  });
}
