'use client';

import { computeRoi, overallScore, summaryText } from '@/lib/engine';
import { recommendPackage } from '@/lib/packages';
import { Report } from './Simulator';

// Read-only client view of a saved assessment's executive report.
export default function ClientReport({ a, partnerLogo }) {
  const { inputs: inp, result: res, opts } = a;
  const r = computeRoi(res, inp, opts);
  const rec = recommendPackage({ hours: r.hrs, opps: res.opps.length, employees: inp.emp });
  return (
    <Report
      res={res} inp={inp} r={r} n={overallScore(res)} summary={summaryText(res, inp, opts.adopt, r)} adopt={opts.adopt}
      rec={rec} chosen={a.package} partnerLogo={partnerLogo} when={a.updatedAt} readOnly
    />
  );
}
