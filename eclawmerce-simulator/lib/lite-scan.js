// Lite Assessment website scanner. Server-only.
// Reads a business's public website (homepage + up to 3 key pages) and detects playbook signals.
// Safety: only http(s) on ports 80/443, host names only (no IP addresses), every resolved address must be
// public (checked at connect time, so DNS tricks can't reach internal services), 4 redirects max,
// 8 s and 1.5 MB per page, HTML only.
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import zlib from 'node:zlib';
import { INDUSTRIES } from './engine';

const PAGE_TIMEOUT_MS = 8000;
const MAX_BYTES = 1_500_000;
const MAX_REDIRECTS = 4;
const EXTRA_PAGES = 3;
const UA = 'Mozilla/5.0 (compatible; eclawmerce-lite/1.0; +https://www.eclawmerce.com)';

export class ScanError extends Error {
  constructor(message, code = 'unreachable') { super(message); this.code = code; }
}

// ---------- Address safety ----------
const blocked = new net.BlockList();
for (const [a, p] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
]) blocked.addSubnet(a, p, 'ipv4');
for (const [a, p] of [['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['64:ff9b::', 96], ['2001:db8::', 32]]) blocked.addSubnet(a, p, 'ipv6');

// Test-only escape hatch so the scanner can be tested against a local server. Never set on a live site.
const allowPrivate = () => process.env.LITE_ALLOW_PRIVATE === 'true';

export function isPublicAddress(ip) {
  if (allowPrivate()) return true;
  const type = net.isIP(ip);
  if (type === 4) return !blocked.check(ip, 'ipv4');
  if (type === 6) {
    const m = ip.toLowerCase().match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/); // IPv4-mapped
    return m ? !blocked.check(m[1], 'ipv4') : !blocked.check(ip, 'ipv6');
  }
  return false;
}

// Used as the socket's lookup: rejects the connection if any address for the host is not public.
function safeLookup(hostname, options, cb) {
  dns.lookup(hostname, { all: true, verbatim: true }, (err, addrs) => {
    if (err) return cb(err);
    if (!addrs.length || addrs.some((a) => !isPublicAddress(a.address))) {
      return cb(Object.assign(new Error('blocked address'), { code: 'EBLOCKED' }));
    }
    if (options?.all) return cb(null, addrs);
    cb(null, addrs[0].address, addrs[0].family);
  });
}

// Turn what the visitor typed into a safe URL, or throw.
export function normalizeSiteUrl(raw) {
  let s = String(raw || '').trim();
  if (!s || s.length > 300) throw new ScanError('Please enter your website address.', 'input');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s;
  let u;
  try { u = new URL(s); } catch { throw new ScanError("That doesn't look like a website address.", 'input'); }
  checkUrl(u);
  u.hash = '';
  return u;
}

function checkUrl(u) {
  if (!['http:', 'https:'].includes(u.protocol)) throw new ScanError('Please enter a normal website address (http or https).', 'input');
  if (u.username || u.password) throw new ScanError("That doesn't look like a website address.", 'input');
  if (u.port && !allowPrivate()) throw new ScanError('Please enter a normal website address.', 'input');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (!allowPrivate() && (net.isIP(host) || !host.includes('.') || /\.(local|internal|localhost|lan|home|corp)$/i.test(host) || host === 'localhost')) {
    throw new ScanError("That doesn't look like a public website address.", 'input');
  }
}

// ---------- Fetching ----------
function getOnce(u) {
  return new Promise((resolve, reject) => {
    const mod = u.protocol === 'https:' ? https : http;
    const req = mod.request(u, {
      method: 'GET',
      lookup: safeLookup,
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-encoding': 'gzip, deflate, br', 'accept-language': 'en' },
      timeout: PAGE_TIMEOUT_MS,
    }, (res) => {
      const { statusCode: status, headers } = res;
      if (status >= 300 && status < 400 && headers.location) { res.resume(); return resolve({ status, location: headers.location }); }
      const type = String(headers['content-type'] || '');
      if (status >= 400) { res.resume(); return resolve({ status, html: '' }); }
      if (type && !/html|xml/i.test(type)) { res.resume(); return resolve({ status, html: '' }); }
      const enc = String(headers['content-encoding'] || '').toLowerCase();
      let stream = res;
      if (enc === 'gzip') stream = res.pipe(zlib.createGunzip());
      else if (enc === 'deflate') stream = res.pipe(zlib.createInflate());
      else if (enc === 'br') stream = res.pipe(zlib.createBrotliDecompress());
      const chunks = []; let size = 0, done = false;
      const finish = () => { if (!done) { done = true; resolve({ status, html: Buffer.concat(chunks).toString('utf8') }); } };
      stream.on('data', (c) => { size += c.length; if (size > MAX_BYTES) { chunks.push(c.subarray(0, c.length - (size - MAX_BYTES))); req.destroy(); finish(); } else chunks.push(c); });
      stream.on('end', finish);
      stream.on('error', (e) => (chunks.length ? finish() : reject(e)));
    });
    const kill = () => req.destroy(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' }));
    const timer = setTimeout(kill, PAGE_TIMEOUT_MS); // whole page, not just idle time
    req.on('close', () => clearTimeout(timer));
    req.on('timeout', kill);
    req.on('error', reject);
    req.end();
  });
}

// GET with manual redirects; every hop is checked again. Returns { url, html } or throws.
export async function fetchPage(start) {
  let u = start;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const r = await getOnce(u);
    if (r.location) {
      let next;
      try { next = new URL(r.location, u); } catch { throw new ScanError('The website sent us somewhere invalid.'); }
      checkUrl(next);
      u = next;
      continue;
    }
    if (r.status >= 400) throw new ScanError(`The website answered with an error (${r.status}).`);
    return { url: u, html: r.html };
  }
  throw new ScanError('The website redirected too many times.');
}

// ---------- Reading the HTML ----------
const decode = (s) => s
  .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
  .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&#(\d+);/g, (_, n) => { const c = Number(n); return c > 31 && c < 65536 ? String.fromCharCode(c) : ' '; });

export function visibleText(html) {
  return decode(html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ').trim();
}

const meta = (html, re) => { const m = html.match(re); return m ? decode(m[1]).replace(/\s+/g, ' ').trim() : ''; };

function businessName(html, host) {
  const og = meta(html, /<meta[^>]+property=["']og:site_name["'][^>]+content=["']([^"']{2,120})["']/i)
    || meta(html, /<meta[^>]+content=["']([^"']{2,120})["'][^>]+property=["']og:site_name["']/i);
  const title = meta(html, /<title[^>]*>([^<]{1,300})<\/title>/i);
  // "Brightside Plumbing | Emergency plumber in Leeds" -> "Brightside Plumbing"
  const fromTitle = title.split(/\s[|–—·:-]\s|\s\|\s?/)[0].trim();
  const pick = og || (fromTitle.length >= 2 && fromTitle.length <= 60 ? fromTitle : '');
  if (pick && !/^(home|welcome|index)$/i.test(pick)) return pick.slice(0, 80);
  const base = host.replace(/^www\./, '').split('.')[0];
  return base.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 80) || 'Your business';
}

// Same-site links that are likely to say most about contact, booking and services.
function keyLinks(html, base) {
  const want = [/contact/, /book|appointment|schedul|reserv/, /service|what-we-do|treatment|practice-area/, /about/, /shop|store|product/];
  const found = new Map();
  for (const m of html.matchAll(/<a\s[^>]*href=["']([^"'#]+)["']/gi)) {
    let u;
    try { u = new URL(decode(m[1]), base); } catch { continue; }
    if (!['http:', 'https:'].includes(u.protocol) || u.hostname.replace(/^www\./, '') !== base.hostname.replace(/^www\./, '')) continue;
    if (/\.(pdf|jpe?g|png|gif|webp|svg|zip|docx?|xlsx?|mp4)$/i.test(u.pathname)) continue;
    const path = u.pathname.toLowerCase();
    if (path === '/' || path === base.pathname.toLowerCase()) continue;
    const rank = want.findIndex((re) => re.test(path));
    if (rank >= 0 && ![...found.values()].some((v) => v.rank === rank)) { u.hash = ''; found.set(u.href, { u, rank }); }
  }
  return [...found.values()].sort((a, b) => a.rank - b.rank).slice(0, EXTRA_PAGES).map((v) => v.u);
}

const any = (s, list) => list.some((w) => s.includes(w));

// Script and widget fingerprints, matched against lower-case HTML.
const FP = {
  chat: ['intercom', 'widget.drift', 'js.driftt', 'embed.tawk.to', 'tawk.to', 'client.crisp.chat', 'livechatinc', 'code.tidio', 'tidio.co', 'zdassets.com', 'zopim',
    'js.usemessages.com', 'olark', 'freshchat', 'wchat.freshchat', 'podium', 'birdeye', 'customerchat', 'chatbot', 'manychat', 'smartsupp', 'livechat', 'gorgias', 'chat-widget', 'leadconnector'],
  bookTools: ['calendly.com', 'acuityscheduling', 'squareup.com/appointments', 'square.site/book', 'setmore', 'simplybook', 'booksy', 'vagaro', 'mindbodyonline', 'zocdoc', 'nexhealth',
    'opentable', 'resy.com', 'sevenrooms', 'housecallpro', 'getjobber', 'jobber.com', 'servicetitan', 'meetings.hubspot', 'cal.com/', 'tidycal', 'youcanbook.me', 'appointy', 'fresha.com', 'schedulicity', 'localmed', 'dentrix'],
  bookWords: ['book online', 'book now', 'book an appointment', 'book appointment', 'schedule online', 'schedule an appointment', 'schedule now', 'request an appointment', 'reserve a table', 'book a call', 'book a demo', 'book a consultation', 'schedule a call', 'book your'],
  checkout: ['cdn.shopify', 'myshopify', 'woocommerce', 'bigcommerce', 'add to cart', 'add-to-cart', 'addtocart', 'add to bag', '/cart', 'checkout', 'ecwid', 'squarespace-commerce', 'wix-stores', 'snipcart'],
  pay: ['js.stripe.com', 'checkout.stripe', 'buy.stripe.com', 'paypal.com', 'paypalobjects', 'squareup.com', 'square.link', 'cdn.shopify', 'woocommerce', 'braintree', 'pay online', 'make a payment', 'pay your bill', 'pay invoice', 'gocardless', 'quickbooks.intuit.com/pay', 'payments.intuit'],
  crm: ['js.hs-scripts', 'hs-analytics', 'hsforms', 'js.hsforms', 'hubspot', 'pardot', 'salesforce', 'force.com', 'salesiq.zoho', 'zohopublic', 'zoho.com/crm', 'pipedrive', 'keap', 'infusionsoft', 'activecampaign',
    'leadconnector', 'msgsndr', 'gohighlevel', 'highlevel', 'marketo', 'mktoforms', 'copper.com', 'freshsales', 'monday.com/forms', 'jobber', 'housecallpro', 'servicetitan', 'podium', 'birdeye'],
  emailMkt: ['list-manage.com', 'chimpstatic', 'mailchimp', 'klaviyo', 'constantcontact', 'ctctcdn', 'convertkit', 'kit.com', 'activecampaign', 'sendinblue', 'brevo', 'mailerlite', 'omnisend', 'drip.com',
    'getresponse', 'aweber', 'beehiiv', 'substack', 'campaignmonitor', 'createsend', 'newsletter', 'subscribe to our', 'join our mailing list', 'sign up for our', 'mailing list'],
  reviews: ['trustpilot', 'elfsight', 'trustindex', 'birdeye', 'podium', 'yelp.com', 'reviews.io', 'judge.me', 'stamped.io', 'yotpo', 'okendo', 'google reviews', 'g.page/r', 'search.google.com/local/writereview',
    'testimonial', 'what our customers say', 'what our clients say', 'customer reviews', '5-star', 'five-star', 'aggregaterating', 'leave a review', 'review us'],
  analytics: ['googletagmanager', 'google-analytics', 'gtag(', "gtag('config", 'analytics.js', 'plausible.io', 'usefathom', 'clarity.ms', 'hotjar', 'segment.com/analytics', 'cdn.segment', 'matomo', 'mixpanel',
    'heap-', 'connect.facebook.net', 'fbq(', 'posthog', 'umami', 'simpleanalytics', 'statcounter'],
  helpdesk: ['zendesk', 'zdassets', 'freshdesk', 'helpscout', 'beacon-v2', 'gorgias', 'kayako', 'help center', 'helpdesk'],
  formVendors: ['formspree', 'hsforms', 'typeform', 'jotform', 'gravityforms', 'gform_', 'wpforms', 'wpcf7', 'contact-form-7', 'ninja-forms', 'formstack', 'cognitoforms', 'tally.so', 'fluentform',
    'forminator', 'elementor-form', 'netlify-form', 'data-netlify', 'wufoo', '123formbuilder', 'mktoforms', 'leadconnector'],
};

const INDUSTRY_WORDS = [
  ['medical', ['dental', 'dentist', 'orthodont', 'clinic', 'medical', 'physician', 'patient', 'physio', 'chiropract', 'optometr', 'dermatolog', 'pediatric', 'therapy', 'healthcare', 'surgery', 'veterinar']],
  ['home', ['plumb', 'hvac', 'heating', 'air conditioning', 'roofing', 'roofer', 'electrician', 'contractor', 'landscap', 'cleaning service', 'pest control', 'remodel', 'handyman', 'painting', 'flooring', 'garage door', 'locksmith', 'pool service', 'solar install']],
  ['food', ['restaurant', 'menu', 'cafe', 'café', 'bistro', 'bakery', 'catering', 'hotel', 'reserve a table', 'brunch', 'pizza', 'bar & grill', 'takeaway', 'delivery menu']],
  ['realty', ['real estate', 'realtor', 'realty', 'property for sale', 'listings', 'homes for sale', 'property management', 'mortgage', 'brokerage', 'letting agent']],
  ['saas', ['saas', 'software', 'platform', 'api', 'integrations', 'free trial', 'start your trial', 'pricing plans', 'per seat', 'dashboard', 'sign up free']],
  ['ecom', ['add to cart', 'shop now', 'free shipping', 'cdn.shopify', 'woocommerce', 'checkout', 'add to bag', 'bestsellers', 'new arrivals']],
  ['pro', ['law firm', 'attorney', 'lawyer', 'solicitor', 'accounting', 'accountant', 'cpa', 'bookkeeping', 'consult', 'agency', 'financial advis', 'insurance agen', 'architect', 'engineering firm', 'marketing agency', 'recruit']],
];

export function guessIndustry(low) {
  let best = 'local', bestN = 0;
  for (const [ind, words] of INDUSTRY_WORDS) {
    const n = words.reduce((s, w) => s + (low.includes(w) ? 1 : 0), 0);
    if (n > bestN) { best = ind; bestN = n; }
  }
  return bestN >= 2 || (bestN === 1 && best !== 'saas') ? best : 'local';
}

// Detect the playbook signals in the combined HTML of the pages read.
export function detect(pages, finalUrl) {
  const html = pages.map((p) => p.html).join('\n');
  const low = html.toLowerCase();
  const text = pages.map((p) => visibleText(p.html)).join(' ').toLowerCase();
  const hasForm = /<form[\s>]/i.test(html) && (/type=["']?email/i.test(html) || /<textarea/i.test(html) || /name=["']?(message|phone|email)/i.test(html));
  const checkout = any(low, FP.checkout);
  const book = any(low, FP.bookTools) || any(text, FP.bookWords) || checkout;
  return {
    form: hasForm || any(low, FP.formVendors),
    phone: /href=["']?(tel:|mailto:)/i.test(html),
    chat: any(low, FP.chat),
    book,
    checkout,
    pay: any(low, FP.pay),
    crm: any(low, FP.crm),
    emailMkt: any(low, FP.emailMkt),
    reviews: any(low, FP.reviews) || any(text, FP.reviews),
    https: finalUrl.protocol === 'https:',
    mobile: /<meta[^>]+name=["']?viewport/i.test(html),
    schema: /application\/ld\+json/i.test(html) && /localbusiness|organization|"@type"\s*:\s*"(dentist|plumber|restaurant|store|attorney|medicalbusiness|homeandconstructionbusiness|professionalservice|realestateagent)"/i.test(html),
    analytics: any(low, FP.analytics),
    helpdesk: any(low, FP.helpdesk),
  };
}

// Scan a site: returns { url, host, name, ind, industry, about, pages, signals }.
export async function scanSite(raw) {
  const start = normalizeSiteUrl(raw);
  let home;
  try {
    home = await fetchPage(start);
  } catch (e) {
    if (e instanceof ScanError) throw e;
    // https failed (old sites): try plain http once.
    if (start.protocol === 'https:' && e.code !== 'EBLOCKED') {
      try { home = await fetchPage(new URL(start.href.replace(/^https:/, 'http:'))); } catch { /* fall through */ }
    }
    if (!home) {
      throw new ScanError(e.code === 'EBLOCKED' ? "That doesn't look like a public website address." : "We couldn't reach that website. Check the address and try again.", e.code === 'EBLOCKED' ? 'input' : 'unreachable');
    }
  }
  if (!home.html || visibleText(home.html).length < 20) {
    throw new ScanError("We reached the website but couldn't read its content. It may block automated visits.", 'empty');
  }
  const extra = await Promise.allSettled(keyLinks(home.html, home.url).map((u) => fetchPage(u)));
  const pages = [home, ...extra.filter((r) => r.status === 'fulfilled' && r.value.html).map((r) => r.value)];
  const signals = detect(pages, home.url);
  const low = pages.map((p) => p.html).join(' ').toLowerCase();
  const desc = meta(home.html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,400})["']/i)
    || meta(home.html, /<meta[^>]+content=["']([^"']{1,400})["'][^>]+name=["']description["']/i);
  const ind = guessIndustry(low);
  return {
    url: home.url.origin + (home.url.pathname === '/' ? '' : home.url.pathname),
    host: home.url.hostname.replace(/^www\./, ''),
    name: businessName(home.html, home.url.hostname),
    ind,
    industry: INDUSTRIES[ind],
    about: [desc, visibleText(home.html).slice(0, 1500)].filter(Boolean).join(' ').slice(0, 2000),
    pages: pages.length,
    signals,
  };
}
