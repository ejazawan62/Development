import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth-server';
import { isAdmin } from '@/lib/access';
import { dbConfigured, listAssessments } from '@/lib/db';
import { INDUSTRIES, level } from '@/lib/engine';
import { csvResponse, isoDay } from '@/lib/csv';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KIND = { internal: 'Simulator', lite: 'Lite Assessment', convene: 'Convene', book: 'Book download' };

// Admins only: every saved assessment (newest 500) as a CSV. Others get "not found".
export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'please log in' }, { status: 401 });
  if (!isAdmin(user) || !dbConfigured()) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const list = await listAssessments({});
  const header = ['Created', 'Updated', 'Business', 'Website', 'Industry', 'Staff', 'Score', 'Level', 'Status', 'Package', 'Came from', 'Contact name', 'Contact email', 'Contact phone', 'Saved by'];
  const rows = list.map((a) => {
    const c = a.contact || {};
    return [
      isoDay(a.createdAt), isoDay(a.updatedAt), a.name, a.url, INDUSTRIES[a.industry] || '', a.inputs?.emp ?? '',
      a.score ?? '', a.score != null ? level(a.score) : '', a.status, a.package || '', KIND[a.source] || a.source,
      c.name, c.email, c.phone, a.createdBy || '',
    ];
  });
  return csvResponse('eclawmerce-assessments', header, rows);
}
