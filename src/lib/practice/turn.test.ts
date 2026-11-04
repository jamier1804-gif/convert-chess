import { describe, expect, it, vi } from 'vitest';
import { Chess } from 'chess.js';
import { playTurn, TurnError, type TablebaseLookup } from './turn';
import { tablebaseKey } from './tablebase';

// Hand-written tablebase answers keyed by position. Anything missing throws,
// which is how a tablebase outage looks to playTurn.
function fakeTablebase(entries: Record<string, TablebaseLookup>) {
  const table = new Map(Object.entries(entries).map(([fen, value]) => [tablebaseKey(fen), value]));
  return vi.fn(async (fen: string) => {
    const hit = table.get(tablebaseKey(fen));
    if (!hit) throw new Error(`no fixture for ${fen}`);
    return hit;
  });
}
const after = (fen: string, ...moves: string[]) => {
  const game = new Chess(fen);
  for (const uci of moves) game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return game.fen();
};

// White: Kg8, Pg7, Rf2. Black: Kd7, Ra2. White (the learner) to move.
const LUCENA = '6K1/3k2P1/8/8/8/8/r4R2/8 w - - 0 1';
const lucena = { fen: LUCENA, sideToPlay: 'white' as const, goal: 'win' as const };
const lucenaTable = () => fakeTablebase({
  [LUCENA]: {
    category: 'win', dtz: 21, moves: [
      { uci: 'f2f4', san: 'Rf4', category: 'loss', dtz: -20 },
      { uci: 'f2d2', san: 'Rd2+', category: 'loss', dtz: -24 },
      { uci: 'f2f1', san: 'Rf1', category: 'draw', dtz: 0 },
    ],
  },
  [after(LUCENA, 'f2f4')]: {
    category: 'loss', dtz: -20, moves: [
      { uci: 'a2a8', category: 'win', dtz: 19 },
      { uci: 'a2a1', category: 'win', dtz: 25 },
      { uci: 'd7e7', category: 'win', dtz: 10 },
    ],
  },
});

describe('playTurn — win theme', () => {
  it('learner to move: only prefetches', async () => {
    const prefetch = vi.fn();
    const result = await playTurn({ position: lucena, moves: [], lookup: lucenaTable(), prefetch });
    expect(result).toEqual({ status: 'ready', userMoves: 0 });
    expect(prefetch).toHaveBeenCalledWith(LUCENA);
  });

  it('a move that keeps the win gets the most stubborn reply', async () => {
    const prefetch = vi.fn();
    const result = await playTurn({ position: lucena, moves: ['f2f4'], lookup: lucenaTable(), prefetch, random: () => 0 });
    expect(result).toEqual({ status: 'continue', userMoves: 1, reply: { uci: 'a2a1', san: 'Ra1', givesCheck: false } });
    expect(prefetch).toHaveBeenCalledWith(after(LUCENA, 'f2f4', 'a2a1'));
  });

  it('reports the checked move before waiting for the opponent lookup', async () => {
    const table = lucenaTable();
    const order: string[] = [];
    const lookup = async (fen: string) => {
      if (tablebaseKey(fen) !== tablebaseKey(LUCENA)) order.push('opponent');
      return table(fen);
    };
    await playTurn({ position: lucena, moves: ['f2f4'], lookup, onVerdict: (correct) => order.push(correct ? 'green' : 'red') });
    expect(order).toEqual(['green', 'opponent']);
    const onVerdict = vi.fn();
    await playTurn({ position: lucena, moves: ['f2f1'], lookup: lucenaTable(), onVerdict });
    expect(onVerdict).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('with Maia, a human reply within the stubborn band', async () => {
    // Longest resistance 25: Ra8 (19) keeps over three quarters of it, Ke7 (10) doesn't.
    const humanProbabilities = vi.fn(async () => new Map([['a2a8', 0.6], ['a2a1', 0.1], ['d7e7', 0.3]]));
    const result = await playTurn({ position: lucena, moves: ['f2f4'], lookup: lucenaTable(), random: () => 0.5, humanProbabilities });
    expect(result).toMatchObject({ status: 'continue', reply: { uci: 'a2a8' } });
    expect(humanProbabilities).toHaveBeenCalledWith(after(LUCENA, 'f2f4'));
  });

  it('a Maia outage just means the usual reply', async () => {
    const humanProbabilities = vi.fn(async () => { throw new Error('down'); });
    const result = await playTurn({ position: lucena, moves: ['f2f4'], lookup: lucenaTable(), random: () => 0, humanProbabilities });
    expect(result).toMatchObject({ status: 'continue', reply: { uci: 'a2a1' } });
  });

  it('a move that throws the win fails at once and names the alternatives', async () => {
    const result = await playTurn({ position: lucena, moves: ['f2f1'], lookup: lucenaTable() });
    expect(result).toEqual({
      status: 'fail', reason: 'result_changed', userMoves: 1, played: 'Rf1', alternatives: ['Rf4', 'Rd2+'],
    });
  });

  it('promotion while still winning passes', async () => {
    const fen = '5K2/3k2P1/8/8/8/8/r4R2/8 w - - 0 1';
    const lookup = fakeTablebase({ [fen]: { category: 'win', dtz: 1, moves: [{ uci: 'g7g8q', category: 'loss', dtz: -1 }] } });
    const result = await playTurn({ position: { ...lucena, fen }, moves: ['g7g8q'], lookup });
    expect(result).toEqual({ status: 'pass', reason: 'promoted', userMoves: 1, reply: null });
  });

  it('computer moves first when it is its turn at the start', async () => {
    const fen = '6K1/3k2P1/8/8/8/8/r4R2/8 b - - 0 1';
    const lookup = fakeTablebase({ [fen]: { category: 'loss', dtz: -30, moves: [{ uci: 'a2a1', category: 'win', dtz: 29 }] } });
    const result = await playTurn({ position: { ...lucena, fen }, moves: [], lookup });
    expect(result).toMatchObject({ status: 'continue', userMoves: 0, reply: { uci: 'a2a1' } });
  });

  it('rejects illegal move lists', async () => {
    await expect(playTurn({ position: lucena, moves: ['g8g7'], lookup: lucenaTable() }))
      .rejects.toMatchObject({ code: 'invalid_moves' });
  });

  it('a tablebase outage is an error, never a guessed move', async () => {
    const lookup = vi.fn(async () => { throw new Error('503'); });
    const error = await playTurn({ position: lucena, moves: ['f2f4'], lookup }).catch((cause) => cause);
    expect(error).toBeInstanceOf(TurnError);
    expect(error.code).toBe('tablebase_unavailable');
  });

  it('counts the computer’s consecutive checks from the move list', async () => {
    // 1. Rf4 Ra8+ 2. Kh7 Rh8+ 3. Kg6 — two computer checks in a row, so a
    // quiet reply is preferred even though the check has the longer DTZ.
    const moves = ['f2f4', 'a2a8', 'g8h7', 'a8h8', 'h7g6'];
    const judged = after(LUCENA, ...moves.slice(0, 4));
    const lookup = fakeTablebase({
      [judged]: { category: 'win', dtz: 15, moves: [{ uci: 'h7g6', category: 'loss', dtz: -14 }] },
      [after(LUCENA, ...moves)]: {
        category: 'loss', dtz: -14, moves: [
          { uci: 'h8h6', category: 'win', dtz: 30 },
          { uci: 'h8g8', category: 'win', dtz: 20 },
        ],
      },
    });
    const result = await playTurn({ position: lucena, moves, lookup, random: () => 0 });
    expect(result).toMatchObject({ status: 'continue', userMoves: 3, reply: { uci: 'h8g8', givesCheck: false } });
  });
});

// Black: Ke8, Rb6 (Philidor wall). White: Kf5, Pe5, Ra7. Black (the learner) to move.
const PHILIDOR = '4k3/R7/1r6/4PK2/8/8/8/8 b - - 0 1';
const philidor = { fen: PHILIDOR, sideToPlay: 'black' as const, goal: 'draw' as const };

describe('playTurn — draw theme', () => {
  const afterRb1 = after(PHILIDOR, 'b6b1');
  const lookup = fakeTablebase({
    [PHILIDOR]: {
      category: 'draw', dtz: 0, moves: [
        { uci: 'b6b1', san: 'Rb1', category: 'draw', dtz: 0 },
        { uci: 'b6c6', san: 'Rc6', category: 'draw', dtz: 0 },
        { uci: 'b6b5', san: 'Rb5', category: 'win', dtz: 5 },
      ],
    },
    [afterRb1]: {
      category: 'draw', dtz: 0, moves: [
        { uci: 'f5f6', category: 'draw', dtz: 0 },
        { uci: 'a7b7', category: 'draw', dtz: 0 },
      ],
    },
    [after(PHILIDOR, 'b6b1', 'f5f6')]: {
      category: 'draw', dtz: 0, moves: [
        { uci: 'b1f1', category: 'draw', dtz: 0 },
        { uci: 'b1b6', category: 'win', dtz: 3 },
        { uci: 'e8d8', category: 'win', dtz: 3 },
        { uci: 'e8f8', category: 'win', dtz: 3 },
      ],
    },
    [after(PHILIDOR, 'b6b1', 'a7b7')]: {
      category: 'draw', dtz: 0, moves: [
        { uci: 'b1b7', category: 'draw', dtz: 0 },
        { uci: 'b1f1', category: 'draw', dtz: 0 },
        { uci: 'e8d8', category: 'draw', dtz: 0 },
        { uci: 'e8f8', category: 'win', dtz: 3 },
      ],
    },
  });

  it('a losing defensive move fails and shows drawing alternatives', async () => {
    const result = await playTurn({ position: philidor, moves: ['b6b5'], lookup });
    expect(result).toEqual({ status: 'fail', reason: 'result_changed', userMoves: 1, played: 'Rb5', alternatives: ['Rb1', 'Rc6'] });
  });

  it('the attacking computer picks the reply that leaves the fewest holding moves', async () => {
    for (const r of [0, 0.5, 0.99]) {
      const result = await playTurn({ position: philidor, moves: ['b6b1'], lookup, lookaheadCandidates: 2, random: () => r });
      expect(result).toMatchObject({ status: 'continue', reply: { uci: 'f5f6' } });
    }
  });

  it('passes when the attacker loses its last pawn', async () => {
    const fen = '4k3/R7/4r3/4P3/5K2/8/8/8 b - - 0 1';
    const table = fakeTablebase({ [fen]: { category: 'draw', dtz: 0, moves: [{ uci: 'e6e5', san: 'Rxe5', category: 'draw', dtz: 0 }] } });
    const result = await playTurn({ position: { ...philidor, fen }, moves: ['e6e5'], lookup: table });
    expect(result).toEqual({ status: 'pass', reason: 'theoretical_draw', userMoves: 1, reply: null });
  });
});

describe('playTurn — mate theme', () => {
  // White: Kf7, Qg5. Black: Kh8. Qg7 mates; Qg6 stalemates.
  const MATE = '7k/5K2/8/6Q1/8/8/8/8 w - - 0 1';
  const mate = { fen: MATE, sideToPlay: 'white' as const, goal: 'mate' as const };
  const table = () => fakeTablebase({
    [MATE]: {
      category: 'win', dtz: 1, moves: [
        { uci: 'g5g7', san: 'Qg7#', category: 'loss', dtz: 0 },
        { uci: 'g5g6', san: 'Qg6', category: 'draw', dtz: 0 },
        { uci: 'g5h5', san: 'Qh5+', category: 'loss', dtz: -2 },
      ],
    },
  });

  it('checkmate passes', async () => {
    expect(await playTurn({ position: mate, moves: ['g5g7'], lookup: table() }))
      .toMatchObject({ status: 'pass', reason: 'checkmate', userMoves: 1 });
  });

  it('stalemate fails as stalemate and shows the winning moves', async () => {
    expect(await playTurn({ position: mate, moves: ['g5g6'], lookup: table() })).toMatchObject({
      status: 'fail', reason: 'stalemate', played: 'Qg6', alternatives: ['Qg7#', 'Qh5+'],
    });
  });
});
