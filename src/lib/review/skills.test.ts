import { describe, expect, it } from 'vitest';
import {
  addGame, bandOf, baseSeconds, clocksOf, emptyTotals, lichessScale, peerCell, skillReport, statsForGame, statsOf, weakest,
  type GameStats, type PeerFile, type StatsInput, type Totals,
} from './skills';
import type { Phase } from './types';

// Centipawns that give a winning chance of about 50, 80 and 95 for White.
const EVEN = 0, WIN80 = 380, WIN95 = 800;
const input = (cps: number[], rest: Partial<StatsInput> = {}): StatsInput => ({
  color: 'w', first: 'w', cps, phases: cps.slice(1).map((): Phase => 'middlegame'),
  clocks: null, base: null, timeout: false, rating: 1500, platform: 'lichess', speed: 'blitz', grader: 'browser', ...rest,
});

describe('reading a PGN', () => {
  it('reads clocks only when every move has one', () => {
    const pgn = '1. e4 { [%clk 0:03:00] } 1... e5 { [%clk 0:02:58.5] } 2. Nf3 { [%clk 0:02:59] }';
    expect(clocksOf(pgn, 3)).toEqual([180, 178.5, 179]);
    expect(clocksOf(pgn, 4)).toBeNull();
    expect(baseSeconds('180+2')).toBe(180);
    expect(baseSeconds('1/259200')).toBeNull();
    expect(baseSeconds('-')).toBeNull();
  });
});

describe('statsOf: one game as counts', () => {
  it('counts the player\'s blunders and not the opponent\'s', () => {
    // White blunders on ply 3 (50 → about 20), Black blunders back on ply 4.
    const s = statsOf(input([EVEN, EVEN, EVEN, -WIN80, EVEN, EVEN]));
    expect(s.n).toBe(3);
    expect(s.bl).toBe(1);
    expect(s.ch).toBe(1);
    expect(s.pu).toBe(1); // White's next move kept what Black gave back
  });

  it('counts a blunder handed straight back as not punished', () => {
    // Black blunders on ply 2, White gives it all back on ply 3.
    const s = statsOf(input([EVEN, EVEN, WIN95, EVEN, EVEN]));
    expect(s.ch).toBe(1);
    expect(s.pu).toBe(0);
    expect(s.bl).toBe(1);
  });

  it('records the best and worst position after the player\'s own moves', () => {
    const s = statsOf(input([EVEN, WIN95, WIN95, -WIN95, -WIN95]));
    expect(s.hi).toBeGreaterThanOrEqual(95);
    expect(s.lo).toBeLessThanOrEqual(5);
  });

  it('works out whose move each ply is when Black moved first', () => {
    // Black (the player) moves first and blunders: White-positive scores go up.
    const s = statsOf(input([EVEN, WIN95, WIN95], { color: 'b', first: 'b' }));
    expect(s.n).toBe(1);
    expect(s.bl).toBe(1);
  });

  it('counts time trouble from the clock before each move', () => {
    // 60s game: White has 5s left before the third move.
    const s = statsOf(input([EVEN, EVEN, EVEN, EVEN, EVEN, -WIN80], { base: 60, clocks: [50, 55, 5, 50, 4] }));
    expect(s.tt).toBe(1);
    expect(s.tn).toBe(1);
    expect(s.tb).toBe(1);
    expect(statsOf(input([EVEN, EVEN])).tt).toBeNull();
  });

  it('counts endgame moves and endgame blunders', () => {
    const phases: Phase[] = ['middlegame', 'middlegame', 'endgame', 'endgame', 'endgame'];
    const s = statsOf(input([EVEN, EVEN, EVEN, EVEN, EVEN, -WIN80], { phases }));
    expect(s.en).toBe(2);
    expect(s.eb).toBe(1);
  });

  it('builds stats from a site game, and none for a game against Maia', () => {
    const pgn = '[WhiteElo "1234"]\n[BlackElo "1300"]\n[TimeControl "180+0"]\n\n1. e4 { [%clk 0:03:00] } 1... e5 { [%clk 0:03:00] } *';
    const s = statsForGame({ pgn, platform: 'chesscom', speed: 'blitz', termination: 'resignation' }, 'browser', 'w', 'win', [0, 0, 0], ['opening', 'opening'], 'w');
    expect(s?.r).toBe(1234);
    expect(s?.tt).toBe(0);
    expect(statsForGame({ pgn, platform: 'maia', speed: null, termination: 'resignation' }, 'browser', 'w', 'win', [0, 0, 0], ['opening', 'opening'], 'w')).toBeUndefined();
  });
});

describe('peers', () => {
  it('puts Chess.com ratings on Lichess\' scale before picking a band', () => {
    expect(lichessScale(1000, 'chesscom')).toBe(1400);
    expect(lichessScale(1000, 'lichess')).toBe(1000);
    expect(bandOf(1499)).toBe(1400);
    expect(bandOf(300)).toBe(600);
    expect(bandOf(3100)).toBe(2600);
  });

  it('falls back to the nearest band with enough games', () => {
    const cell = { ...emptyTotals(), games: 500 };
    const peers: PeerFile = { browser: { source: 't', cells: { 'blitz:1600': cell } }, lichess: { source: 't', cells: {} } };
    expect(peerCell(peers, { r: 1450, pf: 'lichess', sp: 'blitz', g: 'browser' }, 1500)).toBe(cell);
    expect(peerCell(peers, { r: 1450, pf: 'lichess', sp: 'rapid', g: 'browser' }, 1500)).toBeNull();
    // A game Lichess graded is never compared with peers the browser graded.
    expect(peerCell(peers, { r: 1450, pf: 'lichess', sp: 'blitz', g: 'lichess' }, 1500)).toBeNull();
  });
});

describe('skillReport: a player against their peers', () => {
  // Peers convert 80% of winning games and blunder once in 25 moves.
  const peerTotals = (): Totals => ({ ...emptyTotals(), games: 1000, n: 25000, bl: 1000, ch: 1000, pu: 650, opN: 1000, opSum: 50000, opSq: 2600000, en: 5000, eb: 200, egGames: 400, cvN: 500, cvW: 400, dfN: 500, dfS: 150, ttN: 1000, tt: 200 });
  const peers: PeerFile = { browser: { source: 't', cells: { 'blitz:1400': peerTotals() } }, lichess: { source: 't', cells: {} } };
  const game = (s: Partial<GameStats>, result: 'win' | 'draw' | 'loss') => ({
    s: { n: 30, bl: 1, ch: 1, pu: 1, op: 50, en: 0, eb: 0, hi: 60, lo: 40, tt: 0, tn: 0, tb: 0, to: 0, r: 1500, pf: 'lichess', sp: 'blitz', g: 'browser', ...s } as GameStats,
    result,
  });

  it('finds a player who throws away won games', () => {
    // Winning in 12 games, won only 4.
    const games = [
      ...Array.from({ length: 4 }, () => game({ hi: 90 }, 'win')),
      ...Array.from({ length: 8 }, () => game({ hi: 90 }, 'loss')),
      ...Array.from({ length: 8 }, () => game({}, 'draw')),
    ];
    const report = skillReport(games, peers);
    const convert = report.skills.find((s) => s.id === 'convert')!;
    expect(convert.you).toBe('33%');
    expect(convert.peers).toBe('80%');
    expect(convert.verdict).toBe('weakness');
    expect(convert.line).toBe('You were winning in 12 games and won 4 of them. Players rated 1400–1600 in blitz win 80%.');
    expect(weakest(report)?.id).toBe('convert');
  });

  it('calls a small difference normal, and a tiny sample unknown', () => {
    const report = skillReport(Array.from({ length: 20 }, () => game({}, 'draw')), peers);
    expect(report.skills.find((s) => s.id === 'blunders')!.verdict).toBe('normal');
    expect(report.skills.find((s) => s.id === 'convert')!.verdict).toBe('unknown');
  });

  it('adds games the same way the peer file was built', () => {
    const t = addGame(emptyTotals(), game({ hi: 90, lo: 10, tt: 1 }, 'draw').s, 'draw');
    expect(t).toMatchObject({ games: 1, cvN: 1, cvW: 0, dfN: 1, dfS: 1, ttN: 1, tt: 1 });
  });
});

describe('skill charts: the two numbers to draw', () => {
  it('gives each skill its numbers in one unit, more always better', () => {
    const peerTotals = (): Totals => ({ ...emptyTotals(), games: 1000, n: 25000, bl: 1000, ch: 1000, pu: 650, opN: 1000, opSum: 50000, opSq: 2600000, en: 5000, eb: 200, egGames: 400, cvN: 500, cvW: 400, dfN: 500, dfS: 150, ttN: 1000, tt: 200 });
    const peers: PeerFile = { browser: { source: 't', cells: { 'blitz:1400': peerTotals() } }, lichess: { source: 't', cells: {} } };
    const g = (s: Partial<GameStats>, result: 'win' | 'loss') => ({ s: { n: 30, bl: 2, ch: 1, pu: 1, op: 50, en: 0, eb: 0, hi: 90, lo: 40, tt: 1, tn: 0, tb: 0, to: 0, r: 1500, pf: 'lichess', sp: 'blitz', g: 'browser', ...s } as GameStats, result });
    const report = skillReport([g({}, 'win'), g({}, 'loss')], peers);
    const byId = Object.fromEntries(report.skills.map((s) => [s.id, s.chart]));
    expect(byId.convert).toMatchObject({ you: 50, peers: 80, unit: '%' });
    // Always framed so more is better: moves per blunder, and games that kept enough time.
    expect(byId.blunders).toMatchObject({ you: 15, peers: 25, unit: 'moves' });
    expect(byId.time).toMatchObject({ you: 0, peers: 80 });
    expect(byId.endgame).toBeNull(); // no endgame moves to compare
  });
});

describe('who "players at your level" are, at the ends of the scale', () => {
  const peerTotals = (): Totals => ({ ...emptyTotals(), games: 1000, n: 25000, bl: 1000, ch: 1000, pu: 650, opN: 1000, opSum: 50000, opSq: 2600000, en: 5000, eb: 200, egGames: 400, cvN: 500, cvW: 400, dfN: 500, dfS: 150, ttN: 1000, tt: 200 });
  const peers: PeerFile = { browser: { source: 't', cells: { 'blitz:2600': peerTotals(), 'blitz:600': peerTotals(), 'blitz:1400': peerTotals() } }, lichess: { source: 't', cells: {} } };
  const g = (r: number, pf: 'lichess' | 'chesscom') => ({ s: { n: 30, bl: 1, ch: 1, pu: 1, op: 50, en: 0, eb: 0, hi: 60, lo: 40, tt: 0, tn: 0, tb: 0, to: 0, r, pf, sp: 'blitz', g: 'browser' } as GameStats, result: 'draw' as const });

  it('does not name a band above the top of the data', () => {
    // Magnus on Chess.com: 3200 maps far above Lichess 2600, the top band there is.
    expect(skillReport([g(3200, 'chesscom'), g(3250, 'chesscom')], peers).peerLabel).toBe('players rated 2600+ in blitz');
    expect(skillReport([g(2950, 'lichess')], peers).peerLabel).toBe('players rated 2600+ in blitz');
    expect(skillReport([g(1500, 'lichess')], peers).peerLabel).toBe('players rated 1400–1600 in blitz');
  });

  it('or below the bottom of it', () => {
    expect(skillReport([g(450, 'lichess')], peers).peerLabel).toBe('players rated under 800 in blitz');
  });
});
