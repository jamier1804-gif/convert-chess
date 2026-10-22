import { describe, expect, it } from 'vitest';
import { combinedTestRating, estimateEndgameElo } from './estimate';
import { tierForElo } from './rating';
import type { ExamRecord } from './journey';
import type { SkillEvidence } from './mastery';

const noExams = new Map<number, ExamRecord>();
let seq = 0;
const solve = (skillId: string, passed = true, source: SkillEvidence['source'] = 'practice', at = '2026-10-18T10:00:00Z'): SkillEvidence =>
  ({ skillId, positionId: `p${++seq}`, passed, at, source });

describe('estimateEndgameElo', () => {
  it('has nothing to say with no evidence and no rating', () => {
    expect(estimateEndgameElo({ evidence: [], exams: noExams, ratingValue: null })).toBeNull();
  });

  it('starts from the self-reported rating as a rough guess', () => {
    const estimate = estimateEndgameElo({ evidence: [], exams: noExams, ratingValue: 1500 })!;
    expect(estimate.elo).toBe(1500);
    expect(estimate.fromRating).toBe(true);
    expect(estimate.confidence).toBe('rough');
  });

  it('moves a beginner up as they solve 1000-tier positions, but no further than they have shown', () => {
    const three = estimateEndgameElo({ evidence: [solve('queen-mate'), solve('queen-mate'), solve('rook-mate')], exams: noExams, ratingValue: null })!;
    expect(three.elo).toBeGreaterThan(800);
    expect(three.elo).toBeLessThanOrEqual(1100);
  });

  it('pulls an overconfident rating down when positions are failed', () => {
    const failing = Array.from({ length: 6 }, () => solve('lucena', false, 'rating'));
    const estimate = estimateEndgameElo({ evidence: failing, exams: noExams, ratingValue: 1800 })!;
    expect(estimate.elo).toBeLessThan(1500);
  });

  it('counts a rating-test result more than blocked practice', () => {
    const practice = estimateEndgameElo({ evidence: [solve('lucena', true, 'practice')], exams: noExams, ratingValue: 1200 })!;
    const test = estimateEndgameElo({ evidence: [solve('lucena', true, 'rating')], exams: noExams, ratingValue: 1200 })!;
    expect(test.elo).toBeGreaterThanOrEqual(practice.elo);
    expect(test.lastTestAt).not.toBeNull();
    expect(practice.lastTestAt).toBeNull();
  });

  it('never drops below a tier passed in an old Final Challenge', () => {
    const passed: ExamRecord = { passed: true, perfect: false, best: 9, attempts: 1 };
    const estimate = estimateEndgameElo({ evidence: [], exams: new Map([[1400, passed]]), ratingValue: null })!;
    expect(estimate.elo).toBe(1400);
  });

  it('uses only the latest result for a position played more than once', () => {
    const first = { ...solve('queen-mate', false, 'practice', '2026-10-01T00:00:00Z'), positionId: 'same' };
    const retry = { ...solve('queen-mate', true, 'practice', '2026-10-02T00:00:00Z'), positionId: 'same' };
    expect(estimateEndgameElo({ evidence: [first, retry], exams: noExams, ratingValue: null })!.positions).toBe(1);
  });

  it('narrows the margin as evidence builds up', () => {
    const few = estimateEndgameElo({ evidence: [solve('square', true, 'rating')], exams: noExams, ratingValue: 1200 })!;
    const many = estimateEndgameElo({ evidence: Array.from({ length: 20 }, (_, i) => solve(i % 2 ? 'square' : 'lucena', i % 2 === 1, 'rating')), exams: noExams, ratingValue: 1200 })!;
    expect(many.margin).toBeLessThan(few.margin);
  });

  it('places a rating in the tier being worked on', () => {
    expect(tierForElo(850)).toBe(1000);
    expect(tierForElo(1230)).toBe(1400);
    expect(tierForElo(1950)).toBe(2000);
    expect(tierForElo(2150)).toBe(2000);
  });
});

import { eloGains, estimateHistory, historyChange, revisitSkills, skillRecords } from './estimate';

describe('estimate history and what-ifs', () => {
  const day = (d: number, skillId: string, passed: boolean, source: SkillEvidence['source'] = 'rating'): SkillEvidence =>
    ({ skillId, positionId: `${skillId}-${d}-${passed}`, passed, at: `2026-10-${String(d).padStart(2, '0')}T12:00:00Z`, source });

  it('replays the estimate day by day and marks rating-test days', () => {
    const evidence = [day(1, 'queen-mate', true), day(1, 'square', false), day(5, 'square', true, 'practice'), day(9, 'lucena', true)];
    const history = estimateHistory({ evidence, exams: noExams, ratingValue: null });
    expect(history.map((p) => p.date)).toEqual(['2026-10-01', '2026-10-05', '2026-10-09']);
    expect(history[0].tested).toBe(true);
    expect(history[1].tested).toBe(false);
    expect(history.at(-1)!.elo).toBeGreaterThan(history[0].elo);
  });

  it('measures the change over the last week', () => {
    const history = [
      { date: '2026-10-01', elo: 1000, margin: 100, tested: true },
      { date: '2026-10-10', elo: 1100, margin: 90, tested: false },
      { date: '2026-10-17', elo: 1180, margin: 80, tested: true },
    ];
    expect(historyChange(history, new Date('2026-10-18T00:00:00Z'))).toBe(80);
    expect(historyChange(history.slice(0, 1), new Date('2026-10-18T00:00:00Z'))).toBeNull();
  });

  it('shows no weekly change without a point from before the week (no first-day fallback)', () => {
    // Magnus 21 Oct: a practice-only first day (1220, self-report anchored) four
    // days ago, then a test today taking the estimate 960 -> 1090. "This week"
    // said ▼130 while the result screen said ▲130.
    const history = [
      { date: '2026-10-17', elo: 1220, margin: 200, tested: false, fromRating: true },
      { date: '2026-10-20', elo: 960, margin: 90, tested: true, fromRating: false },
      { date: '2026-10-21', elo: 1090, margin: 80, tested: true, fromRating: false },
    ];
    expect(historyChange(history, new Date('2026-10-21T12:00:00Z'), 7)).toBeNull();
    expect(historyChange(history, new Date('2026-10-21T12:00:00Z'), 30)).toBeNull();
  });

  it('does not compare a self-reported guess with a measured estimate', () => {
    const history = [
      { date: '2026-10-01', elo: 1500, margin: 250, tested: false, fromRating: true },
      { date: '2026-10-21', elo: 1090, margin: 80, tested: true, fromRating: false },
    ];
    expect(historyChange(history, new Date('2026-10-21T12:00:00Z'), 7)).toBeNull();
    // Both measured: the change shows.
    expect(historyChange([{ ...history[0], fromRating: false }, history[1]], new Date('2026-10-21T12:00:00Z'), 7)).toBe(-410);
  });

  it('ranks the skills that would raise the estimate most', () => {
    const evidence = [day(1, 'queen-mate', true), day(1, 'rook-mate', true), day(2, 'square', true), day(2, 'opposition', false)];
    const gains = eloGains({ evidence, exams: noExams, ratingValue: null }, ['queen-mate', 'opposition', 'lucena']);
    expect(gains[0].skillId).toBe('lucena'); // a harder unproven skill moves it most
    const byId = new Map(gains.map((g) => [g.skillId, g.gain]));
    expect(byId.get('lucena')!).toBeGreaterThan(byId.get('queen-mate') ?? 0);
  });

  it('tallies distinct positions per skill, latest result only', () => {
    const records = skillRecords([day(1, 'square', false), { ...day(2, 'square', true), positionId: 'square-1-false' }, day(3, 'square', true)]);
    expect(records.get('square')).toEqual({ skillId: 'square', solved: 2, attempted: 2 });
  });
});

describe('estimate anchored on recent rating tests', () => {
  const testAt = '2026-10-19T12:00:00Z';
  // The test's own positions, finished at the same moment as the test.
  const testPositions = [
    solve('lucena', true, 'rating', testAt), solve('philidor', true, 'rating', testAt),
    solve('corresponding-squares', false, 'rating', testAt), solve('square', true, 'rating', testAt),
  ];

  it('equals the test result straight after the test, whatever the onboarding rating said', () => {
    const estimate = estimateEndgameElo({ evidence: testPositions, exams: noExams, ratingValue: 1900, tests: [{ at: testAt, rating: 1470 }] })!;
    expect(estimate.elo).toBe(1470);
    expect(estimate.fromRating).toBe(false);
    expect(estimate.lastTestAt).toBe(testAt);
  });

  it('ignores tests from more than 30 days before the latest', () => {
    const tests = [{ at: '2026-09-01T00:00:00Z', rating: 1200 }, { at: testAt, rating: 1470 }];
    expect(estimateEndgameElo({ evidence: testPositions, exams: noExams, ratingValue: null, tests })!.elo).toBe(1470);
  });

  it('averages recent tests, so retaking until one comes up high does not pay', () => {
    const tests = [
      { at: '2026-10-10T00:00:00Z', rating: 1300 },
      { at: '2026-10-15T00:00:00Z', rating: 1320 },
      { at: testAt, rating: 1700 },
    ];
    expect(combinedTestRating(tests)).toEqual({ at: testAt, rating: 1440, tests: 3 });
    expect(estimateEndgameElo({ evidence: testPositions, exams: noExams, ratingValue: null, tests })!.elo).toBe(1440);
  });

  it('narrows the margin as more tests are averaged', () => {
    const one = estimateEndgameElo({ evidence: testPositions, exams: noExams, ratingValue: null, tests: [{ at: testAt, rating: 1400 }] })!;
    const three = estimateEndgameElo({
      evidence: testPositions, exams: noExams, ratingValue: null,
      tests: [{ at: '2026-10-10T00:00:00Z', rating: 1400 }, { at: '2026-10-15T00:00:00Z', rating: 1400 }, { at: testAt, rating: 1400 }],
    })!;
    expect(one.margin).toBe(120);
    expect(three.margin).toBe(70);
  });

  it('moves from the test result with practice graded since', () => {
    const later = '2026-10-20T09:00:00Z';
    const misses = Array.from({ length: 6 }, () => solve('lucena', false, 'practice', later));
    const solves = Array.from({ length: 6 }, () => solve('corresponding-squares', true, 'practice', later));
    const tests = [{ at: testAt, rating: 1470 }];
    expect(estimateEndgameElo({ evidence: [...testPositions, ...misses], exams: noExams, ratingValue: null, tests })!.elo).toBeLessThan(1470);
    expect(estimateEndgameElo({ evidence: [...testPositions, ...solves], exams: noExams, ratingValue: null, tests })!.elo).toBeGreaterThan(1470);
  });

  it('is not capped below the test result once the test positions age out', () => {
    const later = '2026-10-20T09:00:00Z';
    // 60 easy solves push the test's positions out of the recent window.
    const easy = Array.from({ length: 60 }, () => solve('queen-mate', true, 'practice', later));
    const estimate = estimateEndgameElo({ evidence: [...testPositions, ...easy], exams: noExams, ratingValue: null, tests: [{ at: testAt, rating: 1470 }] })!;
    expect(estimate.elo).toBeGreaterThanOrEqual(1470);
  });

  it('replaces an old Final Challenge floor', () => {
    const passed: ExamRecord = { passed: true, perfect: false, best: 9, attempts: 1 };
    const estimate = estimateEndgameElo({ evidence: testPositions, exams: new Map([[1600, passed]]), ratingValue: null, tests: [{ at: testAt, rating: 1300 }] })!;
    expect(estimate.elo).toBe(1300);
  });

  it('shows the test result in the history on the day it was taken', () => {
    const history = estimateHistory({ evidence: testPositions, exams: noExams, ratingValue: 1000, tests: [{ at: testAt, rating: 1470 }] });
    expect(history.at(-1)).toMatchObject({ date: '2026-10-19', elo: 1470, tested: true });
  });
});

describe('revisitSkills', () => {
  const ev = (skillId: string, positionId: string, passed: boolean, source: 'rating' | 'practice' = 'rating', at = '2026-10-20T00:00:00Z') =>
    ({ skillId, positionId, passed, source, at });

  it('flags a mastered skill that keeps failing rating tests, even with a clean Mastery Test', () => {
    const evidence = [
      ...[1, 2, 3, 4, 5].map((n) => ev('lucena', `p${n}`, true, 'practice')),
      ev('lucena', 't1', false), ev('lucena', 't2', false),
    ];
    expect(revisitSkills([{ id: 'lucena', state: 'mastered' }], evidence)).toEqual([
      { skillId: 'lucena', needsReview: false, testSolved: 0, testAttempted: 2 },
    ]);
  });

  it('leaves a mastered skill alone when its tests hold up or are too few to judge', () => {
    expect(revisitSkills([{ id: 'lucena', state: 'mastered' }], [ev('lucena', 't1', true), ev('lucena', 't2', true), ev('lucena', 't3', false)])).toEqual([]);
    expect(revisitSkills([{ id: 'lucena', state: 'mastered' }], [ev('lucena', 't1', false)])).toEqual([]);
  });

  it('ignores skills not finished yet, and puts Needs review first', () => {
    const evidence = [ev('lucena', 't1', false), ev('lucena', 't2', false), ev('philidor', 't3', false), ev('philidor', 't4', false)];
    const skills = [
      { id: 'lucena', state: 'mastered' as const },
      { id: 'philidor', state: 'practising' as const },
      { id: 'queen-mate', state: 'needs_review' as const },
    ];
    expect(revisitSkills(skills, evidence).map((r) => r.skillId)).toEqual(['queen-mate', 'lucena']);
  });
});
