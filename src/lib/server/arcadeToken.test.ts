import { describe, it, expect } from 'vitest';
import {
  sign,
  parseAndVerify,
  MAX_SESSION_AGE_MS,
  VALID_ARCADE_MODES,
  MODE_MAX_SCORE,
} from './arcadeToken';

// createArcadeSession/redeemArcadeToken hit Supabase directly (same
// module-scope-client situation as quotas.ts), so this covers the pure,
// security-critical logic instead: parseAndVerify is what actually decides
// whether a client-supplied token is trusted before a score gets written to
// the leaderboard. A bug here (accepting a tampered token, or not checking
// expiry) is a real cheating vector, not just a wrong reset time.

function makeToken(data: { mode: string; userId: string; jti: string; iat: number }): string {
  const payload = Buffer.from(JSON.stringify(data)).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

const MODE = 'mate-rush';
const USER = 'user-123';

describe('parseAndVerify', () => {
  it('accepts a freshly-signed, well-formed token', () => {
    const token = makeToken({ mode: MODE, userId: USER, jti: 'abc', iat: Date.now() });
    const result = parseAndVerify(token, MODE, USER);
    expect(result).toEqual({ mode: MODE, userId: USER, jti: 'abc', iat: expect.any(Number) });
  });

  it('rejects a token whose signature was tampered with', () => {
    const token = makeToken({ mode: MODE, userId: USER, jti: 'abc', iat: Date.now() });
    const [payload] = token.split('.');
    const tampered = `${payload}.not-the-real-signature`;
    expect(parseAndVerify(tampered, MODE, USER)).toBeNull();
  });

  it('rejects a payload edited after signing (e.g. someone raising their own score-eligibility mode)', () => {
    const token = makeToken({ mode: MODE, userId: USER, jti: 'abc', iat: Date.now() });
    const [, sig] = token.split('.');
    const forgedPayload = Buffer.from(
      JSON.stringify({ mode: 'convert-it', userId: USER, jti: 'abc', iat: Date.now() }),
    ).toString('base64url');
    expect(parseAndVerify(`${forgedPayload}.${sig}`, MODE, USER)).toBeNull();
  });

  it('rejects a token issued for a different mode or user than expected, even if validly signed', () => {
    const token = makeToken({ mode: MODE, userId: USER, jti: 'abc', iat: Date.now() });
    expect(parseAndVerify(token, 'convert-it', USER)).toBeNull();
    expect(parseAndVerify(token, MODE, 'someone-else')).toBeNull();
  });

  it('rejects an expired token', () => {
    const token = makeToken({ mode: MODE, userId: USER, jti: 'abc', iat: Date.now() - MAX_SESSION_AGE_MS - 1 });
    expect(parseAndVerify(token, MODE, USER)).toBeNull();
  });

  it('accepts a token right at the edge of the session window', () => {
    const token = makeToken({ mode: MODE, userId: USER, jti: 'abc', iat: Date.now() - MAX_SESSION_AGE_MS + 1000 });
    expect(parseAndVerify(token, MODE, USER)).not.toBeNull();
  });

  it('rejects malformed tokens without throwing', () => {
    expect(parseAndVerify('not-a-token', MODE, USER)).toBeNull();
    expect(parseAndVerify('too.many.parts.here', MODE, USER)).toBeNull();
    expect(parseAndVerify('', MODE, USER)).toBeNull();
  });

  it('rejects a token with a missing or empty jti', () => {
    const token = makeToken({ mode: MODE, userId: USER, jti: '', iat: Date.now() });
    expect(parseAndVerify(token, MODE, USER)).toBeNull();
  });
});

describe('VALID_ARCADE_MODES / MODE_MAX_SCORE', () => {
  it('every leaderboard-eligible mode has a configured max score, so a new mode can never bypass anti-cheat by omission', () => {
    const missing = [...VALID_ARCADE_MODES].filter((mode) => !(mode in MODE_MAX_SCORE));
    expect(missing).toEqual([]);
  });

  it('every configured max score corresponds to a mode actually eligible for the leaderboard', () => {
    const orphaned = Object.keys(MODE_MAX_SCORE).filter((mode) => !VALID_ARCADE_MODES.has(mode));
    expect(orphaned).toEqual([]);
  });
});
