import { NextResponse } from 'next/server';
import { authConfigured } from '@/lib/session';
import { cleanEnv, hashLooksValid, hashPassword, samePassword, sameText, verifyPassword } from '@/lib/password';
import { allow } from '@/lib/ratelimit';
import { dbConfigured, findUserByEmail } from '@/lib/db';
import { normEmail } from '@/lib/access';
import { clientIp, safeNext, setSession } from '@/lib/auth-cookie';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Checked when the email is unknown, so a wrong email takes as long as a wrong password.
let dummy;
const dummyHash = () => (dummy ||= hashPassword('not-a-real-password'));

export async function POST(req) {
  const form = await req.formData();
  const next = safeNext(form.get('next'));
  const back = (err) => NextResponse.redirect(new URL(`/login?error=${err}&next=${encodeURIComponent(next)}`, req.url), 303);

  if (!authConfigured()) return back('setup');
  if (!(await allow('login:' + clientIp(req), 10, 15 * 60))) return back('wait');

  const email = normEmail(form.get('email'));
  const password = String(form.get('password') || '').slice(0, 200);
  let who = null;

  if (sameText(email, process.env.ADMIN_EMAIL)) {
    // The owner's account, from the hosting environment.
    const plain = cleanEnv(process.env.ADMIN_PASSWORD);
    if (!plain && !hashLooksValid(process.env.ADMIN_PASSWORD_HASH)) return back('hash');
    const ok = plain ? samePassword(password, plain) : verifyPassword(password, process.env.ADMIN_PASSWORD_HASH);
    if (ok) who = cleanEnv(process.env.ADMIN_EMAIL).toLowerCase();
  } else if (dbConfigured()) {
    // Accounts created on the signup page.
    let u;
    try { u = await findUserByEmail(email); } catch { return back('error'); }
    const ok = verifyPassword(password, u ? u.password_hash : dummyHash());
    if (u && ok) who = u.email;
  }
  if (!who) return back('bad');

  return setSession(NextResponse.redirect(new URL(next, req.url), 303), req, who);
}
