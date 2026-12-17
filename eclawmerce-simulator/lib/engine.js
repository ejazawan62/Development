// Eclawmerce Simulator engine: shared by the browser and the API route.

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const num = (x, d = 0) => {
  const v = Number(x);
  return Number.isFinite(v) ? v : d;
};
export const money = (n) =>
  !Number.isFinite(n) ? '—' : (n < 0 ? '−' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-US');

export const TOOLS = [
  ['crm', 'CRM'],
  ['email', 'Email marketing'],
  ['chat', 'Website chat'],
  ['booking', 'Online booking'],
  ['helpdesk', 'Help desk'],
  ['accounting', 'Accounting software'],
  ['ecommerce', 'Online checkout'],
  ['social', 'Social scheduling'],
  ['sops', 'Written SOPs'],
];

// Stage 2 (deep assessment): apps a member can connect read-only through Composio.
// covers = an "Already in use" tool the app counts as; use = what it is typically used for;
// k = keywords matched against automation names/areas to find the opportunities each app feeds.
export const APPS = [
  { id: 'gmail', n: 'Gmail', use: 'Email inbox', k: ['inbox', 'email', 'support', 'follow-up', 'lead'] },
  { id: 'outlook', n: 'Outlook', use: 'Email inbox', k: ['inbox', 'email', 'support', 'follow-up', 'lead'] },
  { id: 'gcal', n: 'Google Calendar', use: 'Scheduling', k: ['booking', 'appointment', 'reminder', 'schedul'] },
  { id: 'gdrive', n: 'Google Drive', use: 'Documents and files', k: ['document', 'intake', 'extraction', 'quote', 'dashboard'] },
  { id: 'slack', n: 'Slack', use: 'Team chat', k: ['dashboard', 'digest', 'alert', 'triage'] },
  { id: 'teams', n: 'Microsoft Teams', use: 'Team chat and meetings', k: ['dashboard', 'digest', 'alert', 'triage'] },
  { id: 'hubspot', n: 'HubSpot', use: 'CRM and marketing', covers: 'crm', k: ['crm', 'lead', 'nurture', 'churn', 'data-entry'] },
  { id: 'salesforce', n: 'Salesforce', use: 'CRM', covers: 'crm', k: ['crm', 'lead', 'nurture', 'churn', 'data-entry'] },
  { id: 'pipedrive', n: 'Pipedrive', use: 'Sales pipeline (CRM)', covers: 'crm', k: ['crm', 'lead', 'nurture', 'quote', 'data-entry'] },
  { id: 'quickbooks', n: 'QuickBooks', use: 'Accounting', covers: 'accounting', k: ['invoic', 'payment', 'reconcil', 'dashboard', 'claim'] },
  { id: 'xero', n: 'Xero', use: 'Accounting', covers: 'accounting', k: ['invoic', 'payment', 'reconcil', 'dashboard'] },
  { id: 'stripe', n: 'Stripe', use: 'Payments', k: ['invoic', 'payment', 'cart', 'churn', 'reconcil'] },
  { id: 'shopify', n: 'Shopify', use: 'Online store', covers: 'ecommerce', k: ['order', 'inventory', 'cart', 'post-purchase', 'review'] },
  { id: 'woocommerce', n: 'WooCommerce', use: 'Online store', covers: 'ecommerce', k: ['order', 'inventory', 'cart', 'post-purchase', 'review'] },
  { id: 'calendly', n: 'Calendly', use: 'Online booking', covers: 'booking', k: ['booking', 'appointment', 'reminder', 'onboarding'] },
  { id: 'zendesk', n: 'Zendesk', use: 'Help desk', covers: 'helpdesk', k: ['support', 'triage', 'ticket', 'churn'] },
  { id: 'intercom', n: 'Intercom', use: 'Website chat and support', covers: 'chat', k: ['chat', 'support', 'lead', 'onboarding'] },
  { id: 'instagram', n: 'Instagram', use: 'Social media', k: ['social', 'content', 'review', 'lead capture'] },
  { id: 'facebook', n: 'Facebook', use: 'Social media and ads', k: ['social', 'content', 'review', 'lead capture'] },
  { id: 'linkedin', n: 'LinkedIn', use: 'Professional network', k: ['social', 'content', 'lead', 'nurture'] },
];

// Optional monthly volumes. per = 'week' | 'month'. When given, they replace the employee-based hours
// for the automations listed in LIB (field v: { volumeKey: minutes saved per item }).
export const VOLUMES = [
  ['emails', 'Emails / week', 'week'],
  ['leads', 'New leads / month', 'month'],
  ['invoices', 'Invoices / month', 'month'],
  ['tickets', 'Support tickets / week', 'week'],
  ['orders', 'Orders / month', 'month'],
  ['appts', 'Appointments / week', 'week'],
];
const WEEKS_PER_MONTH = 52 / 12;
const weekly = (key, n) => (VOLUMES.find((v) => v[0] === key)?.[2] === 'month' ? n / WEEKS_PER_MONTH : n);
// Connected app that feeds an automation: more of the work is visible and reachable by API.
export const APP_HOURS_BOOST = 1.15;

export const appMatches = (app, o) => {
  const t = (o.name + ' ' + o.area).toLowerCase();
  return app.k.some((w) => t.includes(w));
};

export const INDUSTRIES = {
  ecom: 'E-commerce',
  medical: 'Medical practice / billing',
  pro: 'Professional services',
  home: 'Home services / contractor',
  food: 'Restaurant / hospitality',
  realty: 'Real estate',
  saas: 'SaaS / tech',
  local: 'Other local business',
};

export const DIMS = [
  'Digital presence',
  'Customer interaction',
  'Operations',
  'Data & CRM',
  'Marketing automation',
  'Team & process',
];

export const TABS = [
  ['readiness', 'Readiness'],
  ['priorities', 'Priorities'],
  ['transformation', 'Transformation'],
  ['roi', 'ROI'],
  ['proposal', 'Proposal'],
  ['report', 'Executive report'],
];

// Library of automations. h = base hours/week saved for ~5 staff, s = setup $, m = tools $/month,
// i = impact 1-10, e = effort 1-10, t = tool that already covers it, l = revenue lift %, k = pain keywords,
// v = minutes saved per unit of a Stage 2 volume (see VOLUMES).
export const LIB = [
  { n: 'AI website chat & lead capture', v: { leads: 5 }, a: 'Customer', h: 4, s: 1500, m: 99, i: 8, e: 3, t: 'chat', l: 2, ind: 'all', k: ['lead', 'chat', 'question', 'after hours', 'phone'], b: 'Questions wait for business hours', f: 'Instant 24/7 answers; leads saved to CRM' },
  { n: 'Lead follow-up & nurture sequences', v: { leads: 15 }, a: 'Marketing', h: 5, s: 2000, m: 150, i: 8, e: 4, t: 'email', l: 3, ind: 'all', k: ['follow', 'lead', 'nurture', 'quote'], b: 'Leads followed up by hand, often days later', f: 'Follow-up within minutes; no lead forgotten' },
  { n: 'Online booking & reminders', v: { appts: 6 }, a: 'Operations', h: 4, s: 1200, m: 60, i: 7, e: 2, t: 'booking', l: 1.5, ind: ['medical', 'pro', 'home', 'food', 'realty', 'local'], k: ['book', 'appointment', 'schedul', 'no-show', 'phone'], b: 'Phone and email tag to set appointments', f: 'Self-serve booking with automatic reminders' },
  { n: 'CRM sync & data-entry automation', a: 'Data', h: 6, s: 2500, m: 120, i: 7, e: 5, t: 'crm', l: 0, ind: 'all', k: ['data', 'entry', 'spreadsheet', 'crm', 'retyp'], b: 'Details retyped between inbox, sheets and tools', f: 'Records sync automatically across systems' },
  { n: 'Support inbox triage & AI replies', v: { emails: 2, tickets: 8 }, a: 'Customer', h: 6, s: 2500, m: 180, i: 8, e: 5, t: 'helpdesk', l: 1, ind: 'all', k: ['support', 'inbox', 'email', 'ticket', 'complain'], b: 'Shared inbox sorted and answered manually', f: 'AI sorts, drafts and routes; staff approve' },
  { n: 'Invoicing, payments & reconciliation', v: { invoices: 10 }, a: 'Finance', h: 4, s: 2000, m: 80, i: 6, e: 4, t: 'accounting', l: 0, ind: 'all', k: ['invoice', 'payment', 'billing', 'reconcil', 'cash'], b: 'Invoices and payment chasing done by hand', f: 'Automatic invoices, reminders and reconciliation' },
  { n: 'Order processing & inventory sync', v: { orders: 6 }, a: 'Operations', h: 8, s: 3000, m: 150, i: 9, e: 6, l: 1, ind: ['ecom'], k: ['order', 'inventory', 'stock', 'shipping', 'fulfil'], b: 'Orders, stock and shipping updated manually', f: 'Orders flow to fulfilment; stock syncs live' },
  { n: 'Insurance claims & eligibility automation', v: { appts: 8 }, a: 'Finance', h: 10, s: 4000, m: 250, i: 9, e: 7, l: 2, ind: ['medical'], k: ['claim', 'insurance', 'eligib', 'denial', 'billing'], b: 'Claims keyed in; eligibility checked by phone', f: 'Visit data becomes claims; eligibility auto-checked' },
  { n: 'Quote & estimate generation', a: 'Operations', h: 5, s: 2500, m: 100, i: 7, e: 5, l: 2, ind: ['home', 'pro', 'realty'], k: ['quote', 'estimate', 'takeoff', 'proposal', 'bid'], b: 'Quotes and estimates built from scratch', f: 'Drafted from templates and plans in minutes' },
  { n: 'Review & reputation requests', a: 'Marketing', h: 2, s: 800, m: 50, i: 5, e: 2, l: 1, ind: ['medical', 'home', 'food', 'local', 'realty', 'pro'], k: ['review', 'reputation', 'google'], b: 'Reviews requested rarely, if ever', f: 'Every happy customer asked automatically' },
  { n: 'Content & social post drafting', a: 'Marketing', h: 4, s: 1000, m: 80, i: 5, e: 3, t: 'social', l: 1, ind: 'all', k: ['social', 'content', 'post', 'blog', 'marketing'], b: 'Posts written when someone finds time', f: 'A week of content drafted for approval' },
  { n: 'KPI dashboard & weekly digest', a: 'Data', h: 3, s: 1800, m: 60, i: 6, e: 4, l: 0, ind: 'all', k: ['report', 'kpi', 'dashboard', 'numbers', 'spreadsheet'], b: 'Numbers pulled into spreadsheets each week', f: 'Live dashboard and a Monday KPI email' },
  { n: 'Abandoned cart & post-purchase flows', v: { orders: 2 }, a: 'Marketing', h: 2, s: 1200, m: 100, i: 8, e: 3, l: 4, ind: ['ecom'], k: ['cart', 'repeat', 'retention', 'abandon'], b: 'Abandoned carts and repeat buyers left alone', f: 'Recovery and repeat-order flows on autopilot' },
  { n: 'Document intake & AI data extraction', a: 'Operations', h: 6, s: 3000, m: 150, i: 7, e: 6, l: 0, ind: ['pro', 'realty', 'medical', 'saas'], k: ['document', 'form', 'pdf', 'paperwork', 'intake'], b: 'Forms and PDFs read and retyped by staff', f: 'AI extracts the fields and files them' },
  { n: 'Trial onboarding & churn alerts', a: 'Customer', h: 5, s: 2500, m: 150, i: 8, e: 5, l: 3, ind: ['saas'], k: ['onboard', 'churn', 'trial', 'retention'], b: 'Trials onboarded by hand, or not at all', f: 'Behaviour-triggered onboarding and churn alerts' },
];

export const SAMPLE = {
  url: 'https://northsidefamilydental.example',
  name: 'Northside Family Dental',
  ind: 'medical',
  emp: 14,
  rate: 32,
  rev: 180000,
  about:
    'Family dental practice with two locations. Website has service pages, a contact form and phone numbers. Patients call to book; no online booking. Insurance claims are handled in-house by the front desk.',
  pain: 'Front desk spends hours on phone booking and insurance verification; claim denials; slow follow-up on unscheduled treatment plans.',
  tools: { accounting: true, email: true },
  comfort: 'med',
};

export const DEFAULT_RISKS = [
  'Savings assume the listed hours are genuinely repetitive and staff time is redeployed to revenue work.',
  'Tool and setup costs are typical market ranges; confirm with vendor quotes.',
  'Adoption below 50% roughly halves the return; plan training and an internal owner.',
];

export function normalizeInput(raw = {}) {
  const tools = {};
  for (const [k] of TOOLS) tools[k] = !!raw.tools?.[k];
  const apps = {};
  for (const a of APPS) if (raw.apps?.[a.id]) apps[a.id] = true;
  const vol = {};
  for (const [k] of VOLUMES) {
    const v = num(raw.vol?.[k], 0);
    if (v > 0) vol[k] = Math.round(clamp(v, 0, 1000000));
  }
  return {
    url: String(raw.url || '').trim().slice(0, 300),
    name: String(raw.name || '').trim().slice(0, 120) || 'This business',
    ind: INDUSTRIES[raw.ind] ? raw.ind : 'local',
    emp: clamp(num(raw.emp, 10), 1, 5000),
    rate: clamp(num(raw.rate, 30), 5, 500),
    rev: Math.max(0, num(raw.rev, 0)),
    about: String(raw.about || '').trim().slice(0, 6000),
    pain: String(raw.pain || '').trim().slice(0, 2000),
    tools,
    comfort: ['low', 'med', 'high'].includes(raw.comfort) ? raw.comfort : 'med',
    apps,
    vol,
  };
}

export const quad = (o) =>
  o.impact >= 7 ? (o.effort <= 4 ? 'Quick win' : 'Strategic bet') : o.effort <= 4 ? 'Fill-in' : 'Later';
const score = (o) => o.impact * 2 - o.effort + o.hours / 2;

// Tools in use, including those implied by connected Stage 2 apps (e.g. HubSpot counts as a CRM).
export function effectiveTools(p) {
  const t = { ...p.tools };
  for (const a of APPS) if (p.apps?.[a.id] && a.covers) t[a.covers] = true;
  return t;
}

export const connectedApps = (p) => APPS.filter((a) => p.apps?.[a.id]);

// Hours from Stage 2 volumes for one library automation, or null when no matching volume was given.
function volumeHours(o, vol = {}) {
  if (!o.v) return null;
  let mins = 0, any = false;
  for (const [k, m] of Object.entries(o.v)) {
    if (vol[k] > 0) { mins += weekly(k, vol[k]) * m; any = true; }
  }
  return any ? mins / 60 : null;
}

export function localAnalyze(p) {
  const t = effectiveTools(p);
  const apps = connectedApps(p);
  const txt = (p.url + ' ' + p.about).toLowerCase();
  const pain = p.pain.toLowerCase();
  const has = (w) => txt.includes(w);
  const sc = clamp(Math.sqrt(p.emp / 5), 0.6, 4);

  const opps = LIB.filter((o) => o.ind === 'all' || o.ind.includes(p.ind))
    .map((o) => {
      const own = o.t && t[o.t];
      const hit = o.k.some((w) => pain.includes(w));
      const linked = apps.some((a) => appMatches(a, { name: o.n, area: o.a }));
      const base = volumeHours(o, p.vol) ?? o.h * sc;
      return {
        name: o.n,
        area: o.a,
        hours: Math.round(clamp(base * (own ? 0.45 : 1) * (hit ? 1.25 : 1) * (linked ? APP_HOURS_BOOST : 1), 0, 200) * 10) / 10,
        setup: Math.round((o.s * (sc > 1.5 ? 1.3 : 1)) / 50) * 50,
        monthly: o.m,
        impact: clamp(o.i - (own ? 2 : 0) + (hit ? 1 : 0), 1, 10),
        effort: clamp(o.e - (linked ? 1 : 0), 1, 10),
        lift: own ? o.l / 2 : o.l,
        before: o.b,
        after: o.f,
      };
    })
    .sort((a, b) => score(b) - score(a))
    .slice(0, 8);

  const c = { low: 30, med: 55, high: 75 }[p.comfort] || 50;
  const d = [
    [
      35 + (/\.[a-z]{2,}/.test(p.url) ? 10 : 0) + (has('blog') ? 10 : 0) + (has('shop') || has('cart') || t.ecommerce ? 10 : 0) +
        (has('book') || t.booking ? 10 : 0) + (p.about.length > 200 ? 10 : p.about.length > 40 ? 5 : 0) + (has('contact') ? 5 : 0),
      'Site basics are there; add booking, content and clear calls to action.',
    ],
    [
      25 + (t.chat ? 25 : 0) + (t.booking ? 20 : 0) + (t.helpdesk ? 20 : 0),
      t.chat ? 'Chat is live; connect it to booking and the CRM.' : 'No instant answers on the site; visitors wait for business hours.',
    ],
    [
      25 + (t.booking ? 15 : 0) + (t.accounting ? 20 : 0) + (t.ecommerce ? 15 : 0) + (t.sops ? 15 : 0),
      t.sops ? 'Processes are written down, so they can be automated.' : 'Few written processes; map them before automating.',
    ],
    [
      20 + (t.crm ? 35 : 0) + (t.accounting ? 15 : 0) + (p.rev > 0 ? 10 : 0),
      t.crm ? 'A CRM exists; the gain is syncing it with everything else.' : 'No CRM, so customer data is scattered across inboxes and sheets.',
    ],
    [
      20 + (t.email ? 35 : 0) + (t.social ? 25 : 0),
      t.email ? 'Email tool in place; sequences and triggers are the next step.' : 'No marketing automation; follow-up depends on memory.',
    ],
    [
      c + (t.sops ? 15 : 0),
      {
        low: 'Team will need hands-on training and simple tools.',
        med: 'Team can adopt new tools with a short rollout.',
        high: 'Team is ready for advanced, AI-first workflows.',
      }[p.comfort],
    ],
  ];
  const readiness = d.map(([s, n], i) => ({ name: DIMS[i], score: Math.round(clamp(s, 5, 95)), note: n }));
  return { by: 'local', readiness, opps, summary: '', risks: DEFAULT_RISKS };
}

// Turn a model's JSON answer into the same shape as localAnalyze, with safe values.
export function sanitizeAnalysis(v, base) {
  const rdIn = Array.isArray(v?.readiness) ? v.readiness : [];
  const readiness = DIMS.map((n, i) => {
    const d = rdIn.find((x) => String(x?.name).toLowerCase() === n.toLowerCase()) || rdIn[i] || base.readiness[i];
    return {
      name: n,
      score: Math.round(clamp(num(d.score, base.readiness[i].score), 0, 100)),
      note: String(d.note || base.readiness[i].note).slice(0, 220),
    };
  });
  const opps = (Array.isArray(v?.opportunities) ? v.opportunities : []).slice(0, 8).map((o) => ({
    name: String(o.name || 'Automation').slice(0, 70),
    area: String(o.area || 'Operations').slice(0, 20),
    hours: Math.round(clamp(num(o.hoursPerWeek, 3), 0, 200) * 10) / 10,
    setup: Math.round(clamp(num(o.setupCost, 1500), 0, 500000)),
    monthly: Math.round(clamp(num(o.monthlyCost, 100), 0, 50000)),
    impact: Math.round(clamp(num(o.impact, 6), 1, 10)),
    effort: Math.round(clamp(num(o.effort, 5), 1, 10)),
    lift: clamp(num(o.revenueLiftPct, 0), 0, 5),
    before: String(o.before || '').slice(0, 120),
    after: String(o.after || '').slice(0, 120),
  }));
  if (opps.length < 3) throw new Error('The analysis returned too few opportunities');
  const risks = (Array.isArray(v?.risks) && v.risks.length ? v.risks : base.risks).slice(0, 5).map((x) => String(x).slice(0, 240));
  return { by: 'claude', readiness, opps, summary: String(v?.summary || '').slice(0, 700), risks };
}

export function buildPrompt(p) {
  return `You are Eclawmerce's senior AI-automation consultant. Analyze this business for AI readiness and automation opportunities. If you recognise the website or company, use what you know; otherwise infer from the details. Be realistic and conservative with hours and costs (USD).
Website: ${p.url || 'not given'}
Business: ${p.name}
Industry: ${INDUSTRIES[p.ind]}
Employees: ${p.emp}
Staff cost per hour: $${p.rate}
Monthly revenue: ${p.rev ? '$' + p.rev : 'not given'}
About the business/site: ${p.about || 'not given'}
Pain points: ${p.pain || 'not given'}
Tools already used: ${TOOLS.filter(([k]) => p.tools[k]).map((t) => t[1]).join(', ') || 'none'}
Team comfort with new tools: ${p.comfort}
Connected apps (Stage 2, read-only): ${connectedApps(p).map((a) => `${a.n} (${a.use})`).join(', ') || 'none given'}
Measured volumes: ${VOLUMES.filter(([k]) => p.vol?.[k]).map(([k, l]) => `${l}: ${p.vol[k]}`).join(', ') || 'none given'}
When volumes are given, base hoursPerWeek on them rather than on headcount. Prefer automations that use the connected apps.

Reply with ONLY a JSON object, no prose:
{"summary":"2-3 sentences for an executive, naming the top opportunities","readiness":[{"name":"one of: ${DIMS.join(' | ')}","score":0-100,"note":"one specific sentence"}] (exactly these six, in this order),
"opportunities":[{"name":"short title","area":"Customer|Marketing|Operations|Finance|Data","hoursPerWeek":number,"setupCost":number,"monthlyCost":number,"impact":1-10,"effort":1-10,"revenueLiftPct":0-5,"before":"how it works today, under 12 words","after":"how it works automated, under 12 words"}] (6 to 8, best first),
"risks":["3 short risks or assumptions"]}`;
}

export function computeRoi(res, p, { adopt = 70, mult = 1, upside = true } = {}) {
  const o = res.opps;
  const a = adopt / 100;
  const hrs = o.reduce((s, x) => s + x.hours, 0) * a;
  const labor = hrs * p.rate * 52;
  const lift = (Math.min(10, o.reduce((s, x) => s + x.lift, 0)) * a) / 100;
  const up = upside ? p.rev * 12 * lift * 0.3 : 0;
  const impl = o.reduce((s, x) => s + x.setup, 0) * mult;
  const tools = o.reduce((s, x) => s + x.monthly, 0) * 12;
  const net = labor + up - tools;
  return {
    hrs, labor, up, impl, tools, net, lift,
    payback: net > 0 ? impl / (net / 12) : Infinity,
    roi12: impl ? (net - impl) / impl : 0,
    y3: 3 * net - impl,
  };
}

export const overallScore = (res) => Math.round(res.readiness.reduce((s, d) => s + d.score, 0) / res.readiness.length);
export const level = (n) => (n < 40 ? 'Early stage' : n < 60 ? 'Emerging' : n < 80 ? 'Ready' : 'Advanced');
export const paybackText = (r, unit = ' months') =>
  Number.isFinite(r.payback) ? Math.max(1, Math.round(r.payback)) + unit : 'not reached';

export function summaryText(res, p, adopt, r) {
  if (res.summary) return res.summary;
  const n = overallScore(res);
  return `${p.name} scores ${n}/100 for AI readiness (${level(n).toLowerCase()}). The biggest gains are in ${res.opps
    .slice(0, 3)
    .map((x) => x.name)
    .join(', ')}. At ${adopt}% adoption these automations free about ${Math.round(r.hrs)} staff hours a week, worth ${money(
    r.net
  )} a year after tool costs, with payback in about ${paybackText(r)}.`;
}

export function roadmap(opps) {
  const qw = opps.filter((x) => quad(x) === 'Quick win');
  const sb = opps.filter((x) => quad(x) === 'Strategic bet');
  const p1 = (qw.length ? qw : opps.slice(0, 2)).slice(0, 3);
  const p2 = sb.filter((x) => !p1.includes(x)).slice(0, 3);
  const p3 = opps.filter((x) => !p1.includes(x) && !p2.includes(x)).slice(0, 3);
  return [p1, p2, p3];
}

// Stage 2 data map: each connected app, what it is used for, and the analysis opportunities it feeds.
export function dataMap(p, opps) {
  return connectedApps(p).map((a) => ({
    name: a.n,
    use: a.use,
    opps: opps.map((o, i) => ({ ...o, i })).filter((o) => appMatches(a, o)),
  }));
}

// Assessment statuses (Phase 4).
export const STATUSES = ['Draft', 'Shared', 'Proposal sent', 'Won', 'Lost'];

// Clean a saved result (same shape as localAnalyze) coming back from the browser. Fills gaps from base.
export function sanitizeResult(v, base) {
  const s = (x, n, d = '') => String(x ?? d).slice(0, n);
  const readiness = DIMS.map((name, i) => {
    const d = (Array.isArray(v?.readiness) && v.readiness[i]) || base.readiness[i];
    return { name, score: Math.round(clamp(num(d.score, base.readiness[i].score), 0, 100)), note: s(d.note, 220, base.readiness[i].note) };
  });
  const src = Array.isArray(v?.opps) && v.opps.length ? v.opps : base.opps;
  const opps = src.slice(0, 8).map((o) => ({
    name: s(o.name, 70, 'Automation'),
    area: s(o.area, 20, 'Operations'),
    hours: Math.round(clamp(num(o.hours, 3), 0, 200) * 10) / 10,
    setup: Math.round(clamp(num(o.setup, 1500), 0, 500000)),
    monthly: Math.round(clamp(num(o.monthly, 100), 0, 50000)),
    impact: Math.round(clamp(num(o.impact, 6), 1, 10)),
    effort: Math.round(clamp(num(o.effort, 5), 1, 10)),
    lift: clamp(num(o.lift, 0), 0, 5),
    before: s(o.before, 120),
    after: s(o.after, 120),
  }));
  const risks = (Array.isArray(v?.risks) && v.risks.length ? v.risks : base.risks).slice(0, 5).map((x) => s(x, 240));
  return { by: v?.by === 'claude' ? 'claude' : 'local', readiness, opps, summary: s(v?.summary, 700), risks };
}

export function normalizeOpts(o = {}) {
  return {
    adopt: Math.round(clamp(num(o.adopt, 70), 20, 100) / 5) * 5,
    mult: Math.round(clamp(num(o.mult, 1), 0.5, 2) * 10) / 10,
    upside: o.upside !== false,
  };
}

// ---------- Lite Assessment (website-only, public funnel) ----------
// The eclawmerce playbook as website checks. w = weight in the Lite score; pillar groups them on the report.
// finding = the sentence shown as the top finding when this is the most important check that failed.
export const PLAYBOOK_PILLARS = [
  ['reach', 'Customers can reach you instantly'],
  ['book', 'Customers can book or buy online'],
  ['follow', 'You follow up automatically'],
  ['basics', 'Foundations'],
];

export const PLAYBOOK = [
  { id: 'form', pillar: 'reach', w: 2, yes: 'Contact form on your site', no: 'No contact form found',
    finding: 'There is no contact form, so enquiries depend on phone calls and emails during office hours.' },
  { id: 'phone', pillar: 'reach', w: 1, yes: 'Phone or email is easy to find', no: 'No clickable phone number or email',
    finding: 'Visitors cannot tap to call or email you, which loses mobile enquiries.' },
  { id: 'chat', pillar: 'reach', w: 3, yes: 'Chat or instant answers on your site', no: 'No chat or instant answers after hours',
    finding: "Visitors can't get an answer outside office hours, so some leave before they ever contact you." },
  { id: 'book', pillar: 'book', w: 3, yes: 'Customers can book or buy online', no: 'No online booking or checkout',
    finding: "Customers can't book online. Every job starts with a phone call or email during office hours." },
  { id: 'pay', pillar: 'book', w: 1, yes: 'Takes payments online', no: 'No online payments',
    finding: 'Payments happen offline, so invoices and payment chasing are done by hand.' },
  { id: 'crm', pillar: 'follow', w: 3, yes: 'A CRM or lead-capture tool', no: 'No sign of a CRM or lead follow-up',
    finding: "New enquiries aren't captured in a CRM, so follow-up depends on someone remembering." },
  { id: 'emailMkt', pillar: 'follow', w: 2, yes: 'Email marketing or newsletter signup', no: 'No email marketing or newsletter signup',
    finding: 'There is no email list, so past visitors and customers are never followed up.' },
  { id: 'reviews', pillar: 'follow', w: 1, yes: 'Shows or collects reviews', no: 'No reviews shown or requested',
    finding: 'Reviews are not shown or requested, so happy customers never help you win new ones.' },
  { id: 'https', pillar: 'basics', w: 1, yes: 'Secure (https)', no: 'Not secure (no https)',
    finding: 'The site is not secure (no https), which browsers warn visitors about.' },
  { id: 'mobile', pillar: 'basics', w: 1, yes: 'Mobile-friendly', no: 'Not set up for mobile',
    finding: 'The site is not set up for phones, where most visitors arrive.' },
  { id: 'schema', pillar: 'basics', w: 1, yes: 'Business details marked up for Google', no: 'Business details not marked up for Google',
    finding: 'Your business details are not marked up for Google, so search and AI assistants understand you less well.' },
  { id: 'analytics', pillar: 'basics', w: 1, yes: 'Measures visitors (analytics)', no: 'No visitor analytics found',
    finding: 'Visitors are not measured, so there is no data to see what works.' },
];

// Lite score 5-95 from the weighted share of playbook checks passed.
export const LITE_SCORE = { base: 10, span: 85 };
export function liteScore(signals = {}) {
  const total = PLAYBOOK.reduce((s, c) => s + c.w, 0);
  const got = PLAYBOOK.reduce((s, c) => s + (signals[c.id] ? c.w : 0), 0);
  return Math.round(clamp(LITE_SCORE.base + (LITE_SCORE.span * got) / total, 5, 95));
}
export const litePassed = (signals = {}) => PLAYBOOK.filter((c) => signals[c.id]).length;
// The most important check that failed (first by weight, then playbook order), or null if all passed.
export const liteTopFinding = (signals = {}) =>
  [...PLAYBOOK].sort((a, b) => b.w - a.w).find((c) => !signals[c.id]) || null;

// Staff hours are unknown from a website, so Lite shows ranges.
export const LITE_RANGE = { low: 0.7, high: 1.3 };
export const hoursRange = (h) => [Math.max(1, Math.floor(h * LITE_RANGE.low)), Math.max(2, Math.ceil(h * LITE_RANGE.high))];
export const LITE_DEFAULT_STAFF = 8;

// Simulator inputs from a website scan, so the engine picks automations that match what is missing.
export function liteInputs(scan) {
  const s = scan.signals || {};
  const pain = [
    !s.book && 'booking appointments by phone',
    !s.chat && 'answering the same questions after hours',
    !s.crm && 'lead follow-up and data entry',
    !s.emailMkt && 'nurture past customers',
    !s.reviews && 'asking for reviews',
    !s.pay && 'invoice and payment chasing',
  ].filter(Boolean).join('; ');
  return normalizeInput({
    url: scan.url, name: scan.name, ind: scan.ind, emp: LITE_DEFAULT_STAFF, about: scan.about, pain, comfort: 'med',
    tools: { crm: s.crm, email: s.emailMkt, chat: s.chat, booking: s.book && scan.ind !== 'ecom', ecommerce: s.checkout, helpdesk: s.helpdesk },
  });
}
