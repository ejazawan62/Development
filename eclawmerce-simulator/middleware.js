import { NextResponse } from 'next/server';
import { COOKIE, currentUser } from '@/lib/session';

// Public: the start page "/" (the simulator itself needs a login), login, signup, Lite Assessment, free book (/book), member guide, Convene page + intake, privacy note, read-only client reports, auth endpoints. Everything else needs a login.
const PUBLIC = [/^\/$/, /^\/login$/, /^\/signup$/, /^\/connect$/, /^\/convene$/, /^\/privacy-assessment$/, /^\/r\/[^/]+$/, /^\/api\/auth\//, /^\/api\/intake$/, /^\/lite$/, /^\/api\/lite\/(scan|claim)$/, /^\/book$/, /^\/book\/get\/[^/]+$/, /^\/api\/book$/];

export async function middleware(req) {
  const { pathname, search } = req.nextUrl;
  if (PUBLIC.some((re) => re.test(pathname))) return NextResponse.next();
  const user = await currentUser(req.cookies.get(COOKIE)?.value);
  if (user) return NextResponse.next();
  if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'please log in' }, { status: 401 });
  const url = new URL('/login', req.url);
  url.searchParams.set('next', pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals and static files (images, icons).
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.png|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)'],
};
