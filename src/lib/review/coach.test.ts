import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { diagnose, habitLine, isDrillable, momentOf, swingSentence, type GameRecord, type Moment, type MomentInput } from './coach';

const after = (fen: string, uci: string) => { const c = new Chess(fen); c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); return c.fen(); };
const input = (fen: string, uci: string, rest: Partial<MomentInput>): MomentInput => ({
  ply: 20, fen, fenAfter: after(fen, uci), uci, bestUci: null, replyUci: null, cpBefore: 0, cpAfter: -400, color: 'w', phase: 'middlegame', ...rest,
});

describe('momentOf: what kind of mistake a costly move was', () => {
  it('names a piece left for free by the opponent\'s answer', () => {
    // The knight goes to b4, where the queen on a5 takes it and nothing takes back.
    // With no answer known there is nothing to say it allowed.
    expect(momentOf(input('4k3/8/8/q7/8/8/2N5/6K1 w - - 0 1', 'c2b4', {})).theme).not.toBe('hung-piece');
    const hung = momentOf(input('4k3/8/8/q7/8/8/2N5/6K1 w - - 0 1', 'c2b4', { replyUci: 'a5b4' }));
    expect(hung.theme).toBe('hung-piece');
    expect(hung.note).toMatch(/nothing defends it/);
    expect(hung.replySan).toBe('Qxb4');
  });

  it('names a fork the move walked into', () => {
    // White's king steps to h1; the knight on g4 then forks it and the queen on d1 from f2.
    const m = momentOf(input('4k3/8/8/8/6n1/8/7K/3Q4 w - - 0 1', 'h2h1', { replyUci: 'g4f2' }));
    expect(m.theme).toBe('walked-into-fork');
    expect(m.note).toMatch(/forks/);
  });

  it('names a mate the player had and did not play', () => {
    const m = momentOf(input('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1a2', { bestUci: 'a1a8', cpBefore: 10000, cpAfter: 0 }));
    expect(m.theme).toBe('missed-mate');
    expect(m.bestSan).toBe('Ra8#');
    expect(m.wb).toBeGreaterThan(95);
  });

  it('puts what the move allowed before what it missed', () => {
    // Best was mate, but the move played also let the knight fork: the fork is what it cost.
    const m = momentOf(input('6k1/5ppp/8/8/6n1/8/7K/R2Q4 w - - 0 1', 'h2h1', { bestUci: 'a1a8', replyUci: 'g4f2' }));
    expect(m.theme).toBe('walked-into-fork');
  });

  it('falls back to the ending, the opening, or nothing', () => {
    expect(momentOf(input('8/8/4k3/8/4P3/4K3/8/8 w - - 0 1', 'e3d3', { phase: 'endgame' })).theme).toBe('ending-pawn');
    expect(momentOf(input('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'f2f3', { phase: 'opening' })).theme).toBe('opening');
    expect(momentOf(input('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'a2a3', {})).theme).toBe('other');
  });

  it('describes the swing in words', () => {
    expect(swingSentence({ wb: 90, wa: 50 })).toBe('You went from winning to about equal.');
    expect(swingSentence({ wb: 10, wa: 2 })).toBe('You were losing before it, and it cost you a lot more ground.');
  });
});

const mo = (theme: Moment['theme'], wb: number, wa: number, extra: Partial<Moment> = {}): Moment => ({
  ply: 20, fen: '', san: 'x', uci: 'a1a2', bestSan: null, bestUci: null, wb, wa, phase: 'middlegame', theme, note: null, ...extra,
});
const rec = (result: GameRecord['result'], m: Moment[], peak = 50): GameRecord => ({ t: 0, result, peak, m });

describe('diagnose: habits, not one-offs', () => {
  it('calls a theme a habit only when it is in several games, and says which games it decided', () => {
    const games: Array<[string, GameRecord]> = [
      ['a', rec('loss', [mo('hung-piece', 60, 10), mo('missed-fork', 55, 40)])],
      ['b', rec('loss', [mo('hung-piece', 50, 5)])],
      ['c', rec('draw', [mo('hung-piece', 85, 50)], 90)],
      ['d', rec('win', [mo('missed-fork', 90, 75)], 95)],
      ['e', rec('win', [])],
      ['f', rec('win', [mo('walked-into-pin', 70, 55)])],
    ];
    const d = diagnose(games);
    expect(d.games).toBe(6);
    expect(d.results).toEqual({ win: 3, draw: 1, loss: 2 });
    expect(d.slipped).toBe(1);
    expect(d.habits.map((h) => [h.theme, h.games, h.decided])).toEqual([['hung-piece', 3, 3], ['missed-fork', 2, 0]]);
    expect(d.oneOffs.map((h) => h.theme)).toEqual(['walked-into-pin']);
    expect(d.worst[0].game).toBe('a');
    expect(habitLine(d.habits[0], 6)).toBe('Decided 3 games you did not win, and happened in 3 of your 6 games.');
  });

  it('needs a theme in at least 15% of games once there are many', () => {
    const games: Array<[string, GameRecord]> = Array.from({ length: 20 }, (_, i) => [`g${i}`, rec('win', i < 2 ? [mo('missed-fork', 60, 40)] : [])]);
    expect(diagnose(games).habits).toHaveLength(0);
  });

  it('never makes a habit of "other"', () => {
    const games: Array<[string, GameRecord]> = Array.from({ length: 4 }, (_, i) => [`g${i}`, rec('loss', [mo('other', 60, 10)])]);
    expect(diagnose(games).habits).toHaveLength(0);
  });

  it('knows which moments can be replayed as a puzzle', () => {
    expect(isDrillable(mo('hung-piece', 60, 10))).toBe(false);
    expect(isDrillable(mo('hung-piece', 60, 10, { prevFen: 'x', prevUci: 'e2e4', bestUci: 'd2d4' }))).toBe(true);
  });
});

describe('courseForSkill: where a skill is taught for this player', () => {
  const moment = (theme: string, ply: number, extra: Record<string, unknown> = {}) =>
    ({ ply, fen: '8/8/8/8/8/8/8/8 w - - 0 1', uci: 'a1a2', san: 'Ka2', wb: 60, wa: 20, theme, phase: 'endgame', ...extra });
  const rec = (moments: ReturnType<typeof moment>[]) => ({ m: moments, result: 'loss', t: 0 }) as never;

  it('follows the kind of mistake that keeps coming up in that skill', async () => {
    const { courseForSkill, THEMES } = await import('./coach');
    const rookTheme = (Object.keys(THEMES) as Array<keyof typeof THEMES>).find((t) => THEMES[t].course?.id === 'rook-activity')!;
    const records: Array<[string, never]> = [['g1', rec([moment(rookTheme, 60), moment(rookTheme, 70)])], ['g2', rec([moment(rookTheme, 50)])]];
    expect(courseForSkill('endgame', records)?.id).toBe('rook-activity');
  });

  it("falls back to the skill's own course, and has none for the clock", async () => {
    const { courseForSkill } = await import('./coach');
    expect(courseForSkill('opening', [])?.id).toBe('opening-principles');
    expect(courseForSkill('blunders', [])?.id).toBe('hanging-pieces');
    expect(courseForSkill('time', [])).toBeNull();
  });
});

describe('the course for an endgame leak', () => {
  it('is the endgame course for the ending on the board, never a tactics course', async () => {
    const { courseForSkill } = await import('./coach');
    const m = (fen: string) => ({ ply: 60, fen, san: 'Kd2', uci: 'e1d2', bestSan: 'Ke2', bestUci: 'e1e2', wb: 60, wa: 20, phase: 'endgame' as const, theme: 'missed-fork' as const, note: null });
    const rec = (fens: string[]) => [['g', { t: 0, result: 'loss' as const, peak: 60, m: fens.map(m) }]] as Array<[string, import('./coach').GameRecord]>;
    expect(courseForSkill('endgame', rec(['8/5k2/8/3pr3/8/8/3R4/4K3 w - - 0 60', '8/5k2/8/4r3/8/8/3R4/4K3 w - - 0 60']))?.id).toBe('rook-activity');
    expect(courseForSkill('endgame', rec(['8/5k2/8/3p4/8/8/3P4/4K3 w - - 0 60', '8/5k2/8/3p4/8/8/4P3/4K3 w - - 0 60']))?.id).toBe('opposition');
  });
});
