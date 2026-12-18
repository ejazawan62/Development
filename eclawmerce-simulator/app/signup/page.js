import { authConfigured } from '@/lib/session';
import { dbConfigured } from '@/lib/db';
import { PASSWORD_MIN, signupOpen } from '@/lib/access';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Create your account · eclawmerce Simulator', robots: { index: false } };

const MSG = {
  name: 'Please enter your name.',
  email: 'Please enter a valid email address.',
  short: `Your password needs at least ${PASSWORD_MIN} characters.`,
  match: 'The two passwords do not match.',
  taken: 'An account with that email already exists. Log in instead.',
  wait: 'Too many signups from this connection. Please try again in an hour.',
  closed: 'New signups are closed at the moment.',
  setup: 'Signup is not available yet.',
  error: 'Something went wrong. Please try again.',
};

export default async function SignupPage({ searchParams }) {
  const sp = await searchParams;
  const on = signupOpen() && authConfigured() && dbConfigured();
  return (
    <main className="login-page">
      <div className="card login">
        <a className="brand" href="/convene" aria-label="eclawmerce home"><img src="/eclawmerce-mark.png" alt="" /><b>eclawmerce</b><span>Simulator</span></a>
        <h1>Create your account</h1>
        <p className="muted">Free. Analyze any business for AI readiness, automation priorities and ROI.</p>
        {on ? (
          <form method="post" action="/api/auth/signup">
            <label htmlFor="name">Your name</label>
            <input id="name" name="name" autoComplete="name" maxLength={100} required />
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" maxLength={200} required />
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="new-password" minLength={PASSWORD_MIN} maxLength={200} required />
            <label htmlFor="confirm">Confirm password</label>
            <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={PASSWORD_MIN} maxLength={200} required />
            <p className="muted">At least {PASSWORD_MIN} characters.</p>
            <div className="hp" aria-hidden="true">
              <label htmlFor="ecm_hp">Leave this empty</label>
              <input id="ecm_hp" name="ecm_hp" tabIndex={-1} autoComplete="off" data-1p-ignore="true" data-lpignore="true" data-form-type="other" />
            </div>
            <div className="acts"><button type="submit" className="go">Create account <span aria-hidden="true">→</span></button></div>
            <p className="status" role="alert">{MSG[sp?.error] || ''}</p>
          </form>
        ) : (
          <p className="status" role="alert">{MSG[signupOpen() ? 'setup' : 'closed']}</p>
        )}
        <p className="switch">Already have an account? <a href="/login">Log in</a></p>
      </div>
    </main>
  );
}
