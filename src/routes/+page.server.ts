import type { PageServerLoad } from './$types';
import { lessonCatalog } from '$lib/server/lessonCatalog';

export const load: PageServerLoad = ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  return { catalog: lessonCatalog() };
};
