import { NextResponse } from 'next/server';
import { addActivity, createAssessment, dbConfigured, getAssessment, getLiteScan, markLiteScanClaimed } from '@/lib/db';
import { normalizeOpts } from '@/lib/engine';
import { EMAIL } from '@/lib/intake';
import { sendLiteEmails } from '@/lib/email';
import { readJson } from '@/lib/assessment';
import { allow } from '@/lib/ratelimit';
import { clientIp } from '@/lib/auth-cookie';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const fail = (error, status) => NextResponse.json({ error }, { status });

// Public: the visitor gives name + email for a scan; it becomes a lead and they get their report link.
export async function POST(req) {
  if (!dbConfigured()) return fail('The Lite Assessment is not available right now.', 503);
  if (!(await allow('lite-claim:' + clientIp(req), 10, 3600))) return fail('Too many requests from this connection. Please try again in an hour.', 429);
  let body;
  try { body = await readJson(req); } catch (e) { return fail(e.message, e.status || 400); }
  if (body.ecm_hp) return fail('Something went wrong. Please try again.', 400); // honeypot

  const contact = { name: String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 120), email: String(body.email || '').trim().slice(0, 200) };
  if (!contact.name) return fail('Please add your name.', 400);
  if (!EMAIL.test(contact.email)) return fail('Please add a valid email address.', 400);
  if (body.consent !== true) return fail('Please tick the box so we can email your report.', 400);

  try {
    const scan = await getLiteScan(body.id);
    if (!scan) return fail('This result has expired. Please run the scan again.', 404);
    if (scan.assessment_id) {
      const done = await getAssessment(scan.assessment_id);
      if (done) return NextResponse.json({ token: done.token, emailed: false });
    }
    const { lite, inputs, result } = scan.data;
    const a = await createAssessment(
      { inputs, result, opts: normalizeOpts({}), status: 'Draft', package: null, score: lite.score },
      null,
      { source: 'lite', contact: { ...contact, src: lite.src || '', consent: true }, lite,
        activity: [{ at: lite.scannedAt || new Date().toISOString(), kind: 'scan', text: lite.host || '' }] }
    );
    await markLiteScanClaimed(scan.id, a.id);
    const origin = new URL(req.url).origin;
    const sent = await sendLiteEmails({ contact, lite, src: lite.src, reportUrl: `${origin}/r/${a.token}`, adminUrl: `${origin}/assessments/${a.id}` });
    await addActivity(a.id, 'email', { text: sent.visitor ? 'sent' : 'not sent' }).catch(() => {});
    return NextResponse.json({ token: a.token, emailed: sent.visitor });
  } catch (e) {
    console.error(`Lite claim failed: ${e.code || e.name}`);
    return fail('Something went wrong. Please try again.', 500);
  }
}
