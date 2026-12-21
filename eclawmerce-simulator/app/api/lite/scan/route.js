import { NextResponse } from 'next/server';
import { countLiteScansToday, dbConfigured, logFunnel, saveLiteScan } from '@/lib/db';
import { ScanError, scanSite } from '@/lib/lite-scan';
import { buildLite, cleanSrc, teaser } from '@/lib/lite';
import { readJson } from '@/lib/assessment';
import { allow } from '@/lib/ratelimit';
import { clientIp } from '@/lib/auth-cookie';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const SCAN_BUDGET_MS = 25000;
const dailyLimit = () => Math.max(1, Number(process.env.LITE_DAILY_LIMIT) || 500);
const fail = (error, status) => NextResponse.json({ error }, { status });

// Public: scan a website and return the teaser. The full result waits server-side for the visitor's email.
export async function POST(req) {
  if (!dbConfigured()) return fail('The Lite Assessment is not available right now.', 503);
  if (!(await allow('lite-scan:' + clientIp(req), 10, 3600))) return fail('Too many scans from this connection. Please try again in an hour.', 429);
  let body;
  try { body = await readJson(req); } catch (e) { return fail(e.message, e.status || 400); }
  try {
    if ((await countLiteScansToday()) >= dailyLimit()) return fail("We've had a lot of scans today. Please try again tomorrow.", 503);
  } catch { return fail('The Lite Assessment is not available right now.', 503); }

  let scan;
  try {
    scan = await Promise.race([
      scanSite(body.url),
      new Promise((_, rej) => setTimeout(() => rej(new ScanError('The website took too long to answer. Please try again.')), SCAN_BUDGET_MS)),
    ]);
  } catch (e) {
    if (e instanceof ScanError) return fail(e.message, e.code === 'input' ? 400 : 422);
    console.error(`Lite scan failed: ${e.code || e.name}`);
    return fail("We couldn't read that website. Check the address and try again.", 422);
  }

  const data = buildLite(scan, cleanSrc(body.src));
  try {
    const id = await saveLiteScan(data);
    await logFunnel('scan', data.lite.src).catch(() => {}); // for the Numbers page; never blocks the visitor
    return NextResponse.json(teaser(id, data.lite));
  } catch (e) {
    console.error(`Lite scan not saved: ${e.code || e.name}`);
    return fail('Something went wrong. Please try again.', 500);
  }
}
