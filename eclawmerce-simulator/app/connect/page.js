import Link from 'next/link';
import { APPS } from '@/lib/engine';
import { BRAND, assessmentTerms } from '@/lib/packages';

export const metadata = {
  title: 'Connect your apps (read-only) · eclawmerce',
  description: 'How to create your own Composio account, connect apps read-only for the deep assessment, and revoke access.',
};

export default function ConnectPage() {
  return (
    <>
      <header className="top">
        <h1 className="brand"><img src="/eclawmerce-mark.png" alt="eclawmerce logo" /><b>eclawmerce</b><span>Connect your apps</span></h1>
        <p><Link href="/">Back to the simulator</Link></p>
      </header>
      <main className="guide">
        <p className="muted">Stage 2 · deep assessment · optional</p>
        <h2>Connect your apps, read-only, in your own account</h2>
        <p>
          For the deep assessment we look at how your tools, data and workflows fit together. You stay in control:
          the connections live in <b>your own</b> Composio account, we only ask for read-only access, and you can
          remove it whenever you like.
        </p>

        <h3>1. Create your Composio account</h3>
        <ol>
          <li>Go to <a href="https://composio.dev" rel="noopener noreferrer" target="_blank">composio.dev</a> and sign up with your work email. The free plan is enough.</li>
          <li>You own this account. We never ask for your password.</li>
        </ol>

        <h3>2. Connect the apps you use</h3>
        <ol>
          <li>In Composio, add a connection for each app you want included. Common ones: {APPS.map((a) => a.n).join(', ')}.</li>
          <li>Each app opens its own sign-in and permission screen. Where it offers a choice, pick <b>read-only</b> (view) access.</li>
          <li>Skip anything you are not comfortable sharing. The assessment still works with fewer apps.</li>
          <li>Let us know which apps you connected. If you can, add rough volumes too, such as emails per week or invoices per month.</li>
        </ol>

        <h3>3. Revoke access at any time</h3>
        <ol>
          <li>Remove the connection in your Composio account. Access stops straight away.</li>
          <li>For extra certainty, also remove Composio in the app&apos;s own security settings. For example, in Google go to your Google Account, then Security, then &quot;Your connections to third-party apps&quot;. Microsoft 365, HubSpot and most other apps have a similar &quot;connected apps&quot; page.</li>
        </ol>

        <h3>How we handle your data</h3>
        <ul>{assessmentTerms().map((t) => <li key={t}>{t}</li>)}</ul>

        <p className="muted">
          Questions? {BRAND.email} · {BRAND.site}
        </p>
      </main>
    </>
  );
}
