import { getUser } from '@/lib/auth-server';
import SiteHeader from '@/components/SiteHeader';
import ConveneIntake from '@/components/ConveneIntake';
import { countIntakesThisQuarter, dbConfigured } from '@/lib/db';
import { money } from '@/lib/engine';
import {
  ASSESSMENT, BRAND, CONVENE, PACKAGES, PASS_THROUGH, assessmentCap, deliverablesTotal, firstMonth, monthlyAfter, pilotText, assessmentTerms,
} from '@/lib/packages';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: `Free AI assessment for Convene members · eclawmerce × ${BRAND.partner}`,
  description: `A free AI readiness and automation assessment for Convene members, valued at ${money(ASSESSMENT.value)}.`,
};

async function spotsLeft() {
  if (!dbConfigured()) return null;
  try { return Math.max(0, assessmentCap() - (await countIntakesThisQuarter())); } catch { return null; }
}

export default async function ConvenePage() {
  const spots = await spotsLeft();
  const cap = assessmentCap();
  const good = PACKAGES[0], best = PACKAGES[PACKAGES.length - 1];
  const faq = [
    ['What access do you need to my apps?',
      'None for Stage 1: you just fill in the form. For the optional deep assessment you connect apps read-only through a Composio account that you own, and you can revoke access at any time.'],
    ['What happens to my data?', 'It is used only for your assessment and deleted within 30 days unless you become a client. We sign an NDA on request.'],
    ['What does it cost afterwards?',
      `The assessment is free and there is no obligation. If you go ahead, packages run from ${money(monthlyAfter(good))} to ${money(monthlyAfter(best))} a month after a one-off setup (first month ${money(firstMonth(good))} to ${money(firstMonth(best))}). ${pilotText()} ${PASS_THROUGH.join(' ')}`],
    ['How much time does it take?', CONVENE.time.map(([a, b]) => `${a}: ${b}`).join('. ') + '.'],
  ];
  return (
    <>
      <SiteHeader user={await getUser()} label={`× ${BRAND.partner}`}>
        <a href="#what">What you get</a>
        <a href="#how">How it works</a>
        <a href="#faq">Questions</a>
        <a className="btn-dark" href="#intake">Start free</a>
      </SiteHeader>
      <main className="lp">
        <section className="hero">
          <p className="eyebrow"><i />For Convene members · prepared with {BRAND.partner}</p>
          <h1>A free AI assessment, valued at <span className="grad-text">{money(ASSESSMENT.value)}</span></h1>
          <p className="lead">Find out how ready your business is for AI, which automations would save your team the most time, and what they would return. Prepared by eclawmerce and {BRAND.partner}.</p>
          <div className="acts">
            <a className="btn go" href="#intake">Start my free assessment <span aria-hidden="true">→</span></a>
            <a className="btn" href="#what">See what&apos;s included</a>
          </div>
          <p className="fine">Stage 1 takes about 10 minutes. No logins, no obligation.</p>
          <p className="spots">
            {spots === null ? <>Open to the first <b>{cap}</b> members this quarter.</> : spots > 0 ? (
              <><span className="meter" aria-hidden="true"><i style={{ width: `${Math.round((spots / cap) * 100)}%` }} /></span><span><b>{spots} of {cap}</b> spots left this quarter</span></>
            ) : <>This quarter&apos;s {cap} spots are taken. Join the waiting list below.</>}
          </p>
        </section>

        <section id="what">
          <div className="lp-head">
            <p className="eyebrow"><i />What you get</p>
            <h2>Five deliverables, one clear plan</h2>
            <p>Everything you need to decide where AI fits in your business, and what it would be worth.</p>
          </div>
          <div className="bento">
            {ASSESSMENT.deliverables.map(([d, w, v]) => (
              <div className="card" key={d}>
                <span className="who">{w === 'Both' ? `eclawmerce and ${BRAND.partner}` : w}</span>
                <h3>{d}</h3>
                <span className="val">Valued at {money(v)}</span>
              </div>
            ))}
            <div className="card total">
              <h3>Total value, free for Convene members</h3>
              <span className="val">{money(deliverablesTotal())}</span>
            </div>
          </div>
        </section>

        <section id="how" className="dark">
          <div className="lp-head">
            <p className="eyebrow"><i />How it works</p>
            <h2>From form to plan in {CONVENE.steps.length} steps</h2>
          </div>
          <ol className="timeline">
            {CONVENE.steps.map(([t, d], i) => (
              <li key={t}><span className="step">{String(i + 1).padStart(2, '0')}</span><h3>{t}</h3><p>{d}</p></li>
            ))}
          </ol>
        </section>

        <section id="faq">
          <div className="two-col">
            <div className="card">
              <p className="eyebrow"><i />The terms</p>
              <h2>Plain and simple</h2>
              <ul className="terms">{assessmentTerms(cap).map((t) => <li key={t}>{t}</li>)}</ul>
              <p className="muted">Read the full <a href="/privacy-assessment">data-handling note</a>.</p>
            </div>
            <div className="card">
              <p className="eyebrow"><i />Questions</p>
              <h2>Good to know</h2>
              {faq.map(([q, a]) => (
                <details key={q} className="faq"><summary>{q}</summary><p>{a}</p></details>
              ))}
            </div>
          </div>
        </section>

        <section id="intake" className="intake-wrap">
          <div className="lp-head">
            <p className="eyebrow"><i />Start here</p>
            <h2>Start your free assessment</h2>
            <p>Stage 1 takes about 10 minutes and needs no logins. You get a first readiness score and your top 3 automations straight away.</p>
          </div>
          <ConveneIntake />
        </section>
      </main>
      <footer className="site-foot">
        <div className="lp">
          <div>
            <p><b>{BRAND.taglines[0]}</b> {BRAND.taglines[1]}</p>
            <p className="muted">{BRAND.site} · {BRAND.email} · {BRAND.address}</p>
          </div>
          <a className="brand" href="/convene" aria-label="eclawmerce home"><img src="/eclawmerce-mark.png" alt="" /><b>eclawmerce</b></a>
        </div>
      </footer>
    </>
  );
}
