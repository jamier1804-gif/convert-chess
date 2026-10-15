import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { USERNAME_RE } from '$lib/import';
import type { Platform } from '$lib/import/types';
import { checkRateLimit } from '$lib/server/rateLimit';
import { createPublicScan } from '$lib/server/publicScan';

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const body = await request.json().catch(() => null);
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const platform: Platform | null = body?.platform === 'lichess' || body?.platform === 'chesscom' ? body.platform : null;
  if (!platform || !USERNAME_RE.test(username)) return json({ error: 'invalid_username' }, { status: 400 });
  if (!checkRateLimit(`public-scan:${getClientAddress()}`, 4, 60 * 60 * 1000)) {
    return json({ error: 'rate_limited' }, { status: 429 });
  }
  try {
    const report = await createPublicScan(platform, username);
    return json({ id: report.id, url: `/report/${report.id}` });
  } catch (cause: any) {
    const message = String(cause?.message ?? '');
    if (/not found/i.test(message)) return json({ error: 'user_not_found' }, { status: 404 });
    console.error('public scan failed', cause);
    return json({ error: 'scan_failed' }, { status: 502 });
  }
};
