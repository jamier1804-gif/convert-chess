import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { sanitizeLanding } from '$lib/attribution';
import { isDeclaredCrawler } from '$lib/server/analyticsIngest';
import { checkRateLimit } from '$lib/server/rateLimit';
import type { RequestHandler } from './$types';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const noContent = () => new Response(null, { status: 204 });

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  if (isDeclaredCrawler(request.headers.get('user-agent'))) return noContent();
  let ip = 'unknown';
  try { ip = getClientAddress(); } catch { /* proxy did not provide one */ }
  if (!checkRateLimit(`aggregate-event:${ip}`, 180, 60_000)) return noContent();

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return noContent(); }
  const event = typeof body.event === 'string' && /^[a-z][a-z0-9_]{1,63}$/.test(body.event) ? body.event : null;
  const path = typeof body.path === 'string' && /^\/(?!\/)[^?#]{0,159}$/.test(body.path) ? body.path : '/';
  if (!event) return noContent();
  const a = sanitizeLanding(body.attribution);

  const { error } = await supabase.rpc('increment_product_event', {
    p_event: event, p_path: path,
    p_aff: a.aff ?? '(none)', p_utm_source: a.utm_source ?? '(none)',
    p_utm_medium: a.utm_medium ?? '(none)', p_utm_campaign: a.utm_campaign ?? '(none)',
    p_kw: a.kw ?? '(none)', p_mt: a.mt ?? '(none)',
  });
  if (error && error.code !== 'PGRST202' && error.code !== '42P01') console.error('[aggregate-event]', error.message);
  return noContent();
};
