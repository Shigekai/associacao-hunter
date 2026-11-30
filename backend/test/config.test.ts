import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('config', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('refuses to start without ADMIN_TOKEN', async () => {
    vi.stubEnv('ADMIN_TOKEN', '');

    await expect(import('../src/config.js')).rejects.toThrow('Missing environment variable: ADMIN_TOKEN');
  });

  it.each(['123', 'g'.repeat(64), '0'.repeat(63)])('refuses the ADMIN_TOKEN %s', async (token) => {
    vi.stubEnv('ADMIN_TOKEN', token);

    await expect(import('../src/config.js')).rejects.toThrow(
      'Invalid environment variable: ADMIN_TOKEN must be 64 hexadecimal characters (openssl rand -hex 32)',
    );
  });

  it('accepts a 64-character hex ADMIN_TOKEN', async () => {
    vi.stubEnv('ADMIN_TOKEN', 'A'.repeat(32) + '9'.repeat(32));

    const { config } = await import('../src/config.js');

    expect(config.adminToken).toBe('A'.repeat(32) + '9'.repeat(32));
  });
});
