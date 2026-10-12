import type { RequestHandler } from './$types';

// Course JSON used to be a public static asset. Keep the old URL closed
// explicitly so a clean deployment returns 410 rather than falling through
// to a page route or accidentally reintroducing the asset later.
export const GET: RequestHandler = () => new Response(null, {
  status: 410,
  headers: { 'cache-control': 'no-store, max-age=0' },
});
