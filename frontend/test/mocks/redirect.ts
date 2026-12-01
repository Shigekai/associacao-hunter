import { redirect } from 'next/navigation';
import { vi } from 'vitest';

export const redirectError = new Error('redirect');

export function mockRedirect() {
  vi.mocked(redirect).mockImplementation(() => {
    throw redirectError;
  });
}
