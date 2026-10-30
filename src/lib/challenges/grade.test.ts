import { describe, expect, it } from 'vitest';
import type { TablebaseLookup } from '$lib/courses/tablebase';
import {
  humanDefenceMoves,
  bestMoves,
  challengeSummary,
  chooseTrickiestMove,
  convertGoalReached,
  countPosition,
  gradeCall,
  gradeRefutation,
  keepsResult,
  learnerResultAfterMove,
  movesKeeping,
  newRecords,
  pickTrickiest,
  preferPawnPush,
  recordAnswer,
  uciToSan,
} from './grade';
import type { SafeOrBlunderItem } from './types';

const blunder: SafeOrBlunderItem = {
  id: 'b', kind: 'safe-or-blunder', fen: '8/8/8/8/7k/8/1P6/7K w - - 0 1',
  prompt: '', explanation: '', failText: '',
  moverSide: 'white', proposedMove: 'b2b3', verdict: 'blunder',
  refutation: { accepted: ['h4g5', 'h4g4', 'h4g3'], solution: 'h4g5', failText: '' },
};

describe('Safe or Blunder grading', () => {
  it('accepts only the verified call', () => {
    expect(gradeCall(blunder, 'blunder')).toBe(true);
    expect(gradeCall(blunder, 'safe')).toBe(false);
    expect(gradeCall({ ...blunder, verdict: 'safe', refutation: null }, 'safe')).toBe(true);
  });

  it('accepts every punishing move, not just the one Show me draws', () => {
    expect(gradeRefutation(blunder, 'h4g5')).toBe(true);
    expect(gradeRefutation(blunder, 'h4g3')).toBe(true);
    expect(gradeRefutation(blunder, 'h4h5')).toBe(false);
    expect(gradeRefutation({ ...blunder, verdict: 'safe', refutation: null }, 'h4g5')).toBe(false);
  });
});

describe('play grading', () => {
  it('ranks results from the learner side', () => {
    expect(keepsResult('draw', 'win')).toBe(true);
    expect(keepsResult('draw', 'draw')).toBe(true);
    expect(keepsResult('win', 'draw')).toBe(false);
    expect(keepsResult('draw', 'loss')).toBe(false);
  });

  it('inverts the opponent-to-move verdict into the learner result', () => {
    const fen = '8/8/3k4/8/3K4/3P4/8/8 b - - 0 1';
    expect(learnerResultAfterMove(fen, { verdict: 'loss', moves: [] })).toBe('win');
    expect(learnerResultAfterMove(fen, { verdict: 'draw', moves: [] })).toBe('draw');
    expect(learnerResultAfterMove(fen, { verdict: 'win', moves: [] })).toBe('loss');
  });

  it('counts repeated positions and calls a third repetition a draw', () => {
    const seen = new Map<string, number>();
    const fen = '8/8/3k4/8/3K4/3P4/8/8 b - - 4 9';
    expect(countPosition(seen, fen)).toBe(1);
    expect(countPosition(seen, fen.replace('4 9', '8 11'))).toBe(2); // move counters don't matter
    expect(learnerResultAfterMove(fen, { verdict: 'loss', moves: [] }, 3)).toBe('draw');
  });

  it('decides finished games locally and never grades a failed lookup', () => {
    // Bare kings after the pawn was captured.
    expect(learnerResultAfterMove('8/8/8/8/8/2k5/8/K7 w - - 0 1', null)).toBe('draw');
    // Stalemate: Black king a8, White pawn a7... White king b6, Black to move.
    expect(learnerResultAfterMove('k7/P7/1K6/8/8/8/8/8 b - - 0 1', null)).toBe('draw');
    // Checkmate delivered by the learner.
    expect(learnerResultAfterMove('k1Q5/8/1K6/8/8/8/8/8 b - - 0 1', null)).toBe('win');
    expect(learnerResultAfterMove('8/8/3k4/8/3K4/3P4/8/8 b - - 0 1', null)).toBeNull();
    expect(learnerResultAfterMove('8/8/3k4/8/3K4/3P4/8/8 b - - 0 1', { verdict: 'unknown', moves: [] })).toBeNull();
  });

  it('converts on checkmate, or on promotion when the goal is promote', () => {
    expect(convertGoalReached({ goal: 'promote' }, '3Q4/8/3k4/8/8/2K5/8/8 b - - 0 1', true)).toBe(true);
    expect(convertGoalReached({ goal: 'checkmate' }, '3Q4/8/3k4/8/8/2K5/8/8 b - - 0 1', true)).toBe(false);
    expect(convertGoalReached({ goal: 'checkmate' }, 'k1Q5/8/1K6/8/8/8/8/8 b - - 0 1', false)).toBe(true);
    expect(convertGoalReached({ goal: 'promote' }, '8/3P4/3k4/8/8/2K5/8/8 b - - 0 1', false)).toBe(false);
    // Queen against pawn: winning the pawn leaves a bare king.
    expect(convertGoalReached({ goal: 'bare-king' }, '8/8/8/8/8/2k5/2Q5/K7 b - - 0 1', false)).toBe(true);
    expect(convertGoalReached({ goal: 'bare-king' }, '8/8/8/8/8/2k5/3p4/K1Q5 b - - 0 1', false)).toBe(false);
  });

  it('opponent only plays moves that keep its best result', () => {
    const lookup: TablebaseLookup = {
      verdict: 'draw',
      moves: [
        { uci: 'a1b2', verdict: 'draw' },
        { uci: 'g4g5', verdict: 'draw' },
        { uci: 'a1a2', verdict: 'win' },
      ],
    };
    expect(bestMoves(lookup)).toEqual(['a1b2', 'g4g5']);
    const fen = '8/8/3k4/8/6P1/8/8/K7 w - - 0 1';
    expect(preferPawnPush(fen, lookup)).toBe('g4g5');

    const promoting: TablebaseLookup = {
      verdict: 'draw',
      moves: [
        { uci: 'g7g8n', verdict: 'draw' },
        { uci: 'g7g8q', verdict: 'draw' },
      ],
    };
    expect(preferPawnPush('8/6P1/4k3/8/8/8/8/K7 w - - 0 1', promoting)).toBe('g7g8q');

    // A pawn push that would throw the result away is never chosen.
    const pushLoses: TablebaseLookup = {
      verdict: 'win',
      moves: [
        { uci: 'a1b2', verdict: 'loss' },
        { uci: 'g4g5', verdict: 'draw' },
      ],
    };
    expect(preferPawnPush(fen, pushLoses)).toBe('a1b2');
  });

  it('Hold the Draw attacker picks the move leaving the fewest holding replies', async () => {
    expect(pickTrickiest([
      { uci: 'a', holding: 3, dropsMaterial: false },
      { uci: 'b', holding: 1, dropsMaterial: false },
      { uci: 'c', holding: 1, dropsMaterial: false },
    ])).toBe('b');
    // Keeping material beats a trickier move that gives a pawn away.
    expect(pickTrickiest([
      { uci: 'push', holding: 1, dropsMaterial: true },
      { uci: 'king', holding: 2, dropsMaterial: false },
    ])).toBe('king');
    expect(pickTrickiest([])).toBeNull();

    // White (attacker) to move; two best moves. After c4d4 Black has one
    // holding reply, after c4b4 three — so c4d4 is the trickier.
    const fen = '8/2k5/8/8/2K5/2P5/8/8 w - - 0 1';
    const root: TablebaseLookup = {
      verdict: 'draw',
      moves: [
        { uci: 'c4b4', verdict: 'draw' },
        { uci: 'c4d4', verdict: 'draw' },
        { uci: 'c3c4', verdict: 'win' }, // a mistake: never a candidate
      ],
    };
    const children: Record<string, TablebaseLookup> = {
      b4: { verdict: 'draw', moves: [{ uci: 'x1', verdict: 'draw' }, { uci: 'x2', verdict: 'draw' }, { uci: 'x3', verdict: 'draw' }] },
      d4: { verdict: 'draw', moves: [{ uci: 'y1', verdict: 'draw' }, { uci: 'y2', verdict: 'win' }] },
    };
    const lookupFn = async (child: string) => (child.includes('1K6') ? children.b4 : children.d4);
    expect(await chooseTrickiestMove(fen, root, 'draw', lookupFn)).toBe('c4d4');
    // Lookups failing: fall back to its best move rather than stalling.
    expect(await chooseTrickiestMove(fen, root, 'draw', async () => null)).toBe('c4b4');
  });

  it('lists the learner moves that would have kept the result', () => {
    const lookup: TablebaseLookup = {
      verdict: 'win',
      moves: [
        { uci: 'c4d4', verdict: 'loss' },
        { uci: 'c4b4', verdict: 'draw' },
      ],
    };
    expect(movesKeeping(lookup, 'win')).toEqual(['c4d4']);
    expect(movesKeeping(lookup, 'draw')).toEqual(['c4d4', 'c4b4']);
    expect(uciToSan('8/8/3k4/8/2K5/3P4/8/8 w - - 0 1', 'c4d4')).toBe('Kd4');
  });
});

describe('challenge session', () => {
  it('counts first-try solves and completes only when every item is solved', () => {
    let records = newRecords(3);
    records = recordAnswer(records, 0, true);
    records = recordAnswer(records, 1, false);
    records = recordAnswer(records, 1, true);
    expect(challengeSummary(records)).toEqual({ firstTry: 1, total: 3, complete: false });
    records = recordAnswer(records, 2, true);
    expect(challengeSummary(records)).toEqual({ firstTry: 2, total: 3, complete: true });
  });

  it('ignores answers after an item is solved', () => {
    let records = recordAnswer(newRecords(1), 0, true);
    records = recordAnswer(records, 0, false);
    expect(records[0]).toEqual({ attempts: 1, solved: true, firstTry: true });
  });
});

describe('humanDefenceMoves', () => {
  // Verdicts are the learner's: 'win' means the opponent is losing.
  const lookup = (moves: TablebaseLookup['moves']): TablebaseLookup => ({ verdict: 'loss', moves });

  it('keeps moves holding out at least three quarters as long as the best', () => {
    expect(humanDefenceMoves(lookup([
      { uci: 'a1a2', verdict: 'win', dtz: 40 },
      { uci: 'b1b2', verdict: 'win', dtz: 30 },
      { uci: 'c1c2', verdict: 'win', dtz: 29 },
      { uci: 'd1d2', verdict: 'draw', dtz: 0 },
    ]))).toEqual(['a1a2', 'b1b2']);
  });

  it('never leaves the best result', () => {
    expect(humanDefenceMoves(lookup([
      { uci: 'd1d2', verdict: 'draw', dtz: 0 },
      { uci: 'a1a2', verdict: 'win', dtz: 40 },
    ]))).toEqual(['d1d2']);
  });

  it('falls back to the top move without distances', () => {
    expect(humanDefenceMoves(lookup([
      { uci: 'a1a2', verdict: 'win' },
      { uci: 'b1b2', verdict: 'win' },
    ]))).toEqual(['a1a2']);
    expect(humanDefenceMoves(lookup([]))).toEqual([]);
  });
});
