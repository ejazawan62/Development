import { authConfigured } from '@/lib/session';
import { dbConfigured } from '@/lib/db';
import { signupOpen } from '@/lib/access';
import { cleanSrc } from '@/lib/lite';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Log in · eclawmerce Simulator', robots: { index: false } };

const MSG = {
  bad: 'That email and password do not match.',
  wait: 'Too many attempts. Wait 15 minutes and try again.',
  setup: 'Login is not set up yet.',
  error: 'Something went wrong. Please try again.',
  hash: 'Login is set up wrongly: the ADMIN_PASSWORD_HASH value in Vercel is incomplete or damaged. Simplest fix: add an ADMIN_PASSWORD variable with your password instead, then redeploy.',
};

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  const next = typeof sp?.next === 'string' ? sp.next : '/';
  const on = authConfigured();
  // ?src=book (the book's QR code) etc. is passed on to the Lite Assessment so the lead keeps its source.
  const src = cleanSrc(sp?.src);
  const lite = (
    <a className={'lite-cta' + (src ? ' first' : '')} href={`/lite?src=${src || 'site'}`}>
      <span><b>{src === 'book' ? 'Read the book? Start here' : 'Free Lite Assessment'}</b><em>No account needed. Enter your website and get your AI readiness score in about 20 seconds.</em></span>
      <i aria-hidden="true">→</i>
    </a>
  );
  return (
    <main className="login-page">
      <div className="card login">
        <a className="brand" href="/convene" aria-label="eclawmerce home"><img src="/eclawmerce-mark.png" alt="" /><b>eclawmerce</b><span>Simulator</span></a>
        <h1>Welcome back</h1>
        <p className="muted">Log in to run and save your assessments.</p>
        {src && lite}
        {on ? (
          <form method="post" action="/api/auth/login">
            <input type="hidden" name="next" value={next} />
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="username" required />
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required />
            <div className="acts"><button type="submit" className="go">Log in <span aria-hidden="true">→</span></button></div>
            <p className="status" role="alert">{MSG[sp?.error] || ''}</p>
          </form>
        ) : (
          <p>
            Login is not set up yet. Add <code>ADMIN_EMAIL</code> and <code>ADMIN_PASSWORD</code> to the environment
            (see the README), then restart.
          </p>
        )}
        {on && signupOpen() && dbConfigured() && <p className="switch">New here? <a href="/signup">Create an account</a></p>}
        {!src && lite}
      </div>
    </main>
  );
}
