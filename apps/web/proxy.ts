import { NextResponse, NextRequest } from 'next/server';

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  console.log('PROXY HIT:', pathname);

  if (pathname.startsWith('/admin') || pathname.startsWith('/admin-login')) {
    return NextResponse.next();
  }

  let loginEnabled = true;
  let pages: { path: string; enabled: boolean }[] = [];

  try {
    const res = await fetch('http://localhost:3001/settings/public', { cache: 'no-store' });
    const data = await res.json();
    console.log('PROXY PAGES:', JSON.stringify(data.pages));
    console.log('PROXY PATHNAME:', pathname);
    loginEnabled = data.loginEnabled;
    pages = data.pages;
  } catch (e) {
    console.log('PROXY FETCH FAILED:', e);
    return NextResponse.next();
  }

  if (!loginEnabled && pathname.startsWith('/auth')) {
    console.log('BLOCKING /auth');
    return NextResponse.rewrite(new URL('/404-page', req.url));
  }

  const page = pages.find((p) => p.path === pathname);
  console.log('PROXY FOUND PAGE:', JSON.stringify(page));
  if (page && !page.enabled) {
    console.log('BLOCKING PAGE:', pathname);
    return NextResponse.rewrite(new URL('/404-page', req.url));
  }

  return NextResponse.next();
}
export const config = {
  matcher: ['/((?!_next|api|favicon.ico|.*\\..*).*)'],
};