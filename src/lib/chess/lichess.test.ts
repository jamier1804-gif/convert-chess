import { describe, expect, it } from 'vitest';
import { lichessAnalysisUrl } from './lichess';

const START = '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1';
const pgnOf = (url: string) => decodeURIComponent(url.replace('https://lichess.org/analysis/pgn/', '').replace(/\?.*$/, ''));

describe('lichessAnalysisUrl', () => {
  it('carries the exact start position and every move', () => {
    const pgn = pgnOf(lichessAnalysisUrl(START, ['Kd4', 'Kd6', 'e4', 'Ke6'], { event: 'ConvertChess · Convert It' }));
    expect(pgn).toContain(`[FEN "${START}"]`);
    expect(pgn).toContain('[SetUp "1"]');
    expect(pgn).toContain('[Event "ConvertChess · Convert It"]');
    expect(pgn).toContain('1. Kd4 Kd6 2. e4 Ke6');
    expect(pgn).not.toContain('"?"');
  });

  it('starts Black-to-move positions with "1. ..." and flips the board for Black', () => {
    const url = lichessAnalysisUrl(START.replace(' w ', ' b '), ['Kd6', 'Kd4'], { orientation: 'black' });
    expect(url.endsWith('?color=black')).toBe(true);
    expect(pgnOf(url)).toContain('1. ... Kd6 2. Kd4');
  });

  it('sends just the position when no moves were played', () => {
    const pgn = pgnOf(lichessAnalysisUrl(START, []));
    expect(pgn.match(/\[FEN /g)).toHaveLength(1);
    expect(pgn).not.toContain('"?"');
  });

  it('stops at the first illegal move instead of throwing', () => {
    const pgn = pgnOf(lichessAnalysisUrl(START, ['Kd4', 'Qh8', 'e4']));
    expect(pgn).toContain('1. Kd4');
    expect(pgn).not.toContain('e4');
  });
});
