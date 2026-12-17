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
  `);
}

const row = (r) =>
  r && {
    id: r.id, token: r.token, name: r.name, url: r.url, industry: r.industry, status: r.status, package: r.package,
    score: r.score, source: r.source || 'internal', contact: r.contact || null, inputs: r.inputs, result: r.result, opts: r.opts, createdBy: r.created_by,
    createdAt: r.created_at?.toISOString?.() ?? r.created_at, updatedAt: r.updated_at?.toISOString?.() ?? r.updated_at,
  };

// a = { inputs, result, opts, status, package, score } (already cleaned); extra = { source, contact }
export async function createAssessment(a, user, { source = 'internal', contact = null } = {}) {
  const id = randomUUID();
  const token = randomBytes(24).toString('base64url'); // 192 bits: unguessable client link
  const { rows } = await q(
    `INSERT INTO assessments (id, token, name, url, industry, status, package, score, inputs, result, opts, created_by, source, contact)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
    [id, token, a.inputs.name, a.inputs.url, a.inputs.ind, a.status, a.package, a.score, a.inputs, a.result, a.opts, user, source, contact]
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

export async function getByToken(token) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(String(token))) return null;
  const { rows } = await q('SELECT * FROM assessments WHERE token=$1', [token]);
  return row(rows[0]) || null;
}

// owner: when given, only that user's assessments (members); admins pass null to see everything.
export async function listAssessments({ search = '', status = '', owner = null } = {}) {
  const where = [], params = [];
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
