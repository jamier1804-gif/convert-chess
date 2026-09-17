import { describe, it, expect } from 'vitest';
import { analyzeGame, pieceCount, ENDGAME_PIECE_MAX } from './endgame';
import { parseNdjsonGames, lichessLineToRawGame } from './lichess';
import type { RawGame } from './types';

// Fixtures: legal games generated with chess.js (see the header comment in
// endgame.ts for how the boundary is defined). Entry data is precomputed.
const G1_PGN =
  '[Event "Rated rapid game"]\n[Site "https://lichess.org/G1"]\n[White "opp"]\n[Black "me"]\n[Result "1-0"]\n\n1. g3 Nc6 2. f3 Na5 3. Nh3 b5 4. d3 h6 5. Bxh6 Rxh6 6. Nf4 Rxh2 7. Rxh2 Bb7 8. c4 Bc6 9. cxb5 Bxb5 10. Qb3 Nxb3 11. axb3 Nh6 12. Rxh6 Ba4 13. Rxa4 gxh6 14. Rxa7 Rxa7 15. e4 Qa8 16. Nh3 Qxe4+ 17. fxe4 h5 18. Ke2 Ra3 19. Nxa3 h4 20. Ke3 f5 21. Nb5 hxg3 22. exf5 c5 23. Be2 e5 24. fxe6 Kd8 25. Nc7 Kxc7 26. exd7 Kxd7 27. Ng5 Bg7 28. Bg4+ Kc7 29. Bf5 Bxb2 30. Kf3 Kb6 31. Kxg3 Bc3 32. Be4 Kb5 33. Nh3 Kb6 34. Bh7 Bf6 35. Kf2 Kc7 36. Ng1 Bg7 37. Be4 Bc3 38. Bg6 Ba1 39. Nh3 Bf6 40. Bf7 Kd7 1-0';

const G2_PGN =
  '[Event "Rated classical game"]\n[Site "https://lichess.org/G2"]\n[White "me"]\n[Black "opp"]\n[Result "1/2-1/2"]\n\n1. h3 b6 2. c3 d5 3. Qa4+ Qd7 4. Qxa7 Bb7 5. Qa5 bxa5 6. f3 Qxh3 7. Rxh3 Ra7 8. f4 Kd7 9. Rxh7 c5 10. Rxg7 Bxg7 11. b4 axb4 12. cxb4 Bf6 13. bxc5 Bxa1 14. g4 Rxa2 15. c6+ Kc7 16. Na3 Na6 17. cxb7 Nc5 18. d4 Bxd4 19. Bg2 Nxb7 20. Nf3 Rxa3 21. Bxa3 Nd6 22. Nxd4 Nf5 23. Bd6+ exd6 24. Bxd5 Rh6 25. Nxf5 Rh8 26. Bxf7 Kc6 27. Nxd6 Kxd6 28. Bxg8 Rxg8 29. e3 Rxg4 30. f5 Rf4 31. Kd2 Rxf5 32. Kd1 Ke7 33. Kc2 Rf1 34. Kb2 Rf7 35. Ka3 Rh7 36. e4 Kd8 37. Kb3 Rh3+ 38. Kb2 Rc3 39. Kxc3 Ke8 40. Kb2 Ke7 1/2-1/2';

const G3_PGN =
  '[Event "Rated rapid game"]\n[Site "https://lichess.org/G3"]\n[White "opp"]\n[Black "me"]\n[Result "0-1"]\n\n1. b4 g5 2. a4 f5 3. Ra3 d5 4. Rg3 d4 5. Rxg5 c6 6. Rxg8 Qd5 7. g3 Qxg8 8. Bh3 Qf7 9. Bg4 fxg4 10. a5 Kd8 11. h3 Qxf2+ 12. Kxf2 gxh3 13. Nxh3 Bxh3 14. Rxh3 b6 15. Rxh7 bxa5 16. e4 axb4 17. Rxh8 Ke8 18. Ke2 e6 19. Rxf8+ Kd7 20. Rxb8 Rxb8 21. Nc3 Kc7 22. Qg1 Rh8 23. Qxd4 bxc3 24. dxc3 Rg8 25. Qf2 Rxg3 26. Qxg3+ Kb6 27. Qg8 Kb5 28. Qxe6 a5 29. Kf2 Kb6 30. Ba3 Ka7 31. Qxc6 a4 32. Qxa4+ Kb6 33. Bb2 Kb7 34. Qa3 Kb8 35. Qa7+ Kxa7 36. Ba3 Kb8 37. Kf1 Kc8 38. Kg2 Kb7 39. Kg1 Kc7 40. Kf1 Kd7 0-1';

// Never drops to <= 12 pieces.
const MIDDLEGAME_PGN =
  '[Event "Rated rapid game"]\n[Site "https://lichess.org/M1"]\n[White "me"]\n[Black "opp"]\n[Result "*"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O *';

function raw(pgn: string, over: Partial<RawGame> = {}): RawGame {
  return {
    platform: 'lichess', id: 'x', url: 'https://lichess.org/x', speed: 'rapid',
    rated: true, pgn, white: 'opp', black: 'me', winner: null, playedAt: null,
    ...over,
  };
}

describe('pieceCount', () => {
  it('counts pieces in the FEN board field', () => {
    expect(pieceCount('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toBe(32);
    expect(pieceCount('8/5k2/8/4K3/8/8/5P2/8 w - - 0 1')).toBe(3);
  });
});

describe('analyzeGame — endgame detection', () => {
  it('finds the entry ply where the board crosses the boundary', () => {
    const a = analyzeGame(raw(G1_PGN, { white: 'opp', black: 'me', winner: 'white' }), 'me');
    expect(a.playerColor).toBe('black');
    expect(a.playerResult).toBe('loss');
    expect(a.reachedEndgame).toBe(true);
    expect(a.endgame!.pieceCount).toBeLessThanOrEqual(ENDGAME_PIECE_MAX);
    expect(a.endgame!.moveNumber).toBe(25);
    expect(a.endgame!.enteredVia).toBe('Kxc7');
    expect(a.endgame!.category).toBe('minor');
  });

  it('classifies a rook ending and reads a draw result', () => {
    const a = analyzeGame(raw(G2_PGN, { white: 'me', black: 'opp', winner: null }), 'me');
    expect(a.playerColor).toBe('white');
    expect(a.playerResult).toBe('draw');
    expect(a.endgame!.category).toBe('rook');
  });

  it('classifies a queen ending and reads a win', () => {
    const a = analyzeGame(raw(G3_PGN, { white: 'opp', black: 'me', winner: 'black' }), 'me');
    expect(a.playerColor).toBe('black');
    expect(a.playerResult).toBe('win');
    expect(a.endgame!.category).toBe('queen');
  });

  it('reports reachedEndgame:false for a game that stays a middlegame', () => {
    const a = analyzeGame(raw(MIDDLEGAME_PGN, { white: 'me', black: 'opp' }), 'me');
    expect(a.reachedEndgame).toBe(false);
    expect(a.endgame).toBeUndefined();
  });

  it('does not throw on unparseable PGN', () => {
    const a = analyzeGame(raw('not a pgn {{{{', { white: 'me', black: 'opp' }), 'me');
    expect(a.reachedEndgame).toBe(false);
  });
});

describe('lichess NDJSON parsing', () => {
  const line = {
    id: 'abc123',
    rated: true,
    speed: 'rapid',
    createdAt: 1700000000000,
    winner: 'white',
    players: { white: { user: { name: 'Alice' } }, black: { user: { name: 'Bob' } } },
    pgn: '[Event "Rated rapid game"]\n\n1. e4 e5 1-0',
  };

  it('maps a line to a RawGame', () => {
    const g = lichessLineToRawGame(line)!;
    expect(g.id).toBe('abc123');
    expect(g.url).toBe('https://lichess.org/abc123');
    expect(g.white).toBe('alice');
    expect(g.black).toBe('bob');
    expect(g.winner).toBe('white');
    expect(g.speed).toBe('rapid');
    expect(g.playedAt).toBe('2023-11-14T22:13:20.000Z');
  });

  it('parses an NDJSON body and skips blanks / junk', () => {
    const body = `${JSON.stringify(line)}\n\n{bad json\n${JSON.stringify({ ...line, id: 'def456' })}\n`;
    const games = parseNdjsonGames(body);
    expect(games.map((g) => g.id)).toEqual(['abc123', 'def456']);
  });

  it('returns null for a line with no pgn or no players', () => {
    expect(lichessLineToRawGame({ id: 'x' })).toBeNull();
    expect(lichessLineToRawGame({ pgn: 'x', players: {} })).toBeNull();
  });
});
