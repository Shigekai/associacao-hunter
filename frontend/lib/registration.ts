'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { accessCookieName } from '@/lib/accessCookie';
import { createCharacter, type FieldErrors } from '@/lib/api';

export type RegisterResult =
  | { status: 'invalid'; fields: FieldErrors }
  | { status: 'unauthorized' }
  | { status: 'failed' };

export async function registerCharacter(
  formData: FormData,
): Promise<RegisterResult> {
  const token = (await cookies()).get(accessCookieName)?.value;
  if (!token) {
    return { status: 'unauthorized' };
  }

  const body = new FormData();
  body.set('data', String(formData.get('data') ?? ''));
  const portrait = formData.get('portrait');
  if (portrait instanceof File) {
    body.set('portrait', portrait);
  }

  let response;
  try {
    response = await createCharacter(token, body);
  } catch (error) {
    console.error('Character registration failed', error);
    return { status: 'failed' };
  }
  if (response.status !== 'created') {
    return response;
  }

  revalidatePath('/hunters');
  redirect(`/hunters/${response.id}`);
}
