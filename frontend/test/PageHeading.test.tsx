import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageHeading } from '@/components/PageHeading';

describe('PageHeading', () => {
  it('shows the title and links back to the search', () => {
    render(<PageHeading title="Acesso" />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Acesso' }),
    ).toBeDefined();

    expect(
      screen
        .getByRole('link', { name: 'Voltar para a busca' })
        .getAttribute('href'),
    ).toBe('/search');
  });
});
