import { describe, expect, it } from 'vitest';
import {
  dealFixedIds,
  NotEnoughPositionsError,
  pickExamPositions,
  levelForRating,
  scoreExam,
  skillBreakdown,
  type ExamPositionResult,
} from './exam';
import { masteryPassMark } from './journey/masterySets';

const pass: ExamPositionResult = { passed: true, reason: 'promoted', userMoves: 9 };
const fail: ExamPositionResult = { passed: false, reason: 'result_changed', userMoves: 3, played: 'Rb5', alternatives: ['Rb1'] };
const results = (passes: number, fails: number, pending = 0) => [
  ...Array(passes).fill(pass), ...Array(fails).fill(fail), ...Array(pending).fill(null),
];

describe('scoreExam', () => {
  it('passes at 8/10', () => {
    expect(scoreExam(results(8, 2))).toMatchObject({ score: 8, complete: true, passed: true, perfect: false });
  });

  it('fails at 7/10', () => {
    expect(scoreExam(results(7, 3))).toMatchObject({ score: 7, complete: true, passed: false, perfect: false });
  });

  it('10/10 is perfect', () => {
    expect(scoreExam(results(10, 0))).toMatchObject({ score: 10, passed: true, perfect: true });
  });

  it('an unfinished exam has not passed, even with 8 already', () => {
    expect(scoreExam(results(8, 0, 2))).toMatchObject({ graded: 8, complete: false, passed: false, stillPassable: true });
  });

  it('knows when a pass is out of reach', () => {
    expect(scoreExam(results(2, 3, 5)).stillPassable).toBe(false);
    expect(scoreExam(results(3, 2, 5)).stillPassable).toBe(true);
  });

  it('resignations count as fails', () => {
    const resigned: ExamPositionResult = { passed: false, reason: 'resigned', userMoves: 0 };
    expect(scoreExam([...results(8, 0), resigned, resigned])).toMatchObject({ score: 8, passed: true });
  });
});

describe('skillBreakdown', () => {
  it('tallies per skill in first-seen order', () => {
    const positions = [{ skillId: 'lucena' }, { skillId: 'philidor' }, { skillId: 'lucena' }, { skillId: 'philidor' }];
    expect(skillBreakdown(positions, [pass, fail, fail, null])).toEqual([
      { skillId: 'lucena', passed: 1, total: 2 },
      { skillId: 'philidor', passed: 0, total: 2 },
    ]);
  });
});

describe('pickExamPositions', () => {
  const pool = [
    ...Array.from({ length: 8 }, (_, i) => ({ id: `l${i}`, theme: 'lucena' as const })),
    ...Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, theme: 'philidor' as const })),
  ];
  const plan = [
    { theme: 'lucena' as const, skillId: 'lucena', count: 5 },
    { theme: 'philidor' as const, skillId: 'philidor', count: 5 },
  ];

  it('keeps the plan order when not interleaving', () => {
    const picked = pickExamPositions(pool, [...plan].reverse(), new Set(), Math.random, false);
    expect(picked.map((p) => p.skillId)).toEqual([...Array(5).fill('philidor'), ...Array(5).fill('lucena')]);
  });

  it('takes the planned count per skill, with no repeats', () => {
    const picked = pickExamPositions(pool, plan, new Set());
    expect(picked).toHaveLength(10);
    expect(new Set(picked.map((p) => p.id)).size).toBe(10);
    expect(picked.filter((p) => p.skillId === 'lucena')).toHaveLength(5);
  });

  it('a retry prefers positions not seen last time', () => {
    const seen = new Set(['l0', 'l1', 'l2', 'p0', 'p1', 'p2']);
    const picked = pickExamPositions(pool, plan, seen);
    expect(picked.filter((p) => seen.has(p.id))).toEqual([]);
  });

  it('reuses seen positions only when the pool runs out', () => {
    const seen = new Set(pool.map((p) => p.id));
    expect(pickExamPositions(pool, plan, seen)).toHaveLength(10);
  });

  it('refuses when a theme has too few approved positions', () => {
    expect(() => pickExamPositions(pool.slice(0, 12), plan, new Set())).toThrow(NotEnoughPositionsError);
  });
});

describe('dealFixedIds', () => {
  const pool = [
    { id: 'b', theme: 'lucena' as const },
    { id: 'a', theme: 'lucena' as const },
    { id: 'c', theme: 'lucena' as const },
  ];

  it('deals the requested ids in that order and does not pad or repeat', () => {
    expect(dealFixedIds(pool, ['c', 'a', 'c']).map((row) => row.id)).toEqual(['c', 'a']);
  });

  it('reports a shortage instead of inventing the missing id', () => {
    expect(() => dealFixedIds(pool, ['a', 'missing'])).toThrow(NotEnoughPositionsError);
  });
});

describe('levelForRating', () => {
  it('maps a rating to the rung at or below it', () => {
    expect([null, 650, 1000, 1399, 1500, 1999, 3250].map(levelForRating)).toEqual([null, 1000, 1000, 1200, 1400, 1800, 2000]);
  });
});

describe('scoreExam with a Mastery Test run\'s pass mark', () => {
  const run = (passes: number, fails: number, pending = 0) => scoreExam(results(passes, fails, pending), passes + fails + pending, masteryPassMark(passes + fails + pending));

  it('passes a run of 5 at 4 or 5 solved (the exam mark of 8 failed even 5/5)', () => {
    expect(scoreExam(results(5, 0), 5)).toMatchObject({ complete: true, passed: false });
    expect(run(5, 0)).toMatchObject({ complete: true, passed: true, perfect: true });
    expect(run(4, 1)).toMatchObject({ complete: true, passed: true, perfect: false });
    expect(run(3, 2)).toMatchObject({ complete: true, passed: false });
  });

  it('passes a short final run only when every position is solved', () => {
    expect(run(2, 0)).toMatchObject({ passed: true });
    expect(run(1, 1)).toMatchObject({ passed: false });
  });

  it('is not passed until complete, and knows when a pass is still possible', () => {
    expect(run(4, 0, 1)).toMatchObject({ complete: false, passed: false, stillPassable: true });
    expect(run(2, 2, 1).stillPassable).toBe(false);
  });
});
