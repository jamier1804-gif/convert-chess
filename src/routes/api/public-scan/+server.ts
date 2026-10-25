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

// Open to everyone: the report (how many verified wins slipped, and where)
// is the free hook; replaying those positions is what Premium sells.
// Free scans are rate limited per IP and capped site-wide, checked before
// any scan work, so a burst of free traffic can't starve Premium users or
// hammer Lichess / Chess.com. Reports are cached per username for 6 hours.
const FREE_SCANS_PER_IP_PER_HOUR = 3;
const FREE_SCANS_PER_HOUR_SITEWIDE = 60;
const PREMIUM_SCANS_PER_HOUR = 4;
const HOUR_MS = 60 * 60 * 1000;

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const user = await getUserFromRequest(request);
  const premium = user ? (await getEffectiveTier(user.id)) === 'premium' : false;

  const body = await request.json().catch(() => null);
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const platform: Platform | null = body?.platform === 'lichess' || body?.platform === 'chesscom' ? body.platform : null;
  if (!platform || !USERNAME_RE.test(username)) return json({ error: 'invalid_username' }, { status: 400 });

  if (premium) {
    if (!checkRateLimit(`public-scan:${user!.id}`, PREMIUM_SCANS_PER_HOUR, HOUR_MS)) return json({ error: 'rate_limited' }, { status: 429 });
  } else {
    let ip = 'unknown';
    try { ip = getClientAddress(); } catch { /* proxied without an address */ }
    if (!checkRateLimit(`public-scan-free:${ip}`, FREE_SCANS_PER_IP_PER_HOUR, HOUR_MS)) return json({ error: 'rate_limited' }, { status: 429 });
    if (!checkRateLimit('public-scan-free:all', FREE_SCANS_PER_HOUR_SITEWIDE, HOUR_MS)) return json({ error: 'upstream_busy' }, { status: 503 });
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
    const report = await Promise.race([createPublicScan(platform, username, controller.signal), abort]);
    console.info('[public-scan] complete', { platform, elapsed_ms: Date.now() - started, games: report.gamesScanned });
    return json({ id: report.id, url: `/report/${report.id}` });
  } catch (cause: unknown) {
    const message = cause instanceof Error ? cause.message : '';
    const elapsed = Date.now() - started;
    if (controller.signal.aborted || /chesscom_timeout|scan_timeout|AbortError/i.test(message)) {
      console.warn('[public-scan] timed out', { platform, elapsed_ms: elapsed, reason: message });
      return json({ error: 'scan_timeout' }, { status: 504, headers: { 'Cache-Control': 'no-store' } });
    }
    if (/not found/i.test(message)) return json({ error: 'user_not_found' }, { status: 404 });
    if (/rate limited/i.test(message)) {
      console.warn('[public-scan] upstream rate limit', { platform, elapsed_ms: elapsed });
      return json({ error: 'upstream_busy' }, { status: 503 });
    }
    console.error('[public-scan] failed', { platform, elapsed_ms: elapsed, message });
    return json({ error: 'scan_failed' }, { status: 502 });
  } finally {
    clearTimeout(timeout);
    request.signal.removeEventListener('abort', cancel);
  }
};
