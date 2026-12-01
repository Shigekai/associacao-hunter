import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SignOutButton } from '@/components/register/SignOutButton';
import { signOut } from '@/lib/access';

vi.mock('@/lib/access');

describe('SignOutButton', () => {
  it('signs out', async () => {
    const user = userEvent.setup();
    render(<SignOutButton />);

    await user.click(screen.getByRole('button', { name: 'Sair' }));

    await waitFor(() => expect(signOut).toHaveBeenCalled());
  });
});
