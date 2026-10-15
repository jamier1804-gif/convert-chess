import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { publicScanById } from '$lib/server/publicScan';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
  const report = await publicScanById(params.id).catch(() => null);
  if (!report) throw error(404, 'Report not found');
  setHeaders({ 'cache-control': 'public, max-age=300, s-maxage=3600' });
  return { report };
};
