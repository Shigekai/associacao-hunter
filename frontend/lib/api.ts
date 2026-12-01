import 'server-only';
import { connection } from 'next/server';
import { cache } from 'react';
import { withFilters, type SearchFilters } from '@/lib/utils';

const requestTimeoutMs = 60_000;

export type Arc = {
  id: number;
  name: string;
  startChapter: number;
  endChapter: number | null;
};

export type NenCategory = {
  id: number;
  name: string;
};

export type Affiliation = {
  id: number;
  name: string;
  type: string;
};

export type Location = {
  id: number;
  name: string;
};

export type FieldErrors = Record<string, string>;

export type CreateCharacterResponse =
  | { status: 'created'; id: number }
  | { status: 'invalid'; fields: FieldErrors }
  | { status: 'unauthorized' };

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

export type CharacterSheet = {
  character: {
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
  nen: {
    categories: { name: string; affinityType: string }[];
    efficiency: { category: string; percent: number | null }[];
  };
  abilities: {
    name: string;
    description: string;
    hatsuType: string | null;
    auraCost: number | null;
    categories: string[];
    conditions: { description: string; type: string }[];
  }[];
  items: {
    name: string;
    description: string;
    isNen: boolean;
    conjuredBy: string | null;
    categories: string[];
  }[];
  affiliations: {
    name: string;
    type: string;
    role: string;
    joinedArc: string;
    leftArc: string | null;
    isActive: boolean;
  }[];
  arcs: {
    number: number;
    name: string;
    startChapter: number;
    endChapter: number | null;
  }[];
};

function apiUrl(path: string) {
  const baseUrl = process.env.API_URL?.replace(/\/+$/, '');
  if (!baseUrl) {
    throw new Error('Missing environment variable: API_URL');
  }
  return `${baseUrl}${path}`;
}

export async function isApiReady() {
  await connection();
  const url = apiUrl('/health');
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(requestTimeoutMs),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function apiFetch(path: string, init?: RequestInit) {
  await connection();
  return fetch(apiUrl(path), {
    ...init,
    signal: AbortSignal.timeout(requestTimeoutMs),
  });
}

async function readJson<T>(response: Response, path: string): Promise<T> {
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${path}`);
  }
  return (await response.json()) as T;
}

async function getJson<T>(path: string): Promise<T> {
  return readJson<T>(await apiFetch(path), path);
}

export function getArcs() {
  return getJson<Arc[]>('/arcs');
}

export function getNenCategories() {
  return getJson<NenCategory[]>('/nen-categories');
}

export function getAffiliations() {
  return getJson<Affiliation[]>('/affiliations');
}

export function getLocations() {
  return getJson<Location[]>('/locations');
}

export async function searchCharacters(
  filters: SearchFilters,
): Promise<CharacterSummary[] | null> {
  const path = withFilters('/characters', filters);
  const response = await apiFetch(path);
  if (response.status === 400) {
    return null;
  }
  return readJson<CharacterSummary[]>(response, path);
}

export const getCharacterSheet = cache(
  async (hunterId: string): Promise<CharacterSheet | null> => {
    const path = `/characters/${hunterId}`;
    const response = await apiFetch(path);
    if (response.status === 404 || response.status === 400) {
      return null;
    }
    return readJson<CharacterSheet>(response, path);
  },
);

export function getPortrait(hunterId: string) {
  return apiFetch(`/characters/${encodeURIComponent(hunterId)}/portrait`);
}

export async function checkToken(token: string) {
  const response = await apiFetch('/auth', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 204) {
    return true;
  }
  if (response.status === 401) {
    return false;
  }
  throw new Error(`API request failed: ${response.status} /auth`);
}

export async function createCharacter(
  token: string,
  body: FormData,
): Promise<CreateCharacterResponse> {
  const response = await apiFetch('/characters', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body,
  });
  if (response.status === 201) {
    const { id } = (await response.json()) as { id: number };
    return { status: 'created', id };
  }
  if (response.status === 400 || response.status === 409) {
    const { fields } = (await response.json()) as { fields?: FieldErrors };
    return { status: 'invalid', fields: fields ?? {} };
  }
  if (response.status === 401) {
    return { status: 'unauthorized' };
  }
  throw new Error(`API request failed: ${response.status} /characters`);
}
