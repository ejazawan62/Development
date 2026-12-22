import { notFound } from 'next/navigation';
import { TopBar } from '@/components/Simulator';
import { getUser } from '@/lib/auth-server';
import { dbConfigured, funnelNumbers } from '@/lib/db';
import { isAdmin } from '@/lib/access';
import { BOOK, LEADS } from '@/lib/packages';
import { srcLabel } from '@/lib/lite';
import { pct, rangeBounds } from '@/lib/leads';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Numbers · eclawmerce Simulator', robots: { index: false } };

const NO_SCAN = ['convene', BOOK.src];
const day = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// Admins only. Scans → leads → calls → Assessment Pro → won, overall and by source.
// Leads are counted by when they arrived; calls / Pro / won count leads from that period that reached the stage.
export default async function NumbersPage({ searchParams }) {
  const user = await getUser();
  if (!isAdmin(user)) notFound();
  const sp = await searchParams;
  const { r, since, prev } = rangeBounds(sp?.range);
  let data = null, before = null, error = '';
  if (dbConfigured()) {
    try { [data, before] = await Promise.all([funnelNumbers(since), prev ? funnelNumbers(prev, since) : null]); }
    catch (e) { error = 'Could not reach the database: ' + (e.code || e.message); }
  }
  const t = data?.total;
  const steps = t && [
    ['Website scans', t.scans], ['Leads (email given)', t.leads], ['Calls booked', t.calls], ['Assessment Pro', t.pro], ['Won', t.won],
  ];
  const base = t ? Math.max(t.scans, t.leads) : 0; // one scale for all bars; Convene leads don't start with a scan
  // Convene intakes and book downloads don't start with a website scan; only Lite leads do.
  const noScan = (data?.rows || []).filter((x) => NO_SCAN.includes(x.src));
  const fromScans = t ? t.leads - noScan.reduce((n, x) => n + x.leads, 0) : 0;
  const others = noScan.filter((x) => x.leads).map((x) => `${x.leads} from ${srcLabel(x.src)}`).join(' · ');
  // % shown next to each step: leads vs scans (Lite only), later steps vs all leads
  const share = (label, n) => label === 'Website scans' ? '' : label.startsWith('Leads')
    ? (t.scans ? `${pct(fromScans, t.scans)}% of scans` : '') : (t.leads ? `${pct(n, t.leads)}% of leads` : '');
  const change = before && before.total.scans ? Math.round(((t.scans - before.total.scans) / before.total.scans) * 100) : null;
  const best = data?.rows.filter((x) => x.leads >= 3 && x.calls > 0).sort((a, b) => b.calls / b.leads - a.calls / a.leads)[0];
  return (
    <>
      <TopBar title="Numbers" user={user} admin />
      <main className="list numbers">
        <div className="mhead"><div className="mtitle"><p className="eyebrow"><i />Funnel · admins only</p><h1>Numbers</h1>
          <p className="muted">Which channels bring leads, and where people drop off.</p></div>
          <a className="btn" href="/leads">Leads <span aria-hidden="true">→</span></a></div>
        <nav className="range" aria-label="Time range">
          {LEADS.ranges.map((x) => <a key={x.id} href={`/numbers?range=${x.id}`} className={r.id === x.id ? 'on' : ''} aria-current={r.id === x.id ? 'page' : undefined}>{x.label}</a>)}
        </nav>
        {!dbConfigured() && <p>No database is set up (DATABASE_URL).</p>}
        {error && <p className="status">{error}</p>}
        {t && (
          <>
            <div className="tiles">
              <div className="card"><span>Website scans</span><b>{t.scans}</b><em className={change > 0 ? 'up' : ''}>{change == null ? r.label.toLowerCase() : `${change > 0 ? '▲' : change < 0 ? '▼' : ''} ${Math.abs(change)}% vs the ${r.days} days before`}</em></div>
              <div className="card"><span>Leads (email given)</span><b>{t.leads}</b><em>{t.scans ? `${pct(fromScans, t.scans)}% of scans gave an email` : '—'}{others ? ` · ${others}` : ''}</em></div>
              <div className="card"><span>Calls booked</span><b>{t.calls}</b><em>{t.leads ? `${pct(t.calls, t.leads)}% of leads` : '—'}</em></div>
              <div className="card"><span>Won</span><b>{t.won}</b><em>{t.calls ? `${pct(t.won, t.calls)}% of calls` : '—'}</em></div>
            </div>
            <div className="ncols">
              <div className="card">
                <h2 className="h3">Funnel, {r.label.toLowerCase()}</h2>
                <p className="hint">Leads as a share of scans (Lite leads only); later steps as a share of all leads.</p>
                <div className="fn">
                  {steps.map(([label, n]) => {
                    const w = base ? (n / base) * 100 : 0;
                    return (
                      <div className="r" key={label} title={`${label}: ${n}${share(label, n) ? ` (${share(label, n)})` : ''}`}>
                        <span>{label}</span>
                        <div className="fbar"><u style={{ width: `${w}%` }} /></div>
                        <span><b>{n}</b> <small>{share(label, n).replace(/ of .*/, '')}</small></span>
                      </div>
                    );
                  })}
                </div>
                {base === 0 && <p className="hint">Nothing yet in this period.</p>}
              </div>
              <div className="card">
                <h2 className="h3">By source</h2>
                <p className="hint">Where leads come from, and which ones turn into calls.</p>
                {data.rows.length ? (
                  <table className="srct">
                    <thead><tr><th>Source</th><th className="n">Scans</th><th className="n">Leads</th><th className="n">Calls</th><th className="n">Pro</th><th className="n">Won</th></tr></thead>
                    <tbody>
                      {data.rows.map((x) => (
                        <tr key={x.src}><td>{srcLabel(x.src)}{best && best.src === x.src && <span className="best">BEST</span>}</td>
                          <td className="n">{NO_SCAN.includes(x.src) ? '—' : x.scans}</td><td className="n">{x.leads}</td><td className="n">{x.calls}</td><td className="n">{x.pro}</td><td className="n">{x.won}</td></tr>
                      ))}
                    </tbody>
                  </table>
                ) : <p className="hint">No scans or leads in this period.</p>}
                {best && <p className="hint">BEST = most calls booked per lead (sources with 3+ leads).</p>}
              </div>
            </div>
            <p className="muted small">Calls, Pro and Won count leads from this period that reached that stage, using the stages your team sets on the Leads page.
              {data.scansSince ? ` Scan counting started ${day(data.scansSince)}.` : ' Scan counting starts with the next website scan.'}</p>
          </>
        )}
      </main>
    </>
  );
}
