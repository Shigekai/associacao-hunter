import { existsSync } from 'node:fs';
import path from 'node:path';
import { PortraitImage } from '@/components/PortraitImage';
import { fullName, slugify } from '@/lib/utils';

type PortraitCharacter = {
  id: number;
  firstName: string;
  lastName: string | null;
  hasPortrait: boolean;
};

type CharacterPortraitProps = {
  character: PortraitCharacter;
  alt: string;
  sizes: string;
  loading?: 'eager' | 'lazy';
  className?: string;
};

function portraitSrc(character: PortraitCharacter) {
  if (character.hasPortrait) {
    return `/api/hunters/${character.id}/portrait`;
  }
  const file = `${slugify(fullName(character))}.jpg`;
  return existsSync(path.join(process.cwd(), 'public', 'characters', file))
    ? `/characters/${file}`
    : null;
}

export function CharacterPortrait({
  character,
  ...imageProps
}: CharacterPortraitProps) {
  const src = portraitSrc(character);

  return <PortraitImage key={src} src={src} {...imageProps} />;
}
