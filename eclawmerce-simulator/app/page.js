import Simulator from '@/components/Simulator';
import { getUser } from '@/lib/auth-server';
import { dbConfigured } from '@/lib/db';
import { partnerLogo } from '@/lib/partner';

export const dynamic = 'force-dynamic';

export default async function Page() {
  return <Simulator partnerLogo={partnerLogo()} dbOn={dbConfigured()} user={await getUser()} />;
}
