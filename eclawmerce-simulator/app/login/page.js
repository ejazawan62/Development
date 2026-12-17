import { authConfigured } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Log in · eclawmerce Simulator', robots: { index: false } };

const MSG = {
  bad: 'That email and password do not match.',
  wait: 'Too many attempts. Wait 15 minutes and try again.',
  setup: 'Login is not set up yet.',
  hash: 'Login is set up wrongly: the ADMIN_PASSWORD_HASH value in Vercel is incomplete or damaged. Simplest fix: add an ADMIN_PASSWORD variable with your password instead, then redeploy.',
};

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  const next = typeof sp?.next === 'string' ? sp.next : '/';
  const on = authConfigured();
  return (
    <>
      <header className="top">
        <h1 className="brand"><img src="/eclawmerce-mark.png" alt="eclawmerce logo" /><b>eclawmerce</b><span>Simulator</span></h1>
      </header>
      <main className="login">
        <h2>Log in</h2>
        {on ? (
          <form method="post" action="/api/auth/login">
            <input type="hidden" name="next" value={next} />
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="username" required />
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required />
            <div className="acts"><button type="submit" className="go">Log in</button></div>
            <p className="status" role="alert">{MSG[sp?.error] || ''}</p>
          </form>
        ) : (
          <p>
            Login is not set up yet. Add <code>ADMIN_EMAIL</code> and <code>ADMIN_PASSWORD</code> to the environment
            (see the README), then restart.
          </p>
        )}
      </main>
    </>
  );
}
