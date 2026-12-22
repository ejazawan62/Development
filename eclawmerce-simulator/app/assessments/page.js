import { TopBar } from '@/components/Simulator';
import { getUser } from '@/lib/auth-server';
import { dbConfigured, listAssessments } from '@/lib/db';
import { INDUSTRIES, STATUSES, level } from '@/lib/engine';
import { PACKAGES } from '@/lib/packages';
import { isAdmin } from '@/lib/access';
import { srcLabel } from '@/lib/lite';
import DeleteAssessment from '@/components/DeleteAssessment';

const SOURCES = [['lite', 'Lite (website)'], ['convene', 'Convene'], ['book', 'Book download'], ['internal', 'Internal']];

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Assessments · eclawmerce Simulator', robots: { index: false } };

const fmt = (d) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
const pkgName = (id) => { const p = PACKAGES.find((x) => x.id === id); return p ? `${p.tier}: ${p.name}` : '—'; };

export default async function AssessmentsPage({ searchParams }) {
  const sp = await searchParams;
  const search = typeof sp?.q === 'string' ? sp.q.slice(0, 100) : '';
  const status = STATUSES.includes(sp?.status) ? sp.status : '';
  const source = SOURCES.some(([k]) => k === sp?.source) ? sp.source : '';
  const user = await getUser();
  const admin = isAdmin(user);
  let list = [], error = '';
  if (dbConfigured()) {
    try { list = await listAssessments({ search, status, source: admin ? source : '', owner: admin ? null : user }); } catch (e) { error = 'Could not reach the database: ' + (e.code || e.message); }
  }
  return (
    <>
      <TopBar title="Assessments" user={user} admin={admin} />
      <main className="list">
        <div className="mhead"><div className="mtitle"><p className="eyebrow"><i />{admin ? 'All assessments' : 'Saved by you'}</p><h1>{admin ? 'Assessments' : 'Your assessments'}</h1></div><div className="lead-acts" style={{ marginTop: 0 }}>{admin && <a className="btn" href="/api/assessments/export" download>Export CSV</a>}<a className="btn go" href="/">New analysis <span aria-hidden="true">→</span></a></div></div>
        {!dbConfigured() ? (
          <p>No database is set up. Add <code>DATABASE_URL</code> (your Neon connection string) to the environment, then restart.</p>
        ) : (
          <>
            <form className="filters" method="get">
              <label htmlFor="q">Search<input id="q" name="q" type="search" defaultValue={search} placeholder="Business name or website" /></label>
              <label htmlFor="status">Status
                <select id="status" name="status" defaultValue={status}>
                  <option value="">All</option>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              {admin && (
                <label htmlFor="source">Source
                  <select id="source" name="source" defaultValue={source}>
                    <option value="">All</option>
                    {SOURCES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                </label>
              )}
              <button type="submit">Filter</button>
            </form>
            {error && <p className="status">{error}</p>}
            <p className="muted">{list.length} {list.length === 1 ? 'assessment' : 'assessments'}{search || status || source ? ' match' : ''}</p>
            {list.length > 0 && (
              <div className="card"><table className="stack">
                <thead><tr><th>Business</th><th>Industry</th><th className="n">Readiness</th><th>Status</th><th>Package</th><th>Created</th><th>Client link</th><th><span className="sr">Delete</span></th></tr></thead>
                <tbody>
                  {list.map((a) => (
                    <tr key={a.id}>
                      <td data-l="Business">
                        <a href={`/assessments/${a.id}`}><b>{a.name}</b></a>
                        {a.source === 'convene' && <> <span className="tag mini">Convene{a.contact?.waitlist ? ' · waitlist' : ''}</span></>}
                        {a.source === 'lite' && <> <span className="tag mini lite">Lite · {srcLabel(a.contact?.src)}</span></>}
                        {a.source === 'book' && <> <span className="tag mini lite">Book download</span></>}
                        <br /><span className="muted">{a.url}</span>
                        {a.contact && <><br /><span className="muted">{a.contact.name} · {a.contact.email}</span></>}
                      </td>
                      <td data-l="Industry">{INDUSTRIES[a.industry] || a.industry}</td>
                      <td data-l="Readiness" className="n">{a.score ?? '—'}{a.score != null && <span className="muted"> {level(a.score)}</span>}</td>
                      <td data-l="Status"><span className={'tag st-' + a.status.toLowerCase().replace(/\s+/g, '-')}>{a.status}</span></td>
                      <td data-l="Package">{pkgName(a.package)}</td>
                      <td data-l="Created">{fmt(a.createdAt)}</td>
                      <td data-l="Client link"><a href={`/r/${a.token}`} target="_blank" rel="noopener noreferrer">Open</a></td>
                      <td data-l=""><DeleteAssessment id={a.id} name={a.name} /></td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
            {list.length === 0 && !error && <p className="empty">No assessments yet. <a href="/">Run an analysis</a> and press Save assessment.</p>}
          </>
        )}
      </main>
    </>
  );
}
