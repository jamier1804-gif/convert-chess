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
    mainLine: [
      {
        ply: 1,
        mover: 'white',
        moveSan: 'b6',
        moveUci: 'b5b6',
        fenBefore: '8/8/8/1P6/k7/8/8/7K w - - 0 1',
        fenAfter: '8/8/1P6/8/k7/8/8/7K b - - 0 1',
      },
    ],
    planCheckpoints: [],
    variants: [],
    ...overrides,
  };
}

describe('lessonVisuals', () => {
  it('fills the complete rule-of-the-square zone on the introductory lesson', () => {
    const visual = lessonVisuals('square-of-the-pawn', line(), 0, 0);
    expect(visual?.arrows).toEqual([{ orig: 'b5', dest: 'b8', brush: 'g' }]);
    expect(visual?.squares).toHaveLength(16);
    expect(visual?.squares).toContainEqual({
      square: 'e7',
      brush: 'y',
      fill: true,
    });
    expect(visual?.note).toContain('complete square');
  });

  it('keeps overlays off ordinary later moves and unselected lessons', () => {
    expect(lessonVisuals('square-of-the-pawn', line(), 0, 1)).toBeNull();
    expect(lessonVisuals('opposition-key-squares', line(), 1, 0)).toBeNull();
  });

  it('marks only the oracle-verified key square in the approved opposition lesson', () => {
    const keySquare = line({
      id: 'choose-the-far-side-route',
      startFen: '8/8/5k2/8/3P4/3K4/8/8 w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'Kc4',
          moveUci: 'd3c4',
          fenBefore: '8/8/5k2/8/3P4/3K4/8/8 w - - 0 1',
          fenAfter: '8/8/5k2/8/2KP4/8/8/8 b - - 1 1',
        },
      ],
    });
    expect(lessonVisuals('opposition-key-squares', keySquare, 0, 4)).toEqual({
      arrows: [{ orig: 'd3', dest: 'c4', brush: 'g' }],
      squares: [{ square: 'c6', brush: 'y', fill: true }],
      note: 'Gold marks c6, the verified key square for this exact position.',
    });
  });

  it('does not add a generic arrow or enemy-king highlight without a verified concept', () => {
    expect(lessonVisuals('lucena-position', line(), 0, 0)).toBeNull();
  });

  it('draws the rook wall on the introductory cutting-off lesson', () => {
    const cutoff = line({
      startFen: '8/8/8/7k/8/5P2/5K2/5R2 w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'Rg1',
          moveUci: 'f1g1',
          fenBefore: '8/8/8/7k/8/5P2/5K2/5R2 w - - 0 1',
          fenAfter: '8/8/8/7k/8/5P2/5K2/6R1 b - - 1 1',
        },
      ],
    });
    const visual = lessonVisuals('cutting-off-the-king', cutoff, 0, 0);
    expect(visual?.arrows).toEqual([{ orig: 'f1', dest: 'g1', brush: 'g' }]);
    expect(visual?.squares).toHaveLength(8);
    expect(visual?.squares).toContainEqual({
      square: 'g5',
      brush: 'b',
      fill: true,
    });
  });

  it('shows the short and long sides only on the introductory defence lesson', () => {
    const shortSide = line({
      startFen: 'R7/1r6/8/4k3/4p3/8/8/5K2 w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'Kg1',
          moveUci: 'f1g1',
          fenBefore: 'R7/1r6/8/4k3/4p3/8/8/5K2 w - - 0 1',
          fenAfter: 'R7/1r6/8/4k3/4p3/8/8/6K1 b - - 1 1',
        },
      ],
    });
    const visual = lessonVisuals('short-side-defense', shortSide, 0, 0);
    expect(visual?.arrows).toEqual([{ orig: 'f1', dest: 'g1', brush: 'g' }]);
    expect(visual?.squares).toContainEqual({
      square: 'h1',
      brush: 'y',
      fill: true,
    });
    expect(visual?.squares).toContainEqual({
      square: 'a1',
      brush: 'b',
      fill: true,
    });
    expect(visual?.squares).toHaveLength(7);
    expect(visual?.note).toContain('short side');
    expect(lessonVisuals('short-side-defense', shortSide, 0, 1)).toBeNull();
  });

  it('draws a skewer only when a checking slider has an enemy piece behind the king', () => {
    const skewer = line({
      startFen: '6r1/8/8/8/6k1/4P3/4K3/4R3 w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'Rg1+',
          moveUci: 'e1g1',
          fenBefore: '6r1/8/8/8/6k1/4P3/4K3/4R3 w - - 0 1',
          fenAfter: '6r1/8/8/8/6k1/4P3/4K3/6R1 b - - 1 1',
        },
      ],
    });
    const visual = lessonVisuals('cutting-off-the-king', skewer, 0, 2);
    expect(visual?.arrows).toContainEqual({
      orig: 'g1',
      dest: 'g8',
      brush: 'r',
    });
    expect(visual?.squares).toEqual([]);
    expect(visual?.note).toContain('skewer');
  });
});
