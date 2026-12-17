// Public Lite Assessment report (from a website scan). Server-safe: no hooks.
import { PLAYBOOK, PLAYBOOK_PILLARS, level, money } from '@/lib/engine';
import { ASSESSMENT, BRAND, LITE } from '@/lib/packages';

const fmt = (d) => new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
const cell = (v) => (v === true ? '✓' : v === false ? '—' : v);
const qClass = (t) => 'q q-' + ({ 'Quick win': 'quick', 'Strategic bet': 'strategic', 'Fill-in': 'fill-in' }[t] || 'later');

export default function LiteReport({ lite, cap, notice = '' }) {
  return (
    <div className="paper lite-report">
      <div className="pbar" />
      <div className="phead">
        <span className="brand"><img src="/eclawmerce-mark.png" alt="eclawmerce logo" /><b>eclawmerce</b></span>
        <span className="muted">{BRAND.site} · {fmt(lite.scannedAt)}</span>
      </div>
      {notice && <p className="lite-notice no-print" role="status">{notice}</p>}
      <div className="cover">
        <p><span className="litebadge">{LITE.name} · from your website</span></p>
        <h2>{lite.name}</h2>
        <dl>
          <div><dt>Website</dt><dd>{lite.host}</dd></div>
          <div><dt>Industry (estimated)</dt><dd>{lite.industry}</dd></div>
          <div><dt>AI readiness</dt><dd>{lite.score}/100 · {level(lite.score)}</dd></div>
          <div><dt>Playbook checks passed</dt><dd>{lite.passed} of {lite.total}</dd></div>
        </dl>
      </div>

      {lite.finding && <div className="finding"><b>Top finding:</b> {lite.finding}</div>}

      <h3>What your website shows</h3>
      <div className="pillars">
        {PLAYBOOK_PILLARS.map(([id, title]) => (
          <div key={id}>
            <h4>{title}</h4>
            <ul className="sig">
              {PLAYBOOK.filter((c) => c.pillar === id).map((c) => (
                <li key={c.id} className={lite.signals[c.id] ? 'y' : 'n'}>{lite.signals[c.id] ? c.yes : c.no}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <h3>Your top {lite.top.length} automations</h3>
      <table className="stack">
        <thead><tr><th>Automation</th><th>Type</th><th className="n">Hrs/wk (estimate)</th></tr></thead>
        <tbody>
          {lite.top.map((o) => (
            <tr key={o.name}>
              <td data-l="Automation"><b>{o.name}</b><br /><span className="muted">{o.before} → {o.after}</span></td>
              <td data-l="Type"><span className={qClass(o.type)}>{o.type}</span></td>
              <td data-l="Hrs/wk" className="n">{o.lo}–{o.hi}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">A website shows only part of the picture. Hours are ranges for a business of your type, not your own numbers. {LITE.pro} measures them.</p>

      <h3 className="pb">Get {LITE.pro}: your exact numbers</h3>
      <table className="cmp">
        <thead><tr><th /><th>Lite</th><th>Pro</th></tr></thead>
        <tbody>{LITE.compare.map(([label, l, p]) => <tr key={label}><td>{label}</td><td>{cell(l)}</td><td>{cell(p)}</td></tr>)}</tbody>
      </table>
      <div className="pro">
        <div className="card"><span className="litebadge">Step 1</span><h4>Connect your apps</h4><p>Read-only, through a Composio account you own. Revoke any time.</p><a className="btn" href="/connect">How to connect</a></div>
        <div className="card"><span className="litebadge">Step 2</span><h4>Talk to us</h4><p>A short call to see if {LITE.pro} fits your business.</p><a className="btn go" href={BRAND.booking} target="_blank" rel="noopener noreferrer">Book a call</a></div>
        <div className="card dark-c"><span className="litebadge">Convene members</span><h4>{LITE.pro} is free</h4><p>Valued at {money(ASSESSMENT.value)}. First {cap} members each quarter.</p><a className="btn" href="/convene">Claim your spot</a></div>
      </div>

      <div className="pfoot">
        <p><b>{BRAND.taglines[0]}</b> {BRAND.taglines[1]}</p>
        <p className="muted">{BRAND.site} · {BRAND.email}</p>
      </div>
    </div>
  );
}
