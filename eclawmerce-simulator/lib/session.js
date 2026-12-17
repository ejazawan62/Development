// Signed session cookie for the internal pages. Uses Web Crypto, so it runs in middleware (edge) and in Node.
// Cookie value: base64url(JSON {e: email, x: expiry ms}) + "." + base64url(HMAC-SHA256).

export const COOKIE = 'ecm_session';
export const SESSION_HOURS = 12;

const enc = new TextEncoder();
const b64url = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s) => {
  const t = s.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(t + '='.repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0));
};

// Login is on when ADMIN_EMAIL is set together with ADMIN_PASSWORD (plain, kept as an encrypted
// Vercel variable) or ADMIN_PASSWORD_HASH (from npm run hash-password). ADMIN_PASSWORD wins if both are set.
export const authConfigured = () => !!(process.env.ADMIN_EMAIL && (process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD_HASH));

// SESSION_SECRET if given; otherwise derived from the password setting (changing the password logs everyone out).
const secret = () =>
  process.env.SESSION_SECRET || 'ecm-session:' + (process.env.ADMIN_PASSWORD || '') + ':' + (process.env.ADMIN_PASSWORD_HASH || '');

async function hmacKey() {
  return crypto.subtle.importKey('raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function signSession(email, hours = SESSION_HOURS) {
  const body = b64url(enc.encode(JSON.stringify({ e: email, x: Date.now() + hours * 3600e3 })));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(), enc.encode(body));
  return body + '.' + b64url(sig);
}

// Returns the signed-in email, or null.
export async function verifySession(value) {
  if (!value || !authConfigured()) return null;
  const [body, sig] = String(value).split('.');
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(), fromB64url(sig), enc.encode(body));
    if (!ok) return null;
    const { e, x } = JSON.parse(new TextDecoder().decode(fromB64url(body)));
    if (typeof e !== 'string' || !(x > Date.now())) return null;
    return e;
  } catch {
    return null;
  }
}

// Who is making this request. Without login configured, local development is open (user "local");
// in production nothing is allowed until ADMIN_EMAIL and ADMIN_PASSWORD_HASH are set.
export async function currentUser(cookieValue) {
  if (!authConfigured()) return process.env.NODE_ENV === 'production' ? null : 'local';
  return verifySession(cookieValue);
}
