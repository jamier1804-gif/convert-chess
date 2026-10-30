// Regression coverage for the -bestCp double-negation bug: getDefenderMove
// received cp already normalized to White-positive by stockfishClient.ts,
// then negated it again, flipping every genuinely-winning post-move eval
// into a phantom crushing loss (see commit that introduced this test).
// Since Convert It's player is always White, attackerCp must equal the
// engine's White-positive cp directly — these tests pin sign AND magnitude
// against hand-computed values so a reintroduced flip fails loudly instead
// of reading as a plausible number.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Chess } from 'chess.js';
import type { StockfishClient, StockfishLine } from './stockfishClient';

const KNOWN_FEN = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR b KQkq - 2 2';
const KP_ENDGAME_FEN = 'k7/8/8/8/4P3/8/8/K7 b - - 0 1'; // 3 pieces — tablebase range

function fakeStockfish(lines: StockfishLine[]): StockfishClient {
  return {
    init: async () => {},
    getBestMove: vi.fn(async () => lines[0] ?? { uci: '', cp: null, mate: null }),
    analyze: vi.fn(async () => lines),
    stop: () => {},
    destroy: () => {},
  };
}

describe('getDefenderMove — Stockfish path (no sign flip)', () => {
  it('a winning White-positive cp stays positive from the attacker POV', async () => {
    const { getDefenderMove } = await import('./convertDefense');
    const stockfish = fakeStockfish([{ uci: 'g8f6', cp: 320, mate: null }]);
    const result = await getDefenderMove(KNOWN_FEN, stockfish);
    // Hand-computed: stockfishClient already reports White-positive cp, and
    // the player is White, so attackerCp must equal it exactly — not -320.
    expect(result.attackerCp).toBe(320);
    expect(result.uci).toBe('g8f6');
  });

  it('plays the engine\'s literal best move — no messiness/near-equal tiebreak', async () => {
    // Regression guard: the defender used to swap the objectively-best move
    // for a "messier" near-equal alternative on every move (not just lost
    // positions), which read as materially weaker play. That logic is gone
    // — getDefenderMove must call getBestMove (single best line) and must
    // never call analyze() (the old MultiPV tiebreak search) at all.
    const { getDefenderMove } = await import('./convertDefense');
    const stockfish = fakeStockfish([{ uci: 'g8f6', cp: 10, mate: null }]);
    const result = await getDefenderMove(KNOWN_FEN, stockfish);
    expect(result.uci).toBe('g8f6');
    expect(stockfish.getBestMove).toHaveBeenCalledTimes(1);
    expect(stockfish.analyze).not.toHaveBeenCalled();
  });

  it('a losing (negative) cp is not flipped positive either', async () => {
    const { getDefenderMove } = await import('./convertDefense');
    const stockfish = fakeStockfish([{ uci: 'g8f6', cp: -200, mate: null }]);
    const result = await getDefenderMove(KNOWN_FEN, stockfish);
    expect(result.attackerCp).toBe(-200);
  });

  it('a mate-for-White line reports as a large positive sentinel, not negative', async () => {
    const { getDefenderMove } = await import('./convertDefense');
    const stockfish = fakeStockfish([{ uci: 'g8f6', cp: null, mate: 3 }]);
    const result = await getDefenderMove(KNOWN_FEN, stockfish);
    expect(result.attackerCp).toBe(100000);
  });

  it('a mate-for-Black line reports as a large negative sentinel', async () => {
    const { getDefenderMove } = await import('./convertDefense');
    const stockfish = fakeStockfish([{ uci: 'g8f6', cp: null, mate: -3 }]);
    const result = await getDefenderMove(KNOWN_FEN, stockfish);
    expect(result.attackerCp).toBe(-100000);
  });
});

describe('getDefenderMove — tablebase path, one case per category', () => {
  beforeEach(() => vi.resetModules());

  async function withTablebase(category: string | null, dtz: number | null, uci: string | null) {
    vi.doMock('./tablebase', () => ({
      getTablebaseCategoryAndMove: vi.fn(async () => ({ uci, category, dtz })),
    }));
    return import('./convertDefense');
  }

  it('loss (for the defender) is a large positive attackerCp — hand-computed 100000 - dtz*10', async () => {
    const { getDefenderMove } = await withTablebase('loss', 10, 'a8a7');
    const stockfish = fakeStockfish([]);
    const result = await getDefenderMove(KP_ENDGAME_FEN, stockfish);
    expect(result.attackerCp).toBe(100000 - 10 * 10);
    expect(result.uci).toBe('a8a7');
    expect(stockfish.getBestMove).not.toHaveBeenCalled();
  });

  it('win (for the defender) is a large negative attackerCp — hand-computed -100000 + dtz*10', async () => {
    const { getDefenderMove } = await withTablebase('win', 5, 'a8b7');
    const stockfish = fakeStockfish([]);
    const result = await getDefenderMove(KP_ENDGAME_FEN, stockfish);
    expect(result.attackerCp).toBe(-100000 + 5 * 10);
  });

  it('draw is exactly 0 — a real verdict, not a missing-data stand-in', async () => {
    const { getDefenderMove } = await withTablebase('draw', null, 'a8b8');
    const stockfish = fakeStockfish([]);
    const result = await getDefenderMove(KP_ENDGAME_FEN, stockfish);
    expect(result.attackerCp).toBe(0);
  });

  // cursed-win / blessed-loss only differ from a draw under the 50-move
  // rule, which is the rule a learner actually plays under — graded as an
  // exact draw, same as src/lib/practice/tablebase.ts and
  // src/lib/courses/tablebase.ts.
  for (const category of ['cursed-win', 'blessed-loss']) {
    it(`${category} is graded as an exact draw (0), not left to fall through`, async () => {
      const { getDefenderMove } = await withTablebase(category, 12, 'a8b8');
      const stockfish = fakeStockfish([]);
      const result = await getDefenderMove(KP_ENDGAME_FEN, stockfish);
      expect(result.attackerCp).toBe(0);
      expect(stockfish.getBestMove).not.toHaveBeenCalled();
    });
  }

  it('a real Lichess "loss" response (negative dtz, mover-signed) is normalized before use, not passed through raw', async () => {
    // Lichess's actual API signs dtz from the mover's own perspective: a
    // 'loss' category (like this one — KP_ENDGAME_FEN's mover, Black, is
    // losing) comes back with dtz NEGATIVE, not positive. Every other test
    // in this file mocks dtz as already-positive, which is exactly why a
    // real sign bug here (dtz used raw instead of normalized to a
    // magnitude) went undetected until offline pool generation hit it.
    // If whiteCp is computed from the raw signed value instead of
    // Math.abs(dtz), this comes out to 100160 (past the documented
    // ±100000 sentinel ceiling) instead of the correct 99840.
    const { getDefenderMove } = await withTablebase('loss', -16, 'a8a7');
    const stockfish = fakeStockfish([]);
    const result = await getDefenderMove(KP_ENDGAME_FEN, stockfish);
    expect(result.attackerCp).toBe(100000 - 16 * 10);
    expect(result.attackerCp).toBeLessThanOrEqual(100000);
  });

  // The bug this guards against: 'unknown'/'maybe-*' silently fell back to
  // attackerCp = 0, which is below Convert It's still-winning floor — so "we don't
  // know" instantly read as "you threw away the whole win." Each of these
  // must fall through to the engine instead of fabricating a verdict.
  for (const category of ['unknown', 'maybe-win', 'maybe-loss']) {
    it(`${category} falls through to Stockfish instead of defaulting to 0`, async () => {
      const { getDefenderMove } = await withTablebase(category, null, 'a8b8');
      const stockfish = fakeStockfish([{ uci: 'a8a7', cp: 77, mate: null }]);
      const result = await getDefenderMove(KP_ENDGAME_FEN, stockfish);
      expect(stockfish.getBestMove).toHaveBeenCalled();
      expect(result.attackerCp).toBe(77);
      expect(result.attackerCp).not.toBe(0);
    });
  }

  it('a null category (lookup returned no verdict) also falls through, not defaults to 0', async () => {
    const { getDefenderMove } = await withTablebase(null, null, null);
    const stockfish = fakeStockfish([{ uci: 'a8a7', cp: 42, mate: null }]);
    const result = await getDefenderMove(KP_ENDGAME_FEN, stockfish);
    expect(stockfish.getBestMove).toHaveBeenCalled();
    expect(result.attackerCp).toBe(42);
  });
});

describe('isEngineTopMove — the "never flag the engine\'s own move" guard', () => {
  it('is true when the played move matches the engine\'s top line', async () => {
    const { isEngineTopMove } = await import('./convertDefense');
    const stockfish = fakeStockfish([{ uci: 'g8f6', cp: 40, mate: null }]);
    await expect(isEngineTopMove(KNOWN_FEN, 'g8f6', stockfish)).resolves.toBe(true);
  });

  it('is false when the played move differs from the engine\'s top line', async () => {
    const { isEngineTopMove } = await import('./convertDefense');
    const stockfish = fakeStockfish([{ uci: 'g8f6', cp: 40, mate: null }]);
    await expect(isEngineTopMove(KNOWN_FEN, 'd7d5', stockfish)).resolves.toBe(false);
  });

  it('is false (not thrown) if the engine call fails', async () => {
    const { isEngineTopMove } = await import('./convertDefense');
    const stockfish: StockfishClient = {
      init: async () => {},
      getBestMove: async () => ({ uci: '', cp: null, mate: null }),
      analyze: vi.fn(async () => { throw new Error('engine timeout'); }),
      stop: () => {},
      destroy: () => {},
    };
    await expect(isEngineTopMove(KNOWN_FEN, 'g8f6', stockfish)).resolves.toBe(false);
  });
});

describe('isEngineTopMove — tablebase-exact grading within range', () => {
  beforeEach(() => vi.resetModules());

  // KP_ENDGAME_FEN is Black to move; a8a7 is the only kind of move
  // available (a bare king). fenAfter is computed with chess.js rather
  // than hand-typed, so these tests can't drift from what the move
  // actually produces.
  const uci = 'a8a7';
  const fenAfter = (() => {
    const scratch = new Chess(KP_ENDGAME_FEN);
    scratch.move({ from: 'a8', to: 'a7' });
    return scratch.fen();
  })();

  async function withTablebaseFor(
    responses: Record<string, { category: string | null; dtz: number | null; uci: string | null }>,
  ) {
    vi.doMock('./tablebase', () => ({
      getTablebaseCategoryAndMove: vi.fn(async (fen: string) => responses[fen] ?? { uci: null, category: null, dtz: null }),
    }));
    return import('./convertDefense');
  }

  it('a move that keeps a tablebase win a win is sound, even if the engine mock disagrees', async () => {
    // category is from the mover's POV: 'loss' for Black (the mover in
    // fenBefore) is a White win before the move; 'win' for White (the
    // mover in fenAfter) is a White win after it — so this move kept the
    // win. The mocked engine line deliberately does NOT match `uci`, to
    // prove the tablebase-exact path is what's actually deciding this,
    // not a fallback to literal top-line matching.
    const { isEngineTopMove } = await withTablebaseFor({
      [KP_ENDGAME_FEN]: { category: 'loss', dtz: 20, uci },
      [fenAfter]: { category: 'win', dtz: 18, uci: 'a1b1' },
    });
    const stockfish = fakeStockfish([{ uci: 'z1z2', cp: 999, mate: null }]);
    await expect(isEngineTopMove(KP_ENDGAME_FEN, uci, stockfish)).resolves.toBe(true);
    expect(stockfish.analyze).not.toHaveBeenCalled();
    expect(stockfish.getBestMove).not.toHaveBeenCalled();
  });

  it('a move that drops a tablebase win to a draw is unsound', async () => {
    const { isEngineTopMove } = await withTablebaseFor({
      [KP_ENDGAME_FEN]: { category: 'loss', dtz: 20, uci }, // White winning before
      [fenAfter]: { category: 'draw', dtz: null, uci: 'a1b1' }, // draw after — the win is gone
    });
    const stockfish = fakeStockfish([{ uci, cp: 999, mate: null }]); // even if it WERE the engine's top line
    await expect(isEngineTopMove(KP_ENDGAME_FEN, uci, stockfish)).resolves.toBe(false);
  });

  it('a move that drops a tablebase win all the way to a loss is unsound — the actual "win slipped away" scenario', async () => {
    // Same shape as the draw case above, but the more severe (and more
    // common in practice) transition: White was winning, the move hands
    // Black a tablebase win outright. This is the literal condition the
    // live round's "Threw it away" screen fires on, so it's worth pinning
    // directly rather than trusting the win->draw case to generalize.
    const { isEngineTopMove } = await withTablebaseFor({
      [KP_ENDGAME_FEN]: { category: 'loss', dtz: 20, uci }, // White winning before (mover-POV loss for Black)
      [fenAfter]: { category: 'loss', dtz: 8, uci: 'a1b1' }, // White to move after, and losing — flipped all the way
    });
    const stockfish = fakeStockfish([{ uci, cp: 999, mate: null }]); // even if it WERE the engine's top line
    await expect(isEngineTopMove(KP_ENDGAME_FEN, uci, stockfish)).resolves.toBe(false);
  });

  it('falls through to the engine top-line check when the tablebase has no verdict for either side of the move', async () => {
    const { isEngineTopMove } = await withTablebaseFor({
      [KP_ENDGAME_FEN]: { category: 'unknown', dtz: null, uci },
      [fenAfter]: { category: 'unknown', dtz: null, uci: 'a1b1' },
    });
    const stockfish = fakeStockfish([{ uci, cp: 40, mate: null }]);
    await expect(isEngineTopMove(KP_ENDGAME_FEN, uci, stockfish)).resolves.toBe(true);
    expect(stockfish.analyze).toHaveBeenCalled();
  });
});

describe('evalPosition — mateInN', () => {
  beforeEach(() => vi.resetModules());

  async function withTablebase(category: string | null, dtz: number | null, dtm: number | null, uci: string | null) {
    vi.doMock('./tablebase', () => ({
      getTablebaseCategoryAndMove: vi.fn(async () => ({ uci, category, dtz, dtm })),
    }));
    return import('./convertDefense');
  }

  it('a tablebase win converts dtm from plies to full moves, White-positive', async () => {
    // KP_ENDGAME_FEN is Black to move, so a 'win' category (good for the
    // mover, Black) is bad for White — mateInN should come out negative.
    const { evalPosition } = await withTablebase('win', 12, 25, 'a8a7');
    const stockfish = fakeStockfish([]);
    const result = await evalPosition(KP_ENDGAME_FEN, stockfish);
    expect(result.mateInN).toBe(-13); // Math.ceil(25 / 2) = 13, negated for White
  });

  it('a tablebase loss (good for White, mover is Black) is mateInN positive', async () => {
    const { evalPosition } = await withTablebase('loss', 12, 20, 'a8a7');
    const stockfish = fakeStockfish([]);
    const result = await evalPosition(KP_ENDGAME_FEN, stockfish);
    expect(result.mateInN).toBe(10); // Math.ceil(20 / 2) = 10, White mates
  });

  it('a tablebase win/loss with no dtm available leaves mateInN null, not fabricated', async () => {
    const { evalPosition } = await withTablebase('win', 12, null, 'a8a7');
    const stockfish = fakeStockfish([]);
    const result = await evalPosition(KP_ENDGAME_FEN, stockfish);
    expect(result.mateInN).toBeNull();
    expect(result.dtz).toBe(12); // dtz still present even when dtm isn't
  });

  it('a tablebase draw has no mate distance', async () => {
    const { evalPosition } = await withTablebase('draw', null, null, 'a8b8');
    const stockfish = fakeStockfish([]);
    const result = await evalPosition(KP_ENDGAME_FEN, stockfish);
    expect(result.mateInN).toBeNull();
  });

  it('the engine path passes through stockfish\'s own mate count directly (already move-scale, already White-signed)', async () => {
    const { evalPosition } = await import('./convertDefense');
    const stockfish = fakeStockfish([{ uci: 'g8f6', cp: null, mate: 4 }]);
    const result = await evalPosition(KNOWN_FEN, stockfish);
    expect(result.mateInN).toBe(4);
    expect(result.exact).toBe(false);
  });

  it('the engine path with no mate leaves mateInN null', async () => {
    const { evalPosition } = await import('./convertDefense');
    const stockfish = fakeStockfish([{ uci: 'g8f6', cp: 55, mate: null }]);
    const result = await evalPosition(KNOWN_FEN, stockfish);
    expect(result.mateInN).toBeNull();
  });
});

describe('humanEngineOptions', () => {
  it('keeps lines within the margin of the best, either colour to move', async () => {
    const { humanEngineOptions } = await import('./convertDefense');
    // White to move: best is the highest cp.
    expect(humanEngineOptions([
      { uci: 'a1a2', cp: 50, mate: null }, { uci: 'b1b2', cp: 30, mate: null }, { uci: 'c1c2', cp: -40, mate: null },
    ])).toEqual(['a1a2', 'b1b2']);
    // Black to move: best is the lowest cp.
    expect(humanEngineOptions([
      { uci: 'a7a6', cp: 400, mate: null }, { uci: 'b7b6', cp: 420, mate: null }, { uci: 'c7c6', cp: 600, mate: null },
    ])).toEqual(['a7a6', 'b7b6']);
  });

  it('plays only the best line when a mate is on the board', async () => {
    const { humanEngineOptions } = await import('./convertDefense');
    expect(humanEngineOptions([
      { uci: 'a7a6', cp: null, mate: 5 }, { uci: 'b7b6', cp: null, mate: 3 },
    ])).toEqual(['a7a6']);
    expect(humanEngineOptions([
      { uci: 'a7a6', cp: 900, mate: null }, { uci: 'b7b6', cp: null, mate: 2 },
    ])).toEqual(['a7a6']);
    expect(humanEngineOptions([])).toEqual([]);
  });
});
