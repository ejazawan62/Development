import { getUser } from '@/lib/auth-server';
import LiteFunnel from '@/components/LiteFunnel';
import SiteHeader from '@/components/SiteHeader';
import { cleanSrc } from '@/lib/lite';
import { PLAYBOOK, money } from '@/lib/engine';
import { ASSESSMENT, BRAND, LITE, assessmentCap } from '@/lib/packages';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Free AI Lite Assessment · eclawmerce',
  description: `Enter your website and get a free AI readiness score against the eclawmerce playbook in about ${LITE.seconds} seconds. No login.`,
};

const PILLARS = [
  ['01', 'Can customers reach you instantly?', 'Chat, contact forms, phone and email, and whether visitors get answers after hours.'],
  ['02', 'Can they book or buy online?', 'Booking tools, online checkout and online payments.'],
  ['03', 'Do you follow up automatically?', 'Signs of a CRM, email marketing and review requests.'],
];

const cell = (v) => (v === true ? '✓' : v === false ? '—' : v);

export default async function LitePage({ searchParams }) {
  const src = cleanSrc((await searchParams)?.src);
  return (
    <>
      <SiteHeader user={await getUser()} label={LITE.name} href="/lite">
        <a href="#what">What we check</a>
        <a href="#pro">{LITE.pro}</a>
        <a className="btn-dark" href="/login">Log in</a>
      </SiteHeader>
      <main className="lp lite">
        <LiteFunnel src={src} minScanMs={LITE.minScanMs} seconds={LITE.seconds}>
          <section id="what" style={{ paddingTop: 0 }}>
            <div className="lp-head"><p className="eyebrow"><i />What we check</p><h2>Scored against the eclawmerce playbook</h2>
              <p>{PLAYBOOK.length} checks from the public parts of your website. We never log in to anything and only read pages anyone can see.</p></div>
            <div className="checks3">
              {PILLARS.map(([n, t, d]) => <div className="card" key={n}><div className="ico">{n}</div><h3>{t}</h3><p>{d}</p></div>)}
            </div>
          </section>

          <section id="pro" style={{ paddingTop: 0 }}>
            <div className="lp-head"><p className="eyebrow"><i />{LITE.name} vs {LITE.pro}</p><h2>Lite shows what your website says. Pro shows your exact numbers.</h2>
              <p>{LITE.pro} connects to your apps read-only and adds a strategy session with our team.</p></div>
            <div className="card" style={{ padding: '8px 22px' }}>
              <table className="cmp"><thead><tr><th /><th>Lite</th><th>Pro</th></tr></thead><tbody>
                {LITE.compare.map(([label, l, p]) => <tr key={label}><td>{label}</td><td>{cell(l)}</td><td>{cell(p)}</td></tr>)}
              </tbody></table>
            </div>
            <p className="muted" style={{ marginTop: 12 }}>Convene members: {LITE.pro} is free for the first {assessmentCap()} members each quarter, valued at {money(ASSESSMENT.value)}. <a href="/convene">See the offer</a>.</p>
          </section>

          <section style={{ paddingTop: 0 }}>
            <div className="card dark" style={{ margin: 0 }}><div className="bookband">
              <div><p className="eyebrow"><i />Read the book?</p><h2 style={{ color: '#fff' }}>The same playbook, applied to your website</h2>
                <p style={{ color: '#a9b5cf', margin: '10px 0 0' }}>Enter your address above to see how your business measures up.</p></div>
              <a className="btn go" href="#site">Score my business <span aria-hidden="true">→</span></a>
            </div></div>
          </section>
        </LiteFunnel>
      </main>
      <footer className="site-foot">
        <div className="lp">
          <div>
            <p><b>{BRAND.taglines[0]}</b> {BRAND.taglines[1]}</p>
            <p className="muted">{BRAND.site} · {BRAND.email} · <a href="/privacy-assessment">How we handle your data</a></p>
          </div>
          <a className="brand" href="/lite" aria-label="eclawmerce home"><img src="/eclawmerce-mark.png" alt="" /><b>eclawmerce</b></a>
        </div>
      </footer>
    </>
  );
}
