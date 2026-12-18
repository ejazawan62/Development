'use client';

import { useState } from 'react';
import { INDUSTRIES, TOOLS } from '@/lib/engine';
import { BRAND } from '@/lib/packages';
import { Gauge } from './Charts';

const blank = {
  cname: '', email: '', phone: '', name: '', url: '', ind: 'local', emp: '', rate: '', rev: '', about: '', pain: '',
  tools: {}, comfort: 'med', member: false, consent: false, ecm_hp: '',
};

export default function ConveneIntake() {
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setTool = (k) => (e) => setF((x) => ({ ...x, tools: { ...x.tools, [k]: e.target.checked } }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const resp = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          contact: { name: f.cname, email: f.email, phone: f.phone },
          inputs: { name: f.name, url: f.url, ind: f.ind, emp: f.emp, rate: f.rate || 30, rev: f.rev, about: f.about, pain: f.pain, tools: f.tools, comfort: f.comfort },
          member: f.member, consent: f.consent, ecm_hp: f.ecm_hp,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      setDone({ ...data, name: f.name });
      requestAnimationFrame(() => document.getElementById('intake')?.scrollIntoView({ behavior: 'smooth' }));
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="card result" role="status">
        <p className="eyebrow"><i />Your first results, {done.name}</p>
        <Gauge value={done.score} label="AI readiness" />
        <p><span className="pill ok">{done.level}</span> AI readiness</p>
        <h3>Your top 3 automations</h3>
        <ol className="top3">
          {done.top.map((o) => (
            <li key={o.name}><b>{o.name}</b> <span className="muted">· about {o.hours} hours a week</span><br />{o.before} → {o.after}</li>
          ))}
        </ol>
        {done.waitlist ? (
          <p>This quarter&apos;s free spots are taken, so you&apos;re on the waiting list. We&apos;ll be in touch about the next round.</p>
        ) : (
          <p>We&apos;ve received your details. The next step is a 60-minute review call, where we go through your full report and options.</p>
        )}
        <div className="acts">
          <a className="btn go" href={BRAND.booking} target="_blank" rel="noopener noreferrer">Book your review call</a>
          <a className="btn" href="/connect">Prepare for the deep assessment</a>
        </div>
        <p className="muted">This is a quick first estimate from built-in rules. Your full report is prepared by our team.</p>
      </div>
    );
  }

  return (
    <form className="card intake" onSubmit={submit}>
      <h3><span className="legend-num">01</span>About you</h3>
      <div className="two">
        <div><label htmlFor="cname">Your name</label><input id="cname" required autoComplete="name" value={f.cname} onChange={set('cname')} /></div>
        <div><label htmlFor="email">Work email</label><input id="email" type="email" required autoComplete="email" value={f.email} onChange={set('email')} /></div>
      </div>
      <label htmlFor="phone">Phone (optional)</label>
      <input id="phone" type="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} />

      <h3><span className="legend-num">02</span>About your business</h3>
      <div className="two">
        <div><label htmlFor="bname">Business name</label><input id="bname" required autoComplete="organization" value={f.name} onChange={set('name')} /></div>
        <div><label htmlFor="url">Website</label><input id="url" inputMode="url" placeholder="https://" value={f.url} onChange={set('url')} /></div>
      </div>
      <div className="two">
        <div>
          <label htmlFor="ind">Industry</label>
          <select id="ind" value={f.ind} onChange={set('ind')}>
            {Object.entries(INDUSTRIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div><label htmlFor="emp">How many people work there?</label><input id="emp" type="number" min="1" max="5000" required value={f.emp} onChange={set('emp')} /></div>
      </div>
      <div className="two">
        <div><label htmlFor="rate">Average staff cost per hour ($, optional)</label><input id="rate" type="number" min="5" max="500" placeholder="30" value={f.rate} onChange={set('rate')} /></div>
        <div><label htmlFor="rev">Monthly revenue ($, optional)</label><input id="rev" type="number" min="0" value={f.rev} onChange={set('rev')} /></div>
      </div>
      <label htmlFor="about">What does your business do?</label>
      <textarea id="about" placeholder="Your services, who your customers are, how they find and contact you" value={f.about} onChange={set('about')} />
      <label htmlFor="pain">Where does your team lose the most time?</label>
      <textarea id="pain" placeholder="e.g. answering the same questions, chasing invoices, booking by phone" value={f.pain} onChange={set('pain')} />
      <label>Tools you already use</label>
      <div className="chips">
        {TOOLS.map(([k, v]) => (
          <label key={k} className={f.tools[k] ? 'on' : ''}><input type="checkbox" checked={!!f.tools[k]} onChange={setTool(k)} />{v}</label>
        ))}
      </div>
      <label htmlFor="comfort">How comfortable is your team with new tools?</label>
      <select id="comfort" value={f.comfort} onChange={set('comfort')}>
        <option value="low">Not very: we do most things by hand</option>
        <option value="med">Fairly: we use a few apps</option>
        <option value="high">Very: we like trying new tech</option>
      </select>
      <p className="muted">Healthcare members: please leave out any patient information.</p>

      <div className="hp" aria-hidden="true">
        <label htmlFor="ecm_hp">Leave this empty</label>
        <input id="ecm_hp" tabIndex={-1} autoComplete="off" data-1p-ignore="true" data-lpignore="true" data-form-type="other" value={f.ecm_hp} onChange={set('ecm_hp')} />
      </div>
      <label className="chk"><input type="checkbox" required checked={f.member} onChange={set('member')} /> I&apos;m a Convene member</label>
      <label className="chk">
        <input type="checkbox" required checked={f.consent} onChange={set('consent')} />
        <span>I&apos;ve read <a href="/privacy-assessment" target="_blank">how my data is handled</a></span>
      </label>
      <div className="acts"><button type="submit" className="go" disabled={busy}>{busy ? 'Scoring…' : <>Get my free assessment <span aria-hidden="true">→</span></>}</button></div>
      <p className="status" role="alert">{err}</p>
    </form>
  );
}
