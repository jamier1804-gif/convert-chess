import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { USERNAME_RE } from '$lib/import';
import type { Platform } from '$lib/import/types';
import { checkRateLimit } from '$lib/server/rateLimit';
import { createPublicScan } from '$lib/server/publicScan';
import { getUserFromRequest } from '$lib/server/auth';
import { getEffectiveTier } from '$lib/server/quotas';

// Leave a margin for the browser's 43-second deadline and hosting proxies.
// A scan MUST return a response or a retry message, not spin for minutes.
const PUBLIC_SCAN_TIMEOUT_MS = 35_000;

// Premium-only. Checked before any body parsing beyond auth, and before the
// rate-limit counter is touched, so a signed-out or Free caller never costs
// a Premium user's allowance or triggers scan work.
export const POST: RequestHandler = async ({ request }) => {
  const user = await getUserFromRequest(request);
  if (!user) return json({ error: 'sign_in_required' }, { status: 401 });
  if ((await getEffectiveTier(user.id)) !== 'premium') return json({ error: 'premium_required' }, { status: 403 });

  const body = await request.json().catch(() => null);
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const platform: Platform | null = body?.platform === 'lichess' || body?.platform === 'chesscom' ? body.platform : null;
  if (!platform || !USERNAME_RE.test(username)) return json({ error: 'invalid_username' }, { status: 400 });
  if (!checkRateLimit(`public-scan:${user.id}`, 4, 60 * 60 * 1000)) {
    return json({ error: 'rate_limited' }, { status: 429 });
  }

  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PUBLIC_SCAN_TIMEOUT_MS);
  const cancel = () => controller.abort();
  request.signal.addEventListener('abort', cancel, { once: true });

  try {
    const abort = new Promise<never>((_, reject) => {
      if (controller.signal.aborted) reject(new Error('scan_timeout'));
      else controller.signal.addEventListener('abort', () => reject(new Error('scan_timeout')), { once: true });
    });
    const report = await Promise.race([
      createPublicScan(platform, username, controller.signal, { deadline: started + PUBLIC_SCAN_TIMEOUT_MS }),
      abort,
    ]);
    console.info('[public-scan] complete', { platform, elapsed_ms: Date.now() - started, games: report.gamesScanned });
    return json({ id: report.id, url: `/report/${report.id}` });
  } catch (cause: unknown) {
    const message = cause instanceof Error ? cause.message : '';
    const elapsed = Date.now() - started;
    if (controller.signal.aborted || /chesscom_timeout|scan_timeout|AbortError/i.test(message)) {
      console.warn('[public-scan] timed out', { platform, elapsed_ms: elapsed, reason: message });
      return json({ error: 'scan_timeout' }, { status: 504, headers: { 'Cache-Control': 'no-store' } });
    }
    if (message === 'no_games') {
      return json({ error: 'no_games' }, { status: 422, headers: { 'Cache-Control': 'no-store' } });
    }
    if (message === 'scan_save_failed') {
      return json({ error: 'scan_save_failed' }, { status: 503 });
    }
    if (/not found/i.test(message)) return json({ error: 'user_not_found' }, { status: 404 });
    if (/rate limited/i.test(message)) {
      console.warn('[public-scan] upstream rate limit', { platform, elapsed_ms: elapsed });
      return json({ error: 'upstream_busy' }, { status: 503 });
    }
    if (/upstream_busy/.test(message) || /fetch failed|ECONNRESET|ETIMEDOUT|ENOTFOUND|socket/i.test(message)) {
      console.warn('[public-scan] upstream unavailable', { platform, elapsed_ms: elapsed, message });
      return json({ error: 'upstream_busy' }, { status: 503 });
    }
    console.error('[public-scan] failed', { platform, elapsed_ms: elapsed, message });
    return json({ error: 'scan_failed' }, { status: 502 });
  } finally {
    clearTimeout(timeout);
    request.signal.removeEventListener('abort', cancel);
  }
};
