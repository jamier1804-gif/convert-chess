import { describe, it, expect } from 'vitest';
import { diagnoseEndgames, pickWeakest, MIN_REACHED, type CategoryDiagnosis } from './diagnose';
import type { GameEndgameAnalysis, PlayerResult, RawGame } from './types';
import type { EndgameCategory } from '$lib/endgame/categories';

const rawGame: RawGame = {
  platform: 'lichess', id: 'x', url: 'https://lichess.org/x', speed: 'rapid',
  rated: true, pgn: '', white: 'me', black: 'opp', winner: null, playedAt: null,
};

/** Build N analyses that reached `category` with the given result. */
function reached(category: EndgameCategory, result: PlayerResult, n: number): GameEndgameAnalysis[] {
  return Array.from({ length: n }, () => ({
    game: rawGame,
    playerColor: 'white' as const,
    playerResult: result,
    reachedEndgame: true,
    endgame: {
      fen: '8/8/8/8/8/8/8/8 w - - 0 1', fenBefore: '8/8/8/8/8/8/5K2/8 b - - 0 1',
      lastMoveUci: 'f1f2', ply: 60, moveNumber: 30, enteredVia: 'Kf2',
      category, pieceCount: 10, endgamePlies: 20,
    },
  }));
}

const notReached: GameEndgameAnalysis = {
  game: rawGame, playerColor: 'white', playerResult: 'loss', reachedEndgame: false,
};

describe('diagnoseEndgames', () => {
  it('ignores games that never reached an endgame', () => {
    const d = diagnoseEndgames([notReached, notReached]);
    expect(d.totalReached).toBe(0);
    expect(d.weakest).toBeNull();
    expect(d.recommendation).toBeNull();
  });

  it('rolls up wins / draws / losses per category', () => {
    const d = diagnoseEndgames([
      ...reached('rook', 'loss', 3),
      ...reached('rook', 'draw', 2),
      ...reached('rook', 'win', 1),
      ...reached('pawn', 'win', 5),
    ]);
    const rook = d.categories.find((c) => c.category === 'rook')!;
    expect(rook.reached).toBe(6);
    expect(rook.lost).toBe(3);
    expect(rook.drawn).toBe(2);
    expect(rook.won).toBe(1);
    expect(rook.heldRate).toBe(50); // (1 + 2) / 6
    expect(rook.lossRate).toBe(50);
    expect(rook.enoughData).toBe(true);
  });

  it('withholds a rate until MIN_REACHED', () => {
    const d = diagnoseEndgames(reached('minor', 'loss', MIN_REACHED - 1));
    const minor = d.categories.find((c) => c.category === 'minor')!;
    expect(minor.enoughData).toBe(false);
    expect(minor.heldRate).toBeNull();
    expect(minor.lossRate).toBeNull();
  });

  it('picks the highest-loss-rate rated bucket as weakest and recommends its mode', () => {
    const d = diagnoseEndgames([
      ...reached('rook', 'loss', 5),  // 100% loss
      ...reached('rook', 'win', 1),   // → 5/6 loss
      ...reached('pawn', 'win', 6),   // 0% loss
      ...reached('queen', 'loss', 2), // not enough data
    ]);
    expect(d.weakest).toBe('rook');
    expect(d.recommendation?.gameKey).toBe('convert-it');
    expect(d.recommendation?.name).toBe('Convert It');
  });

  it('returns no weakness when every rated bucket is clean', () => {
    const d = diagnoseEndgames([
      ...reached('rook', 'win', 6),
      ...reached('pawn', 'draw', 6),
    ]);
    expect(d.weakest).toBeNull();
  });

  it('falls back to most-losses bucket when nothing clears MIN_REACHED', () => {
    const d = diagnoseEndgames([
      ...reached('rook', 'loss', 3),
      ...reached('pawn', 'loss', 2),
    ]);
    expect(d.weakest).toBe('rook');
  });

  it('always returns all five categories in a stable order', () => {
    const d = diagnoseEndgames(reached('pawn', 'win', 4));
    expect(d.categories.map((c) => c.category)).toEqual(['pawn', 'rook', 'minor', 'queen', 'other']);
  });
});

describe('weaknesses — lift vs the player\'s own baseline', () => {
  it('ranks by how much a category exceeds the overall loss rate', () => {
    const d = diagnoseEndgames([
      ...reached('rook', 'loss', 8),
      ...reached('rook', 'win', 2),   // rook: 80% loss over 10
      ...reached('pawn', 'loss', 1),
      ...reached('pawn', 'win', 9),   // pawn: 10% loss over 10
      ...reached('minor', 'loss', 7),
      ...reached('minor', 'win', 3),  // minor: 70% loss over 10
    ]);
    // baseline = 16 lost / 30 reached = 53%
    expect(d.weaknesses.map((w) => w.category)).toEqual(['rook', 'minor']);
    expect(d.weaknesses[0].rank).toBe(0);
    expect(d.weaknesses[1].rank).toBe(1);
    expect(d.weaknesses[0].baselinePct).toBe(53);
    expect(d.weaknesses[0].liftPct).toBe(80 - 53);
    expect(d.weakest).toBe('rook');
  });

  it('softly flags the worst bucket when nothing clears the lift bar, instead of going quiet', () => {
    const d = diagnoseEndgames([
      ...reached('rook', 'loss', 5),
      ...reached('rook', 'win', 5),   // 50% over 10
      ...reached('pawn', 'loss', 4),
      ...reached('pawn', 'win', 6),   // 40% over 10
    ]);
    // baseline 45%; rook lift +5, well under LIFT_THRESHOLD (12) — not a
    // "real" leak, but still rook's worst bucket, so it's a soft entry rather
    // than silence. A well-sampled account should never get less guidance
    // than a thin one.
    expect(d.weaknesses).toHaveLength(1);
    expect(d.weaknesses[0].category).toBe('rook');
    expect(d.weaknesses[0].confidence).toBe('soft');
    expect(d.weakest).toBe('rook');
  });

  it('stays quiet when a real sample is at or below the player\'s own average', () => {
    const d = diagnoseEndgames([
      ...reached('queen', 'loss', 3),  // 100% loss but only 3 reached
      ...reached('pawn', 'win', 10),   // a real, clean sample
    ]);
    // 3 games isn't enough to call, and pawn shows losses aren't the norm
    expect(d.weaknesses).toEqual([]);
  });
});

describe('pickWeakest tie-breaks', () => {
  const mk = (over: Partial<CategoryDiagnosis>): CategoryDiagnosis => ({
    category: 'other', label: 'x', reached: 10, won: 0, drawn: 0, lost: 0,
    heldRate: 100, lossRate: 0, enoughData: true, ...over,
  });

  it('breaks an equal loss rate toward more absolute losses', () => {
    const a = mk({ category: 'rook', reached: 10, lost: 3, lossRate: 30 });
    const b = mk({ category: 'pawn', reached: 20, lost: 6, lossRate: 30 });
    expect(pickWeakest([a, b])).toBe('pawn');
  });
});

describe("the 'other' bucket", () => {
  it("is never ranked as a weakness — it means bare kings, which cannot be lost", () => {
    const d = diagnoseEndgames([
      ...reached('other', 'loss', 10),
      ...reached('pawn', 'win', 10),
    ]);
    expect(d.weaknesses.map((w) => w.category)).not.toContain('other');
    expect(d.weakest).not.toBe('other');
  });

  it('still reports it in the per-category breakdown', () => {
    const d = diagnoseEndgames(reached('other', 'loss', 3));
    expect(d.categories.map((c) => c.category)).toContain('other');
  });
});
