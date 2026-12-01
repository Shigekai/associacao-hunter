import { render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { describe, expect, it, vi } from 'vitest';
import { RegisterLink } from '@/components/RegisterLink';

vi.mock('next/navigation');

describe('RegisterLink', () => {
  it.each(['/register', '/login'])(
    'marks the link as the current page on %s',
    (path) => {
      vi.mocked(usePathname).mockReturnValue(path);

      render(<RegisterLink />);

      const link = screen.getByRole('link', { name: 'Cadastrar' });
      expect(link.getAttribute('href')).toBe('/register');
      expect(link.getAttribute('aria-current')).toBe('page');
    },
  );

  it('leaves it unmarked elsewhere', () => {
    vi.mocked(usePathname).mockReturnValue('/search');

    render(<RegisterLink />);

    expect(
      screen
        .getByRole('link', { name: 'Cadastrar' })
        .getAttribute('aria-current'),
    ).toBeNull();
  });
});
