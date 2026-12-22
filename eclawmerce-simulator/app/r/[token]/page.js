import { notFound } from 'next/navigation';
import ClientReport from '@/components/ClientReport';
import LiteReport from '@/components/LiteReport';
import { assessmentCap } from '@/lib/packages';
import { dbConfigured, getByToken, recordReportView } from '@/lib/db';
import { getUser } from '@/lib/auth-server';
import { isAdmin } from '@/lib/access';
import { LEADS } from '@/lib/packages';
import { partnerLogo } from '@/lib/partner';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'AI Readiness & Automation Report · eclawmerce',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function ClientReportPage({ params, searchParams }) {
  if (!dbConfigured()) notFound();
  const a = await getByToken((await params).token);
  if (!a || a.source === 'book') notFound(); // book leads have a download link (/book/get), not a report
  // Leads (Lite / Convene): note that they opened their report, for the team's Leads page. Admins' own views don't count.
  if (a.source !== 'internal' && !isAdmin(await getUser())) await recordReportView(a.token, LEADS.viewGapMinutes).catch(() => {});
  if (a.lite) {
    // Lite Assessment from a website scan. ?sent=1 / ?new=1 come from the funnel right after the email step.
    const sp = await searchParams;
    const notice = sp?.sent ? "Your report is ready. We've also emailed you a link to this page."
      : sp?.new ? 'Your report is ready. Bookmark this page to come back to it.' : '';
    return <main className="client"><LiteReport lite={a.lite} cap={assessmentCap()} notice={notice} /></main>;
  }
  // Send only what the report needs, not internal fields such as who created it.
  const data = { inputs: a.inputs, result: a.result, opts: a.opts, package: a.package, updatedAt: a.updatedAt };
  return (
    <main className="client">
      <ClientReport a={data} partnerLogo={partnerLogo()} />
    </main>
  );
}
