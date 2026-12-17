import { NextResponse } from 'next/server';
import { authConfigured } from '@/lib/session';
import { cleanEnv, hashPassword, sameText } from '@/lib/password';
import { allow } from '@/lib/ratelimit';
import { createUser, dbConfigured } from '@/lib/db';
import { PASSWORD_MIN, emailLooksValid, normEmail, signupOpen } from '@/lib/access';
import { clientIp, setSession } from '@/lib/auth-cookie';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const form = await req.formData();
  const back = (err) => NextResponse.redirect(new URL(`/signup?error=${err}`, req.url), 303);

  if (!signupOpen()) return back('closed');
  if (!authConfigured() || !dbConfigured()) return back('setup');
  if (String(form.get('company_site') || '')) return back('error'); // honeypot: only bots fill it in
  if (!(await allow('signup:' + clientIp(req), 5, 3600))) return back('wait');

  const name = cleanEnv(form.get('name')).replace(/\s+/g, ' ').slice(0, 100);
  const email = normEmail(form.get('email'));
  const password = String(form.get('password') || '');
  const confirm = String(form.get('confirm') || '');

  if (!name) return back('name');
  if (!emailLooksValid(email)) return back('email');
  if (password.length < PASSWORD_MIN || password.length > 200) return back('short');
  if (password !== confirm) return back('match');
  if (sameText(email, process.env.ADMIN_EMAIL)) return back('taken');

  let user;
  try { user = await createUser({ email, name, passwordHash: hashPassword(password) }); } catch { return back('error'); }
  if (!user) return back('taken');

  // Signed in straight away.
  return setSession(NextResponse.redirect(new URL('/', req.url), 303), req, user.email);
}
