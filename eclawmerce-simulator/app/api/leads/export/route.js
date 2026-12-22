import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth-server';
import { isAdmin } from '@/lib/access';
import { dbConfigured, listLeads } from '@/lib/db';
import { LEADS, stageOf } from '@/lib/packages';
import { INDUSTRIES, level } from '@/lib/engine';
import { lastActivity, leadSrcLabel } from '@/lib/leads';
import { csvResponse, isoDay } from '@/lib/csv';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const KIND = { lite: 'Lite Assessment', convene: 'Convene', book: 'Book download' };

// Admins only: the Leads list as a CSV (same stage filter as the page). Others get "not found".
export async function GET(req) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'please log in' }, { status: 401 });
  if (!isAdmin(user) || !dbConfigured()) return NextResponse.json({ error: 'not found' }, { status: 404 });
  const s = new URL(req.url).searchParams.get('stage');
  const stage = LEADS.stages.some((x) => x.id === s) ? s : '';
  const list = await listLeads({ stage });
  const header = ['Created', 'Name', 'Email', 'Phone', 'Business', 'Website', 'Industry', 'Type', 'Source', 'Score', 'Level', 'Stage', 'Next step', 'Opened report/book', 'Last activity', 'Last activity at', 'Notes'];
  const rows = list.map((a) => {
    const c = a.contact || {};
    const last = lastActivity(a);
    const book = a.source === 'book';
    return [
      isoDay(a.createdAt), c.name, c.email, c.phone, book ? c.business : a.name, book ? c.website : a.url,
      book ? '' : INDUSTRIES[a.industry] || a.lite?.industry || '', KIND[a.source] || a.source, leadSrcLabel(a),
      a.score ?? '', a.score != null ? level(a.score) : '', stageOf(a.stage).label, a.nextStep, a.views,
      last?.text, isoDay(last?.at),
      a.activity.filter((x) => x.kind === 'note').map((x) => `${isoDay(x.at)} ${String(x.by || '').split('@')[0]}: ${x.text}`).join(' | '),
    ];
  });
  return csvResponse(stage ? `eclawmerce-leads-${stage}` : 'eclawmerce-leads', header, rows);
}
