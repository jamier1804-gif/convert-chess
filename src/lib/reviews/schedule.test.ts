import { describe, it, expect } from 'vitest';
import {
  MAX_REVIEW_BOX,
  REVIEW_INTERVALS_DAYS,
  clampBox,
  courseReviewItemId,
  dailyReviewQueue,
  describeDue,
  dueAtForBox,
  isValidIdPart,
  lessonReviewScenes,
  nextBox,
  nextDueAt,
  pickReviewScene,
  reviewableLessonIds,
} from './schedule';
import type { Course, Line } from '$lib/courses/types';

function line(id: string, extra: Partial<Line> = {}): Line {
  return {
    id,
    name: id,
    techniqueSummary: '',
    distinctnessNote: '',
    startFen: '8/8/8/8/8/8/8/K6k w - - 0 1',
    sideToMove: 'white',
    expectedResult: 'win',
    mainLine: [{ ply: 1, mover: 'white', moveSan: 'Kb1', moveUci: 'a1b1', fenBefore: '', fenAfter: '' }],
    planCheckpoints: [],
    variants: [],
    ...extra,
  };
}

describe('nextBox', () => {
  it('moves up one box on a pass, capped at the last box', () => {
    expect(nextBox(0, true)).toBe(1);
    expect(nextBox(MAX_REVIEW_BOX, true)).toBe(MAX_REVIEW_BOX);
  });

  it('drops two boxes on a fail, never below zero', () => {
    expect(nextBox(5, false)).toBe(3);
    expect(nextBox(1, false)).toBe(0);
    expect(nextBox(0, false)).toBe(0);
  });

  it('clamps junk box values', () => {
    expect(clampBox(Number.NaN)).toBe(0);
    expect(clampBox(99)).toBe(MAX_REVIEW_BOX);
    expect(clampBox(-3)).toBe(0);
  });
});

describe('dueAtForBox', () => {
  it('adds the box interval in days', () => {
    const from = new Date('2026-10-08T12:00:00.000Z');
    expect(dueAtForBox(0, from)).toBe('2026-10-09T12:00:00.000Z');
    expect(dueAtForBox(2, from)).toBe(new Date(from.getTime() + REVIEW_INTERVALS_DAYS[2] * 86_400_000).toISOString());
  });
});

describe('dailyReviewQueue', () => {
  const now = new Date('2026-10-08T12:00:00.000Z');
  const items = [
    { id: 'later', dueAt: '2026-10-10T00:00:00.000Z' },
    { id: 'recent', dueAt: '2026-10-08T11:00:00.000Z' },
    { id: 'oldest', dueAt: '2026-10-01T00:00:00.000Z' },
  ];

  it('returns only due items, most overdue first', () => {
    expect(dailyReviewQueue(items, now).map((i) => i.id)).toEqual(['oldest', 'recent']);
  });

  it('respects the session cap', () => {
    expect(dailyReviewQueue(items, now, 1).map((i) => i.id)).toEqual(['oldest']);
  });

  it('nextDueAt finds the earliest future item', () => {
    expect(nextDueAt(items, now)).toBe('2026-10-10T00:00:00.000Z');
    expect(nextDueAt([], now)).toBeNull();
  });
});

describe('ids', () => {
  it('builds course item ids', () => {
    expect(courseReviewItemId('advanced-pawn-endgames', 'reti-1')).toBe('course:advanced-pawn-endgames.reti-1');
  });

  it('rejects ids that could smuggle separators or junk', () => {
    expect(isValidIdPart('reti-1')).toBe(true);
    expect(isValidIdPart('a.b')).toBe(false);
    expect(isValidIdPart('')).toBe(false);
    expect(isValidIdPart('A')).toBe(false);
    expect(isValidIdPart(7)).toBe(false);
  });
});

describe('lesson scenes', () => {
  const course: Course = {
    id: 'demo',
    trackId: 't',
    title: 'Demo',
    description: '',
    learnLineIds: ['seq-1', 'plain', 'demo-1', 'bad-plain'],
    lines: [
      line('seq-1', { sequenceId: 'seq-1', sequenceIndex: 1, sequenceCount: 4 }),
      line('seq-2', { sequenceId: 'seq-1', sequenceIndex: 2, sequenceCount: 4, practiceEligible: true }),
      line('seq-3', { sequenceId: 'seq-1', sequenceIndex: 3, sequenceCount: 4, practiceEligible: true }),
      line('seq-4', { sequenceId: 'seq-1', sequenceIndex: 4, sequenceCount: 4, practiceEligible: true, sceneRole: 'experiment' }),
      line('plain'),
      line('extra'),
      // A chained lesson with no marked practice scenes: intro + demo only.
      line('demo-1', { sequenceId: 'demo-1', sequenceIndex: 1, sequenceCount: 2 }),
      line('demo-2', { sequenceId: 'demo-1', sequenceIndex: 2, sequenceCount: 2, expectedResult: 'loss' }),
      line('bad-plain', { sceneRole: 'experiment' }),
    ],
  };

  it('lists only guided lessons that have a test scene as reviewable', () => {
    expect(reviewableLessonIds(course)).toEqual(['seq-1', 'plain']);
  });

  it('reviews a chained lesson on its practice scenes, never an experiment', () => {
    expect(lessonReviewScenes(course, 'seq-1').map((l) => l.id)).toEqual(['seq-2', 'seq-3']);
  });

  it("never falls back to a chained lesson's intro or demo scenes", () => {
    expect(lessonReviewScenes(course, 'demo-1')).toEqual([]);
    expect(lessonReviewScenes(course, 'bad-plain')).toEqual([]);
  });

  it('reviews a plain lesson on itself, and an unknown lesson on nothing', () => {
    expect(lessonReviewScenes(course, 'plain').map((l) => l.id)).toEqual(['plain']);
    expect(lessonReviewScenes(course, 'extra')).toEqual([]);
  });

  it('rotates scenes with the review count', () => {
    expect(pickReviewScene(['a', 'b'], 0)).toBe('a');
    expect(pickReviewScene(['a', 'b'], 1)).toBe('b');
    expect(pickReviewScene(['a', 'b'], 2)).toBe('a');
    expect(pickReviewScene([], 3)).toBeNull();
  });
});

describe('describeDue', () => {
  const now = new Date('2026-10-08T12:00:00.000Z');
  it('words the gap in days', () => {
    expect(describeDue('2026-10-08T06:00:00.000Z', now)).toBe('today');
    expect(describeDue('2026-10-09T12:00:00.000Z', now)).toBe('tomorrow');
    expect(describeDue('2026-10-15T12:00:00.000Z', now)).toBe('in 7 days');
  });
});
