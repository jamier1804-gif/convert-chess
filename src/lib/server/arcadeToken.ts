import { createHmac, timingSafeEqual } from 'node:crypto';
import { SCORE_SESSION_SECRET } from '$env/static/private';

// Arcade modes eligible for a leaderboard. Add a mode here (and wire its
// client) to open its leaderboard — the table + endpoints are generic.
export const VALID_ARCADE_MODES = new Set(['safe-or-blunder', 'countdown', 'mate-rush', 'convert-it', 'hold-the-draw']);

// Generous ceiling per mode — high enough never to reject a legit run, low
// enough to reject absurd fabricated values. Tune per mode as needed.
export const MODE_MAX_SCORE: Record<string, number> = {
  'safe-or-blunder': 10000,
  'countdown': 2000, // puzzles solved in one run
  'mate-rush': 700, // 5 rounds x 100 base points + margin
  'convert-it': 750, // 5 rounds x 150 max points, no margin — a perfect run hits this exactly
  'hold-the-draw': 550, // 5 rounds x 100 base points + margin for the floor/discount arithmetic
};

// A run has no fixed clock, so allow up to 60 min between session start and
// submission before the token is considered stale.
const MAX_SESSION_AGE_MS = 60 * 60 * 1000;

function sign(payload: string): string {
  return createHmac('sha256', SCORE_SESSION_SECRET).update(payload).digest('base64url');
}

export function makeArcadeToken(mode: string, userId: string): string {
  const payload = Buffer.from(JSON.stringify({ mode, userId, iat: Date.now() })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifyArcadeToken(token: string, expectedMode: string, expectedUserId: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;

  const expected = sign(payload);
  try {
    if (!timingSafeEqual(Buffer.from(sig, 'base64url'), Buffer.from(expected, 'base64url'))) return false;
  } catch {
    return false;
  }

  let data: { mode: string; userId: string; iat: number };
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString());
  } catch {
    return false;
  }

  if (data.mode !== expectedMode || data.userId !== expectedUserId) return false;
  if (Date.now() - data.iat > MAX_SESSION_AGE_MS) return false;

  return true;
}
