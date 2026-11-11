import { describe, expect, it } from 'vitest';
import { lineWords, openingOf, openingReport, withOpening, OTHER } from './openings';
import type { GameRecord, Moment } from './coach';

const lichess = '[Opening "Italian Game: Two Knights Defense"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 *';
const chesscom = '[ECOUrl "https://www.chess.com/openings/Queens-Pawn-Opening-Accelerated-London-System-2...c5-3.c3"]\n\n1. d4 d5 *';

const moment = (over: Partial<Moment> = {}): Moment => ({
  ply: 5, fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', prevFen: 'x', prevUci: 'b8c6', san: 'Bc4', uci: 'f1c4',
  bestSan: 'Bb5', bestUci: 'f1b5', wb: 55, wa: 40, phase: 'opening', theme: 'hung-piece', note: null, ...over,
});
const record = (over: Partial<GameRecord> = {}): GameRecord => ({ t: 0, result: 'loss', peak: 55, m: [moment()], ...over });

describe('openings', () => {
  it('names the family from either site', () => {
    expect(openingOf(lichess)).toBe('Italian Game');
    expect(openingOf(chesscom)).toBe("Queen's Pawn Opening");
    expect(openingOf('1. e4 *')).toBeNull();
    const cc = (slug: string) => openingOf(`[ECOUrl "https://www.chess.com/openings/${slug}"]`);
    expect(cc('Caro-Kann-Defense-2.Nc3-d5')).toBe('Caro-Kann Defense');
    expect(cc('Caro-Kann-Defense...3.d3-dxe4')).toBe('Caro-Kann Defense');
    expect(cc('Semi-Slav-Defense...7.O-O-Be7')).toBe('Semi-Slav Defense');
    expect(cc('Queens-Gambit-Declined-Exchange-Variation-4...exd5')).toBe("Queen's Gambit");
    expect(cc('Nimzowitsch-Larsen-Attack-Modern-Variation')).toBe('Nimzowitsch-Larsen Attack');
  });

  it('keeps the moves that led to an opening mistake', () => {
    const r = withOpening(record(), lichess);
    expect(r.o).toBe('Italian Game');
    expect(r.m[0].line).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
    expect(lineWords(r.m[0].line!)).toBe('1. e4 e5 2. Nf3 Nc6');
  });

  it('counts the same mistake in two games once, as made twice', () => {
    const rows = openingReport([
      ['a', record({ o: 'Italian Game' })],
      ['b', record({ o: 'Italian Game', result: 'win' })],
      ['c', record({ m: [moment({ uci: 'f1e2', san: 'Be2' })] })],
    ]);
    expect(rows.map((r) => [r.name, r.games, r.win, r.loss])).toEqual([['Italian Game', 2, 1, 1], [OTHER, 1, 0, 1]]);
    expect(rows[0].drills).toHaveLength(1);
    expect(rows[0].drills[0].times).toBe(2);
  });
});

describe('the full opening name', () => {
  it('reads either site', async () => {
    const { openingFullName } = await import('./openings');
    expect(openingFullName('[Opening "Italian Game: Two Knights Defense"]')).toBe('Italian Game: Two Knights Defense');
    expect(openingFullName('[ECOUrl "https://www.chess.com/openings/Van-Geet-Opening"]')).toBe('Van Geet Opening');
    expect(openingFullName('[ECOUrl "https://www.chess.com/openings/Caro-Kann-Defense-Advance-Variation-3...Bf5"]')).toBe('Caro-Kann Defense Advance Variation');
  });
});
