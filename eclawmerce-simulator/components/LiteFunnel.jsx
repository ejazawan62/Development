'use client';

import { useEffect, useRef, useState } from 'react';
import { Gauge } from './Charts';

// The checks shown while the scan runs (all are real steps of the scan).
const STEPS = [
  'Reading your homepage',
  'Finding contact, booking and services pages',
  'Checking how customers contact you',
  'Looking for online booking and checkout',
  'Looking for chat and instant answers',
  'Detecting CRM and email marketing tools',
  'Checking mobile, security and Google details',
  'Scoring against the eclawmerce playbook',
];

// Placeholder shown blurred behind the email form. Not the visitor's results: those load only after they claim.
function Decoy() {
  return (
    <div className="blur" aria-hidden="true">
      <p className="eyebrow"><i />Your full report</p>
      <h2>Your top 3 automations</h2>
      <table><thead><tr><th>Automation</th><th>Type</th><th className="n">Hrs/wk</th></tr></thead><tbody>
        <tr><td>Automation one for your business</td><td>Quick win</td><td className="n">6–10</td></tr>
        <tr><td>Automation two for your business</td><td>Quick win</td><td className="n">4–8</td></tr>
        <tr><td>Automation three for your business</td><td>Strategic bet</td><td className="n">5–9</td></tr>
      </tbody></table>
      <h3 style={{ marginTop: 22 }}>What your website shows</h3>
      {[62, 25, 40, 30].map((w, i) => <div className="bar" key={i}><span>Playbook area</span><span className="t"><i style={{ width: w + '%' }} /></span><b>··</b></div>)}
      <h3 style={{ marginTop: 22 }}>How to get Assessment Pro</h3>
      <p>Connect your apps, talk to us, and get your exact hours, costs and ROI.</p>
    </div>
  );
}

export default function LiteFunnel({ src = '', minScanMs = 12000, seconds = 20, children }) {
  const [stage, setStage] = useState('form'); // form | scanning | result
  const [url, setUrl] = useState('');
  const [err, setErr] = useState('');
  const [step, setStep] = useState(0);
  const [res, setRes] = useState(null);
  const [f, setF] = useState({ name: '', email: '', consent: false, ecm_hp: '' });
  const [busy, setBusy] = useState(false);
  const [claimErr, setClaimErr] = useState('');
  const timer = useRef(null);
  const top = useRef(null);

  useEffect(() => () => clearInterval(timer.current), []);
  useEffect(() => { if (stage !== 'form') top.current?.scrollIntoView({ block: 'start' }); }, [stage]);

  const scan = async (e) => {
    e.preventDefault();
    setErr('');
    setStage('scanning');
    setStep(0);
    // Advance through the steps; the last one stays "running" until the answer is in.
    clearInterval(timer.current);
    timer.current = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), minScanMs / STEPS.length);
    const started = Date.now();
    try {
      const resp = await fetch('/api/lite/scan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url, src }) });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      await new Promise((r) => setTimeout(r, Math.max(0, minScanMs - (Date.now() - started))));
      clearInterval(timer.current);
      setStep(STEPS.length);
      await new Promise((r) => setTimeout(r, 500));
      setRes(data);
      setStage('result');
    } catch (e2) {
      clearInterval(timer.current);
      setErr(e2.message);
      setStage('form');
    }
  };

  const claim = async (e) => {
    e.preventDefault();
    setBusy(true);
    setClaimErr('');
    try {
      const resp = await fetch('/api/lite/claim', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: res.id, ...f }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.token) throw new Error(data.error || 'Something went wrong. Please try again.');
      window.location.assign(`/r/${data.token}?${data.emailed ? 'sent' : 'new'}=1`);
    } catch (e2) {
      setClaimErr(e2.message);
      setBusy(false);
    }
  };

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  if (stage === 'scanning') {
    const pct = Math.round((Math.min(step, STEPS.length) / STEPS.length) * 100);
    return (
      <div ref={top} className="card scan" role="status" aria-live="polite">
        <p className="eyebrow"><i />Scanning your website</p>
        <h2>Building your AI readiness score…</h2>
        <div className="site"><i />{url.replace(/^https?:\/\//i, '').replace(/\/$/, '')}</div>
        <div className="prog"><i style={{ width: pct + '%' }} /></div>
        <p className="muted" style={{ margin: 0 }}>Step {Math.min(step + 1, STEPS.length)} of {STEPS.length}</p>
        <ul className="steps">
          {STEPS.map((s, i) => (
            <li key={s} className={i > step ? 'pending' : ''}>
              <span className={'dot ' + (i < step ? 'ok' : i === step ? 'run' : 'wait')}>{i < step ? '✓' : ''}</span>
              {i <= step ? <b>{s}</b> : s}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (stage === 'result' && res) {
    return (
      <div ref={top} className="lite-result">
        <div className="mhead"><div className="mtitle">
          <p className="ready">Your report is ready</p>
          <h1>{res.name}</h1>
          <p className="meta">{res.host} · {res.industry}</p>
        </div></div>
        <div className="resgrid">
          <div className="card scorecard">
            <p className="eyebrow" style={{ justifyContent: 'center' }}><i />AI readiness</p>
            <Gauge value={res.score} label="AI readiness" />
            <p><span className={'pill ' + (res.score >= 60 ? 'ok' : 'warn')}>{res.level}</span></p>
            <p className="muted" style={{ margin: '6px 0 0' }}>{res.passed} of {res.total} playbook checks passed</p>
            {res.finding && <div className="finding"><b>Top finding:</b> {res.finding}</div>}
          </div>
          <div className="card locked">
            <Decoy />
            <div className="gate">
              <form onSubmit={claim}>
                <h3>Get your full report</h3>
                <p className="muted" style={{ margin: '6px 0 4px' }}>Your top 3 automations, everything your website shows, and how to get Assessment Pro.</p>
                <label htmlFor="lname">Your name</label>
                <input id="lname" required autoComplete="name" maxLength={120} value={f.name} onChange={set('name')} />
                <label htmlFor="lemail">Email</label>
                <input id="lemail" type="email" required autoComplete="email" maxLength={200} value={f.email} onChange={set('email')} />
                <div className="hp" aria-hidden="true">
                  <label htmlFor="ecm_hp">Leave this empty</label>
                  <input id="ecm_hp" tabIndex={-1} autoComplete="off" data-1p-ignore="true" data-lpignore="true" data-form-type="other" value={f.ecm_hp} onChange={set('ecm_hp')} />
                </div>
                <label className="chk"><input type="checkbox" required checked={f.consent} onChange={set('consent')} />
                  <span>Email me my report and occasional tips from eclawmerce. <a href="/privacy-assessment" target="_blank">How we handle your data</a></span>
                </label>
                <div className="acts"><button type="submit" className="go" style={{ width: '100%' }} disabled={busy}>{busy ? 'Preparing your report…' : <>Show my full report <span aria-hidden="true">→</span></>}</button></div>
                <p className="status" role="alert">{claimErr}</p>
              </form>
            </div>
          </div>
        </div>
        <p className="muted" style={{ marginTop: 16 }}><a href="/lite" onClick={(e) => { e.preventDefault(); setStage('form'); setRes(null); }}>Scan a different website</a></p>
      </div>
    );
  }

  return (
    <>
      <section className="hero">
        <p className="eyebrow"><i />Free AI Lite Assessment · no login</p>
        <h1>How <span className="grad-text">AI-ready</span> is your business?</h1>
        <p className="lead">Enter your website. In about {seconds} seconds we check how customers reach you, book with you and hear back from you, and score you against the eclawmerce playbook.</p>
        <form className="urlbox" onSubmit={scan}>
          <label htmlFor="site" className="sr">Your website</label>
          <input id="site" inputMode="url" autoComplete="url" placeholder="yourbusiness.com" required maxLength={300} value={url} onChange={(e) => setUrl(e.target.value)} />
          <button type="submit" className="go">Score my business <span aria-hidden="true">→</span></button>
        </form>
        <p className="status lite-err" role="alert">{err}</p>
        <div className="trust"><span>Free</span><span>No login</span><span>Results in ~{seconds} seconds</span><span>Full report by email</span></div>
      </section>
      {children}
    </>
  );
}
