import { notFound } from 'next/navigation';
import { TopBar } from '@/components/Simulator';
import { StageSelect } from '@/components/LeadControls';
import { getUser } from '@/lib/auth-server';
import { dbConfigured, leadStageCounts, listLeads } from '@/lib/db';
import { isAdmin } from '@/lib/access';
import { LEADS } from '@/lib/packages';
import { level } from '@/lib/engine';
import { ago, lastActivity, leadSrcLabel } from '@/lib/leads';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Leads · eclawmerce Simulator', robots: { index: false } };

// Admins only: everyone else gets "not found", as if the page did not exist.
export default async function LeadsPage({ searchParams }) {
  const user = await getUser();
  if (!isAdmin(user)) notFound();
  const sp = await searchParams;
  const stage = LEADS.stages.some((s) => s.id === sp?.stage) ? sp.stage : '';
  let list = [], counts = {}, error = '';
  if (dbConfigured()) {
    try { [list, counts] = await Promise.all([listLeads({ stage }), leadStageCounts()]); }
    catch (e) { error = 'Could not reach the database: ' + (e.code || e.message); }
  }
  const all = Object.values(counts).reduce((t, n) => t + n, 0);
  const now = Date.now();
  return (
    <>
      <TopBar title="Leads" user={user} admin />
      <main className="list leads">
        <div className="mhead"><div className="mtitle"><p className="eyebrow"><i />Lite, Convene and book leads</p><h1>Leads</h1>
          <p className="muted">Every lead in one place, with where it stands and what&apos;s next. Only admins see this page.</p></div>
          <div className="lead-acts" style={{ marginTop: 0 }}>
            <a className="btn" href={`/api/leads/export${stage ? `?stage=${stage}` : ''}`} download>Export CSV</a>
            <a className="btn" href="/numbers">Numbers <span aria-hidden="true">→</span></a>
          </div></div>
        {!dbConfigured() ? <p>No database is set up (DATABASE_URL).</p> : (
          <>
            <nav className="stages" aria-label="Filter by stage">
              <a href="/leads" className={!stage ? 'on' : ''} aria-current={!stage ? 'page' : undefined}>All <i>{all}</i></a>
              {LEADS.stages.map((s) => (
                <a key={s.id} href={`/leads?stage=${s.id}`} className={stage === s.id ? 'on' : ''} aria-current={stage === s.id ? 'page' : undefined}>{s.label} <i>{counts[s.id] || 0}</i></a>
              ))}
            </nav>
            {error && <p className="status">{error}</p>}
            {list.length > 0 ? (
              <div className="card"><table className="stack">
                <thead><tr><th>Business</th><th>Contact</th><th>Source</th><th className="n">Score</th><th>Stage</th><th>Next step</th><th>Last activity</th></tr></thead>
                <tbody>
                  {list.map((a) => {
                    const last = lastActivity(a);
                    return (
                      <tr key={a.id}>
                        <td data-l="Business"><a href={`/leads/${a.id}`}><b>{a.name}</b></a><br /><span className="muted">{a.url}</span></td>
                        <td data-l="Contact">{a.contact?.name || '—'}<br /><span className="muted">{a.contact?.email}</span></td>
                        <td data-l="Source"><span className="srcpill">{leadSrcLabel(a)}</span></td>
                        <td data-l="Score" className="n"><b>{a.score ?? '—'}</b>{a.score != null && <><br /><span className="muted">{level(a.score)}</span></>}</td>
                        <td data-l="Stage"><StageSelect id={a.id} stage={a.stage} name={a.name} /></td>
                        <td data-l="Next step">{a.nextStep || <span className="muted">—</span>}</td>
                        <td data-l="Last activity" className="muted">{ago(last.at, now)}<br />{last.text}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table></div>
            ) : !error && (
              <p className="empty">{stage ? 'No leads at this stage.' : <>No leads yet. They arrive from the <a href="/lite">Lite Assessment</a> and the <a href="/convene">Convene page</a>.</>}</p>
            )}
          </>
        )}
      </main>
    </>
  );
}
