import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createCharacter } from '@/lib/api';
import { registerCharacter } from '@/lib/registration';
import { mockCookies } from './mocks/cookies';
import { mockRedirect, redirectError } from './mocks/redirect';

vi.mock('next/cache');
vi.mock('next/headers');
vi.mock('next/navigation');
vi.mock('@/lib/api');

const token = 'a'.repeat(64);

function registrationForm(portrait?: File) {
  const formData = new FormData();
  formData.set('data', '{"firstName":"Kite"}');
  formData.set('extra', 'ignored');
  if (portrait) {
    formData.set('portrait', portrait);
  }
  return formData;
}

describe('registerCharacter', () => {
  beforeEach(() => {
    mockRedirect();
  });

  it('sends only data and portrait with the cookie token, then opens the new sheet', async () => {
    mockCookies().get.mockReturnValue({ value: token });
    vi.mocked(createCharacter).mockResolvedValue({ status: 'created', id: 42 });
    const portrait = new File(['bytes'], 'kite.png', { type: 'image/png' });

    await expect(registerCharacter(registrationForm(portrait))).rejects.toBe(
      redirectError,
    );

    const [sentToken, body] = vi.mocked(createCharacter).mock.calls[0];
    expect(sentToken).toBe(token);
    expect([...body.keys()]).toEqual(['data', 'portrait']);
    expect(body.get('data')).toBe('{"firstName":"Kite"}');
    expect((body.get('portrait') as File).name).toBe('kite.png');
    expect(revalidatePath).toHaveBeenCalledWith('/hunters');
    expect(redirect).toHaveBeenCalledWith('/hunters/42');
  });

  it('asks for the token without calling the API when the cookie is missing', async () => {
    mockCookies().get.mockReturnValue(undefined);

    expect(await registerCharacter(registrationForm())).toEqual({
      status: 'unauthorized',
    });
    expect(createCharacter).not.toHaveBeenCalled();
  });

  it.each([
    [{ status: 'invalid', fields: { firstName: 'Informe o nome' } }],
    [{ status: 'unauthorized' }],
  ] as const)('returns the API answer %o as is', async (answer) => {
    mockCookies().get.mockReturnValue({ value: token });
    vi.mocked(createCharacter).mockResolvedValue(answer);

    expect(await registerCharacter(registrationForm())).toEqual(answer);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('reports a failure when the API errors or times out', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockCookies().get.mockReturnValue({ value: token });
    vi.mocked(createCharacter).mockRejectedValue(new Error('timeout'));

    expect(await registerCharacter(registrationForm())).toEqual({
      status: 'failed',
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
