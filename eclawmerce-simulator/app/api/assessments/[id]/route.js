import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth-server';
import { cleanAssessment, readJson } from '@/lib/assessment';
import { dbConfigured, deleteAssessment, getAssessment, updateAssessment } from '@/lib/db';
import { canAccess } from '@/lib/access';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const notFound = () => NextResponse.json({ error: 'Not found.' }, { status: 404 });

// Logged in, database on, and the assessment is theirs (or they are the admin). Someone else's id reads as not found.
async function guard(id) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  if (!dbConfigured()) return NextResponse.json({ error: 'No database is set up (DATABASE_URL).' }, { status: 503 });
  const a = await getAssessment(id);
  return canAccess(user, a) ? { a } : { bad: notFound() };
}

export async function GET(_req, { params }) {
  const g = await guard((await params).id);
  if (g instanceof Response) return g;
  return g.bad || NextResponse.json(g.a);
}

export async function PUT(req, { params }) {
  const g = await guard((await params).id);
  if (g instanceof Response) return g;
  if (g.bad) return g.bad;
  try {
    const a = await updateAssessment((await params).id, cleanAssessment(await readJson(req)));
    return a ? NextResponse.json({ id: a.id, token: a.token, status: a.status, updatedAt: a.updatedAt }) : NextResponse.json({ error: 'Not found.' }, { status: 404 });
  } catch (err) {
    return NextResponse.json({ error: err.status ? err.message : 'Could not save the assessment.' }, { status: err.status || 500 });
  }
}

// Delete an assessment the user owns (the admin can delete any, including Convene and Lite leads).
export async function DELETE(_req, { params }) {
  const g = await guard((await params).id);
  if (g instanceof Response) return g;
  if (g.bad) return g.bad;
  try {
    await deleteAssessment(g.a.id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Could not delete the assessment.' }, { status: 500 });
  }
}
