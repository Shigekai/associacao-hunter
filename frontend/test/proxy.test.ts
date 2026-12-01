// @vitest-environment node
import {
  getRedirectUrl,
  unstable_doesMiddlewareMatch,
} from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { config, proxy } from '@/proxy';

function requestPage(
  path: string,
  { method = 'GET', token }: { method?: string; token?: string } = {},
) {
  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    headers: token ? { cookie: `registrarToken=${token}` } : {},
  });
}

describe('proxy', () => {
  it.each([
    ['/login', true],
    ['/register', true],
    ['/search', false],
    ['/hunters', false],
  ])('runs on %s: %s', (url, expected) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(expected);
  });

  it('sends /register without the cookie to /login', () => {
    expect(getRedirectUrl(proxy(requestPage('/register')))).toBe(
      'http://localhost:3000/login',
    );
  });

  it('lets /register through with the cookie', () => {
    expect(
      getRedirectUrl(proxy(requestPage('/register', { token: 'abc' }))),
    ).toBeNull();
  });

  it('sends /login with the cookie to /register', () => {
    expect(getRedirectUrl(proxy(requestPage('/login', { token: 'abc' })))).toBe(
      'http://localhost:3000/register',
    );
  });

  it('shows /login without the cookie', () => {
    expect(getRedirectUrl(proxy(requestPage('/login')))).toBeNull();
  });

  it('lets a Server Action on /register through without the cookie', () => {
    expect(
      getRedirectUrl(proxy(requestPage('/register', { method: 'POST' }))),
    ).toBeNull();
  });
});
