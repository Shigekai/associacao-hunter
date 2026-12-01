import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RegisterFormLoader } from '@/components/register/RegisterFormLoader';
import {
  getAffiliations,
  getArcs,
  getLocations,
  getNenCategories,
} from '@/lib/api';
import { affiliations, arcs, locations, nenCategories } from './mocks/lists';

vi.mock('@/lib/api');
vi.mock('@/lib/access');
vi.mock('@/lib/registration');

describe('RegisterFormLoader', () => {
  it('fills the form with the lists from the API', async () => {
    vi.mocked(getLocations).mockResolvedValue(locations);
    vi.mocked(getAffiliations).mockResolvedValue(affiliations);
    vi.mocked(getArcs).mockResolvedValue(arcs);
    vi.mocked(getNenCategories).mockResolvedValue(nenCategories);

    render(await RegisterFormLoader());

    const birthplace = screen.getByRole('combobox', {
      name: 'Local de nascimento',
    }) as HTMLSelectElement;
    expect(Array.from(birthplace.options, (option) => option.text)).toEqual([
      'Desconhecido',
      'Ilha da Baleia',
      'Yorknew',
    ]);
    expect(
      screen.getByRole('checkbox', { name: 'Intensificação' }),
    ).toBeDefined();
    expect(
      screen.getByRole('checkbox', { name: 'Greed Island' }),
    ).toBeDefined();
  });
});
