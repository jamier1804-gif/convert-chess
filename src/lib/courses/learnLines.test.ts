import { describe, expect, it } from 'vitest';
import { courseLearnLines } from './learnLines';
import type { Course, Line } from './types';

const line = (id: string): Line => ({
  id,
  name: id,
  techniqueSummary: id,
  distinctnessNote: id,
  startFen: '8/8/8/8/8/8/8/K6k w - - 0 1',
  sideToMove: 'white',
  expectedResult: 'draw',
  mainLine: [],
  planCheckpoints: [],
  variants: [],
});

const course = (lines: Line[], learnLineIds?: string[]): Course => ({
  id: 'example',
  trackId: 'example',
  title: 'Example',
  description: 'Example',
  lines,
  learnLineIds,
});

describe('courseLearnLines', () => {
  it('uses every line for legacy courses', () => {
    const lines = [line('a'), line('b')];
    expect(courseLearnLines(course(lines))).toEqual(lines);
  });

  it('returns only the configured guided levels in their configured order', () => {
    const lines = [line('practice-only'), line('level-2'), line('level-1')];
    expect(courseLearnLines(course(lines, ['level-1', 'level-2'])).map((item) => item.id)).toEqual([
      'level-1',
      'level-2',
    ]);
  });
});
