'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  INDUSTRIES, TOOLS, TABS, SAMPLE, money, quad, localAnalyze, normalizeInput, computeRoi,
  overallScore, level, summaryText, roadmap, paybackText, APPS, VOLUMES, dataMap, STATUSES,
} from '@/lib/engine';
import {
  PACKAGES, ecMonthly, monthlyAfter, firstMonth, lineItems, recommendPackage, packageRoi,
  PASS_THROUGH, pilotText, ASSESSMENT, deliverablesTotal, BRAND, assessmentTerms,
} from '@/lib/packages';
import { Gauge, Matrix, RoiChart } from './Charts';
import DeleteAssessment from './DeleteAssessment';

const STORE = 'eclawmerce-simulator-v1';

function blankForm(src = SAMPLE) {
  return {
    url: src.url || '', name: src.name || '', ind: src.ind || 'local', emp: src.emp ?? '', rate: src.rate ?? '',
    rev: src.rev ?? '', about: src.about || '', pain: src.pain || '', tools: { ...(src.tools || {}) }, comfort: src.comfort || 'med',
    apps: { ...(src.apps || {}) }, vol: { ...(src.vol || {}) },
  };
}

export function TopBar({ title = 'Simulator', user = null, admin = false }) {
  return (
    <header className="top">
      <div className="top-in">
        <a className="brand" href={user ? '/' : '/convene'} aria-label="eclawmerce home">
          <img src="/eclawmerce-mark.png" alt="" /><b>eclawmerce</b><span>{title}</span>
        </a>
        {user ? (
          <nav className="topnav no-print" aria-label="Main">
            <a href="/assessments">Assessments</a>
            {admin && <a href="/leads">Leads</a>}
            {admin && <a href="/numbers">Numbers</a>}
            <a href="/lite">Lite Assessment</a>
            {admin && <a href="/convene">Convene page</a>}
            {user !== 'local' && (
              <form method="post" action="/api/auth/logout"><button type="submit" className="btn-ghost">Log out</button></form>
            )}
            <a className="btn-dark" href="/">New analysis</a>
          </nav>
        ) : (
          <p className="top-tag">AI readiness, automation priorities and ROI for any business</p>
        )}
      </div>
    </header>
  );
}

// initial = a saved assessment (from the database) to open instead of the browser's last analysis.
export default function Simulator({ partnerLogo = null, initial = null, dbOn = false, user = null, admin = false }) {
  const [form, setForm] = useState(() => blankForm(initial?.inputs || {}));
  const [inp, setInp] = useState(() => (initial ? initial.inputs : normalizeInput(SAMPLE)));
  const [res, setRes] = useState(() => (initial ? initial.result : localAnalyze(normalizeInput(SAMPLE))));
  const [isSample, setIsSample] = useState(!initial);
  const [cleared, setCleared] = useState(false); // form emptied with "Clear all"; kept across reloads
  const [opts, setOpts] = useState(() => initial?.opts || { adopt: 70, mult: 1, upside: true });
  const [meta, setMeta] = useState(() => ({
    id: initial?.id || null, token: initial?.token || null, status: initial?.status || 'Draft', pkg: initial?.package || '',
  }));
  const [tab, setTab] = useState('readiness');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [claudeOn, setClaudeOn] = useState(null);
  const loaded = useRef(false);

  // Restore last analysis, read the hash, and check whether Claude is configured.
  useEffect(() => {
    try {
      const s = initial ? null : JSON.parse(localStorage.getItem(STORE) || 'null');
      if (s?.res && s?.inp) {
        setForm(blankForm(s.cleared ? {} : s.inp)); setInp(s.inp); setRes(s.res); setIsSample(!!s.isSample); setCleared(!!s.cleared);
        if (s.opts) setOpts(s.opts);
      }
    } catch {}
    loaded.current = true;
    const onHash = () => {
      const k = location.hash.slice(1);
      setTab(TABS.some((t) => t[0] === k) ? k : 'readiness');
    };
    onHash();
    addEventListener('hashchange', onHash);
    fetch('/api/analyze').then((r) => r.json()).then((d) => setClaudeOn(!!d.claude)).catch(() => setClaudeOn(false));
    return () => removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!loaded.current || initial) return;
    try { localStorage.setItem(STORE, JSON.stringify({ inp, res, isSample, opts, cleared })); } catch {}
  }, [inp, res, isSample, opts, cleared]);

  const r = useMemo(() => computeRoi(res, inp, opts), [res, inp, opts]);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setTool = (k) => (e) => setForm((f) => ({ ...f, tools: { ...f.tools, [k]: e.target.checked } }));
  const setApp = (k) => (e) => setForm((f) => ({ ...f, apps: { ...f.apps, [k]: e.target.checked } }));
  const setVol = (k) => (e) => setForm((f) => ({ ...f, vol: { ...f.vol, [k]: e.target.value } }));
  const appCount = APPS.filter((a) => form.apps[a.id]).length;

  const apply = (result, p) => { setInp(p); setRes(result); setIsSample(false); setCleared(false); };

  // Empty the form and the results (home page only; saved assessments are not touched).
  const clearAll = () => {
    if (!confirm('Clear the form and the current results?\n\nSaved assessments are not affected.')) return;
    const s = normalizeInput(SAMPLE);
    setForm(blankForm({})); setInp(s); setRes(localAnalyze(s)); setIsSample(true); setCleared(true);
    setOpts({ adopt: 70, mult: 1, upside: true });
    setStatus('Cleared. Enter a business and press Analyze.');
    history.replaceState(null, '', location.pathname + location.search);
    setTab('readiness');
  };

  const quick = () => { const p = normalizeInput(form); apply(localAnalyze(p), p); setStatus('Quick estimate ready.'); };

  const analyze = async (e) => {
    e.preventDefault();
    const p = normalizeInput(form);
    if (!claudeOn) { apply(localAnalyze(p), p); setStatus('Claude is not set up (no API key), so a quick estimate is shown.'); return; }
    setBusy(true);
    const t0 = Date.now();
    const tm = setInterval(() => setStatus(`Claude is analyzing ${p.url || p.name}… ${Math.round((Date.now() - t0) / 1000)}s`), 500);
    try {
      const resp = await fetch('/api/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p) });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Analysis failed');
      apply(data, p);
      setStatus('Analysis complete.');
    } catch (err) {
      apply(localAnalyze(p), p);
      setStatus(`Claude analysis failed (${err.message}), so a quick estimate is shown. You can try again.`);
    } finally {
      clearInterval(tm);
      setBusy(false);
    }
  };

  const n = overallScore(res);
  const summary = summaryText(res, inp, opts.adopt, r);
  const rec = recommendPackage({ hours: r.hrs, opps: res.opps.length, employees: inp.emp });
  const chosen = meta.pkg || null;

  return (
    <>
      <TopBar user={user} admin={admin} />
      <div className="wrap">
        <aside>
          <form className="card formcard" onSubmit={analyze}>
            <div className="fhead">
              <div>
                <p className="eyebrow"><i />Business intake</p>
                <h2>Analyze a business</h2>
              </div>
              {!initial && <button type="button" className="btn-ghost clear" onClick={clearAll}>Clear all</button>}
            </div>
            <fieldset>
              <legend><span>01</span>Business</legend>
              <label htmlFor="url">Website</label>
              <input id="url" type="text" inputMode="url" placeholder="https://example.com" value={form.url} onChange={set('url')} />
              <label htmlFor="name">Business name</label>
              <input id="name" type="text" value={form.name} onChange={set('name')} />
              <div className="two">
                <div>
                  <label htmlFor="ind">Industry</label>
                  <select id="ind" value={form.ind} onChange={set('ind')}>
                    {Object.entries(INDUSTRIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="emp">Employees</label>
                  <input id="emp" type="number" min="1" max="5000" value={form.emp} onChange={set('emp')} />
                </div>
              </div>
              <div className="two">
                <div>
                  <label htmlFor="rate">Staff cost / hour ($)</label>
                  <input id="rate" type="number" min="5" max="500" value={form.rate} onChange={set('rate')} />
                </div>
                <div>
                  <label htmlFor="rev">Monthly revenue ($)</label>
                  <input id="rev" type="number" min="0" placeholder="optional" value={form.rev} onChange={set('rev')} />
                </div>
              </div>
            </fieldset>
            <fieldset>
              <legend><span>02</span>How they work</legend>
              <label htmlFor="about">What the business and website do</label>
              <textarea id="about" placeholder="Paste the homepage text or describe services, pages, forms, booking…" value={form.about} onChange={set('about')} />
              <label htmlFor="pain">Biggest time sinks / pain points</label>
              <textarea id="pain" placeholder="e.g. slow lead follow-up, manual invoicing, phone booking" value={form.pain} onChange={set('pain')} />
              <label htmlFor="comfort">Team comfort with new tools</label>
              <select id="comfort" value={form.comfort} onChange={set('comfort')}>
                <option value="low">Low: mostly manual</option>
                <option value="med">Medium: uses a few apps</option>
                <option value="high">High: tech-forward</option>
              </select>
            </fieldset>
            <fieldset>
              <legend><span>03</span>Already in use</legend>
              <div className="chips">
                {TOOLS.map(([k, v]) => (
                  <label key={k} className={form.tools[k] ? 'on' : ''}>
                    <input type="checkbox" checked={!!form.tools[k]} onChange={setTool(k)} />{v}
                  </label>
                ))}
              </div>
            </fieldset>
            <details className="stage2" open={appCount > 0 || undefined}>
              <summary><span className="legend-num">04</span>Connected apps <em>Stage 2</em>{appCount ? <b className="count">{appCount}</b> : null}</summary>
              <p className="muted">Apps the member connects read-only through their own Composio account. <a href="/connect">How members connect apps</a></p>
              <div className="chips">
                {APPS.map((a) => (
                  <label key={a.id} className={form.apps[a.id] ? 'on' : ''}>
                    <input type="checkbox" checked={!!form.apps[a.id]} onChange={setApp(a.id)} />{a.n}
                  </label>
                ))}
              </div>
              <p className="sublabel">Volumes (optional; replace the headcount estimate)</p>
              <div className="two">
                {VOLUMES.map(([k, l]) => (
                  <div key={k}>
                    <label htmlFor={'vol-' + k} className="sub">{l}</label>
                    <input id={'vol-' + k} type="number" min="0" value={form.vol[k] ?? ''} onChange={setVol(k)} />
                  </div>
                ))}
              </div>
            </details>
            <div className="acts formacts">
              <button type="submit" className="go" disabled={busy}>{claudeOn === false ? 'Analyze' : 'Analyze with Claude'}<span aria-hidden="true">→</span></button>
              <button type="button" onClick={quick} disabled={busy}>Quick estimate</button>
            </div>
            <div className="status" role="status">{status}</div>
          </form>
        </aside>

        <main>
          {isSample ? (
            <div className="empty">
              <p className="eyebrow"><i />Results</p>
              <h1>Enter a business to see its results</h1>
              <p className="lead">Fill in the form on the left, then press <b>Quick estimate</b> or <b>Analyze with Claude</b>. Readiness, hours saved, ROI and a proposal will appear here.</p>
              <ol>
                <li><b>Business</b>: website, name, industry and staff.</li>
                <li><b>How they work</b>: what the business does and where time is lost.</li>
                <li><b>Already in use</b>: the tools and apps they have today.</li>
              </ol>
              <p className="muted">Nothing is saved until you press Save assessment.</p>
            </div>
          ) : (<>
          <div className="mhead">
            <div className="mtitle">
              <p className="eyebrow src">
                <i className={res.by === 'claude' ? 'on' : ''} />
                {res.by === 'claude' ? 'Analysis by Claude' : 'Quick estimate · built-in rules'}
              </p>
              <h1>{inp.name}</h1>
              <p className="meta">
                {[inp.url, INDUSTRIES[inp.ind], `${inp.emp} staff`].filter(Boolean).join(' · ')}
              </p>
              {initial?.contact && (
                <p className="muted no-print">
                  {initial.source === 'lite' ? `Lite lead (${initial.contact.src || 'direct'})` : initial.source === 'book' ? 'Book download' : `Convene intake${initial.contact.waitlist ? ' (waiting list)' : ''}`}: {initial.contact.name} · <a href={'mailto:' + initial.contact.email}>{initial.contact.email}</a>
                  {initial.contact.phone ? ' · ' + initial.contact.phone : ''}
                </p>
              )}
            </div>
            <SaveBar dbOn={dbOn} meta={meta} setMeta={setMeta} rec={rec} payload={{ inputs: inp, result: res, opts }} isSample={isSample} />
          </div>
          <div className="stats no-print">
            <div><span>Readiness</span><b className="num">{n}<small>/100</small></b><em>{level(n)}</em></div>
            <div><span>Hours saved / week</span><b className="num">{r.hrs.toFixed(1)}</b><em>at {opts.adopt}% adoption</em></div>
            <div><span>Net yearly gain</span><b className="num">{money(r.net)}</b><em>after tool costs</em></div>
            <div><span>Payback</span><b className="num">{paybackText(r, ' mo')}</b><em>on {money(r.impl)} setup</em></div>
          </div>
          <nav className="tabs" aria-label="Results">
            {TABS.map(([k, v]) => <a key={k} href={'#' + k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined}>{v}</a>)}
          </nav>
          <section className={'panel' + (tab === 'report' ? ' panel-report' : '')}>
            {tab === 'readiness' && <Readiness res={res} n={n} summary={summary} />}
            {tab === 'priorities' && <Priorities opps={res.opps} />}
            {tab === 'transformation' && <Transformation opps={res.opps} r={r} adopt={opts.adopt} />}
            {tab === 'roi' && <Roi r={r} opts={opts} setOpts={setOpts} />}
            {tab === 'proposal' && <Proposal r={r} rec={rec} chosen={chosen} />}
            {tab === 'report' && <Report res={res} inp={inp} r={r} n={n} summary={summary} adopt={opts.adopt} rec={rec} chosen={chosen} partnerLogo={partnerLogo} when={initial?.updatedAt} />}
          </section>
          </>)}
        </main>
      </div>
    </>
  );
}

function Readiness({ res, n, summary }) {
  return (
    <div className="board">
      <div className="score">
        <Gauge value={n} label="AI readiness" />
        <p><span className={'pill' + (n < 60 ? ' warn' : ' ok')}>{level(n)}</span></p>
        <p className="muted">{summary}</p>
      </div>
      <div className="dims">
        <p className="eyebrow"><i />Six areas</p>
        {res.readiness.map((d) => (
          <div className="bar" key={d.name}>
            <span>{d.name}</span>
            <span className="t"><i className={d.score < 45 ? 'lo' : ''} style={{ width: d.score + '%' }} /></span>
            <b>{d.score}</b>
            <p>{d.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Priorities({ opps }) {
  return (
    <>
      <Matrix opps={opps} />
      <div className="legend">
        <span><i style={{ background: 'var(--red)' }} />Quick win: high impact, low effort</span>
        <span><i style={{ background: 'var(--ink)' }} />Strategic bet</span>
        <span><i style={{ background: 'var(--mut)' }} />Fill-in / later</span>
      </div>
      <table className="stack">
        <thead><tr><th>#</th><th>Automation</th><th>Type</th><th className="n">Hrs/wk</th><th className="n">Setup</th><th className="n">Tools/mo</th></tr></thead>
        <tbody>
          {opps.map((o, i) => (
            <tr key={i}>
              <td data-l="#"><span className="idx">{i + 1}</span></td>
              <td data-l="Automation"><b>{o.name}</b><br /><span className="muted">{o.area} · impact {o.impact}/10 · effort {o.effort}/10</span></td>
              <td data-l="Type"><span className={'q q-' + quad(o).split(' ')[0].toLowerCase()}>{quad(o)}</span></td>
              <td data-l="Hrs/wk" className="n">{o.hours}</td>
              <td data-l="Setup" className="n">{money(o.setup)}</td>
              <td data-l="Tools/mo" className="n">{money(o.monthly)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Transformation({ opps, r, adopt }) {
  const tot = opps.reduce((s, x) => s + x.hours, 0);
  return (
    <>
      <p className="muted">How each workflow runs today versus after automation.</p>
      <table className="stack">
        <thead><tr><th>Workflow</th><th>Today</th><th>With eclawmerce</th><th className="n">Hrs saved/wk</th></tr></thead>
        <tbody>
          {opps.map((o, i) => (
            <tr key={i}>
              <td data-l="Workflow"><b>{o.name}</b></td>
              <td data-l="Today">{o.before}</td>
              <td data-l="With eclawmerce">{o.after}</td>
              <td data-l="Hrs saved/wk" className="n">{((o.hours * adopt) / 100).toFixed(1)}</td>
            </tr>
          ))}
          <tr>
            <td data-l="Workflow"><b>All of the above</b></td>
            <td data-l="Today">{Math.round(tot)} hrs/week of repetitive work</td>
            <td data-l="With eclawmerce">{Math.round(tot - r.hrs)} hrs/week left at {adopt}% adoption</td>
            <td data-l="Hrs saved/wk" className="n"><b>{r.hrs.toFixed(1)}</b></td>
          </tr>
        </tbody>
      </table>
      <div className="kpis" style={{ marginTop: 22 }}>
        <div><span>Staff time freed</span><b className="num">{Math.round((r.hrs / 40) * 10) / 10} FTE</b></div>
        <div><span>Hours back per year</span><b className="num">{Math.round(r.hrs * 52).toLocaleString('en-US')}</b></div>
        <div><span>Revenue lift assumed</span><b className="num">{(r.lift * 100).toFixed(1)}%</b></div>
      </div>
    </>
  );
}

function Roi({ r, opts, setOpts }) {
  return (
    <>
      <div className="sl">
        <label>Adoption <output>{opts.adopt}%</output>
          <input type="range" min="20" max="100" step="5" value={opts.adopt} onChange={(e) => setOpts((o) => ({ ...o, adopt: +e.target.value }))} />
        </label>
        <label>Setup cost scale <output>{opts.mult.toFixed(1)}×</output>
          <input type="range" min="0.5" max="2" step="0.1" value={opts.mult} onChange={(e) => setOpts((o) => ({ ...o, mult: +e.target.value }))} />
        </label>
        <label className="chk">
          <input type="checkbox" checked={opts.upside} onChange={(e) => setOpts((o) => ({ ...o, upside: e.target.checked }))} />
          Count revenue upside (30% margin)
        </label>
      </div>
      <div className="kpis">
        <div><span>Net yearly gain</span><b className="num">{money(r.net)}</b></div>
        <div><span>One-off setup</span><b className="num">{money(r.impl)}</b></div>
        <div><span>Payback</span><b className="num">{Number.isFinite(r.payback) ? paybackText(r, ' mo') : 'none'}</b></div>
        <div><span>12-month ROI</span><b className="num">{Math.round(r.roi12 * 100)}%</b></div>
        <div><span>3-year net</span><b className="num">{money(r.y3)}</b></div>
      </div>
      <p className="muted">Labour {money(r.labor)} + margin {money(r.up)} − tools {money(r.tools)} a year.</p>
      <RoiChart r={r} />
      <p className="muted">Labour savings = hours saved × adoption × staff cost × 52. Net = savings + added margin − tool subscriptions. Setup is a one-off cost.</p>
    </>
  );
}

function PackageCard({ p, r, rec, chosen }) {
  const li = lineItems(p);
  const pr = packageRoi(p, r.net);
  const isRec = p.id === rec, isChosen = p.id === chosen;
  const label = [isRec && 'Recommended', isChosen && 'Chosen'].filter(Boolean).join(' · ');
  return (
    <div className={'pkg' + (p.id === (chosen || rec) ? ' rec' : '')}>
      {label && <span className={'tag' + (p.id === (chosen || rec) ? ' r' : '')}>{label}</span>}
      <h3>{p.tier}: {p.name}</h3>
      <p className="muted">{p.tagline}</p>
      <ul>{p.includes.map((x) => <li key={x}>{x}</li>)}</ul>
      <table className="li">
        <tbody>
          <tr><th colSpan="2">eclawmerce</th></tr>
          {li.eclawmerce.map(([l, v, per]) => (
            <tr key={l}><td>{l}</td><td className="n">{money(v)}{per === 'month' ? '/mo' : ''}</td></tr>
          ))}
          <tr><th colSpan="2">{BRAND.partner}</th></tr>
          {li.fresheyes.map(([l, v, per]) => (
            <tr key={l}><td>{l}</td><td className="n">{money(v)}{per === 'month' ? '/mo' : ''}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="pkgk">
        <div><span>First month</span><b className="num">{money(firstMonth(p))}</b></div>
        <div><span>Monthly after</span><b className="num">{money(monthlyAfter(p))}</b></div>
        <div><span>Payback</span><b className="num">{Number.isFinite(pr.payback) ? paybackText(pr, ' mo') : 'not reached'}</b></div>
      </div>
      <p className="muted">Year 1 net after fees: <b>{money(pr.year1)}</b></p>
    </div>
  );
}

function Proposal({ r, rec, chosen }) {
  return (
    <>
      <p className="muted">Three options, one team: eclawmerce builds and runs the agents; {BRAND.partner} leads strategy. Prices are drafts.</p>
      <div className="pkgs">{PACKAGES.map((p) => <PackageCard key={p.id} p={p} r={r} rec={rec} chosen={chosen} />)}</div>
      <ul className="muted notes">
        {PASS_THROUGH.map((x) => <li key={x}>{x}</li>)}
        <li>{pilotText()}</li>
        <li>Payback = one-off setup ÷ (net yearly gain {money(r.net)} ÷ 12 − the package&apos;s monthly fees).</li>
      </ul>
    </>
  );
}

export function Report({ res, inp, r, n, summary, adopt, rec, chosen = null, partnerLogo, readOnly = false, when = null }) {
  const paper = useRef(null);
  const [msg, setMsg] = useState('');
  const [p1, p2, p3] = roadmap(res.opps);
  const map = dataMap(inp, res.opps);
  const date = (when ? new Date(when) : new Date()).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(paper.current.innerText.replace(/\n{3,}/g, '\n\n'));
      setMsg('Report copied.');
    } catch {
      setMsg('Copy was blocked; select the report and copy it by hand.');
    }
  };
  const names = (a, fallback) => a.map((x) => x.name).join('; ') || fallback;
  return (
    <>
      <div className="acts no-print" style={{ margin: '0 0 16px' }}>
        <button type="button" className="go" onClick={() => window.print()}>Print / save as PDF</button>
        {!readOnly && <button type="button" onClick={copy}>Copy report text</button>}
      </div>
      <div className="status no-print">{msg}</div>
      <article className="paper" ref={paper}>
        <div className="pbar" aria-hidden="true" />
        <div className="phead">
          <div className="cobrand">
            <div className="brand"><img src="/eclawmerce-mark.png" alt="eclawmerce logo" /><b>eclawmerce</b></div>
            <span className="partner">in partnership with {partnerLogo ? <img src={partnerLogo} alt={BRAND.partner} /> : <b>{BRAND.partner}</b>}</span>
          </div>
          <span className="muted">{BRAND.site} · {date}</span>
        </div>
        <div className="cover">
          <p className="muted">AI Readiness &amp; Automation Report</p>
          <h2>{inp.name}</h2>
          <dl>
            <div><dt>Website</dt><dd>{inp.url || '—'}</dd></div>
            <div><dt>Industry</dt><dd>{INDUSTRIES[inp.ind]}</dd></div>
            <div><dt>Staff</dt><dd>{inp.emp}</dd></div>
            <div><dt>Date</dt><dd>{date}</dd></div>
          </dl>
          <p>Prepared for <b>{inp.name}</b> by eclawmerce × {BRAND.partner}</p>
        </div>
        <section className="rs">
          <h3>Summary</h3>
          <p>{summary}</p>
        </section>
        <section className="rs">
          <h3>Readiness: {n}/100, {level(n)}</h3>
          <ul>{res.readiness.map((d) => <li key={d.name}><b>{d.name} {d.score}</b>: {d.note}</li>)}</ul>
        </section>
        <section className="rs pb">
          <h3>Recommended automations</h3>
          <table>
            <thead><tr><th>Automation</th><th>Type</th><th className="n">Hrs/wk</th><th className="n">Setup</th></tr></thead>
            <tbody>
              {res.opps.map((o, i) => (
                <tr key={i}><td>{o.name}</td><td>{quad(o)}</td><td className="n">{o.hours}</td><td className="n">{money(o.setup)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
        {map.length > 0 && (
          <section className="rs">
            <h3>Data map (connected apps)</h3>
            <table>
              <thead><tr><th>App</th><th>Used for</th><th>Automation opportunities</th></tr></thead>
              <tbody>
                {map.map((a) => (
                  <tr key={a.name}><td>{a.name}</td><td>{a.use}</td><td>{a.opps.map((o) => `#${o.i + 1} ${o.name}`).join('; ') || 'No direct match in this analysis'}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
        <section className="rs">
          <h3>Financial impact ({adopt}% adoption)</h3>
          <ul>
            <li>Net yearly gain: <b>{money(r.net)}</b> (labour {money(r.labor)} + margin {money(r.up)} − tools {money(r.tools)})</li>
            <li>One-off setup: <b>{money(r.impl)}</b></li>
            <li>Payback: <b>{paybackText(r)}</b> · 12-month ROI <b>{Math.round(r.roi12 * 100)}%</b> · 3-year net <b>{money(r.y3)}</b></li>
            <li>Staff time freed: <b>{r.hrs.toFixed(1)} hours a week</b></li>
          </ul>
        </section>
        <section className="rs">
          <h3>90-day roadmap</h3>
          <ul>
            <li><b>Days 1–30:</b> {names(p1, 'Process mapping and quick wins')}</li>
            <li><b>Days 31–60:</b> {names(p2, 'Integrate systems and train the team')}</li>
            <li><b>Days 61–90:</b> {names(p3, 'Measure, tune and expand what works')}</li>
          </ul>
        </section>
        <section className="rs pb">
          <h3>Your options</h3>
          <table>
            <thead><tr><th>Package</th><th className="n">eclawmerce</th><th className="n">{BRAND.partner}</th><th className="n">First month</th><th className="n">Monthly after</th></tr></thead>
            <tbody>
              {PACKAGES.map((p) => (
                <tr key={p.id}>
                  <td><b>{p.tier}: {p.name}</b>{[p.id === rec && 'recommended', p.id === chosen && 'chosen'].filter(Boolean).map((x) => ` (${x})`).join('')}<br /><span className="muted">{p.includes.join(' · ')}</span></td>
                  <td className="n">{money(p.ecSetup)} setup<br />{money(ecMonthly(p))}/mo</td>
                  <td className="n">{money(p.feMonthly)}/mo</td>
                  <td className="n">{money(firstMonth(p))}</td>
                  <td className="n">{money(monthlyAfter(p))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="muted">
            {PASS_THROUGH.map((x) => <li key={x}>{x}</li>)}
            <li>{pilotText()}</li>
          </ul>
        </section>
        <section className="rs">
          <h3>Assessment deliverables</h3>
          <table>
            <thead><tr><th>Deliverable</th><th>Who</th><th className="n">Value</th></tr></thead>
            <tbody>
              {ASSESSMENT.deliverables.map(([d, w, v]) => (
                <tr key={d}><td>{d}</td><td>{w === 'FreshEyes' ? BRAND.partner : w}</td><td className="n">{money(v)}</td></tr>
              ))}
              <tr><td><b>Total</b></td><td /><td className="n"><b>{money(deliverablesTotal())}</b></td></tr>
            </tbody>
          </table>
          <ul className="muted">{assessmentTerms().map((x) => <li key={x}>{x}</li>)}</ul>
        </section>
        <section className="rs">
          <h3>Risks &amp; assumptions</h3>
          <ul>{res.risks.map((x, i) => <li key={i}>{x}</li>)}</ul>
        </section>
        <footer className="pfoot">
          <p><b>{BRAND.taglines[0]}</b> {BRAND.taglines[1]}</p>
          <p className="muted">{BRAND.site} · {BRAND.email} · {BRAND.address}</p>
        </footer>
      </article>
    </>
  );
}

// Save to the database (Phase 4): status, chosen package, and a read-only client link.
function SaveBar({ dbOn, meta, setMeta, rec, payload, isSample }) {
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);
  if (!dbOn) {
    return <p className="savebar muted no-print">Saving needs a database (DATABASE_URL). This analysis is kept in this browser only.</p>;
  }
  const link = meta.token ? `/r/${meta.token}` : '';
  const save = async () => {
    setSaving(true);
    setMsg('Saving…');
    try {
      const body = JSON.stringify({ ...payload, status: meta.status, package: meta.pkg || null });
      const resp = await fetch(meta.id ? `/api/assessments/${meta.id}` : '/api/assessments', {
        method: meta.id ? 'PUT' : 'POST', headers: { 'content-type': 'application/json' }, body,
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Save failed');
      if (!meta.id) { location.href = `/assessments/${data.id}${location.hash}`; return; }
      setMsg('Saved.');
    } catch (err) {
      setMsg(`Not saved: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(location.origin + link); setMsg('Client link copied.'); } catch { setMsg('Copy was blocked; copy the link by hand.'); }
  };
  return (
    <div className="savebar no-print">
      <label>Status
        <select value={meta.status} onChange={(e) => setMeta((m) => ({ ...m, status: e.target.value }))}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label>Chosen package
        <select value={meta.pkg} onChange={(e) => setMeta((m) => ({ ...m, pkg: e.target.value }))}>
          <option value="">Not chosen yet</option>
          {PACKAGES.map((p) => <option key={p.id} value={p.id}>{p.tier}: {p.name}{p.id === rec ? ' (recommended)' : ''}</option>)}
        </select>
      </label>
      <button type="button" className="go" onClick={save} disabled={saving || (isSample && !meta.id)} title={isSample && !meta.id ? 'Analyze a business first' : ''}>
        {meta.id ? 'Save changes' : 'Save assessment'}
      </button>
      {link && <button type="button" onClick={copyLink}>Copy client link</button>}
      {meta.id && <DeleteAssessment id={meta.id} name={payload.inputs.name} after="/assessments" />}
      <span className="status" role="status">{msg}{link && !msg ? <a href={link} target="_blank" rel="noopener noreferrer">Open client view</a> : null}</span>
    </div>
  );
}
