// Convene offer: packages, pricing, the eclawmerce / FreshEyes split and the $10,000 assessment.
// ALL PRICES ARE DRAFTS until AWAN and Justin (FreshEyes) agree them. Keep every price in this file.

export const PLATFORM_MONTHLY = 998; // Full Claw HQ, per month (USD)

export const PACKAGES = [
  {
    id: 'good',
    tier: 'Good',
    name: 'Start',
    tagline: 'Prove it with one or two quick wins.',
    includes: [
      'Claw HQ (AI office platform)',
      'Approval Desk: humans approve agent actions',
      '1–2 quick-win workflows built for you',
      'Monthly strategy check-in with FreshEyes',
    ],
    ecSetup: 1500,
    ecPlatform: PLATFORM_MONTHLY,
    ecManaged: 0,
    feMonthly: 750,
    feScope: 'Monthly strategy check-in',
  },
  {
    id: 'better',
    tier: 'Better',
    name: 'Grow',
    tagline: 'A managed team of agents across the business.',
    includes: [
      'Claw HQ and Approval Desk',
      'Jarv-ish: meetings become agent tasks',
      '5–8 agents with app integrations (Composio)',
      'Managed support from eclawmerce',
      'FreshEyes strategy plus some customer-facing tasks',
    ],
    ecSetup: 4000,
    ecPlatform: PLATFORM_MONTHLY,
    ecManaged: 1000,
    feMonthly: 2000,
    feScope: 'Strategy and some customer-facing tasks',
  },
  {
    id: 'best',
    tier: 'Best',
    name: 'Scale',
    tagline: 'A full AI office, run and optimised for you.',
    includes: [
      'Full AI office: Claw HQ, Jarv-ish, Approval Desk',
      'Custom agents built for your workflows',
      'Ongoing optimisation and managed support',
      'FreshEyes runs strategy and customer-facing work',
    ],
    ecSetup: 7500,
    ecPlatform: PLATFORM_MONTHLY,
    ecManaged: 2500,
    feMonthly: 4500,
    feScope: 'Runs strategy and customer-facing work',
  },
];

export const ecMonthly = (p) => p.ecPlatform + p.ecManaged;
export const monthlyAfter = (p) => ecMonthly(p) + p.feMonthly;
export const firstMonth = (p) => p.ecSetup + monthlyAfter(p);

// Line items as the member sees them: one proposal, two companies.
export function lineItems(p) {
  return {
    eclawmerce: [
      ['One-off setup', p.ecSetup, 'once'],
      ['Claw HQ platform', p.ecPlatform, 'month'],
      ...(p.ecManaged ? [['Managed agents and support', p.ecManaged, 'month']] : []),
    ],
    fresheyes: [[p.feScope, p.feMonthly, 'month']],
  };
}

// Recommendation rule (easy to edit). hours = staff hours saved per week at the chosen adoption.
export const RECOMMEND = { goodMaxHours: 20, goodMaxOpps: 3, bestMinHours: 60, bestMinEmployees: 50 };

export function recommendPackage({ hours, opps, employees }) {
  if (hours < RECOMMEND.goodMaxHours || opps <= RECOMMEND.goodMaxOpps) return 'good';
  if (hours >= RECOMMEND.bestMinHours || employees >= RECOMMEND.bestMinEmployees) return 'best';
  return 'better';
}

// Payback for a package against the analysis net yearly gain (labour + margin − tools).
// Monthly benefit = net gain / 12 − the package's monthly fees; the one-off setup is paid back from that.
export function packageRoi(p, netYearly) {
  const monthlyNet = netYearly / 12 - monthlyAfter(p);
  const payback = monthlyNet > 0 ? p.ecSetup / monthlyNet : Infinity;
  const year1 = netYearly - p.ecSetup - 12 * monthlyAfter(p);
  return { monthlyNet, payback, year1 };
}

export const PASS_THROUGH = [
  'AI usage is billed by OpenRouter directly to your own account, with a spending limit you set.',
  'Composio (app connections) starts on its free plan.',
];

// Claw HQ 30-day pilot (eclawmerce.com/pages/clawhq-pilot).
export const PILOT = {
  url: 'https://eclawmerce.com/pages/clawhq-pilot',
  days: 30,
  promoPrice: 499,
  promoUntil: '2026-12-31',
  price: 998,
};

export function pilotPrice(date = new Date()) {
  const end = new Date(PILOT.promoUntil + 'T23:59:59');
  return date <= end ? PILOT.promoPrice : PILOT.price;
}

export function pilotText(date = new Date()) {
  const promo = pilotPrice(date) === PILOT.promoPrice;
  return promo
    ? `Good can start with the ${PILOT.days}-day Claw HQ pilot: $${PILOT.promoPrice} until Dec 31, 2026, then $${PILOT.price}.`
    : `Good can start with the ${PILOT.days}-day Claw HQ pilot: $${PILOT.price}.`;
}

// What the free assessment includes.
export const ASSESSMENT = {
  value: 10000,
  cap: 10,
  deliverables: [
    ['AI readiness audit across six areas', 'eclawmerce', 1500],
    ['Map of connected tools, data and workflows (Composio, read-only)', 'eclawmerce', 2500],
    ['Ranked automation roadmap with hours saved and ROI per automation', 'eclawmerce', 2500],
    ['60-minute strategy session', 'FreshEyes', 1500],
    ['Executive report with Good / Better / Best proposal and 90-day plan', 'Both', 2000],
  ],
  terms: [
    'Free for the first {cap} Convene members this quarter.',
    'You own the Composio account and can revoke access at any time.',
    'Access is read-only.',
    'Your data is deleted within 30 days unless you become a client.',
    'NDA on request.',
    'Healthcare members keep patient data out of the assessment.',
  ],
};

export const deliverablesTotal = () => ASSESSMENT.deliverables.reduce((s, d) => s + d[2], 0);

// Brand and partner details used in the report header, cover and footer.
export const BRAND = {
  name: 'eclawmerce',
  site: 'www.eclawmerce.com',
  email: 'admin@eclawmerce.com',
  address: 'Office No 202, Paris Business Center, Soan Gardens, Islamabad',
  taglines: ["Agents don't make money. Managed agents do.", 'Agents do the work. Humans stay accountable.'],
  partner: 'FreshEyes',
  partnerLogo: '/fresheyes-logo.png', // shown only if public/fresheyes-logo.png exists
  booking: 'https://calendly.com/eclawmerce',
};

// Convene landing page (Phase 5). Spots = ASSESSMENT_CAP (env, default ASSESSMENT.cap) minus Convene intakes this quarter.
export const CONVENE = {
  steps: [
    ['Tell us about your business', '10 minutes, no logins. You get your readiness score and top automations straight away.'],
    ['Deep assessment (optional)', 'Connect key apps read-only through your own Composio account so we can map your tools, volumes and workflows.'],
    ['Review call', '60 minutes with FreshEyes and eclawmerce: your report and Good / Better / Best options.'],
    ['Pick what fits', 'Choose a package, or nothing at all. There is no obligation.'],
    ['Start small', 'Good can start through the 30-day Claw HQ pilot.'],
  ],
  time: [
    ['Stage 1 intake', '10 minutes'],
    ['Stage 2 app connections (optional)', 'about 20 minutes'],
    ['Review call', '60 minutes'],
  ],
};

export const assessmentCap = () => {
  const n = Number(process.env.ASSESSMENT_CAP);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : ASSESSMENT.cap;
};

// Terms with the current cap filled in (cap from ASSESSMENT_CAP on the server, else ASSESSMENT.cap).
export const assessmentTerms = (cap = ASSESSMENT.cap) => ASSESSMENT.terms.map((t) => t.replace('{cap}', String(cap)));

// Lite Assessment (public, website-only) and the upgrade path to Assessment Pro.
export const LITE = {
  name: 'Lite Assessment',
  pro: 'Assessment Pro',
  seconds: 20, // shown as "about 20 seconds"
  minScanMs: 12000, // the scanning screen shows for at least this long
  compare: [
    ['Website checks and readiness score', true, true],
    ['Top automations', '3', 'All, ranked'],
    ['Your real hours, costs and ROI', false, true],
    ['Map of your apps, data and workflows (read-only)', false, true],
    ['Good / Better / Best proposal and 90-day plan', false, true],
    ['60-minute strategy session', false, true],
  ],
  // ?src= values with a friendly label in the admin list; anything else is shown as given.
  sources: { book: 'Book QR code', site: 'Website', linkedin: 'LinkedIn', convene: 'Convene', email: 'Email', 'book-download': 'Book download' },
};

// Leads pipeline (admin only): Lite and Convene leads. "Reached" counts use the furthest stage a lead got to
// (Lost does not count as progress), so the funnel still shows a lead that went to a call and was then lost.
export const LEADS = {
  stages: [
    { id: 'new', label: 'New', step: 0 },
    { id: 'contacted', label: 'Contacted', step: 1 },
    { id: 'call', label: 'Call booked', step: 2 },
    { id: 'pro', label: 'Assessment Pro', step: 3 },
    { id: 'won', label: 'Won', step: 4 },
    { id: 'lost', label: 'Lost', step: null },
  ],
  ranges: [
    { id: '7', label: '7 days', days: 7 },
    { id: '30', label: '30 days', days: 30 },
    { id: 'quarter', label: 'This quarter', days: null },
    { id: 'all', label: 'All time', days: null },
  ],
  defaultRange: '30',
  viewGapMinutes: 30, // a report opened again within this time is not logged as a new view
  nextStepMax: 200,
  noteMax: 2000,
};
export const stageOf = (id) => LEADS.stages.find((s) => s.id === id) || LEADS.stages[0];

// Free book download (/book). The visitor gives name + email and gets the PDF; they become a lead marked "Book download".
// BOOK_PDF_URL (env): where the PDF lives, e.g. /book.pdf (a file in public/) or a full https:// link.
// Until it is set, the page still collects the request and the team sends the book by hand.
// BOOK_TITLE (env): the book's title, shown on the page and in the email.
export const BOOK = {
  src: 'book-download', // the lead source used on the Leads and Numbers pages
  points: [
    'The playbook we use to score businesses on AI readiness',
    'Which jobs to hand to AI agents first, and which to keep',
    'How to keep humans accountable while agents do the work',
  ],
};
export const bookTitle = () => String(process.env.BOOK_TITLE || '').trim().slice(0, 120) || 'The eclawmerce book';
export const bookPdf = () => {
  const u = String(process.env.BOOK_PDF_URL || '').trim();
  return /^https:\/\/[^\s]+$/i.test(u) || /^\/[A-Za-z0-9._\/-]+$/.test(u) ? u : '';
};
