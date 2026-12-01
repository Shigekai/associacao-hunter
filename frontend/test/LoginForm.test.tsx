import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoginForm } from '@/components/access/LoginForm';
import { signIn, type AccessState } from '@/lib/access';

vi.mock('@/lib/access');

function tokenInput() {
  return screen.getByLabelText<HTMLInputElement>('Token de registrador');
}

describe('LoginForm', () => {
  it('sends the typed token, then keeps it and focuses it on a refusal', async () => {
    const user = userEvent.setup();
    vi.mocked(signIn).mockResolvedValue({
      accepted: false,
      error: 'Token inválido',
    });
    render(<LoginForm />);

    await user.type(tokenInput(), 'abc');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Token inválido',
    );
    expect(vi.mocked(signIn).mock.calls[0][1].get('token')).toBe('abc');
    expect(tokenInput().value).toBe('abc');
    expect(document.activeElement).toBe(tokenInput());
  });

  it('disables the button while the token is checked', async () => {
    const user = userEvent.setup();
    let answer: (state: AccessState) => void = () => undefined;
    vi.mocked(signIn).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    render(<LoginForm />);

    await user.type(tokenInput(), 'abc');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    const pending = await screen.findByRole('button', { name: 'Entrando…' });
    expect((pending as HTMLButtonElement).disabled).toBe(true);

    answer({ accepted: false, error: 'Token inválido' });
    await waitFor(() =>
      expect(
        screen.getByRole<HTMLButtonElement>('button', { name: 'Entrar' })
          .disabled,
      ).toBe(false),
    );
  });
});
