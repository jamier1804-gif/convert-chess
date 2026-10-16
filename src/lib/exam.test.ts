import { describe, expect, it } from 'vitest';
import {
  examToOffer,
  NotEnoughPositionsError,
  pickExamPositions,
  levelForRating,
  placementFor,
  scoreExam,
  skillBreakdown,
  type ExamPositionResult,
} from './exam';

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

describe('placement', () => {
  const rook = (missed: number) => ({ category: 'rook' as const, missed });
  const pawn = (missed: number) => ({ category: 'pawn' as const, missed });

  it('maps a rating to the rung at or below it', () => {
    expect([null, 650, 1000, 1399, 1500, 1999, 3250].map(levelForRating)).toEqual([null, 1000, 1000, 1200, 1400, 1800, 2000]);
  });

  it('a GM with one bad rook ending is placed by rating, not dragged down', () => {
    expect(placementFor([rook(1)], 3200)).toMatchObject({ level: 2000, reason: 'rating', category: null });
  });

  it('a repeated slip below the rating rung becomes the suggestion', () => {
    expect(placementFor([pawn(3), rook(1)], 1500)).toMatchObject({ level: 1200, reason: 'pattern', category: 'pawn', missed: 3 });
  });

  it('a pattern above the rating rung is noted but the rating rung is suggested', () => {
    expect(placementFor([rook(4)], 1250)).toMatchObject({ level: 1200, reason: 'rating', category: 'rook', missed: 4 });
  });

  it('without a rating, only a pattern places', () => {
    expect(placementFor([rook(2)], null)).toMatchObject({ level: 1600, reason: 'pattern' });
    expect(placementFor([rook(1)], null)).toMatchObject({ level: null, reason: 'none' });
    expect(placementFor([{ category: 'other', missed: 5 }], null).level).toBeNull();
  });

  it('offers the suggested exam if live, else the nearest live one', () => {
    expect(examToOffer(1600)).toBe(1600);
    expect(examToOffer(1000)).toBe(1000);
    expect(examToOffer(1200)).toBe(1200);
    expect(examToOffer(1400)).toBe(1400);
    expect(examToOffer(1800)).toBe(1800);
    expect(examToOffer(2000)).toBe(1800);
    expect(examToOffer(null)).toBe(1000);
  });
});
