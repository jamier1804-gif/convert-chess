import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import * as S from './detect';

const game = (fen: string) => new Chess(fen);
const squares = (found: S.Located[]) => found.map((p) => p.square).sort();
const quiet = (c: S.Classifier, fen: string, uci: string) => c(new Chess(fen), ['-', uci]);

describe('pawn structure', () => {
  it('finds an isolated pawn, and only that one', () => {
    const g = game('4k3/pp3ppp/8/8/3P4/8/PP3PPP/4K3 w - - 0 1');
    expect(squares(S.isolatedPawns(g, 'w'))).toEqual(['d4']);
    expect(S.isolatedPawns(g, 'b')).toEqual([]);
  });

  it('finds doubled pawns', () => {
    const g = game('4k3/pppp1ppp/8/8/8/2P5/PPP2PPP/4K3 w - - 0 1');
    expect(squares(S.doubledPawns(g, 'w'))).toEqual(['c2', 'c3']);
    expect(S.doubledPawns(g, 'b')).toEqual([]);
  });

  it('finds a passed pawn: nothing ahead of it on its file or the next', () => {
    const g = game('4k3/2pppppp/8/P7/8/8/2PPPPPP/4K3 w - - 0 1');
    expect(squares(S.passedPawns(g, 'w'))).toEqual(['a5']);
    expect(S.passedPawns(g, 'b')).toEqual([]);
  });

  it('finds a backward pawn: its neighbours moved on and an enemy pawn covers the square in front', () => {
    const g = game('4k3/ppp2ppp/8/4p3/2P1P3/3P4/PP3PPP/4K3 w - - 0 1');
    expect(squares(S.backwardPawns(g, 'w'))).toEqual(['d3']);
    expect(S.backwardPawns(g, 'b')).toEqual([]);
  });

  it('does not call a pawn backward when the square in front of it is blocked, or an enemy pawn is on its file', () => {
    // White d4 faces a black pawn on d5: that is a blocked pawn, not a backward one.
    expect(S.backwardPawns(game('4k3/ppp2ppp/4p3/3p4/2PPP3/8/PP3PPP/4K3 w - - 0 1'), 'w')).toEqual([]);
  });

  it('does not call an isolated pawn backward', () => {
    expect(S.backwardPawns(game('4k3/pp3ppp/8/4p3/3P4/8/PP3PPP/4K3 w - - 0 1'), 'w')).toEqual([]);
  });
});

describe('squares and pieces', () => {
  it('finds an outpost: supported by a pawn, and no enemy pawn can ever attack it', () => {
    const g = game('4k3/pp3ppp/3p4/8/2P5/5N2/PP3PPP/4K3 w - - 0 1');
    expect(S.outposts(g, 'w')).toEqual(['d5']);
    expect(S.outposts(g, 'b')).toEqual([]);
  });

  it('does not call a square an outpost while an enemy pawn could still attack it', () => {
    // The black pawn on c7 can come to c6 and attack d5.
    expect(S.outposts(game('4k3/ppp2ppp/3p4/8/2P5/5N2/PP3PPP/4K3 w - - 0 1'), 'w')).not.toContain('d5');
  });

  it('finds open files', () => {
    expect(S.openFiles(game('3rk3/ppp1pppp/8/8/8/8/PPP1PPPP/3RK3 w - - 0 1'))).toEqual(['d']);
    expect(S.openFiles(game('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'))).toEqual([]);
  });

  it('finds a bad bishop: most of its side\'s pawns stand on its colour', () => {
    const g = game('2b1k3/1p1p1p1p/4p1p1/8/8/3P4/PPP2PP1/4K3 w - - 0 1');
    expect(squares(S.badBishops(g, 'b'))).toEqual(['c8']);
    expect(S.pawnsOnColourOf(g, { square: 'c8', type: 'b', color: 'b' })).toBe(6);
  });

  it('does not call a bishop bad when its pawns are on the other colour', () => {
    expect(S.badBishops(game('2b1k3/p1p1p1p1/8/8/8/8/PPP2PP1/4K3 w - - 0 1'), 'b')).toEqual([]);
  });
});

describe('spot-it questions', () => {
  it('asks for the one isolated pawn, with the reason', () => {
    const q = S.spotIsolated(game('4k3/pp3ppp/8/8/3P4/8/PP3PPP/4K3 w - - 0 1'));
    expect(q).toMatchObject({ answers: ['d4'], side: 'w', prompt: 'Find the isolated pawn.' });
    expect(q?.note).toBe('The White pawn on d4 is isolated: White has no pawns on the c or e-file to protect it.');
  });

  it('asks nothing when there is more than one answer, or too few pawns to be a real position', () => {
    expect(S.spotIsolated(game('4k3/8/8/8/3P4/8/8/4K3 w - - 0 1'))).toBeNull();
    expect(S.spotIsolated(game('4k3/p4p2/8/8/3P4/8/P4P2/4K3 w - - 0 1'))).toBeNull();
  });

  it('asks for doubled pawns, passed pawns and backward pawns', () => {
    expect(S.spotDoubled(game('4k3/pppp1ppp/8/8/8/2P5/PPP2PPP/4K3 w - - 0 1'))?.answers).toEqual(['c2', 'c3']);
    expect(S.spotPassed(game('4k3/2pppppp/8/P7/8/8/2PPPPPP/4K3 w - - 0 1'))?.answers).toEqual(['a5']);
    expect(S.spotBackward(game('4k3/ppp2ppp/8/4p3/2P1P3/3P4/PP3PPP/4K3 w - - 0 1'))?.answers).toEqual(['d3']);
  });

  it('asks for an outpost, the open file and the bad bishop', () => {
    expect(S.spotOutpost(game('4k3/pp3ppp/3p4/8/2P5/5N2/PP3PPP/4K3 w - - 0 1'))?.answers).toEqual(['d5']);
    const file = S.spotOpenFile(game('3rk3/ppp1pppp/8/8/8/8/PPP1PPPP/3RK3 w - - 0 1'));
    expect(file?.answers).toHaveLength(8);
    expect(file?.answers.every((s) => s[0] === 'd')).toBe(true);
    expect(S.spotBadBishop(game('2b1k3/1p1p1p1p/4p1p1/8/8/3P4/PPP2PP1/4K3 w - - 0 1'))?.note)
      .toBe('The Black bishop on c8 is hemmed in by its own pawns: 6 of Black\'s 6 pawns stand on squares of its colour, and it has nowhere to go.');
  });
});

describe('quiet-move puzzles', () => {
  it('names a knight going to an outpost', () => {
    expect(quiet(S.knightToOutpost, '4k3/pp3ppp/3p4/8/1NP5/8/PP3PPP/4K3 w - - 0 1', 'b4d5'))
      .toBe('Nd5 puts the knight on d5, an outpost: a pawn supports it and no Black pawn can attack it.');
  });

  it('is not an outpost move when the knight captures or gives check', () => {
    expect(quiet(S.knightToOutpost, '4k3/pp3ppp/3p4/8/1NP5/8/PP3PPP/4K3 w - - 0 1', 'b4a6')).toBeNull();
  });

  it('names a rook going to an open file', () => {
    expect(quiet(S.rookToOpenFile, '3rk3/ppp1pppp/8/8/8/8/PPP1PPPP/R3K3 w - - 0 1', 'a1d1')).toBe('Rd1 puts the rook on the open d-file, where no pawn can block it.');
  });

  it('is not an open-file move onto a file with a pawn on it', () => {
    expect(quiet(S.rookToOpenFile, '3rk3/ppp1pppp/8/8/8/8/PPP1PPPP/R3K3 w - - 0 1', 'a1b1')).toBeNull();
  });

  it('names a rook on the seventh rank attacking pawns', () => {
    expect(quiet(S.rookToSeventh, '6k1/1p3p2/8/8/8/8/PPP2PPP/3R2K1 w - - 0 1', 'd1d7'))
      .toBe('Rd7 puts the rook on the seventh rank, where it attacks the pawns on b7 and f7.');
  });
});

describe('bishop mobility', () => {
  it('counts the squares a bishop reaches, a capture included, and stops at its own pieces', () => {
    // Bishop d4: takes on e5 (1), runs up to a7 (3) and down to g1 (3), and gets to c3 before its own pawn on b2 (1).
    const g = game('4k3/8/8/4p3/3B4/8/1P6/4K3 w - - 0 1');
    expect(S.bishopMobility(g, { square: 'd4', type: 'b', color: 'w' })).toBe(8);
  });

  it('does not call an active bishop bad, however many pawns share its colour', () => {
    // A black bishop on c5 with open diagonals and four pawns on its colour.
    expect(S.badBishops(game('5r1k/pp4pp/5p2/1Bb1p3/8/7P/1PP3P1/4K3 b - - 0 1'), 'b')).toEqual([]);
  });
});

describe('pawn breaks and passed pawns', () => {
  const run = (c: S.Classifier, fen: string, ...ours: string[]) => c(new Chess(fen), ['a1a1', ...ours.flatMap((m, i) => (i ? ['a1a1', m] : [m]))]);
  it('names a pawn break that attacks an enemy pawn', () => {
    // 1.e4 d5 position: White to play c4? No: a quiet pawn move whose new square attacks a pawn: c4 attacks d5.
    expect(run(S.pawnBreak, '4k3/8/8/3p4/8/8/2P5/4K3 w - - 0 1', 'c2c4'))
      .toBe('c4 is a pawn break: the pawn attacks the pawn on d5, so the structure has to change.');
  });
  it('is not a pawn break when the pawn attacks nothing', () => {
    expect(run(S.pawnBreak, '4k3/8/8/3p4/8/8/2P5/4K3 w - - 0 1', 'c2c3')).toBeNull();
  });
  it('names the push of a passed pawn, and not of a pawn that can be stopped', () => {
    expect(run(S.pushPassedPawn, '4k3/8/8/8/8/8/P7/4K3 w - - 0 1', 'a2a4')).toBe('a4 pushes the passed pawn: no Black pawn can stop it, so only a piece can.');
    expect(run(S.pushPassedPawn, '4k3/1p6/8/8/8/8/P7/4K3 w - - 0 1', 'a2a4')).toBeNull();
  });
});
