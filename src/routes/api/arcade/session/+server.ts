import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { createArcadeSession, VALID_ARCADE_MODES } from '$lib/server/arcadeToken';
import { requireUser } from '$lib/server/auth';
import { arcadeRunLimit, enforceQuota, getEffectiveTier, periodKeyFor, periodResetAt } from '$lib/server/quotas';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

/** Read-only run allowance for the game intro. Never spends a run or opens a paywall. */
export const GET: RequestHandler = async ({ request, url }) => {
  const user = await requireUser(request);
  const mode = url.searchParams.get('mode');
  if (!mode || !VALID_ARCADE_MODES.has(mode)) {
    return json({ error: 'Invalid mode' }, { status: 400 });
  }
  const tier = await getEffectiveTier(user.id);
  const cfg = arcadeRunLimit(tier, mode);
  if (!cfg || cfg.kind === 'unlimited') {
    return json({ tier, limit: null, used: 0, remaining: null }, { headers: { 'Cache-Control': 'no-store' } });
  }
  const { data, error } = await supabase.rpc('read_quota', {
    p_user_id: user.id,
    p_period: periodKeyFor(cfg.kind),
    p_endpoint: `arcade_run:${mode}`,
  });
  if (error) {
    console.error('[arcade-session] quota read failed:', error.message);
    return json({ error: 'quota_unavailable' }, { status: 503 });
  }
  const used = typeof data === 'number' ? Math.max(0, data) : 0;
  return json({
    tier,
    limit: cfg.limit,
    used,
    remaining: Math.max(0, cfg.limit - used),
    reset_at: periodResetAt(cfg.kind),
  }, { headers: { 'Cache-Control': 'no-store' } });
};

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  const mode = body?.mode;

  if (typeof mode !== 'string' || !VALID_ARCADE_MODES.has(mode)) {
    return json({ error: 'Invalid mode' }, { status: 400 });
  }

  // A preflight checks the server-authoritative cap without consuming it.
  // Safe or Blunder uses this while the player sees the first board, then
  // requests a real token only when the first answer is made. The actual
  // token issuance always enforces the quota atomically (including across tabs).
  const deferred = body?.preflight === true;
  await enforceQuota({ userId: user.id, endpoint: 'arcade_run', subKey: mode, countOnly: deferred });
  if (deferred) return json({ allowed: true, deferred: true });

  return json({ token: await createArcadeSession(mode, user.id) });
};
