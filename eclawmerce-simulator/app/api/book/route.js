import { NextResponse } from 'next/server';
import { addActivity, createAssessment, dbConfigured } from '@/lib/db';
import { localAnalyze, normalizeInput, normalizeOpts } from '@/lib/engine';
import { EMAIL } from '@/lib/intake';
import { sendBookEmails } from '@/lib/email';
import { readJson } from '@/lib/assessment';
import { allow } from '@/lib/ratelimit';
import { clientIp } from '@/lib/auth-cookie';
import { cleanSrc } from '@/lib/lite';
import { bookPdf, bookTitle } from '@/lib/packages';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const fail = (error, status) => NextResponse.json({ error }, { status });
const text = (v, n) => String(v || '').trim().replace(/\s+/g, ' ').slice(0, n);

// Public: name + email for the free book. Saved as a lead (source "book"); the reader gets their download link by email too.
export async function POST(req) {
  if (!dbConfigured()) return fail('The free book is not available right now.', 503);
  if (!(await allow('book:' + clientIp(req), 10, 3600))) return fail('Too many requests from this connection. Please try again in an hour.', 429);
  let body;
  try { body = await readJson(req); } catch (e) { return fail(e.message, e.status || 400); }
  if (body.ecm_hp) return fail('Something went wrong. Please try again.', 400); // honeypot

  const contact = {
    name: text(body.name, 120), email: String(body.email || '').trim().slice(0, 200),
    business: text(body.business, 120), website: text(body.website, 300), src: cleanSrc(body.src), consent: true,
  };
  if (!contact.name) return fail('Please add your name.', 400);
  if (!EMAIL.test(contact.email)) return fail('Please add a valid email address.', 400);
  if (body.consent !== true) return fail('Please tick the box so we can email you the book.', 400);

  try {
    // A light record so "Open in simulator" works later: the team fills in the real details on the call.
    const inputs = normalizeInput({ name: contact.business || contact.name, url: contact.website });
    const a = await createAssessment(
      { inputs, result: localAnalyze(inputs), opts: normalizeOpts({}), status: 'Draft', package: null, score: null },
      null, { source: 'book', contact });
    const origin = new URL(req.url).origin;
    const pdf = bookPdf();
    const bookUrl = pdf ? `${origin}/book/get/${a.token}` : '';
    const sent = await sendBookEmails({ contact, title: bookTitle(), bookUrl, liteUrl: `${origin}/lite?src=book`, src: contact.src, adminUrl: `${origin}/leads/${a.id}` });
    await addActivity(a.id, 'email', { text: sent.visitor ? 'sent' : 'not sent' }).catch(() => {});
    return NextResponse.json({ download: bookUrl, emailed: sent.visitor });
  } catch (e) {
    console.error(`Book request failed: ${e.code || e.name}`);
    return fail('Something went wrong. Please try again.', 500);
  }
}
