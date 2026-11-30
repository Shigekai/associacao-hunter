'use server';

import { cookies } from 'next/headers';
import { redirect, RedirectType } from 'next/navigation';
import { accessCookieName } from '@/lib/accessCookie';
import { checkToken } from '@/lib/api';

export type AccessState = {
  accepted: boolean;
  error: string | null;
};

const cookieMaxAgeSeconds = 14 * 24 * 60 * 60;

const rejected: AccessState = { accepted: false, error: 'Token inválido' };

export async function authorize(
  _previous: AccessState,
  formData: FormData,
): Promise<AccessState> {
  const token = String(formData.get('token') ?? '').trim();
  if (!/^[0-9a-f]{64}$/i.test(token)) {
    return rejected;
  }
  let accepted: boolean;
  try {
    accepted = await checkToken(token);
  } catch (error) {
    console.error('Token check failed', error);
    return {
      accepted: false,
      error: 'Não foi possível conferir o token agora. Tente de novo.',
    };
  }
  if (!accepted) {
    return rejected;
  }
  (await cookies()).set(accessCookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: cookieMaxAgeSeconds,
  });
  return { accepted: true, error: null };
}

export async function signIn(
  previous: AccessState,
  formData: FormData,
): Promise<AccessState> {
  const state = await authorize(previous, formData);
  if (state.accepted) {
    redirect('/register', RedirectType.replace);
  }
  return state;
}

export async function signOut() {
  (await cookies()).delete(accessCookieName);
  redirect('/search');
}
