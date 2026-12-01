import type { FormikErrors } from 'formik';
import type { FieldErrors } from '@/lib/api';
import type { RegisterFormValues } from '@/lib/registerForm';

export type RegisterFormErrors = FormikErrors<RegisterFormValues>;

type ErrorEntry = [path: string, message: string];

type ErrorNode = Record<string, unknown> | unknown[];

export const registerSections = [
  { id: 'identity', number: '01', title: 'Identidade' },
  { id: 'nen', number: '02', title: 'Nen' },
  { id: 'affiliations', number: '03', title: 'Filiações' },
  { id: 'arcs', number: '04', title: 'Arcos' },
  { id: 'abilities', number: '05', title: 'Habilidades' },
  { id: 'items', number: '06', title: 'Equipamentos' },
  { id: 'submit', number: '07', title: 'Envio' },
] as const;

export type RegisterSectionId = (typeof registerSections)[number]['id'];

const sectionOfField: Record<string, RegisterSectionId> = {
  nenAffinities: 'nen',
  affiliations: 'affiliations',
  arcIds: 'arcs',
  abilities: 'abilities',
  items: 'items',
};

export function pathSection(path: string): RegisterSectionId {
  return sectionOfField[path.split('.')[0]] ?? 'identity';
}

export function sectionElementId(section: RegisterSectionId) {
  return `register-section-${section}`;
}

export function fieldId(path: string) {
  return `register-${path.replaceAll('.', '-')}`;
}

function isIndex(segment: string) {
  return /^\d+$/.test(segment);
}

function isContainer(value: unknown): value is ErrorNode {
  return typeof value === 'object' && value !== null;
}

function flattenInto(node: unknown, prefix: string, entries: ErrorEntry[]) {
  if (typeof node === 'string') {
    entries.push([prefix, node]);
    return;
  }
  if (!isContainer(node)) {
    return;
  }
  Object.entries(node).forEach(([segment, child]) =>
    flattenInto(
      child,
      prefix === '' ? segment : `${prefix}.${segment}`,
      entries,
    ),
  );
}

function flattenFormikErrors(errors: RegisterFormErrors): ErrorEntry[] {
  const entries: ErrorEntry[] = [];
  flattenInto(errors, '', entries);
  return entries;
}

function nestErrorEntries(entries: ErrorEntry[]): RegisterFormErrors {
  const root: Record<string, unknown> = {};
  entries.forEach(([path, message]) => {
    const segments = path.split('.');
    let node: ErrorNode = root;
    for (let index = 0; index < segments.length - 1; index += 1) {
      const segment = segments[index];
      const holder = node as Record<string, unknown>;
      if (!isContainer(holder[segment])) {
        holder[segment] = isIndex(segments[index + 1]) ? [] : {};
      }
      node = holder[segment] as ErrorNode;
    }
    const holder = node as Record<string, unknown>;
    const leaf = segments[segments.length - 1];
    if (holder[leaf] === undefined) {
      holder[leaf] = message;
    }
  });
  return root as RegisterFormErrors;
}

type ZodIssueLike = { path: PropertyKey[]; message: string };

export function zodIssuesToFormikErrors(
  issues: readonly ZodIssueLike[],
): RegisterFormErrors {
  return nestErrorEntries(
    issues.map((issue) => [issue.path.map(String).join('.'), issue.message]),
  );
}

const apiPathRules: [RegExp, string][] = [
  [/^nicknames\.(\d+)$/, 'nicknames.$1.name'],
  [/^nenCategories(\..*)?$/, 'nenAffinities'],
  [/^arcIds(\..*)?$/, 'arcIds'],
  [/^abilities\.(\d+)\.categoryIds\..*$/, 'abilities.$1.categoryIds'],
  [/^items\.(\d+)\.conjuredByIndex$/, 'items.$1.conjuredBy'],
];

function apiPathToFormPath(path: string) {
  const rule = apiPathRules.find(([pattern]) => pattern.test(path));
  return rule ? path.replace(rule[0], rule[1]) : path;
}

export function apiFieldErrorsToFormikErrors(
  fields: FieldErrors,
): RegisterFormErrors {
  return nestErrorEntries(
    Object.entries(fields)
      .filter(([path]) => path !== 'data')
      .map(([path, message]) => [apiPathToFormPath(path), message]),
  );
}

export function mergeFormikErrors(
  primary: RegisterFormErrors,
  secondary: RegisterFormErrors,
): RegisterFormErrors {
  return nestErrorEntries([
    ...flattenFormikErrors(primary),
    ...flattenFormikErrors(secondary),
  ]);
}

export function formikErrorsWithoutPath(
  errors: RegisterFormErrors,
  path: string,
): RegisterFormErrors {
  return nestErrorEntries(
    flattenFormikErrors(errors).filter(
      ([entryPath]) =>
        entryPath !== path &&
        !entryPath.startsWith(`${path}.`) &&
        !path.startsWith(`${entryPath}.`),
    ),
  );
}

const fieldOrder = [
  'portrait',
  'firstName',
  'lastName',
  'nicknames',
  'birthDate',
  'sex',
  'birthplaceId',
  'isAlive',
  'nenAffinities',
  'affiliations',
  'arcIds',
  'abilities',
  'items',
  'affiliationId',
  'role',
  'joinedArcId',
  'leftArcId',
  'name',
  'debutArcId',
  'description',
  'isNen',
  'hatsuType',
  'auraCost',
  'categoryIds',
  'conditions',
  'type',
  'conjuredBy',
  'categoryId',
  'affinityType',
];

function segmentRank(segment: string) {
  const rank = fieldOrder.indexOf(segment);
  return rank === -1 ? fieldOrder.length : rank;
}

function comparePaths(left: string, right: string) {
  const leftSegments = left.split('.');
  const rightSegments = right.split('.');
  const length = Math.min(leftSegments.length, rightSegments.length);
  for (let index = 0; index < length; index += 1) {
    const a = leftSegments[index];
    const b = rightSegments[index];
    if (a === b) {
      continue;
    }
    if (isIndex(a) && isIndex(b)) {
      return Number(a) - Number(b);
    }
    return segmentRank(a) - segmentRank(b);
  }
  return leftSegments.length - rightSegments.length;
}

const topLabels: Record<string, string> = {
  portrait: 'Retrato',
  firstName: 'Nome',
  lastName: 'Sobrenome',
  nicknames: 'Apelidos',
  birthDate: 'Nascimento',
  sex: 'Sexo',
  birthplaceId: 'Local de nascimento',
  isAlive: 'Vivo',
  nenAffinities: 'Categorias de Nen',
  affiliations: 'Filiações',
  arcIds: 'Arcos',
  abilities: 'Habilidades',
  items: 'Equipamentos',
};

const entityLabels: Record<string, string> = {
  affiliations: 'filiação',
  abilities: 'habilidade',
  items: 'equipamento',
  conditions: 'condição',
};

const leafLabels: Record<string, string> = {
  affiliationId: 'Afiliação',
  role: 'Cargo',
  joinedArcId: 'Arco de entrada',
  leftArcId: 'Arco de saída',
  name: 'Nome',
  description: 'Descrição',
  debutArcId: 'Arco de estreia',
  hatsuType: 'Tipo de hatsu',
  auraCost: 'Custo de aura',
  categoryIds: 'Categorias',
  conditions: 'Condições',
  type: 'Tipo',
  conjuredBy: 'Conjurado por',
};

function pathLabel(path: string) {
  const segments = path.split('.');
  const [top] = segments;
  if (segments.length === 1 || top === 'nenAffinities') {
    return topLabels[top] ?? top;
  }
  if (top === 'nicknames') {
    return `Apelido ${Number(segments[1]) + 1}`;
  }
  const contexts: string[] = [];
  segments.forEach((segment, index) => {
    if (isIndex(segment)) {
      contexts.unshift(
        `${entityLabels[segments[index - 1]]} ${Number(segment) + 1}`,
      );
    }
  });
  const leaf = segments[segments.length - 1];
  return [leafLabels[leaf] ?? leaf, ...contexts].join(' · ');
}

const sectionWideFields = ['affiliations', 'abilities', 'items'];

function targetElementId(path: string) {
  if (sectionWideFields.includes(path) || path.startsWith('nenAffinities')) {
    return sectionElementId(pathSection(path));
  }
  return fieldId(path);
}

export type SummaryItem = {
  path: string;
  label: string;
  href: string;
  message: string;
};

export function formikErrorsToSummaryItems(
  errors: RegisterFormErrors,
): SummaryItem[] {
  return flattenFormikErrors(errors)
    .sort(([left], [right]) => comparePaths(left, right))
    .map(([path, message]) => ({
      path,
      label: pathLabel(path),
      href: `#${targetElementId(path)}`,
      message,
    }));
}
