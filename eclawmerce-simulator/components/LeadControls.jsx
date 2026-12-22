'use client';

import { useState } from 'react';
import { LEADS, stageOf } from '@/lib/packages';

async function patch(id, body) {
  const r = await fetch(`/api/leads/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Could not save. Please try again.');
  return d;
}

const who = (email) => String(email || '').split('@')[0] || 'Team';
const when = (at) => new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export function StageBadge({ stage }) {
  const s = stageOf(stage);
  return <span className={'st st-' + s.id}>{s.label}</span>;
}

// Inline stage picker for the Leads list.
export function StageSelect({ id, stage, name }) {
  const [v, setV] = useState(stage);
  const [msg, setMsg] = useState('');
  const change = async (e) => {
    const next = e.target.value, prev = v;
    setV(next); setMsg('Saving…');
    try { await patch(id, { stage: next }); setMsg('Saved'); setTimeout(() => setMsg(''), 1500); }
    catch (err) { setV(prev); setMsg(err.message); }
  };
  return (
    <span className="stpick">
      <select className={'stsel st-' + v} value={v} onChange={change} aria-label={`Stage for ${name}`}>
        {LEADS.stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
      </select>
      {msg && <small role="status">{msg}</small>}
    </span>
  );
}

// Stage, next step and notes on a lead's own page.
export function LeadEditor({ id, stage, nextStep, notes, email, contactName, reportUrl, linkLabel = 'report link' }) {
  const [st, setSt] = useState(stage);
  const [ns, setNs] = useState(nextStep);
  const [saved, setSaved] = useState(nextStep);
  const [list, setList] = useState(notes);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const run = async (body, ok) => {
    setMsg('Saving…');
    try { const d = await patch(id, body); ok?.(d); setMsg('Saved'); setTimeout(() => setMsg(''), 1500); return d; }
    catch (err) { setMsg(err.message); return null; }
  };
  const changeStage = async (e) => {
    const prev = st; setSt(e.target.value);
    if (!(await run({ stage: e.target.value }))) setSt(prev);
  };
  const saveNext = () => run({ nextStep: ns }, (d) => { setNs(d.nextStep); setSaved(d.nextStep); });
  const addNote = (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    run({ note }, (d) => { setList(d.activity.filter((x) => x.kind === 'note').reverse()); setNote(''); });
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(reportUrl); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setMsg('Could not copy; open the report and copy its address.'); }
  };

  return (
    <div className="card lead-edit">
      <label htmlFor="stage">Stage</label>
      <select id="stage" className={'stsel st-' + st} value={st} onChange={changeStage}>
        {LEADS.stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
      </select>

      <label htmlFor="next">Next step</label>
      <div className="inrow">
        <input id="next" value={ns} maxLength={LEADS.nextStepMax} placeholder="e.g. Call Thursday, send proposal" onChange={(e) => setNs(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveNext(); } }} />
        <button type="button" onClick={saveNext} disabled={ns === saved}>Save</button>
      </div>

      <form onSubmit={addNote}>
        <label htmlFor="note">Notes</label>
        <textarea id="note" value={note} maxLength={LEADS.noteMax} placeholder="Add a note for the team…" onChange={(e) => setNote(e.target.value)} />
        <button type="submit" disabled={!note.trim()}>Add note</button>
      </form>
      <p className="status" role="status">{msg}</p>

      {list.map((n, i) => (
        <div className="notebox" key={n.at + i}><small>{who(n.by)} · {when(n.at)}</small><p>{n.text}</p></div>
      ))}

      <div className="lead-acts">
        <a className="btn" href={`mailto:${email}`}>Email {contactName.split(' ')[0] || 'them'}</a>
        {reportUrl && <button type="button" onClick={copy}>{copied ? 'Copied' : `Copy ${linkLabel}`}</button>}
      </div>
    </div>
  );
}
