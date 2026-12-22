'use client';
import { useState } from 'react';

// Free book form: name + email (business and website optional). On success: the download button, or a note that it's on its way.
export default function BookForm({ src = '', hasPdf }) {
  const [f, setF] = useState({ name: '', email: '', business: '', website: '', consent: false, ecm_hp: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/book', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...f, src }) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      setDone(data);
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };

  if (done) {
    return (
      <div className="card bookcard" role="status">
        <h2 className="h3">{done.download ? 'Your book is ready' : 'Thanks, it\u2019s on its way'}</h2>
        {done.download ? (
          <>
            <p className="muted">{done.emailed ? 'We\u2019ve also emailed you the link.' : 'Save this page or download it now.'}</p>
            <a className="btn go bigbtn" href={done.download}>Download the book <span aria-hidden="true">↓</span></a>
          </>
        ) : <p className="muted">We&apos;ll email your copy to {f.email} shortly.</p>}
        <div className="booknext">
          <b>While you read: how AI-ready is your business?</b>
          <p className="muted">Score your website against the same playbook in about 20 seconds. Free, no login.</p>
          <a className="btn" href="/lite?src=book">Score my business <span aria-hidden="true">→</span></a>
        </div>
      </div>
    );
  }

  return (
    <form className="card bookcard" onSubmit={submit}>
      <h2 className="h3">Get your free copy</h2>
      <label htmlFor="bname">Your name</label>
      <input id="bname" required autoComplete="name" maxLength={120} value={f.name} onChange={set('name')} />
      <label htmlFor="bemail">Email</label>
      <input id="bemail" type="email" required autoComplete="email" maxLength={200} value={f.email} onChange={set('email')} />
      <label htmlFor="bbiz">Business name <span className="muted">(optional)</span></label>
      <input id="bbiz" autoComplete="organization" maxLength={120} value={f.business} onChange={set('business')} />
      <label htmlFor="bsite">Website <span className="muted">(optional)</span></label>
      <input id="bsite" inputMode="url" autoComplete="url" placeholder="yourbusiness.com" maxLength={300} value={f.website} onChange={set('website')} />
      <div className="hp" aria-hidden="true">
        <label htmlFor="ecm_hp">Leave this empty</label>
        <input id="ecm_hp" tabIndex={-1} autoComplete="off" data-1p-ignore="true" data-lpignore="true" data-form-type="other" value={f.ecm_hp} onChange={set('ecm_hp')} />
      </div>
      <label className="chk"><input type="checkbox" required checked={f.consent} onChange={set('consent')} />
        <span>Email me the book and occasional tips from eclawmerce. <a href="/privacy-assessment" target="_blank">How we handle your data</a></span>
      </label>
      <button type="submit" className="go" style={{ width: '100%', marginTop: 16 }} disabled={busy}>{busy ? 'Sending…' : <>{hasPdf ? 'Download the free book' : 'Send me the free book'} <span aria-hidden="true">→</span></>}</button>
      <p className="status" role="alert">{err}</p>
    </form>
  );
}
