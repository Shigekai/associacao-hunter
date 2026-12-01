import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { TokenField } from '@/components/access/TokenField';

function tokenInput() {
  return screen.getByLabelText<HTMLInputElement>('Token de registrador');
}

describe('TokenField', () => {
  it('ties the error to the field', () => {
    render(<TokenField id="token" error="Token inválido" />);

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('Token inválido');
    expect(tokenInput().getAttribute('aria-invalid')).toBe('true');
    expect(tokenInput().getAttribute('aria-describedby')).toBe(alert.id);
  });

  it('shows no error state without an error', () => {
    render(<TokenField id="token" error={null} />);

    expect(screen.queryByRole('alert')).toBeNull();
    expect(tokenInput().getAttribute('aria-invalid')).toBeNull();
  });

  it('shows and hides the token', async () => {
    const user = userEvent.setup();
    render(<TokenField id="token" error={null} />);
    const toggle = screen.getByRole('button', { name: 'Mostrar token' });

    expect(tokenInput().type).toBe('password');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');

    await user.click(toggle);
    expect(tokenInput().type).toBe('text');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');

    await user.click(toggle);
    expect(tokenInput().type).toBe('password');
  });
});
