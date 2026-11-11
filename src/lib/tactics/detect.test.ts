import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import * as D from './detect';

// Each case is the position the learner sees (our move next) and the solution
// as the puzzle data gives it: a setup move first, which the detectors skip.
const solve = (fen: string, ...ours: string[]) => ['a1a1', ...ours.flatMap((m, i) => (i ? ['a1a1', m] : [m]))];
const run = (c: D.Classifier, fen: string, ...ours: string[]) => c(new Chess(fen), solve(fen, ...ours));

describe('fork', () => {
  it('names both targets when the moved piece attacks two', () => {
    expect(run(D.fork(['n']), '8/2r3k1/8/8/3N4/8/8/4K3 w - - 0 1', 'd4e6')).toBe('Ne6+ forks the rook on c7 and the king on g7. They can only save one.');
  });
  it('is not a fork by a different piece', () => {
    expect(run(D.fork(['p']), '8/2r3k1/8/8/3N4/8/8/4K3 w - - 0 1', 'd4e6')).toBeNull();
  });
  it('is not a fork when only one thing is attacked', () => {
    expect(run(D.fork(['n']), '8/6k1/8/8/3N4/8/8/4K3 w - - 0 1', 'd4e6')).toBeNull();
  });
});

describe('pins and skewers', () => {
  it('pins a piece to the king', () => {
    expect(run(D.pin(true), '4k3/8/2n5/8/8/3B4/8/4K3 w - - 0 1', 'd3b5')).toBe('Bb5 pins the knight on c6 to the king on e8. It cannot legally move.');
  });
  it('pins a piece to a queen, and is not an absolute pin', () => {
    const fen = '4q1k1/8/2n5/8/8/3B4/8/K7 w - - 0 1';
    expect(run(D.pin(false), fen, 'd3b5')).toBe('Bb5 pins the knight on c6 to the queen on e8. If it moves, you win the queen.');
    expect(run(D.pin(true), fen, 'd3b5')).toBeNull();
  });
  it('skewers a king with a queen behind it', () => {
    expect(run(D.skewer, 'q7/8/8/k7/8/8/8/1R2K3 w - - 0 1', 'b1a1')).toBe('Ra1+ attacks the king on a5 with the queen on a8 behind it. When the king moves, you take the queen.');
  });
  it('does not call a move a pin when a plain attack is all it does', () => {
    expect(run(D.pin(false), '4q1k1/8/8/8/8/3B4/8/K7 w - - 0 1', 'd3b5')).toBeNull();
  });
});

describe('discovered attacks', () => {
  it('uncovers a check', () => {
    expect(run(D.discoveredCheck, '4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1', 'e4c5')).toBe('Nc5+ moves the knight out of the way and uncovers check from the rook on e1.');
  });
  it('uncovers an attack on a queen', () => {
    expect(run(D.discoveredAttack, '4q1k1/8/8/8/4N3/8/8/4R1K1 w - - 0 1', 'e4c5')).toBe('Nc5 moves the knight out of the way, so the rook on e1 now attacks the queen on e8.');
  });
  it('is a double check, not a discovered one, when the moved piece checks too', () => {
    const fen = '4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1';
    expect(run(D.discoveredCheck, fen, 'e4f6')).toBeNull();
    expect(run(D.doubleCheck, fen, 'e4f6')).toBe('Nf6+ gives check with two pieces at once: the knight on f6 and the rook on e1. The king has to move.');
  });
});

describe('removing the defender', () => {
  const fen = '4k3/3q4/8/4n3/8/8/1B6/3RK3 w - - 0 1';
  it('takes the guard, then the piece it guarded', () => {
    expect(run(D.removeDefender, fen, 'b2e5', 'd1d7')).toBe('Bxe5 takes the knight on e5, which was defending the queen on d7. Now it can be won.');
  });
  it('is not that if the second capture is of something it never guarded', () => {
    expect(run(D.removeDefender, '4k3/3q4/8/4n3/8/8/1B6/3RK3 w - - 0 1', 'b2e5', 'd1d8')).toBeNull();
  });
});

describe('mates', () => {
  it('finds a back-rank mate in one', () => {
    expect(run(D.backRankMate(1), '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8')).toBe('Ra8# is checkmate. The king cannot escape: its own pieces fill the row in front of it.');
  });
  it('is not a back-rank mate of a different length', () => {
    expect(run(D.backRankMate(3), '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8')).toBeNull();
  });
  it('is not a back-rank mate when the king could step out', () => {
    expect(run(D.backRankMate(1), '6k1/5p2/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8')).toBeNull();
  });
  it('finds a smothered mate', () => {
    expect(run(D.smotheredMate, '6rk/6pp/8/6N1/8/8/8/4K3 w - - 0 1', 'g5f7')).toBe('Nf7# is checkmate. The king has no escape: its own pieces fill every square around it.');
  });
  it('is not a smothered mate when a rook gives the mate', () => {
    expect(run(D.smotheredMate, '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8')).toBeNull();
  });
  it('accepts any checkmate, and nothing that is not', () => {
    expect(run(D.checkmate, '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8')).toBe('Ra8# is checkmate.');
    expect(run(D.checkmate, '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a7')).toBeNull();
  });
});

describe('fork and checkmate', () => {
  it('does not call a checkmating move a fork', () => {
    // Nf7 would fork nothing here; this knight move is mate on the king, with a rook also attacked.
    expect(run(D.fork(['n']), '6rk/6pp/8/6N1/8/8/8/4K3 w - - 0 1', 'g5f7')).toBeNull();
  });
});

describe('hanging pieces', () => {
  it('takes a piece nothing defends', () => {
    expect(run(D.hangingPiece, '4k3/8/8/3b4/8/8/8/3RK3 w - - 0 1', 'd1d5')).toBe('Rxd5 takes the bishop on d5, and nothing defends it. A free bishop.');
  });
  it('is not free when something defends it', () => {
    expect(run(D.hangingPiece, '4k3/8/2p5/3b4/8/8/8/3RK3 w - - 0 1', 'd1d5')).toBeNull();
  });
  it('does not count a pawn or a capture of a defended piece', () => {
    expect(run(D.hangingPiece, '4k3/8/8/3p4/8/8/8/3RK3 w - - 0 1', 'd1d5')).toBeNull();
  });
});

describe('trading up', () => {
  it('takes a defended rook with a pawn', () => {
    expect(run(D.tradeUp, '3rk3/8/8/3r4/4P3/8/8/4K3 w - - 0 1', 'e4d5')).toBe('exd5 takes the rook on d5 with the pawn on e4. It is defended, but a pawn is worth less than a rook, so the trade wins material.');
  });
  it('is not a trade up when the captured piece is worth no more', () => {
    expect(run(D.tradeUp, '4k3/8/2r5/3r4/8/8/8/3RK3 w - - 0 1', 'd1d5')).toBeNull();
  });
  it('is not a trade up when nothing defends the piece', () => {
    expect(run(D.tradeUp, '4k3/8/8/3r4/4P3/8/8/4K3 w - - 0 1', 'e4d5')).toBeNull();
  });
});

describe('forced mates', () => {
  const fen = 'r5k1/5ppp/8/8/8/8/3Q4/3R2K1 w - - 0 1';
  const line = ['a1a1', 'd2d8', 'a8d8', 'd1d8'];
  it('is a mate in two when the line ends in mate on our second move', () => {
    expect(D.mateIn(2)(new Chess(fen), line)).toBe('Qd8+ starts a forced mate in two, and Rxd8# is checkmate.');
  });
  it('is not a mate of another length, or a line that does not end in mate', () => {
    expect(D.mateIn(3)(new Chess(fen), line)).toBeNull();
    expect(D.mateIn(2)(new Chess(fen), ['a1a1', 'd2d8', 'a8d8', 'd1d2'])).toBeNull();
  });
});

describe('sacrifice for mate', () => {
  const fen = 'r5k1/5ppp/8/8/8/8/3Q4/3R2K1 w - - 0 1';
  it('names the piece given up when the reply takes it and mate follows', () => {
    expect(D.sacrificeMate(new Chess(fen), ['a1a1', 'd2d8', 'a8d8', 'd1d8'])).toBe('Qd8+ gives up the queen on d8, but the attack ends in checkmate with Rxd8#.');
  });
  it('is not a sacrifice when the reply does not take the piece', () => {
    expect(D.sacrificeMate(new Chess(fen), ['a1a1', 'd2d8', 'g8h8', 'd1d8'])).toBeNull();
  });
});
