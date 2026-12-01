import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CharacterPortrait } from '@/components/CharacterPortrait';
import { character } from './mocks/lists';

describe('CharacterPortrait', () => {
  it('loads the portrait stored in the database when there is one', () => {
    render(
      <CharacterPortrait
        character={character(8, 'Isaac', 'Netero', { hasPortrait: true })}
        alt="Netero"
        sizes="1px"
      />,
    );

    expect(
      screen.getByRole('img', { name: 'Netero' }).getAttribute('src'),
    ).toContain(encodeURIComponent('/api/hunters/8/portrait'));
  });

  it('falls back to the picture in public/characters named after the character', () => {
    render(
      <CharacterPortrait
        character={character(8, 'Isaac', 'Netero')}
        alt="Netero"
        sizes="1px"
      />,
    );

    expect(
      screen.getByRole('img', { name: 'Netero' }).getAttribute('src'),
    ).toContain(encodeURIComponent('/characters/isaac-netero.jpg'));
  });

  it('requests no image when there is neither', () => {
    const { container } = render(
      <CharacterPortrait
        character={character(10, 'Ging', 'Freecss')}
        alt="Ging"
        sizes="1px"
      />,
    );

    expect(container.querySelector('img')).toBeNull();
  });
});
