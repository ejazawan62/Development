import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth-server';
import { cleanAssessment, readJson } from '@/lib/assessment';
import { dbConfigured, getAssessment, updateAssessment } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function guard() {
  if (!(await getUser())) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  if (!dbConfigured()) return NextResponse.json({ error: 'No database is set up (DATABASE_URL).' }, { status: 503 });
  return null;
}

export async function GET(_req, { params }) {
  const bad = await guard();
  if (bad) return bad;
  const a = await getAssessment((await params).id);
  return a ? NextResponse.json(a) : NextResponse.json({ error: 'Not found.' }, { status: 404 });
}

export async function PUT(req, { params }) {
  const bad = await guard();
  if (bad) return bad;
  try {
    const a = await updateAssessment((await params).id, cleanAssessment(await readJson(req)));
    return a ? NextResponse.json({ id: a.id, token: a.token, status: a.status, updatedAt: a.updatedAt }) : NextResponse.json({ error: 'Not found.' }, { status: 404 });
  } catch (err) {
    return NextResponse.json({ error: err.status ? err.message : 'Could not save the assessment.' }, { status: err.status || 500 });
  }
}
