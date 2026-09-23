import { describe, expect, it } from 'vitest';
import { lessonVisuals } from './lessonVisuals';
import type { Line } from './types';

function line(overrides: Partial<Line> = {}): Line {
  return {
    id: 'example',
    name: 'Level 1 — The Straight Pawn Sprint',
    techniqueSummary: 'Use the rule of the square.',
    distinctnessNote: 'White pawn races a king.',
    startFen: '8/8/8/1P6/k7/8/8/7K w - - 0 1',
    sideToMove: 'white',
    expectedResult: 'win',
    mainLine: [{
      ply: 1,
      mover: 'white',
      moveSan: 'b6',
      moveUci: 'b5b6',
      fenBefore: '8/8/8/1P6/k7/8/8/7K w - - 0 1',
      fenAfter: '8/8/1P6/8/k7/8/8/7K b - - 0 1',
    }],
    planCheckpoints: [],
    variants: [],
    ...overrides,
  };
}

describe('lessonVisuals', () => {
  it('outlines the rule-of-the-square zone on selected lessons', () => {
    const visual = lessonVisuals('square-of-the-pawn', line(), 0, 0);
    expect(visual?.arrows).toEqual([{ orig: 'b5', dest: 'b8', brush: 'g' }]);
    expect(visual?.squares.length).toBeGreaterThan(4);
    expect(visual?.note).toContain('pawn’s square');
  });

  it('keeps overlays off ordinary later moves and unselected lessons', () => {
    expect(lessonVisuals('square-of-the-pawn', line(), 0, 1)).toBeNull();
    expect(lessonVisuals('opposition-key-squares', line(), 1, 0)).toBeNull();
  });

  it('adds one restrained plan arrow to the opening lesson of a course', () => {
    const visual = lessonVisuals('lucena-position', line(), 0, 0);
    expect(visual?.arrows).toHaveLength(1);
    expect(visual?.squares).toHaveLength(1);
  });
});
