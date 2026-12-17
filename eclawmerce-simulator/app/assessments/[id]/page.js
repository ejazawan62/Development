import { notFound } from 'next/navigation';
import Simulator from '@/components/Simulator';
import { getUser } from '@/lib/auth-server';
import { dbConfigured, getAssessment } from '@/lib/db';
import { partnerLogo } from '@/lib/partner';
import { canAccess, isAdmin } from '@/lib/access';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Assessment · eclawmerce Simulator', robots: { index: false } };

export default async function AssessmentPage({ params }) {
  if (!dbConfigured()) notFound();
  const user = await getUser();
  const a = await getAssessment((await params).id);
  if (!canAccess(user, a)) notFound();
  return <Simulator key={a.id} initial={a} partnerLogo={partnerLogo()} dbOn user={user} admin={isAdmin(user)} />;
}
