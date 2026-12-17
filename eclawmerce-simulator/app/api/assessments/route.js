import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth-server';
import { cleanAssessment, readJson } from '@/lib/assessment';
import { createAssessment, dbConfigured, listAssessments } from '@/lib/db';
import { isAdmin } from '@/lib/access';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const noDb = () => NextResponse.json({ error: 'No database is set up (DATABASE_URL).' }, { status: 503 });

export async function GET(req) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  if (!dbConfigured()) return noDb();
  const sp = new URL(req.url).searchParams;
  const list = await listAssessments({ search: sp.get('q') || '', status: sp.get('status') || '', owner: isAdmin(user) ? null : user });
  return NextResponse.json(list.map(({ inputs, result, opts, ...rest }) => rest));
}

export async function POST(req) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Please log in.' }, { status: 401 });
  if (!dbConfigured()) return noDb();
  try {
    const a = await createAssessment(cleanAssessment(await readJson(req)), user);
    return NextResponse.json({ id: a.id, token: a.token, status: a.status }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.status ? err.message : 'Could not save the assessment.' }, { status: err.status || 500 });
  }
}
