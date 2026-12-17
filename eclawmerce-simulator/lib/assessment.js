// Turn an untrusted request body into a clean assessment record.
import { normalizeInput, localAnalyze, sanitizeResult, normalizeOpts, overallScore, STATUSES } from './engine';
import { PACKAGES } from './packages';

export const MAX_BODY = 300_000; // bytes

export function cleanAssessment(body = {}) {
  const inputs = normalizeInput(body.inputs || {});
  const result = sanitizeResult(body.result, localAnalyze(inputs));
  return {
    inputs,
    result,
    opts: normalizeOpts(body.opts),
    status: STATUSES.includes(body.status) ? body.status : 'Draft',
    package: PACKAGES.some((p) => p.id === body.package) ? body.package : null,
    score: overallScore(result),
  };
}

export async function readJson(req) {
  const text = await req.text();
  if (text.length > MAX_BODY) throw Object.assign(new Error('Request too large.'), { status: 413 });
  try { return JSON.parse(text); } catch { throw Object.assign(new Error('Invalid request body.'), { status: 400 }); }
}
