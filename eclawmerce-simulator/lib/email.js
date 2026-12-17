// New-intake notification through Resend (https://resend.com). Server-only. Plain-text email, no HTML.
// Env: RESEND_API_KEY (required to send), NOTIFY_EMAIL (default awan@eclawmerce.com),
// EMAIL_FROM (a sender on a domain verified in Resend; default Resend's test sender).
import { INDUSTRIES, level } from './engine';
import { BRAND } from './packages';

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
        to: [process.env.NOTIFY_EMAIL || BRAND.email],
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
