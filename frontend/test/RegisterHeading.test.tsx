import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RegisterHeading } from '@/components/register/RegisterHeading';

vi.mock('@/lib/access');

describe('RegisterHeading', () => {
  it('shows the title and links back to the search', () => {
    render(<RegisterHeading />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Cadastrar hunter' }),
    ).toBeDefined();
    expect(
      screen
        .getByRole('link', { name: 'Voltar para a busca' })
        .getAttribute('href'),
    ).toBe('/search');
  });
});
