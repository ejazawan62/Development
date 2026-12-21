import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth-server';
import { readJson } from '@/lib/assessment';
import { addLeadNote, dbConfigured, getLead, setLeadNextStep, setLeadStage } from '@/lib/db';
import { isAdmin } from '@/lib/access';
import { LEADS } from '@/lib/packages';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const fail = (error, status) => NextResponse.json({ error }, { status });

// Admins only (ADMIN_EMAIL / EXTRA_ADMIN_EMAILS). Anyone else gets "not found", as if the lead did not exist.
// Body: any of { stage, nextStep, note }.
export async function PATCH(req, { params }) {
  const user = await getUser();
  if (!user) return fail('Please log in.', 401);
  if (!isAdmin(user)) return fail('Not found.', 404);
  if (!dbConfigured()) return fail('No database is set up (DATABASE_URL).', 503);
  const id = (await params).id;
  let body;
  try { body = await readJson(req); } catch (e) { return fail(e.message, e.status || 400); }
  try {
    if (!(await getLead(id))) return fail('Not found.', 404);
    if (body.stage !== undefined) {
      const s = LEADS.stages.find((x) => x.id === body.stage);
      if (!s) return fail('Unknown stage.', 400);
      await setLeadStage(id, s.id, s.step, user, s.label);
    }
    if (body.nextStep !== undefined) {
      await setLeadNextStep(id, String(body.nextStep).replace(/\s+/g, ' ').trim().slice(0, LEADS.nextStepMax));
    }
    if (body.note !== undefined) {
      const note = String(body.note).trim().slice(0, LEADS.noteMax);
      if (!note) return fail('The note is empty.', 400);
      await addLeadNote(id, note, user);
    }
    const a = await getLead(id);
    return NextResponse.json({ stage: a.stage, nextStep: a.nextStep, activity: a.activity });
  } catch (e) {
    console.error(`Lead update failed: ${e.code || e.name}`);
    return fail('Could not save. Please try again.', 500);
  }
}
