import type { LayoutServerLoad } from './$types';
import { siteFlags } from '$lib/server/flags';

export const load: LayoutServerLoad = () => ({ flags: siteFlags() });
