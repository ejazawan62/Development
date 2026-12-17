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
      <header className="top">
        <h1 className="brand"><img src="/eclawmerce-mark.png" alt="eclawmerce logo" /><b>eclawmerce</b><span>× {BRAND.partner}</span></h1>
        <p>{BRAND.taglines[1]}</p>
      </header>
      <main className="convene">
        <section className="hero">
          <p className="kicker">For Convene members</p>
          <h2>Free AI assessment for Convene members, valued at {money(ASSESSMENT.value)}</h2>
          <p className="lead">Find out how ready your business is for AI, which automations would save your team the most time, and what they would return. Prepared by eclawmerce and {BRAND.partner}.</p>
          <p className="spots">
            {spots === null ? `Open to the first ${cap} members this quarter.` : spots > 0 ? <><b>{spots} of {cap}</b> spots left this quarter.</> : <>This quarter&apos;s {cap} spots are taken. Join the waiting list below.</>}
          </p>
          <div className="acts"><a className="btn go" href="#intake">Start my free assessment</a></div>
        </section>

        <section>
          <h3>What you get</h3>
          <table className="stack">
            <thead><tr><th>Deliverable</th><th>By</th><th className="n">Value</th></tr></thead>
            <tbody>
              {ASSESSMENT.deliverables.map(([d, w, v]) => (
                <tr key={d}><td data-l="Deliverable">{d}</td><td data-l="By">{w === 'Both' ? `eclawmerce and ${BRAND.partner}` : w}</td><td data-l="Value" className="n">{money(v)}</td></tr>
              ))}
              <tr><td data-l="Deliverable"><b>Total value</b></td><td data-l="By" /><td data-l="Value" className="n"><b>{money(deliverablesTotal())}</b></td></tr>
            </tbody>
          </table>
        </section>

        <section>
          <h3>How it works</h3>
          <ol className="steps">
            {CONVENE.steps.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}
          </ol>
        </section>

        <section>
          <h3>The terms</h3>
          <ul>{assessmentTerms(cap).map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="muted">Read the full <a href="/privacy-assessment">data-handling note</a>.</p>
        </section>

        <section>
          <h3>Questions</h3>
          {faq.map(([q, a]) => (
            <details key={q} className="faq"><summary>{q}</summary><p>{a}</p></details>
          ))}
        </section>

        <section id="intake">
          <h3>Start your free assessment</h3>
          <p className="muted">Stage 1 takes about 10 minutes and needs no logins.</p>
          <ConveneIntake />
        </section>

        <footer className="pfoot">
          <p><b>{BRAND.taglines[0]}</b> {BRAND.taglines[1]}</p>
          <p className="muted">{BRAND.site} · {BRAND.email} · {BRAND.address}</p>
        </footer>
      </main>
    </>
  );
}
