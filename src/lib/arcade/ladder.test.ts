import { describe, expect, it } from 'vitest';
import {
  CLEAR_RULES, LADDER_LEVELS, currentLevel, isUnlocked, ladderHref, ladderLabel, placementLevel, recordLadderRun, resolveLevel, rushRatingBand,
  type LadderProgress,
} from './ladder';
import { MATE_LEVEL_PLANS, buildLevelPlan } from '$lib/endgame/generate';
import { pickForLevel, LEVEL_1000_MAX_DIFFICULTY, type HoldPoolEntry } from '$lib/endgame/holdTheDraw';
import { sobLevelBand } from './sobScoring';

const cleared = (levels: number[]): LadderProgress => ({ 'convert-it': Object.fromEntries(levels.map((level) => [String(level), '2026-11-01T00:00:00Z'])) });

describe('ladder progress', () => {
  it('starts at 1000 with only 1000 open', () => {
    expect(currentLevel({}, 'convert-it')).toBe(1000);
    expect(isUnlocked({}, 'convert-it', 1000)).toBe(true);
    expect(isUnlocked({}, 'convert-it', 1200)).toBe(false);
  });

  it('clearing a level opens the next and moves the player up', () => {
    const progress = cleared([1000, 1200]);
    expect(isUnlocked(progress, 'convert-it', 1400)).toBe(true);
    expect(isUnlocked(progress, 'convert-it', 1600)).toBe(false);
    expect(currentLevel(progress, 'convert-it')).toBe(1400);
  });

  it('a rating test places a player: levels up to their Elo are open from the start', () => {
    expect(placementLevel(1350)).toBe(1200);
    expect(placementLevel(800)).toBe(1000);
    expect(placementLevel(null)).toBe(1000);
    expect(isUnlocked({}, 'convert-it', 1200, 1200)).toBe(true);
    expect(currentLevel({}, 'convert-it', 1200)).toBe(1200);
  });

  it('stays at the top once every level is cleared', () => {
    expect(currentLevel(cleared([...LADDER_LEVELS]), 'convert-it')).toBe(2000);
  });
});

describe('resolveLevel', () => {
  it('plays an asked-for level only when it is open', () => {
    expect(resolveLevel('1400', cleared([1000, 1200]), 'convert-it', 1000, false)).toBe(1400);
    expect(resolveLevel('1800', cleared([1000, 1200]), 'convert-it', 1000, true)).toBe(1400);
    expect(resolveLevel('nonsense', {}, 'convert-it', 1000, false)).toBe(1000);
  });

  it('never gives a free player a Premium level', () => {
    const progress = cleared([1000, 1200, 1400]);
    expect(resolveLevel('1600', progress, 'convert-it', 1000, false)).toBe(1400);
    expect(resolveLevel(null, progress, 'convert-it', 1000, false)).toBe(1400);
    expect(resolveLevel('1600', progress, 'convert-it', 1000, true)).toBe(1600);
  });
});

describe('recordLadderRun', () => {
  it('clears Safe or Blunder with four correct out of five', () => {
    expect(CLEAR_RULES['safe-or-blunder']).toMatchObject({ rounds: 5, need: 4 });
    expect(recordLadderRun('safe-or-blunder', 1000, 3, {}).cleared).toBe(false);
    expect(recordLadderRun('safe-or-blunder', 1000, 4, {}).cleared).toBe(true);
  });
  it('clears a level when the run meets its rule, once', () => {
    const verdict = recordLadderRun('convert-it', 1200, 3, {});
    expect(verdict).toMatchObject({ cleared: true, firstClear: true, next: 1400 });
    expect(recordLadderRun('convert-it', 1200, 3, cleared([1200]))).toMatchObject({ cleared: true, firstClear: false });
  });

  it('a run short of the rule doesn\'t clear it', () => {
    expect(recordLadderRun('convert-it', 1200, 2, {})).toMatchObject({ cleared: false, firstClear: false });
    expect(recordLadderRun('safe-or-blunder', 1000, CLEAR_RULES['safe-or-blunder'].need, {}).cleared).toBe(true);
  });

  it('the top level has nothing after it', () => {
    expect(recordLadderRun('mate-rush', 2000, 5, {}).next).toBeNull();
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
