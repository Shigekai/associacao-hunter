import { redirect } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authorize, signIn, signOut, type AccessState } from '@/lib/access';
import { checkToken } from '@/lib/api';
import { mockCookies } from './mocks/cookies';
import { mockRedirect, redirectError } from './mocks/redirect';

vi.mock('next/headers');
vi.mock('next/navigation');
vi.mock('@/lib/api');

const idle: AccessState = { accepted: false, error: null };
const token = 'a'.repeat(64);
const failure = 'Não foi possível conferir o token agora. Tente de novo.';

function tokenForm(value: string) {
  const formData = new FormData();
  formData.set('token', value);
  return formData;
}

describe('authorize', () => {
  it('checks the trimmed token and stores it in an httpOnly cookie for 14 days', async () => {
    const store = mockCookies();
    vi.mocked(checkToken).mockResolvedValue(true);

    const state = await authorize(idle, tokenForm(`  ${token}\n`));

    expect(state).toEqual({ accepted: true, error: null });
    expect(checkToken).toHaveBeenCalledWith(token);
    expect(store.set).toHaveBeenCalledWith('registrarToken', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 14 * 24 * 60 * 60,
    });
  });

  it('marks the cookie Secure in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const store = mockCookies();
    vi.mocked(checkToken).mockResolvedValue(true);

    await authorize(idle, tokenForm(token));

    expect(store.set).toHaveBeenCalledWith(
      'registrarToken',
      token,
      expect.objectContaining({ secure: true }),
    );
  });

  it.each([
    ['a blank token', '   '],
    ['a token of another length', 'a'.repeat(63)],
    ['a token with characters fetch cannot send', `“${'a'.repeat(62)}”`],
  ])('rejects %s without calling the API', async (_, value) => {
    const store = mockCookies();

    const state = await authorize(idle, tokenForm(value));

    expect(state).toEqual({ accepted: false, error: 'Token inválido' });
    expect(checkToken).not.toHaveBeenCalled();
    expect(store.set).not.toHaveBeenCalled();
  });

  it('rejects a token the API refuses and leaves the cookies alone', async () => {
    const store = mockCookies();
    vi.mocked(checkToken).mockResolvedValue(false);

    const state = await authorize(idle, tokenForm(token));

    expect(state).toEqual({ accepted: false, error: 'Token inválido' });
    expect(store.set).not.toHaveBeenCalled();
    expect(store.delete).not.toHaveBeenCalled();
  });

  it('asks to try again when the check fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const store = mockCookies();
    vi.mocked(checkToken).mockRejectedValue(
      new Error('API request failed: 500 /auth'),
    );

    const state = await authorize(idle, tokenForm(token));

    expect(state).toEqual({ accepted: false, error: failure });
    expect(store.set).not.toHaveBeenCalled();
  });
});

describe('signIn', () => {
  beforeEach(() => {
    mockRedirect();
  });

  it('goes to /register replacing /login in the history', async () => {
    mockCookies();
    vi.mocked(checkToken).mockResolvedValue(true);

    await expect(signIn(idle, tokenForm(token))).rejects.toBe(redirectError);
    expect(redirect).toHaveBeenCalledWith('/register', 'replace');
  });

  it('stays on /login with the error when the token is refused', async () => {
    mockCookies();
    vi.mocked(checkToken).mockResolvedValue(false);

    expect(await signIn(idle, tokenForm(token))).toEqual({
      accepted: false,
      error: 'Token inválido',
    });
    expect(redirect).not.toHaveBeenCalled();
  });
});

describe('signOut', () => {
  it('deletes the cookie and goes to the search', async () => {
    mockRedirect();
    const store = mockCookies();

    await expect(signOut()).rejects.toBe(redirectError);
    expect(store.delete).toHaveBeenCalledWith('registrarToken');
    expect(redirect).toHaveBeenCalledWith('/search');
  });
});
