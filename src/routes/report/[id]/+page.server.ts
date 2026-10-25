import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { publicScanById } from '$lib/server/publicScan';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
  let report;
  try {
    report = await publicScanById(params.id);
  } catch {
    // A DB read failure is not proof the report doesn't exist — don't tell
    // search engines or the player 404 for what might be a transient outage.
    throw error(503, 'Report temporarily unavailable');
  }
  if (!report) throw error(404, 'Report not found');
  setHeaders({ 'cache-control': 'public, max-age=300, s-maxage=3600' });
  return { report };
};
