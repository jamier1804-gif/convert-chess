import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// Tactics lives in the app shell now; this was its first, standalone page.
export const load: PageLoad = () => redirect(308, '/learn/tactics');
