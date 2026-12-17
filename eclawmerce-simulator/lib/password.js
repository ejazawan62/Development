// Password hashing with Node's built-in scrypt. Format: scrypt$<N>$<salt b64>$<hash b64>
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const N = 16384, KEYLEN = 64;

export function hashPassword(pw) {
  const salt = randomBytes(16);
  const h = scryptSync(String(pw), salt, KEYLEN, { N });
  return `scrypt$${N}$${salt.toString('base64')}$${h.toString('base64')}`;
}

export function verifyPassword(pw, stored) {
  const [alg, n, salt, hash] = String(stored || '').split('$');
  if (alg !== 'scrypt' || !salt || !hash) return false;
  const want = Buffer.from(hash, 'base64');
  const got = scryptSync(String(pw), Buffer.from(salt, 'base64'), want.length, { N: Number(n) || N });
  return got.length === want.length && timingSafeEqual(got, want);
}

// Compare strings without leaking where they differ.
export function sameText(a, b) {
  const x = Buffer.from(String(a).trim().toLowerCase()), y = Buffer.from(String(b).trim().toLowerCase());
  return x.length === y.length && timingSafeEqual(x, y);
}
