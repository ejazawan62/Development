import { NextResponse } from 'next/server';
import { COOKIE, SESSION_HOURS, authConfigured, signSession } from '@/lib/session';
import { cleanEnv, hashLooksValid, samePassword, sameText, verifyPassword } from '@/lib/password';
import { allow } from '@/lib/ratelimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Only same-site paths are allowed as the place to go after login.
const safeNext = (n) => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/\\') ? n : '/');

export async function POST(req) {
  const form = await req.formData();
  const next = safeNext(form.get('next'));
  const back = (err) => NextResponse.redirect(new URL(`/login?error=${err}&next=${encodeURIComponent(next)}`, req.url), 303);

  if (!authConfigured()) return back('setup');
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  if (!(await allow('login:' + ip, 10, 15 * 60))) return back('wait');

  const plain = cleanEnv(process.env.ADMIN_PASSWORD);
  if (!plain && !hashLooksValid(process.env.ADMIN_PASSWORD_HASH)) return back('hash');

  const email = String(form.get('email') || '').slice(0, 200);
  const password = String(form.get('password') || '').slice(0, 200);
  const passOk = plain ? samePassword(password, plain) : verifyPassword(password, process.env.ADMIN_PASSWORD_HASH);
  const ok = sameText(email, process.env.ADMIN_EMAIL) && passOk;
  if (!ok) return back('bad');

  const res = NextResponse.redirect(new URL(next, req.url), 303);
  res.cookies.set(COOKIE, await signSession(cleanEnv(process.env.ADMIN_EMAIL).toLowerCase()), {
    httpOnly: true,
    secure: new URL(req.url).protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_HOURS * 3600,
  });
  return res;
}
