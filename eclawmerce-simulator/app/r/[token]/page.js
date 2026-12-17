import { notFound } from 'next/navigation';
import ClientReport from '@/components/ClientReport';
import { dbConfigured, getByToken } from '@/lib/db';
import { partnerLogo } from '@/lib/partner';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'AI Readiness & Automation Report · eclawmerce',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function ClientReportPage({ params }) {
  if (!dbConfigured()) notFound();
  const a = await getByToken((await params).token);
  if (!a) notFound();
  // Send only what the report needs, not internal fields such as who created it.
  const data = { inputs: a.inputs, result: a.result, opts: a.opts, package: a.package, updatedAt: a.updatedAt };
  return (
    <main className="client">
      <ClientReport a={data} partnerLogo={partnerLogo()} />
    </main>
  );
}
