import { describe, expect, it, vi, beforeEach } from 'vitest';
import { CLEAR_RULES, LADDER_LEVELS, ladderHref, ladderLabel, recordLadderRun, rushRatingBand } from './ladder';
import { MATE_LEVEL_PLANS, buildLevelPlan } from '$lib/endgame/generate';
import { pickForLevel, LEVEL_1000_MAX_DIFFICULTY, type HoldPoolEntry } from '$lib/endgame/holdTheDraw';
import { sobLevelBand } from './sobScoring';

const fakeStorage = (): Storage => {
  const data = new Map<string, string>();
  return { get length() { return data.size; }, clear: () => data.clear(), getItem: (k) => data.get(k) ?? null, key: (i) => [...data.keys()][i] ?? null, removeItem: (k) => { data.delete(k); }, setItem: (k, v) => { data.set(k, String(v)); } };
};
beforeEach(() => { vi.stubGlobal('localStorage', fakeStorage()); });

describe('recordLadderRun', () => {
  it('meets the goal of Safe or Blunder with four correct out of five', () => {
    expect(recordLadderRun('safe-or-blunder', 1000, 4).cleared).toBe(true);
    expect(recordLadderRun('safe-or-blunder', 1000, 3).cleared).toBe(false);
  });

  it('moves the mode\'s rating, and says by how much', () => {
    const good = recordLadderRun('convert-it', 1000, 3);
    expect(good.rating).toMatchObject({ mode: 'convert-it', before: 1000 });
    expect(good.rating!.after).toBeGreaterThan(1000);
    const bad = recordLadderRun('convert-it', 1000, 0);
    expect(bad.rating!.change).toBeLessThan(0);
    expect(bad.rating!.before).toBe(good.rating!.after);
  });

  it('keeps each mode\'s rating on its own', () => {
    recordLadderRun('hold-the-draw', 1000, 3);
    expect(recordLadderRun('countdown', 1000, 10).rating!.before).toBe(1000);
  });

  it('Mate Rush is retired from the practice list and has no rating', () => {
    expect(recordLadderRun('mate-rush', 1000, 5).rating).toBeNull();
  });
});

describe('labels and links', () => {
  it('shows the top as 2000+ and adds the level to a route', () => {
    expect(ladderLabel(2000)).toBe('2000+');
    expect(ladderHref('convert-it', 1400)).toBe('/convert-it?level=1400');
    expect(ladderHref('countdown', 1400)).toBe('/endgame-rush/mixed?time=120&level=1400');
  });
});

describe('each mode deals by level', () => {
  it('Mate Rush: every level has a plan, and runs never repeat a mate back to back', () => {
    for (const level of LADDER_LEVELS) expect(MATE_LEVEL_PLANS[level].length).toBeGreaterThan(0);
    const plan = buildLevelPlan(1200, 5);
    expect(plan).toHaveLength(5);
    expect(plan.every((round) => round.defenderPiece === null && ['KQ', 'KR'].includes(round.type))).toBe(true);
    plan.slice(1).forEach((round, i) => expect(`${round.type}${round.defenderPiece}`).not.toBe(`${plan[i].type}${plan[i].defenderPiece}`));
  });

  it('Safe or Blunder and Puzzle Rush bands climb without gaps', () => {
    for (const band of [sobLevelBand, rushRatingBand]) {
      LADDER_LEVELS.slice(1).forEach((level, i) => expect(band(level).min).toBe(band(LADDER_LEVELS[i]).max));
    }
  });

  it('Hold the Draw: 1000 comes from the easy pool, higher levels from the tagged banks, varied within a run', () => {
    const entry = (id: string, extra: Partial<HoldPoolEntry>) => ({ id, archetype: 'fortress', fen: '8/8/8/8/8/8/8/K6k w - - 0 1', preFen: null, opening_move: null, shallow_eval: 0, deep_eval: 0, saving_moves: [], drawn_by: 'tablebase', min_accurate_moves: 6, source_game_url: null, difficulty: 0.5, timeLimitSecs: 100, moveCap: 7, ...extra }) as HoldPoolEntry;
    const pool = [entry('easy', { difficulty: LEVEL_1000_MAX_DIFFICULTY }), entry('hard', { difficulty: 0.9 })];
    const levels = [entry('a', { level: 1400, archetype: 'philidor_rook_defence' }), entry('b', { level: 1400, archetype: 'stalemate_resource' })];
    expect(pickForLevel(1000, pool, levels)?.id).toBe('easy');
    expect(pickForLevel(1400, pool, levels, new Set(), new Set(['philidor_rook_defence']))?.id).toBe('b');
    expect(pickForLevel(1800, pool, levels)).toBeNull();
  });
});
