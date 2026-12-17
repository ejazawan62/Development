import { NextResponse } from 'next/server';
import { computeRoi, localAnalyze, normalizeOpts, overallScore, level } from '@/lib/engine';
import { assessmentCap } from '@/lib/packages';
import { createAssessment, countIntakesThisQuarter, dbConfigured } from '@/lib/db';
import { sendIntakeEmail } from '@/lib/email';
import { cleanIntake } from '@/lib/intake';
import { readJson } from '@/lib/assessment';
import { allow } from '@/lib/ratelimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Public Stage 1 intake: built-in rules only (no Claude), saved as a Draft, AWAN notified by email.
export async function POST(req) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  if (!(await allow('intake:' + ip, 5, 3600))) {
    return NextResponse.json({ error: 'Too many submissions from this connection. Please try again in an hour.' }, { status: 429 });
  }
  let body;
  try { body = await readJson(req); } catch (err) { return NextResponse.json({ error: err.message }, { status: err.status || 400 }); }
  // Honeypot: real people never fill this hidden field.
  if (body.company_site) return NextResponse.json({ ok: true, score: 0, level: '', top: [] });

  const { contact, inputs, errors } = cleanIntake(body);
  if (errors.length) return NextResponse.json({ error: `Please add ${errors.join(', ')}.` }, { status: 400 });

  const result = localAnalyze(inputs);
  const score = overallScore(result);
  const opts = normalizeOpts({});
  const top = result.opps.slice(0, 3).map(({ name, area, hours, before, after }) => ({ name, area, hours, before, after }));
  const r = computeRoi(result, inputs, opts);

  let id = null, waitlist = false;
  if (dbConfigured()) {
    try {
      waitlist = (await countIntakesThisQuarter()) >= assessmentCap();
      const a = await createAssessment(
        { inputs, result, opts, status: 'Draft', package: null, score },
        null,
        { source: 'convene', contact: { ...contact, waitlist } }
      );
      id = a.id;
    } catch (err) {
      console.error(`Intake not saved: ${err.code || err.name}`);
    }
  }
  const origin = new URL(req.url).origin;
  await sendIntakeEmail({ inputs, contact, score, top, adminUrl: id ? `${origin}/assessments/${id}` : '' });

  return NextResponse.json({ ok: true, score, level: level(score), top, hoursPerWeek: Math.round(r.hrs), waitlist });
}
