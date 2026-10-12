import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => new Response(null, {
  status: 410,
  headers: { 'cache-control': 'no-store, max-age=0' },
});
