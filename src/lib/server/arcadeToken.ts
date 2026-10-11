import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY, SCORE_SESSION_SECRET } from '$env/static/private';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Arcade modes eligible for a leaderboard. Add a mode here (and wire its
// client) to open its leaderboard — the table + endpoints are generic.
export const VALID_ARCADE_MODES = new Set(['safe-or-blunder', 'countdown', 'mate-rush', 'convert-it', 'hold-the-draw']);

// Last-resort ceiling per mode. Scores are computed server-side from the
// run log (see $lib/server/arcade/verifyRun.ts); this only guards against a
// scoring bug ever publishing something absurd.
export const MODE_MAX_SCORE: Record<string, number> = {
  'safe-or-blunder': 10000,
  'countdown': 2000, // puzzles solved in one run
  'mate-rush': 1000, // 10 rounds x 100 max points — a perfect run hits this exactly
  'convert-it': 750, // 5 rounds x 150 max points, no margin — a perfect run hits this exactly
  'hold-the-draw': 700, // 5 rounds x 130 max (difficulty-scaled base) + margin
};

// A run has no fixed clock, so allow up to 60 min between session start and
// submission before the token is considered stale.
export const MAX_SESSION_AGE_MS = 60 * 60 * 1000;

export function sign(payload: string): string {
  return createHmac('sha256', SCORE_SESSION_SECRET).update(payload).digest('base64url');
}

// Signed AND single-use: the signature alone used to be the whole check,
// which meant a valid token could be replayed against /api/arcade/score any
// number of times within its hour-long validity, each time with a
// different (client-supplied) score. `jti` gives each issued token a row in
// `arcade_sessions` (see supabase/arcade_sessions.sql) that redemption
// claims atomically, so a second submission with the same token is
// rejected regardless of how "valid" the signature still is.
//
// Best-effort self-cleanup of old rows on every issuance — no cron needed
// for a table that only ever holds a few hours of recent sessions.
async function pruneOldSessions(): Promise<void> {
  try {
    await supabase.from('arcade_sessions').delete().lt('created_at', new Date(Date.now() - 2 * MAX_SESSION_AGE_MS).toISOString());
  } catch (e: any) {
    console.warn('[arcadeToken] prune failed:', e?.message ?? e);
  }
}

export async function createArcadeSession(mode: string, userId: string): Promise<string> {
  const jti = randomBytes(16).toString('base64url');
  const { error: dbErr } = await supabase.from('arcade_sessions').insert({ jti, user_id: userId, mode });
  if (dbErr) throw new Error(`arcade_sessions insert failed: ${dbErr.message}`);
  void pruneOldSessions();

  const payload = Buffer.from(JSON.stringify({ mode, userId, jti, iat: Date.now() })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

/** Verifies the signature/expiry/identity match WITHOUT consuming the token. */
export function parseAndVerify(
  token: string,
  expectedMode: string,
  expectedUserId: string,
): { mode: string; userId: string; jti: string; iat: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;

  const expected = sign(payload);
  try {
    if (!timingSafeEqual(Buffer.from(sig, 'base64url'), Buffer.from(expected, 'base64url'))) return null;
  } catch {
    return null;
  }

  let data: { mode: string; userId: string; jti: string; iat: number };
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString());
  } catch {
    return null;
  }

  if (data.mode !== expectedMode || data.userId !== expectedUserId) return null;
  if (typeof data.jti !== 'string' || !data.jti) return null;
  if (Date.now() - data.iat > MAX_SESSION_AGE_MS) return null;

  return data;
}

/** Verifies the token, then atomically claims its `arcade_sessions` row — returns true at most once per issued token. */
export async function redeemArcadeToken(token: string, expectedMode: string, expectedUserId: string): Promise<boolean> {
  const data = parseAndVerify(token, expectedMode, expectedUserId);
  if (!data) return false;

  const { data: claimed, error: dbErr } = await supabase
    .from('arcade_sessions')
    .update({ consumed_at: new Date().toISOString() })
    .eq('jti', data.jti)
    .eq('user_id', data.userId)
    .eq('mode', data.mode)
    .is('consumed_at', null)
    .select('jti');
  if (dbErr) {
    console.error('[arcadeToken] redeem failed:', dbErr.message);
    return false;
  }
  return !!claimed && claimed.length === 1;
}
