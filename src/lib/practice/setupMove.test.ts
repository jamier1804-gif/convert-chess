import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { setupCandidates, setupMove, verifiedSetupMove } from './setupMove';
import type { LookupFn } from './turn';

const board = (fen: string) => fen.split(' ')[0];

describe('setupMove', () => {
  it('opens one opponent move earlier and lands exactly on the stored position', () => {
    const fen = '3K4/1k1P4/8/8/r7/2R5/8/8 w - - 0 1'; // Lucena, White (learner) to move
    const setup = setupMove(fen, 'white')!;
    expect(setup).not.toBeNull();
    const game = new Chess(setup.fen);
    expect(game.turn()).toBe('b');
    game.move({ from: setup.uci.slice(0, 2), to: setup.uci.slice(2, 4) });
    expect(board(game.fen())).toBe(board(fen));
    expect(game.turn()).toBe('w');
  });

  it('is the same move every time for the same position', () => {
    const fen = '8/8/8/3k4/8/8/2K5/7Q w - - 0 1';
    expect(setupMove(fen, 'white')).toEqual(setupMove(fen, 'white'));
  });

  it('does nothing when the opponent is already to move', () => {
    expect(setupMove('3K4/1k1P4/8/8/r7/2R5/8/8 b - - 0 1', 'white')).toBeNull();
  });

  it('never has the opponent turn down a free capture', () => {
    // Black king next to an undefended white pawn: any retreat would have ignored Kxf4-style grabs.
    const fen = '8/8/8/8/4kP2/8/8/2K5 w - - 0 1';
    const setup = setupMove(fen, 'white');
    if (setup) expect(new Chess(setup.fen).moves({ verbose: true }).some((m) => m.captured)).toBe(false);
  });

  it('can step a pawn back when that was the only way in (a pawn check)', () => {
    // Black (learner) in check from the d6 pawn: it must just have been pushed.
    const fen = '8/4k3/3P4/2K5/8/8/8/8 b - - 0 1';
    const setup = setupMove(fen, 'black');
    expect(setup?.uci).toBe('d5d6');
  });

  it('prefers a natural pawn push so a rating position shows the opponent’s last move', () => {
    const fen = '8/8/8/1P6/3k1K2/8/8/8 b - - 0 1';
    expect(setupCandidates(fen, 'black')[0]?.uci).toBe('b4b5');
  });

  it('skips positions with castling rights or an en passant square', () => {
    expect(setupMove('4k3/8/8/8/8/8/8/R3K3 w Q - 0 1', 'white')).toBeNull();
    expect(setupMove('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'white')).toBeNull();
  });
});

describe('verifiedSetupMove', () => {
  // Lucena, White (learner) to move: every candidate is a Black move into it.
  const fen = '3K4/1k1P4/8/8/r7/2R5/8/8 w - - 0 1';
  const candidates = setupCandidates(fen, 'white');
  /** A tablebase where the listed moves draw for Black and every other move loses. */
  const tablebase = (drawing: string[]): LookupFn => async (prior) => ({
    category: 'draw', dtz: 0,
    moves: candidates.filter((c) => c.fen === prior).map((c) => ({ uci: c.uci, category: drawing.includes(c.uci) ? 'draw' : 'win', dtz: 1 }))
      .concat({ uci: 'a1a2', category: 'draw', dtz: 0 }),
  });

  it('keeps the preferred move when the tablebase says it was one of the best', async () => {
    expect(candidates.length).toBeGreaterThan(1);
    expect(await verifiedSetupMove(fen, 'white', tablebase([candidates[0].uci]))).toEqual(candidates[0]);
  });

  it('skips a move that threw away the opponent’s draw', async () => {
    expect(await verifiedSetupMove(fen, 'white', tablebase([candidates[1].uci]))).toEqual(candidates[1]);
  });

  it('starts without a setup move when none checks out or the tablebase is down', async () => {
    expect(await verifiedSetupMove(fen, 'white', tablebase([]))).toBeNull();
    expect(await verifiedSetupMove(fen, 'white', async () => { throw new Error('down'); })).toBeNull();
  });
});
