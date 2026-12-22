import { NextResponse } from 'next/server';
import { dbConfigured, getByToken, recordReportView } from '@/lib/db';
import { getUser } from '@/lib/auth-server';
import { isAdmin } from '@/lib/access';
import { LEADS, bookPdf } from '@/lib/packages';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// A reader's personal download link: notes that they opened the book (for the Leads page), then sends them to the PDF.
export async function GET(req, { params }) {
  const pdf = bookPdf();
  const a = dbConfigured() ? await getByToken((await params).token).catch(() => null) : null;
  if (!a || a.source !== 'book' || !pdf) return NextResponse.redirect(new URL('/book', req.url));
  if (!isAdmin(await getUser())) await recordReportView(a.token, LEADS.viewGapMinutes).catch(() => {});
  return NextResponse.redirect(new URL(pdf, req.url));
}
