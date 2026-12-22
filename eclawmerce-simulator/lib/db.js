// Hosted Postgres (Neon) via DATABASE_URL. Server-only.
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

export const dbConfigured = () => !!process.env.DATABASE_URL;

let pool, ready;

function getPool() {
  if (!pool) {
    // Reuse one pool across hot reloads in development.
    pool = globalThis.__ecmPool ||= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 10000 });
  }
  return pool;
}

async function q(text, params) {
  if (!ready) ready = ensureSchema().catch((e) => { ready = null; throw e; });
  await ready;
  return getPool().query(text, params);
}

async function ensureSchema() {
  await getPool().query(`
    CREATE TABLE IF NOT EXISTS assessments (
      id uuid PRIMARY KEY,
      token text UNIQUE NOT NULL,
      name text NOT NULL,
      url text NOT NULL DEFAULT '',
      industry text NOT NULL DEFAULT '',
      status text NOT NULL DEFAULT 'Draft',
      package text,
      score int,
      inputs jsonb NOT NULL,
      result jsonb NOT NULL,
      opts jsonb NOT NULL,
      created_by text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS assessments_created_idx ON assessments (created_at DESC);
    ALTER TABLE assessments ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'internal';
    ALTER TABLE assessments ADD COLUMN IF NOT EXISTS contact jsonb;
    CREATE TABLE IF NOT EXISTS rate_events (
      key text NOT NULL,
      at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS rate_events_key_idx ON rate_events (key, at);
    CREATE TABLE IF NOT EXISTS users (
      id uuid PRIMARY KEY,
      email text UNIQUE NOT NULL,
      name text NOT NULL DEFAULT '',
      password_hash text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS assessments_owner_idx ON assessments (created_by, created_at DESC);
    ALTER TABLE assessments ADD COLUMN IF NOT EXISTS lite jsonb;
    CREATE TABLE IF NOT EXISTS lite_scans (
      id text PRIMARY KEY,
      data jsonb NOT NULL,
      assessment_id uuid,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE assessments ADD COLUMN IF NOT EXISTS stage text NOT NULL DEFAULT 'new';
    ALTER TABLE assessments ADD COLUMN IF NOT EXISTS furthest int NOT NULL DEFAULT 0;
    ALTER TABLE assessments ADD COLUMN IF NOT EXISTS next_step text NOT NULL DEFAULT '';
    ALTER TABLE assessments ADD COLUMN IF NOT EXISTS activity jsonb NOT NULL DEFAULT '[]';
    ALTER TABLE assessments ADD COLUMN IF NOT EXISTS views int NOT NULL DEFAULT 0;
    ALTER TABLE assessments ADD COLUMN IF NOT EXISTS last_viewed_at timestamptz;
    CREATE INDEX IF NOT EXISTS assessments_source_idx ON assessments (source, created_at DESC);
    CREATE TABLE IF NOT EXISTS funnel_events (
      at timestamptz NOT NULL DEFAULT now(),
      kind text NOT NULL,
      src text NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS funnel_events_idx ON funnel_events (kind, at);
  `);
}

const row = (r) =>
  r && {
    id: r.id, token: r.token, name: r.name, url: r.url, industry: r.industry, status: r.status, package: r.package,
    score: r.score, source: r.source || 'internal', contact: r.contact || null, lite: r.lite || null, inputs: r.inputs, result: r.result, opts: r.opts, createdBy: r.created_by,
    createdAt: r.created_at?.toISOString?.() ?? r.created_at, updatedAt: r.updated_at?.toISOString?.() ?? r.updated_at,
    stage: r.stage || 'new', furthest: r.furthest || 0, nextStep: r.next_step || '', activity: Array.isArray(r.activity) ? r.activity : [],
    views: r.views || 0, lastViewedAt: r.last_viewed_at?.toISOString?.() ?? r.last_viewed_at ?? null,
  };

// a = { inputs, result, opts, status, package, score } (already cleaned); extra = { source, contact }
export async function createAssessment(a, user, { source = 'internal', contact = null, lite = null, activity = [] } = {}) {
  const id = randomUUID();
  const token = randomBytes(24).toString('base64url'); // 192 bits: unguessable client link
  const { rows } = await q(
    `INSERT INTO assessments (id, token, name, url, industry, status, package, score, inputs, result, opts, created_by, source, contact, lite, activity)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
    [id, token, a.inputs.name, a.inputs.url, a.inputs.ind, a.status, a.package, a.score, a.inputs, a.result, a.opts, user, source, contact, lite, JSON.stringify(activity)]
  );
  return row(rows[0]);
}

export async function updateAssessment(id, a) {
  const { rows } = await q(
    `UPDATE assessments SET name=$2, url=$3, industry=$4, status=$5, package=$6, score=$7, inputs=$8, result=$9, opts=$10, updated_at=now()
     WHERE id=$1 RETURNING *`,
    [id, a.inputs.name, a.inputs.url, a.inputs.ind, a.status, a.package, a.score, a.inputs, a.result, a.opts]
  );
  return row(rows[0]) || null;
}

const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s));

export async function getAssessment(id) {
  if (!isUuid(id)) return null;
  const { rows } = await q('SELECT * FROM assessments WHERE id=$1', [id]);
  return row(rows[0]) || null;
}

// Permanent: the row goes, and its client link stops working.
export async function deleteAssessment(id) {
  if (!isUuid(id)) return false;
  await q('UPDATE lite_scans SET assessment_id=NULL WHERE assessment_id=$1', [id]);
  const { rowCount } = await q('DELETE FROM assessments WHERE id=$1', [id]);
  return rowCount > 0;
}

export async function getByToken(token) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(String(token))) return null;
  const { rows } = await q('SELECT * FROM assessments WHERE token=$1', [token]);
  return row(rows[0]) || null;
}

// owner: when given, only that user's assessments (members); admins pass null to see everything.
export async function listAssessments({ search = '', status = '', owner = null, source = '' } = {}) {
  const where = [], params = [];
  if (source) { params.push(source); where.push(`source = $${params.length}`); }
  if (owner) { params.push(owner); where.push(`created_by = $${params.length}`); }
  if (search) { params.push('%' + search.replace(/[%_\\]/g, '\\$&') + '%'); where.push(`(name ILIKE $${params.length} OR url ILIKE $${params.length})`); }
  if (status) { params.push(status); where.push(`status = $${params.length}`); }
  const { rows } = await q(
    `SELECT id, token, name, url, industry, status, package, score, source, contact, created_by, created_at, updated_at, inputs, result, opts
     FROM assessments ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT 500`,
    params
  );
  return rows.map(row);
}

// Count events for key in the last windowSec seconds and record this one if under the limit.
export async function hitRate(key, limit, windowSec) {
  await q(`DELETE FROM rate_events WHERE at < now() - interval '1 day'`);
  const { rows } = await q(`SELECT count(*)::int AS n FROM rate_events WHERE key=$1 AND at > now() - make_interval(secs => $2)`, [key, windowSec]);
  if (rows[0].n >= limit) return false;
  await q('INSERT INTO rate_events (key) VALUES ($1)', [key]);
  return true;
}

// Convene intakes created since the start of the current calendar quarter.
export async function countIntakesThisQuarter() {
  const { rows } = await q(`SELECT count(*)::int AS n FROM assessments WHERE source='convene' AND created_at >= date_trunc('quarter', now())`);
  return rows[0].n;
}

// ---------- Accounts (self-service signup) ----------
// Emails are stored lower-case; the unique index stops duplicates even if two signups race.
export async function createUser({ email, name, passwordHash }) {
  try {
    const { rows } = await q(
      'INSERT INTO users (id, email, name, password_hash) VALUES ($1,$2,$3,$4) RETURNING id, email, name, created_at',
      [randomUUID(), email, name, passwordHash]
    );
    return rows[0];
  } catch (e) {
    if (e.code === '23505') return null; // email already registered
    throw e;
  }
}

export async function findUserByEmail(email) {
  const { rows } = await q('SELECT id, email, name, password_hash FROM users WHERE email=$1', [email]);
  return rows[0] || null;
}

// ---------- Lite Assessment scans ----------
// A scan is kept until the visitor gives their email (then it becomes an assessment), at most 7 days.
export async function saveLiteScan(data) {
  const id = randomBytes(18).toString('base64url');
  await q(`DELETE FROM lite_scans WHERE created_at < now() - interval '7 days'`);
  await q('INSERT INTO lite_scans (id, data) VALUES ($1, $2)', [id, data]);
  return id;
}

export async function getLiteScan(id) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(String(id))) return null;
  const { rows } = await q(`SELECT id, data, assessment_id FROM lite_scans WHERE id=$1 AND created_at > now() - interval '7 days'`, [id]);
  return rows[0] || null;
}

export async function markLiteScanClaimed(id, assessmentId) {
  await q('UPDATE lite_scans SET assessment_id=$2 WHERE id=$1', [id, assessmentId]);
}

// Lite scans started today (all visitors), for the daily safety cap.
export async function countLiteScansToday() {
  const { rows } = await q(`SELECT count(*)::int AS n FROM lite_scans WHERE created_at >= date_trunc('day', now())`);
  return rows[0].n;
}

// ---------- Leads (admin only: Lite, Convene and book downloads) ----------
const LEAD_WHERE = `source IN ('lite','convene','book')`;
// The lead's source for counting: Convene intakes are "convene"; Lite leads use their ?src= value.
const LEAD_SRC = `CASE WHEN source='convene' THEN 'convene' WHEN source='book' THEN 'book-download' ELSE COALESCE(NULLIF(contact->>'src',''), 'direct') END`;
const item = (kind, extra = {}) => JSON.stringify([{ at: new Date().toISOString(), kind, ...extra }]);

export async function addActivity(id, kind, extra) {
  if (!isUuid(id)) return;
  await q('UPDATE assessments SET activity = activity || $2::jsonb WHERE id=$1', [id, item(kind, extra)]);
}

export async function getLead(id) {
  const a = await getAssessment(id);
  return a && ['lite', 'convene', 'book'].includes(a.source) ? a : null;
}

export async function listLeads({ stage = '' } = {}) {
  const params = [];
  let where = LEAD_WHERE;
  if (stage) { params.push(stage); where += ` AND stage = $1`; }
  const { rows } = await q(
    `SELECT id, token, name, url, industry, status, package, score, source, contact, created_by, created_at, updated_at,
            stage, furthest, next_step, views, last_viewed_at, activity, inputs, result, opts
     FROM assessments WHERE ${where} ORDER BY created_at DESC LIMIT 500`, params);
  return rows.map(row);
}

export async function leadStageCounts() {
  const { rows } = await q(`SELECT stage, count(*)::int AS n FROM assessments WHERE ${LEAD_WHERE} GROUP BY stage`);
  return Object.fromEntries(rows.map((r) => [r.stage, r.n]));
}

// step: the stage's position in the pipeline (null for Lost, which is not progress).
export async function setLeadStage(id, stage, step, by, label) {
  const { rowCount } = await q(
    `UPDATE assessments SET stage=$2, furthest=GREATEST(furthest, COALESCE($3::int, furthest)), updated_at=now(),
            activity = activity || $4::jsonb
     WHERE id=$1 AND ${LEAD_WHERE} AND stage IS DISTINCT FROM $2`,
    [id, stage, step, item('stage', { by, text: label })]);
  return rowCount > 0;
}

export async function setLeadNextStep(id, text) {
  await q(`UPDATE assessments SET next_step=$2, updated_at=now() WHERE id=$1 AND ${LEAD_WHERE}`, [id, text]);
}

export async function addLeadNote(id, text, by) {
  await q(`UPDATE assessments SET activity = activity || $2::jsonb, updated_at=now() WHERE id=$1 AND ${LEAD_WHERE}`, [id, item('note', { by, text })]);
}

// A lead opened their report link. Repeat opens within gapMinutes count but are not logged again.
export async function recordReportView(token, gapMinutes) {
  await q(
    `UPDATE assessments SET views = views + 1, last_viewed_at = now(),
            activity = CASE WHEN last_viewed_at IS NULL OR last_viewed_at < now() - make_interval(mins => $2)
                            THEN activity || $3::jsonb ELSE activity END
     WHERE token=$1 AND ${LEAD_WHERE}`,
    [token, gapMinutes, item('view')]);
}

export async function logFunnel(kind, src) {
  await q('INSERT INTO funnel_events (kind, src) VALUES ($1, $2)', [kind, String(src || '').slice(0, 30)]);
}

// since: a Date or null (all time). Returns per-source rows and totals for the Numbers page.
export async function funnelNumbers(since, until = null) {
  const p = [since, until];
  const range = (col) => `($1::timestamptz IS NULL OR ${col} >= $1) AND ($2::timestamptz IS NULL OR ${col} < $2)`;
  const scans = await q(`SELECT COALESCE(NULLIF(src,''),'direct') AS src, count(*)::int AS n FROM funnel_events WHERE kind='scan' AND ${range('at')} GROUP BY 1`, p);
  const leads = await q(
    `SELECT ${LEAD_SRC} AS src, count(*)::int AS leads,
            count(*) FILTER (WHERE furthest >= 2)::int AS calls,
            count(*) FILTER (WHERE furthest >= 3)::int AS pro,
            count(*) FILTER (WHERE furthest >= 4)::int AS won
     FROM assessments WHERE ${LEAD_WHERE} AND ${range('created_at')} GROUP BY 1`, p);
  const by = {};
  const get = (s) => (by[s] ||= { src: s, scans: 0, leads: 0, calls: 0, pro: 0, won: 0 });
  for (const r of scans.rows) get(r.src).scans = r.n;
  for (const r of leads.rows) Object.assign(get(r.src), { leads: r.leads, calls: r.calls, pro: r.pro, won: r.won });
  const rows = Object.values(by).sort((a, b) => b.leads - a.leads || b.scans - a.scans);
  const total = rows.reduce((t, r) => { for (const k of ['scans', 'leads', 'calls', 'pro', 'won']) t[k] += r[k]; return t; }, { scans: 0, leads: 0, calls: 0, pro: 0, won: 0 });
  const first = await q(`SELECT min(at) AS at FROM funnel_events WHERE kind='scan'`);
  return { rows, total, scansSince: first.rows[0]?.at || null };
}
