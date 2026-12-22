import Simulator from '@/components/Simulator';
import StartPage from '@/components/StartPage';
import { getUser } from '@/lib/auth-server';
import { dbConfigured } from '@/lib/db';
import { partnerLogo } from '@/lib/partner';
import { isAdmin } from '@/lib/access';
import { cleanSrc } from '@/lib/lite';
import { bookTitle } from '@/lib/packages';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return (await getUser()) ? {} : {
    title: 'eclawmerce · Free AI readiness score, book and assessments',
    description: 'Score your business on AI readiness for free, get the eclawmerce book, or claim your Assessment Pro.',
  };
}

// One link for everything: visitors get the public start page, the team (logged in) gets the simulator.
export default async function Page({ searchParams }) {
  const user = await getUser();
  if (!user) return <StartPage src={cleanSrc((await searchParams)?.src)} title={bookTitle()} />;
  return <Simulator partnerLogo={partnerLogo()} dbOn={dbConfigured()} user={user} admin={isAdmin(user)} />;
}
