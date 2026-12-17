// Rate limiting: in the database when DATABASE_URL is set (works across serverless instances),
// otherwise in memory (per server process; fine for local use).
import { dbConfigured, hitRate } from './db';

const mem = (globalThis.__ecmRate ||= new Map());

export async function allow(key, limit, windowSec) {
  if (dbConfigured()) {
    try { return await hitRate(key, limit, windowSec); } catch { /* fall through to memory */ }
  }
  const now = Date.now();
  const list = (mem.get(key) || []).filter((t) => t > now - windowSec * 1000);
  if (list.length >= limit) { mem.set(key, list); return false; }
  list.push(now);
  mem.set(key, list);
  return true;
}

export const ANALYZE_LIMIT = () => Math.max(1, Number(process.env.ANALYZE_LIMIT_PER_HOUR) || 20);
