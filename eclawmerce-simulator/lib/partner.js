// The FreshEyes logo is used only when public/fresheyes-logo.png exists. Server-only.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { BRAND } from './packages';

export const partnerLogo = () => (existsSync(join(process.cwd(), 'public', BRAND.partnerLogo)) ? BRAND.partnerLogo : null);
