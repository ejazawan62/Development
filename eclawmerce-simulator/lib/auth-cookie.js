// Sets the signed session cookie on a redirect response. Server-only.
import { COOKIE, SESSION_HOURS, signSession } from './session';

// Only same-site paths are allowed as the place to go after login or signup.
export const safeNext = (n) => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/\\') ? n : '/');

export const clientIp = (req) => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';

export async function setSession(res, req, email) {
  res.cookies.set(COOKIE, await signSession(email), {
    httpOnly: true,
    secure: new URL(req.url).protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_HOURS * 3600,
  });
  return res;
}
