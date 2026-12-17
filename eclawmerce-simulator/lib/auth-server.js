// Server helpers: who is signed in, for route handlers and server components.
import { cookies } from 'next/headers';
import { COOKIE, currentUser } from './session';

export async function getUser() {
  const c = await cookies();
  return currentUser(c.get(COOKIE)?.value);
}
