// New-intake notification through Resend (https://resend.com). Server-only. Plain-text email, no HTML.
// Env: RESEND_API_KEY (required to send), NOTIFY_EMAIL (one or more, comma-separated; default admin@eclawmerce.com),
// EMAIL_FROM (a sender on a domain verified in Resend; default Resend's test sender).
import { INDUSTRIES, level } from './engine';
import { BRAND, LITE } from './packages';
import { EMAIL } from './intake';

export const emailConfigured = () => !!process.env.RESEND_API_KEY;

const oneLine = (s, n = 200) => String(s ?? '').replace(/[\r\n]+/g, ' ').slice(0, n);

export function intakeEmail({ inputs, contact, score, top, adminUrl }) {
  const lines = [
    `New Convene assessment intake`,
    ``,
    `Business: ${oneLine(inputs.name)}`,
    `Website: ${oneLine(inputs.url) || '—'}`,
    `Industry: ${INDUSTRIES[inputs.ind]} · ${inputs.emp} staff`,
    ``,
    `Contact: ${oneLine(contact.name)}`,
    `Email: ${oneLine(contact.email)}`,
    `Phone: ${oneLine(contact.phone) || '—'}`,
    ``,
    `Readiness: ${score}/100 (${level(score)})`,
    `Top automations:`,
    ...top.map((o, i) => `  ${i + 1}. ${oneLine(o.name)} (${o.hours} hrs/wk)`),
    ``,
    `Pain points: ${oneLine(inputs.pain, 600) || '—'}`,
    ``,
    adminUrl ? `Open the assessment: ${adminUrl}` : 'Not saved: no database is set up (DATABASE_URL).',
  ];
  return {
    subject: oneLine(`New Convene intake: ${inputs.name} (${score}/100)`, 150),
    text: lines.join('\n'),
  };
}

// Returns true if sent. Never throws, and never logs the member's details.
export async function sendIntakeEmail(data) {
  if (!emailConfigured()) return false;
  const { subject, text } = intakeEmail(data);
  try {
    const r = await fetch(process.env.RESEND_API_URL || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'eclawmerce Simulator <onboarding@resend.dev>',
        to: notifyTo(),
        reply_to: data.contact.email,
        subject,
        text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error(`Intake email not sent: Resend returned ${r.status}`);
    return r.ok;
  } catch (err) {
    console.error(`Intake email not sent: ${err.name}`);
    return false;
  }
}

// Who gets lead alerts (and visitor replies): NOTIFY_EMAIL may list several addresses, separated by commas.
export function notifyTo() {
  const list = String(process.env.NOTIFY_EMAIL || '').split(/[,;\s]+/).map((e) => e.trim()).filter((e) => EMAIL.test(e));
  return list.length ? [...new Set(list)].slice(0, 10) : [BRAND.email];
}

// ---------- Lite Assessment ----------
async function send({ to, replyTo, subject, text }, what) {
  if (!emailConfigured()) return false;
  try {
    const r = await fetch(process.env.RESEND_API_URL || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'eclawmerce Simulator <onboarding@resend.dev>',
        to: Array.isArray(to) ? to : [to], ...(replyTo ? { reply_to: replyTo } : {}), subject, text,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error(`${what} email not sent: Resend returned ${r.status}`);
    return r.ok;
  } catch (err) {
    console.error(`${what} email not sent: ${err.name}`);
    return false;
  }
}

// To the visitor: the link to their report.
export function liteReportEmail({ contact, lite, reportUrl }) {
  const first = oneLine(contact.name, 60).split(' ')[0] || 'there';
  return {
    subject: oneLine(`Your AI Lite Assessment: ${lite.name} scored ${lite.score}/100`, 150),
    text: [
      `Hi ${first},`,
      ``,
      `Thanks for running the eclawmerce AI Lite Assessment on ${oneLine(lite.host)}.`,
      ``,
      `AI readiness: ${lite.score}/100 (${level(lite.score)})`,
      lite.finding ? `Top finding: ${oneLine(lite.finding, 300)}` : '',
      ``,
      `Your full report (top automations and how to get Assessment Pro):`,
      reportUrl,
      ``,
      `Questions? Just reply to this email.`,
      ``,
      `${BRAND.taglines[0]} ${BRAND.taglines[1]}`,
      `${BRAND.site}`,
    ].filter((l) => l !== null).join('\n'),
  };
}

// To the team: a new lead.
export function liteNotifyEmail({ contact, lite, src, adminUrl }) {
  return {
    subject: oneLine(`New Lite lead: ${lite.name} (${lite.score}/100)`, 150),
    text: [
      `New Lite Assessment lead`,
      ``,
      `Business: ${oneLine(lite.name)}`,
      `Website: ${oneLine(lite.url)}`,
      `Industry (guessed): ${lite.industry}`,
      `Source: ${oneLine(src) || 'direct'}`,
      ``,
      `Contact: ${oneLine(contact.name)}`,
      `Email: ${oneLine(contact.email)}`,
      ``,
      `Readiness: ${lite.score}/100 (${level(lite.score)}) · playbook checks passed: ${lite.passed} of ${lite.total}`,
      lite.finding ? `Top finding: ${oneLine(lite.finding, 300)}` : '',
      ``,
      adminUrl ? `Open the lead: ${adminUrl}` : '',
    ].join('\n'),
  };
}

// Both never throw and never log personal details. Returns { visitor, team } booleans.
export async function sendLiteEmails({ contact, lite, src, reportUrl, adminUrl }) {
  const [visitor, team] = await Promise.all([
    send({ to: contact.email, replyTo: notifyTo(), ...liteReportEmail({ contact, lite, reportUrl }) }, 'Lite report'),
    send({ to: notifyTo(), replyTo: contact.email, ...liteNotifyEmail({ contact, lite, src, adminUrl }) }, 'Lite lead'),
  ]);
  return { visitor, team };
}

// ---------- Free book download ----------
// To the reader: the download link (or, before BOOK_PDF_URL is set, a note that the team will send it), then the Lite Assessment.
export function bookEmail({ contact, title, bookUrl, liteUrl }) {
  const first = oneLine(contact.name, 60).split(' ')[0] || 'there';
  return {
    subject: oneLine(bookUrl ? `Your free copy of ${title}` : `Thanks for asking for ${title}`, 150),
    text: [
      `Hi ${first},`,
      ``,
      bookUrl ? `Thanks for downloading ${oneLine(title, 120)}. Here is your copy:` : `Thanks for asking for ${oneLine(title, 120)}. We'll send you your copy shortly.`,
      bookUrl || null,
      ``,
      `Want to see how your own business measures up? Our free Lite Assessment scores your website against the same playbook in about 20 seconds:`,
      liteUrl,
      ``,
      `Questions? Just reply to this email.`,
      ``,
      `${BRAND.taglines[0]} ${BRAND.taglines[1]}`,
      `${BRAND.site}`,
    ].filter((l) => l !== null).join('\n'),
  };
}

// To the team: a new book lead.
export function bookNotifyEmail({ contact, title, src, sent, adminUrl }) {
  return {
    subject: oneLine(`New book download: ${contact.name}${contact.business ? ` (${contact.business})` : ''}`, 150),
    text: [
      `New free book download (${oneLine(title, 120)})`,
      ``,
      `Name: ${oneLine(contact.name)}`,
      `Email: ${oneLine(contact.email)}`,
      `Business: ${oneLine(contact.business) || '—'}`,
      `Website: ${oneLine(contact.website) || '—'}`,
      `Came from: ${LITE.sources[src] || oneLine(src) || 'direct'}`,
      ``,
      sent ? null : 'BOOK_PDF_URL is not set, so no download link was sent: please email them the book.',
      adminUrl ? `Open the lead: ${adminUrl}` : null,
    ].filter((l) => l !== null).join('\n'),
  };
}

export async function sendBookEmails({ contact, title, bookUrl, liteUrl, src, adminUrl }) {
  const [visitor, team] = await Promise.all([
    send({ to: contact.email, replyTo: notifyTo(), ...bookEmail({ contact, title, bookUrl, liteUrl }) }, 'Book'),
    send({ to: notifyTo(), replyTo: contact.email, ...bookNotifyEmail({ contact, title, src, sent: !!bookUrl, adminUrl }) }, 'Book lead'),
  ]);
  return { visitor, team };
}
