import { NextResponse, type NextRequest } from 'next/server';
import { accessCookieName } from '@/lib/accessCookie';

export function proxy(request: NextRequest) {
  if (request.method !== 'GET') {
    return NextResponse.next();
  }
  const hasToken = request.cookies.has(accessCookieName);
  const { pathname } = request.nextUrl;
  if (pathname === '/register' && !hasToken) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  if (pathname === '/login' && hasToken) {
    return NextResponse.redirect(new URL('/register', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/login', '/register'],
};
