import { describe, it, expect } from 'vitest';
import { scopeSweepCandidatesForTier, sliceSweepCandidates, type AccountAnalysis } from './index';
import type { EndgameSweepCandidate } from './types';

// scopeSweepCandidatesForTier is the real free/Premium enforcement boundary
// on /api/analyze — it used to be a client-side-only filter, meaning the
// actual data behind "every category explained" was already sitting in a
// free response and sweepable by a modified client. These tests protect the
// server-side scoping directly.

const candidate = (category: EndgameSweepCandidate['category']): EndgameSweepCandidate => ({
  game: { url: 'https://lichess.org/abc', platform: 'lichess', speed: 'rapid', playedAt: null },
  playerColor: 'white',
  playerResult: 'loss',
  category,
  entryPly: 40,
  line: [],
});

const baseAnalysis = (weakest: AccountAnalysis['diagnosis']['weakest']): AccountAnalysis => ({
  username: 'testuser',
  platform: 'lichess',
  gamesPulled: 24,
  reachedEndgame: 10,
  diagnosis: {
    categories: [],
    totalReached: 10,
    weaknesses: [],
    weakest,
    recommendation: null,
  },
  sweepCandidates: [
    candidate('pawn'), candidate('pawn'),
    candidate('rook'), candidate('rook'), candidate('rook'),
    candidate('minor'),
    candidate('queen'),
  ],
});

describe('scopeSweepCandidatesForTier', () => {
  it('premium: returns every category untouched', () => {
    const analysis = baseAnalysis('rook');
    const scoped = scopeSweepCandidatesForTier(analysis, 'premium');
    expect(scoped.sweepCandidates).toHaveLength(7);
    expect(scoped.sweepCandidates.map((c) => c.category).sort()).toEqual(
      ['minor', 'pawn', 'pawn', 'queen', 'rook', 'rook', 'rook'].sort()
    );
  });

  it('free with a diagnosed weakest category: only that category comes through', () => {
    const analysis = baseAnalysis('rook');
    const scoped = scopeSweepCandidatesForTier(analysis, 'free');
    expect(scoped.sweepCandidates).toHaveLength(3);
    expect(scoped.sweepCandidates.every((c) => c.category === 'rook')).toBe(true);
  });

  it('free with no diagnosed weakest (not enough data yet): falls back to returning everything, same as premium', () => {
    // Matches the pre-existing client-side fallback for this edge case —
    // there's no "weakest" concept to scope by yet, so nothing to withhold.
    const analysis = baseAnalysis(null);
    const scoped = scopeSweepCandidatesForTier(analysis, 'free');
    expect(scoped.sweepCandidates).toHaveLength(7);
  });

  it('does not mutate the original analysis object', () => {
    const analysis = baseAnalysis('rook');
    const originalLength = analysis.sweepCandidates.length;
    scopeSweepCandidatesForTier(analysis, 'free');
    expect(analysis.sweepCandidates).toHaveLength(originalLength);
  });
});

// sliceSweepCandidates lets a single cached (max-limit) analysis correctly
// serve both free and Premium callers by capping the count at read time —
// see /api/analyze, which always computes/caches at ANALYZE_GAME_LIMIT_MAX
// and slices down per the caller's actual tier.
describe('sliceSweepCandidates', () => {
  it('caps sweepCandidates to the given limit, keeping the newest-first order', () => {
    const analysis = baseAnalysis('rook');
    const sliced = sliceSweepCandidates(analysis, 3);
    expect(sliced.sweepCandidates).toHaveLength(3);
    expect(sliced.sweepCandidates).toEqual(analysis.sweepCandidates.slice(0, 3));
  });

  it('is a no-op when the analysis already has fewer candidates than the limit', () => {
    const analysis = baseAnalysis('rook');
    const sliced = sliceSweepCandidates(analysis, 100);
    expect(sliced.sweepCandidates).toHaveLength(analysis.sweepCandidates.length);
  });

  it('does not mutate the original analysis object', () => {
    const analysis = baseAnalysis('rook');
    const originalLength = analysis.sweepCandidates.length;
    sliceSweepCandidates(analysis, 2);
    expect(analysis.sweepCandidates).toHaveLength(originalLength);
  });
});
