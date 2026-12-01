import { readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const sourceDirectory = join(import.meta.dirname, '../frontend/public/characters');
const outputFile = join(import.meta.dirname, 'portraits.sql');

const portraits = [
  { file: 'chrollo-lucilfer.jpg', firstName: 'Chrollo', lastName: 'Lucilfer' },
  { file: 'gon-freecss.jpg', firstName: 'Gon', lastName: 'Freecss' },
  { file: 'hisoka-morow.jpg', firstName: 'Hisoka', lastName: 'Morow' },
  { file: 'illumi-zoldyck.jpg', firstName: 'Illumi', lastName: 'Zoldyck' },
  { file: 'isaac-netero.jpg', firstName: 'Isaac', lastName: 'Netero' },
  { file: 'killua-zoldyck.jpg', firstName: 'Killua', lastName: 'Zoldyck' },
  { file: 'kurapika.jpg', firstName: 'Kurapika', lastName: null },
  { file: 'leorio-paradinight.jpg', firstName: 'Leorio', lastName: 'Paradinight' },
  { file: 'neferpitou.jpg', firstName: 'Neferpitou', lastName: null },
];

const mimeTypes: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function insertStatement({ file, firstName, lastName }: (typeof portraits)[number]) {
  const lastNameCondition = lastName === null ? 'IS NULL' : `= '${lastName}'`;
  const base64Lines = readFileSync(join(sourceDirectory, file)).toString('base64').match(/.{1,76}/g)!.join('\n');
  return [
    'INSERT INTO character_portraits (character_id, content, mime_type) VALUES',
    `((SELECT id FROM characters WHERE first_name = '${firstName}' AND last_name ${lastNameCondition}), decode('`,
    base64Lines,
    `', 'base64'), '${mimeTypes[extname(file)]}')`,
    'ON CONFLICT (character_id) DO UPDATE SET content = EXCLUDED.content, mime_type = EXCLUDED.mime_type;',
  ].join('\n');
}

writeFileSync(outputFile, portraits.map(insertStatement).join('\n\n') + '\n');
