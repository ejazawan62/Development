import Simulator from '@/components/Simulator';
import { getUser } from '@/lib/auth-server';
import { dbConfigured } from '@/lib/db';
import { partnerLogo } from '@/lib/partner';
import { isAdmin } from '@/lib/access';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = await getUser();
  return <Simulator partnerLogo={partnerLogo()} dbOn={dbConfigured()} user={user} admin={isAdmin(user)} />;
}
