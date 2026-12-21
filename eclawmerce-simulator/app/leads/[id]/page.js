import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { TopBar } from '@/components/Simulator';
import { LeadEditor } from '@/components/LeadControls';
import DeleteAssessment from '@/components/DeleteAssessment';
import { getUser } from '@/lib/auth-server';
import { dbConfigured, getLead } from '@/lib/db';
import { isAdmin } from '@/lib/access';
import { INDUSTRIES, level } from '@/lib/engine';
import { activityLines, ago, leadSrcLabel } from '@/lib/leads';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Lead · eclawmerce Simulator', robots: { index: false } };

const when = (at) => new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// Admins only. One lead: what we know, what happened, and the team's stage / next step / notes.
export default async function LeadPage({ params }) {
  const user = await getUser();
  if (!isAdmin(user) || !dbConfigured()) notFound();
  const a = await getLead((await params).id);
  if (!a) notFound();
  const h = await headers();
  const origin = `${h.get('x-forwarded-proto') || 'https'}://${h.get('host')}`;
  const lite = a.lite;
  const top = lite?.top?.[0]?.name || a.result?.opps?.[0]?.name || '—';
  const notes = a.activity.filter((x) => x.kind === 'note').reverse();
  const lines = activityLines(a);
  const c = a.contact || {};
  return (
    <>
      <TopBar title="Leads" user={user} admin />
      <main className="list leadpg">
        <p className="crumbs"><a href="/leads">← All leads</a></p>
        <div className="mhead"><div className="mtitle">
          <p className="eyebrow"><i />{a.source === 'convene' ? 'Convene lead' : 'Lite lead'} · from {leadSrcLabel(a)}</p>
          <h1>{a.name}</h1>
          <p className="muted">{[a.url, INDUSTRIES[a.industry] || lite?.industry].filter(Boolean).join(' · ')}</p>
          <p className="muted">{c.name || '—'} · <a href={`mailto:${c.email}`}>{c.email}</a>{c.phone ? ` · ${c.phone}` : ''}</p>
        </div></div>

        <div className="det">
          <div>
            <div className="card">
              <h2 className="h3">{lite ? 'What the website scan found' : 'What they told us'}</h2>
              <div className="kv">
                <div><span>Score</span><b>{a.score ?? '—'} / 100</b><em>{a.score != null ? level(a.score) : ''}</em></div>
                {lite ? <div><span>Checks passed</span><b>{lite.passed} of {lite.total}</b></div>
                  : <div><span>Staff</span><b>{a.inputs?.emp || '—'}</b></div>}
                <div><span>Top automation</span><b className="sm">{top}</b></div>
              </div>
              {lite?.finding && <p className="muted">Top finding: {lite.finding}</p>}
              {!lite && a.inputs?.pain && <p className="muted">Pain points: {a.inputs.pain}</p>}
              <p className="muted">Report opened {a.views} {a.views === 1 ? 'time' : 'times'}{a.lastViewedAt ? `, last ${ago(a.lastViewedAt)}` : ''}. <a href={`/r/${a.token}`} target="_blank" rel="noopener noreferrer">See their report</a></p>
            </div>
            <div className="card">
              <h2 className="h3">Activity</h2>
              <ul className="tl">
                {lines.map((l, i) => <li key={i} className={l.dim ? 'g' : ''}><span>{l.text}</span><time dateTime={l.at}>{when(l.at)}</time></li>)}
              </ul>
            </div>
          </div>
          <div className="side">
            <div className="card">
              <a className="btn go bigbtn" href={`/assessments/${a.id}`}>Open in simulator <span aria-hidden="true">→</span></a>
              <p className="muted">Opens the full assessment with {lite ? 'the website scan' : 'their answers'} already filled in. Add staff numbers and costs for ROI and a proposal, then save.</p>
            </div>
            <LeadEditor id={a.id} stage={a.stage} nextStep={a.nextStep} notes={notes} email={c.email || ''} contactName={c.name || ''} reportUrl={`${origin}/r/${a.token}`} />
            <p className="del"><DeleteAssessment id={a.id} name={a.name} after="/leads" /></p>
          </div>
        </div>
      </main>
    </>
  );
}
