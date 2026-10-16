import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { publicScanById } from '$lib/server/publicScan';
import { reportEnabled } from '$lib/server/flags';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
  if (!reportEnabled()) throw error(404, 'Not found');
  const report = await publicScanById(params.id).catch(() => null);
  if (!report) throw error(404, 'Report not found');
  setHeaders({ 'cache-control': 'public, max-age=300, s-maxage=3600' });
  return { report };
};
