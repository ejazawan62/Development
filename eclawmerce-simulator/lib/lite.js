// Lite Assessment: turn a website scan into the stored result and the public teaser. Server-only.
import { PLAYBOOK, level, liteInputs, litePassed, liteScore, liteTopFinding, localAnalyze, quad, hoursRange } from './engine';
import { LITE } from './packages';

export const cleanSrc = (s) => (/^[a-z0-9-]{1,30}$/i.test(String(s || '')) ? String(s).toLowerCase() : '');
export const srcLabel = (s) => LITE.sources[s] || s || 'Direct';

export function buildLite(scan, src) {
  const signals = Object.fromEntries(PLAYBOOK.map((c) => [c.id, !!scan.signals[c.id]]));
  const top = liteTopFinding(signals);
  const inputs = liteInputs(scan);
  const result = localAnalyze(inputs);
  const lite = {
    v: 1,
    url: scan.url, host: scan.host, name: scan.name, ind: scan.ind, industry: scan.industry, pages: scan.pages,
    score: liteScore(signals), passed: litePassed(signals), total: PLAYBOOK.length, signals,
    findingId: top?.id || null, finding: top?.finding || '',
    top: result.opps.slice(0, 3).map((o) => {
      const [lo, hi] = hoursRange(o.hours);
      return { name: o.name, area: o.area, type: quad(o), lo, hi, before: o.before, after: o.after };
    }),
    src, scannedAt: new Date().toISOString(),
  };
  return { lite, inputs, result };
}

// What the visitor sees before giving their email (nothing from the blurred part).
export const teaser = (id, lite) => ({
  id, name: lite.name, host: lite.host, industry: lite.industry, score: lite.score, level: level(lite.score),
  finding: lite.finding, passed: lite.passed, total: lite.total,
});
