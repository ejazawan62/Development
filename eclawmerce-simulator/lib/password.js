// Password hashing with Node's built-in scrypt. Format: scrypt$<N>$<salt b64>$<hash b64>
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const N = 16384, KEYLEN = 32; // short enough to fit on one terminal line

// Values pasted into a hosting dashboard often pick up spaces, line breaks or quotes: ignore them.
export const cleanEnv = (v) => String(v || '').trim().replace(/^(['"])(.*)\1$/s, '$2').trim();
// A hash never contains whitespace, so also drop line breaks a terminal may have inserted when copying.
const cleanHash = (v) => cleanEnv(v).replace(/\s+/g, '');

export function hashPassword(pw) {
  const salt = randomBytes(16);
  const h = scryptSync(String(pw), salt, KEYLEN, { N });
  return `scrypt$${N}$${salt.toString('base64')}$${h.toString('base64')}`;
}

// True when ADMIN_PASSWORD_HASH has the right shape (it says nothing about the password).
export function hashLooksValid(stored) {
  const [alg, n, salt, hash, extra] = cleanHash(stored).split('$');
  const b64 = /^[A-Za-z0-9+/]+={0,2}$/;
  if (alg !== 'scrypt' || extra !== undefined || !/^\d+$/.test(n || '') || !b64.test(salt || '') || !b64.test(hash || '')) return false;
  const len = Buffer.from(hash, 'base64').length;
  return Buffer.from(salt, 'base64').length >= 8 && (len === 32 || len === 64);
}

export function verifyPassword(pw, stored) {
  if (!hashLooksValid(stored)) return false;
  const [, n, salt, hash] = cleanHash(stored).split('$');
  const want = Buffer.from(hash, 'base64');
  const got = scryptSync(String(pw), Buffer.from(salt, 'base64'), want.length, { N: Number(n) || N });
  return got.length === want.length && timingSafeEqual(got, want);
}

// Compare a typed password with the plain ADMIN_PASSWORD (exact, case-sensitive) in constant time.
export function samePassword(typed, stored) {
  const h = (v) => createHash('sha256').update(String(v)).digest();
  return cleanEnv(stored).length > 0 && timingSafeEqual(h(typed), h(cleanEnv(stored)));
}

// Compare strings without leaking where they differ.
export function sameText(a, b) {
  const x = Buffer.from(cleanEnv(a).toLowerCase()), y = Buffer.from(cleanEnv(b).toLowerCase());
  return x.length === y.length && timingSafeEqual(x, y);
}
