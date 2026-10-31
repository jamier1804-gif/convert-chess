import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import {
  DRAW_HOLD_MOVES,
  MOVE_CAP,
  afterComputerMove,
  afterUserMove,
  boardFacts,
  type BoardFacts,
} from './finish';

const facts = (overrides: Partial<BoardFacts> = {}): BoardFacts => ({
  checkmate: false,
  stalemate: false,
  insufficientMaterial: false,
  threefoldRepetition: false,
  attackerPawns: 1,
  defenderRooks: 1,
  attackerQueens: 0,
  defenderBare: false,
  ...overrides,
});

describe('afterUserMove — mate themes', () => {
  // A bare king: no rook and no attacking pawn, which win themes read as finished.
  const base = { goal: 'mate' as const, outcomeAfter: 'win' as const, userMoves: 5, promoted: false, facts: facts({ attackerPawns: 0, defenderRooks: 0 }) };

  it('keeps going against a bare king until it is mate', () => {
    expect(afterUserMove(base)).toEqual({ status: 'continue' });
  });

  it('passes only on checkmate', () => {
    expect(afterUserMove({ ...base, facts: { ...base.facts, checkmate: true } })).toEqual({ status: 'pass', reason: 'checkmate' });
  });

  it('names stalemate rather than a generic result change', () => {
    expect(afterUserMove({ ...base, outcomeAfter: 'draw', facts: { ...base.facts, stalemate: true } }))
      .toEqual({ status: 'fail', reason: 'stalemate' });
  });

  it('fails when a piece is left for the king to take', () => {
    expect(afterUserMove({ ...base, outcomeAfter: 'draw' })).toEqual({ status: 'fail', reason: 'result_changed' });
  });

  it('fails on repetition and at the move cap', () => {
    expect(afterUserMove({ ...base, facts: { ...base.facts, threefoldRepetition: true } })).toEqual({ status: 'fail', reason: 'repetition' });
    expect(afterUserMove({ ...base, userMoves: MOVE_CAP })).toEqual({ status: 'fail', reason: 'move_cap' });
  });

  it('a computer move never settles it except by repetition', () => {
    expect(afterComputerMove('mate', base.facts)).toEqual({ status: 'continue' });
    expect(afterComputerMove('mate', { ...base.facts, threefoldRepetition: true })).toEqual({ status: 'fail', reason: 'repetition' });
  });
});

describe('afterUserMove — pawn endings (promote)', () => {
  // No rooks anywhere: a win theme would read this as "rook won" at once.
  const base = { goal: 'promote' as const, outcomeAfter: 'win' as const, userMoves: 3, promoted: false, facts: facts({ defenderRooks: 0 }) };

  it('keeps going until the pawn promotes', () => {
    expect(afterUserMove(base)).toEqual({ status: 'continue' });
    expect(afterUserMove({ ...base, promoted: true })).toEqual({ status: 'pass', reason: 'promoted' });
  });

  it('fails when the win slips, on repetition and at the cap', () => {
    expect(afterUserMove({ ...base, outcomeAfter: 'draw' })).toEqual({ status: 'fail', reason: 'result_changed' });
    expect(afterUserMove({ ...base, facts: { ...base.facts, threefoldRepetition: true } })).toEqual({ status: 'fail', reason: 'repetition' });
    expect(afterUserMove({ ...base, userMoves: MOVE_CAP })).toEqual({ status: 'fail', reason: 'move_cap' });
  });

  it('a computer move does not end it', () => {
    expect(afterComputerMove('promote', base.facts)).toEqual({ status: 'continue' });
  });
});

describe('afterUserMove — queen against pawn (win-pawn)', () => {
  const base = { goal: 'win-pawn' as const, outcomeAfter: 'win' as const, userMoves: 4, promoted: false, facts: facts({ attackerPawns: 0, defenderRooks: 0, attackerQueens: 1 }) };

  it('passes once their pawn is gone and it still wins', () => {
    expect(afterUserMove(base)).toEqual({ status: 'continue' });
    expect(afterUserMove({ ...base, facts: { ...base.facts, defenderBare: true } })).toEqual({ status: 'pass', reason: 'pawn_won' });
  });

  it('fails if the pawn is allowed to promote into a draw', () => {
    expect(afterUserMove({ ...base, outcomeAfter: 'draw' })).toEqual({ status: 'fail', reason: 'result_changed' });
  });
});

describe('draw themes after a pawn race', () => {
  it('an attacker that promoted has not run out of attack', () => {
    const queened = facts({ attackerPawns: 0, attackerQueens: 1, defenderRooks: 0 });
    expect(afterComputerMove('draw', queened)).toEqual({ status: 'continue' });
    expect(afterComputerMove('draw', { ...queened, attackerQueens: 0 })).toEqual({ status: 'pass', reason: 'theoretical_draw' });
  });
});

describe('afterUserMove — win themes', () => {
  const base = { goal: 'win' as const, outcomeAfter: 'win' as const, userMoves: 5, promoted: false, facts: facts() };

  it('continues while the win is kept', () => {
    expect(afterUserMove(base)).toEqual({ status: 'continue' });
  });

  it('fails immediately when a move turns the win into a draw', () => {
    expect(afterUserMove({ ...base, outcomeAfter: 'draw' })).toEqual({ status: 'fail', reason: 'result_changed' });
  });

  it('fails a promotion that throws the win away (e.g. stalemate)', () => {
    expect(afterUserMove({ ...base, outcomeAfter: 'draw', promoted: true, facts: facts({ stalemate: true }) }))
      .toEqual({ status: 'fail', reason: 'stalemate' });
    expect(afterUserMove({ ...base, outcomeAfter: 'draw', promoted: true }))
      .toEqual({ status: 'fail', reason: 'result_changed' });
  });

  it('passes on promotion while still winning', () => {
    expect(afterUserMove({ ...base, promoted: true })).toEqual({ status: 'pass', reason: 'promoted' });
  });

  it('passes when the defender no longer has a rook and it is still won', () => {
    expect(afterUserMove({ ...base, facts: facts({ defenderRooks: 0 }) })).toEqual({ status: 'pass', reason: 'rook_won' });
  });

  it('passes on checkmate', () => {
    expect(afterUserMove({ ...base, facts: facts({ checkmate: true }) })).toEqual({ status: 'pass', reason: 'checkmate' });
  });

  it('fails on threefold repetition, which is a draw by rule', () => {
    expect(afterUserMove({ ...base, facts: facts({ threefoldRepetition: true }) })).toEqual({ status: 'fail', reason: 'repetition' });
  });

  it('fails at the move cap', () => {
    expect(afterUserMove({ ...base, userMoves: MOVE_CAP })).toEqual({ status: 'fail', reason: 'move_cap' });
    expect(afterUserMove({ ...base, userMoves: MOVE_CAP - 1 })).toEqual({ status: 'continue' });
  });

  it('a promotion on the last allowed move still passes', () => {
    expect(afterUserMove({ ...base, userMoves: MOVE_CAP, promoted: true })).toEqual({ status: 'pass', reason: 'promoted' });
  });
});

describe('afterUserMove — draw themes', () => {
  const base = { goal: 'draw' as const, outcomeAfter: 'draw' as const, userMoves: 3, promoted: false, facts: facts() };

  it('continues while the draw is held', () => {
    expect(afterUserMove(base)).toEqual({ status: 'continue' });
  });

  it('fails immediately when a move turns the draw into a loss', () => {
    expect(afterUserMove({ ...base, outcomeAfter: 'loss' })).toEqual({ status: 'fail', reason: 'result_changed' });
  });

  it('accepts a move that improves a draw to a win', () => {
    expect(afterUserMove({ ...base, outcomeAfter: 'win' })).toEqual({ status: 'continue' });
  });

  it(`passes after holding for ${DRAW_HOLD_MOVES} moves`, () => {
    expect(afterUserMove({ ...base, userMoves: DRAW_HOLD_MOVES })).toEqual({ status: 'pass', reason: 'held' });
    expect(afterUserMove({ ...base, userMoves: DRAW_HOLD_MOVES - 1 })).toEqual({ status: 'continue' });
  });

  it('respects a custom hold length', () => {
    expect(afterUserMove({ ...base, userMoves: 4, holdMoves: 4 })).toEqual({ status: 'pass', reason: 'held' });
  });

  it('passes early on a theoretical draw', () => {
    for (const f of [
      facts({ attackerPawns: 0 }),
      facts({ stalemate: true }),
      facts({ insufficientMaterial: true }),
      facts({ threefoldRepetition: true }),
    ]) {
      expect(afterUserMove({ ...base, facts: f })).toEqual({ status: 'pass', reason: 'theoretical_draw' });
    }
  });

  it('a losing move fails even if the attacker has no pawns left', () => {
    expect(afterUserMove({ ...base, outcomeAfter: 'loss', facts: facts({ attackerPawns: 0 }) }))
      .toEqual({ status: 'fail', reason: 'result_changed' });
  });
});

describe('afterComputerMove', () => {
  it('passes a draw theme when the attacker gives up its last pawn', () => {
    expect(afterComputerMove('draw', facts({ attackerPawns: 0 }))).toEqual({ status: 'pass', reason: 'theoretical_draw' });
  });

  it('passes a win theme when the defender gives up its rook', () => {
    expect(afterComputerMove('win', facts({ defenderRooks: 0 }))).toEqual({ status: 'pass', reason: 'rook_won' });
  });

  it('fails a win theme when the computer completes a threefold repetition', () => {
    expect(afterComputerMove('win', facts({ threefoldRepetition: true }))).toEqual({ status: 'fail', reason: 'repetition' });
  });

  it('otherwise continues', () => {
    expect(afterComputerMove('win', facts())).toEqual({ status: 'continue' });
    expect(afterComputerMove('draw', facts())).toEqual({ status: 'continue' });
  });
});

describe('boardFacts', () => {
  it('counts the attacker pawns and defender rooks', () => {
    const game = new Chess('6K1/3k2P1/8/8/8/8/r4R2/8 w - - 0 1');
    expect(boardFacts(game, 'white')).toMatchObject({ attackerPawns: 1, defenderRooks: 1, checkmate: false });
  });

  it('works for a black attacker', () => {
    const game = new Chess('8/8/R3r3/8/8/8/5p1K/5k2 b - - 0 1');
    expect(boardFacts(game, 'black')).toMatchObject({ attackerPawns: 1, defenderRooks: 1 });
  });

  it('sees stalemate', () => {
    const game = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    expect(boardFacts(game, 'white').stalemate).toBe(true);
  });
});

describe('afterUserMove — quick rounds (keepMoves)', () => {
  const win = { goal: 'win' as const, outcomeAfter: 'win' as const, promoted: false, facts: facts(), keepMoves: 3 };

  it('passes once the result has been kept for the round\'s moves', () => {
    expect(afterUserMove({ ...win, userMoves: 2 })).toEqual({ status: 'continue' });
    expect(afterUserMove({ ...win, userMoves: 3 })).toEqual({ status: 'pass', reason: 'kept' });
  });

  it('still fails a move that throws the result away on the last move', () => {
    expect(afterUserMove({ ...win, userMoves: 3, outcomeAfter: 'draw' })).toEqual({ status: 'fail', reason: 'result_changed' });
  });

  it('a quick hold passes after its own count, not the full DRAW_HOLD_MOVES', () => {
    const hold = { goal: 'draw' as const, outcomeAfter: 'draw' as const, promoted: false, facts: facts(), keepMoves: 3 };
    expect(afterUserMove({ ...hold, userMoves: 3 })).toEqual({ status: 'pass', reason: 'kept' });
    expect(afterUserMove({ ...hold, userMoves: 3, outcomeAfter: 'loss' })).toEqual({ status: 'fail', reason: 'result_changed' });
  });
});
