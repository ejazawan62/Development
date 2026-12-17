import { existsSync } from 'node:fs';
import { join } from 'node:path';
import Simulator from '@/components/Simulator';
import { BRAND } from '@/lib/packages';

export default function Page() {
  // Use the FreshEyes logo only when the file has been added to public/.
  const hasPartnerLogo = existsSync(join(process.cwd(), 'public', BRAND.partnerLogo));
  return <Simulator partnerLogo={hasPartnerLogo ? BRAND.partnerLogo : null} />;
}
