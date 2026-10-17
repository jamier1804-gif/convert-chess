import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkCopyOverrides, filterCopyOverrides, validateCopyOverride } from './copyOverrides';
import type { Course, Line, MainLineStep } from './types';

const basicCheckmates: Course = JSON.parse(
  readFileSync(resolve(process.cwd(), 'content/courses/basic-checkmates.json'), 'utf8'),
);
const pawnEndgameFundamentals: Course = JSON.parse(
  readFileSync(resolve(process.cwd(), 'content/courses/pawn-endgame-fundamentals.json'), 'utf8'),
);
const coursesById: Record<string, Course> = {
  'basic-checkmates': basicCheckmates,
  'pawn-endgame-fundamentals': pawnEndgameFundamentals,
};

const snapshotRows = JSON.parse(
  readFileSync(resolve(process.cwd(), 'src/lib/courses/fixtures/course-copy-overrides-2026-10-17.json'), 'utf8'),
);

function step(overrides: Partial<MainLineStep>): MainLineStep {
  return {
    ply: 1,
    mover: 'white',
    moveSan: 'Kg5',
    moveUci: 'g6g5',
    fenBefore: '8/8/8/8/8/8/8/K6k w - - 0 1',
    fenAfter: '8/8/8/8/8/8/8/K6k w - - 0 1',
    ...overrides,
  };
}

function line(overrides: Partial<Line>): Line {
  return {
    id: 'example-line',
    name: 'Example',
    techniqueSummary: 'Example',
    distinctnessNote: 'Example',
    startFen: '8/8/8/8/8/8/8/K6k w - - 0 1',
    sideToMove: 'white',
    expectedResult: 'draw',
    mainLine: [],
    planCheckpoints: [],
    variants: [],
    ...overrides,
  };
}

function course(overrides: Partial<Course>): Course {
  return {
    id: 'example-course',
    trackId: 'example',
    title: 'Example',
    description: 'Example',
    lines: [],
    ...overrides,
  };
}

describe('validateCopyOverride', () => {
  it('rejects a row with no matching course', () => {
    expect(validateCopyOverride({ line_id: 'anything', ply: 1, field: 'coachText', value: 'x' }, null)).toEqual({
      ok: false,
      reason: 'unknown-course',
    });
  });

  it('rejects a ply with no matching mainLine step', () => {
    const row = { line_id: 'queen-shrink-the-box', ply: 999, field: 'coachText', value: 'x' };
    expect(validateCopyOverride(row, basicCheckmates)).toEqual({ ok: false, reason: 'unknown-ply' });
  });

  it('rejects a ply the learner never plays (mover !== sideToMove)', () => {
    const row = { line_id: 'opposition-white-to-move', ply: 2, field: 'coachText', value: 'x' };
    expect(validateCopyOverride(row, pawnEndgameFundamentals)).toEqual({ ok: false, reason: 'non-learner-ply' });
  });

  it('uses sideToMove, not ply parity, to decide which plies the learner plays', () => {
    const blackLearnerCourse = course({
      lines: [
        line({
          id: 'black-learner-line',
          sideToMove: 'black',
          mainLine: [
            step({ ply: 1, mover: 'white', moveSan: 'Kf5' }),
            step({ ply: 2, mover: 'black', moveSan: 'Kf7' }),
          ],
        }),
      ],
    });

    expect(
      validateCopyOverride({ line_id: 'black-learner-line', ply: 1, field: 'coachText', value: 'x' }, blackLearnerCourse),
    ).toEqual({ ok: false, reason: 'non-learner-ply' });
    expect(
      validateCopyOverride({ line_id: 'black-learner-line', ply: 2, field: 'coachText', value: 'x' }, blackLearnerCourse),
    ).toEqual({ ok: true });
  });

  it('rejects completionText on a non-zero ply', () => {
    const row = { line_id: 'queen-shrink-the-box', ply: 3, field: 'completionText', value: 'x' };
    expect(validateCopyOverride(row, basicCheckmates)).toEqual({ ok: false, reason: 'invalid-field' });
  });

  it('rejects coachText on ply 0 (the completionText sentinel)', () => {
    const row = { line_id: 'queen-shrink-the-box', ply: 0, field: 'coachText', value: 'x' };
    expect(validateCopyOverride(row, basicCheckmates)).toEqual({ ok: false, reason: 'invalid-field' });
  });

  it('rejects a field that is not coachText/coachPrompt/completionText', () => {
    const row = { line_id: 'queen-shrink-the-box', ply: 1, field: 'foo', value: 'x' };
    expect(validateCopyOverride(row, basicCheckmates)).toEqual({ ok: false, reason: 'invalid-field' });
  });

  it('keeps the opposition-white-to-move ply 9 snapshot row, even though its text is chess-wrong', () => {
    const row = snapshotRows.find(
      (candidate: { line_id: string; ply: number }) =>
        candidate.line_id === 'opposition-white-to-move' && candidate.ply === 9,
    );
    expect(row).toBeDefined();
    expect(validateCopyOverride(row, pawnEndgameFundamentals)).toEqual({ ok: true });
  });

  it('opposition-black-to-move: learner is White but Black moves first, so the learner plies are 2/4/6, not 1/3/5', () => {
    const line_id = 'opposition-black-to-move';

    for (const ply of [2, 4, 6]) {
      expect(validateCopyOverride({ line_id, ply, field: 'coachText', value: 'x' }, pawnEndgameFundamentals)).toEqual({
        ok: true,
      });
    }
    expect(validateCopyOverride({ line_id, ply: 0, field: 'completionText', value: 'x' }, pawnEndgameFundamentals)).toEqual({
      ok: true,
    });
    for (const ply of [1, 3, 5]) {
      expect(validateCopyOverride({ line_id, ply, field: 'coachText', value: 'x' }, pawnEndgameFundamentals)).toEqual({
        ok: false,
        reason: 'non-learner-ply',
      });
    }
  });
});

describe('filterCopyOverrides on the 2026-10-17 snapshot', () => {
  it('drops exactly the orphaned creating-a-passed-pawn-1 row and keeps the other 25', () => {
    const byCourse = new Map<string, typeof snapshotRows>();
    for (const row of snapshotRows) {
      byCourse.set(row.course_id, [...(byCourse.get(row.course_id) ?? []), row]);
    }

    const kept: unknown[] = [];
    const dropped: { row: { line_id: string; ply: number }; reason: string }[] = [];
    for (const [courseId, rows] of byCourse) {
      const result = filterCopyOverrides(rows, coursesById[courseId] ?? null);
      kept.push(...result.kept);
      dropped.push(...result.dropped);
    }

    expect(kept).toHaveLength(25);
    expect(dropped).toHaveLength(1);
    expect(dropped[0].reason).toBe('unknown-line');
    expect(dropped[0].row.line_id).toBe('creating-a-passed-pawn-1');
    expect(dropped[0].row.ply).toBe(1);
  });
});

describe('checkCopyOverrides', () => {
  it('flags a row whose value is byte-identical to the file text as redundant', () => {
    const orphan = snapshotRows.find(
      (candidate: { line_id: string }) => candidate.line_id === 'creating-a-passed-pawn-1',
    );
    expect(orphan).toBeDefined();
    const remapped = { ...orphan, line_id: 'creating-passed-pawn-1' };

    const [result] = checkCopyOverrides([remapped], coursesById);
    expect(result.ok).toBe(true);
    expect(result.flags).toContain('redundant');
  });

  it('flags a "Play <SAN>." instruction that no longer matches the step', () => {
    const row = {
      course_id: 'pawn-endgame-fundamentals',
      line_id: 'opposition-white-to-move',
      ply: 1,
      field: 'coachText',
      value: 'Play Kh5.',
    };

    const [result] = checkCopyOverrides([row], coursesById);
    expect(result.ok).toBe(true);
    expect(result.flags).toContain('move-mismatch');
    expect(result.flags).not.toContain('redundant');
  });

  it('reports every validation reason for the synthetic and snapshot rows together', () => {
    const results = checkCopyOverrides(
      [
        { course_id: 'does-not-exist', line_id: 'anything', ply: 1, field: 'coachText', value: 'x' },
        { course_id: 'basic-checkmates', line_id: 'queen-shrink-the-box', ply: 999, field: 'coachText', value: 'x' },
      ],
      coursesById,
    );
    expect(results.map((r) => r.reason)).toEqual(['unknown-course', 'unknown-ply']);
  });
});
