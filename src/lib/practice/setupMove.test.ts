import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { setupMove } from './setupMove';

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

  it('skips positions with castling rights or an en passant square', () => {
    expect(setupMove('4k3/8/8/8/8/8/8/R3K3 w Q - 0 1', 'white')).toBeNull();
    expect(setupMove('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'white')).toBeNull();
  });
});
