import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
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
  it('fills the empty squares of the rule-of-the-square zone, never a piece', () => {
    const visual = lessonVisuals('square-of-the-pawn', line(), 0, 0);
    expect(visual?.arrows).toEqual([{ orig: 'b5', dest: 'b6', brush: 'g' }]);
    expect(visual?.squares).toHaveLength(15); // 16-cell square minus the pawn's own b5
    expect(visual?.squares).toContainEqual({
      square: 'e7',
      brush: 'y',
      fill: true,
    });
    expect(visual?.squares.some((square) => square.square === 'a4')).toBe(false);
    expect(visual?.note).toContain('defending king on a4');
  });

  it('draws the box overlay on every square-of-the-pawn level, not just the first', () => {
    expect(lessonVisuals('square-of-the-pawn', line(), 0, 1)).not.toBeNull();
    expect(lessonVisuals('opposition-key-squares', line(), 1, 0)).toBeNull();
  });

  it('highlights Rule of the Square levels inside Pawn Endgame Fundamentals', () => {
    const visual = lessonVisuals('pawn-endgame-fundamentals', line({ id: 'rule-of-the-square-box' }), 0, 0);
    expect(visual?.squares).toHaveLength(15);
  });

  it('moves a starting pawn\'s box forward one rank to account for its double step', () => {
    const doubleStep = line({
      id: 'rule-of-the-square-double-step',
      startFen: 'K7/8/8/8/k7/8/6P1/8 w - - 0 1',
      mainLine: [{
        ply: 1,
        mover: 'white',
        moveSan: 'g4',
        moveUci: 'g2g4',
        fenBefore: 'K7/8/8/8/k7/8/6P1/8 w - - 0 1',
        fenAfter: 'K7/8/8/8/k5P1/8/8/8 b - - 0 1',
      }],
    });
    const visual = lessonVisuals('pawn-endgame-fundamentals', doubleStep, 0, 1);
    expect(visual?.squares).toContainEqual({ square: 'b3', brush: 'y', fill: true });
    expect(visual?.squares).toContainEqual({ square: 'g8', brush: 'y', fill: true });
    expect(visual?.squares).not.toContainEqual({ square: 'b2', brush: 'y', fill: true });
    expect(visual?.squares.filter((square) => square.brush === 'y')).toHaveLength(36);
  });

  it('keeps the gold box visible on every learner move in both shipped Rule of the Square levels', () => {
    const course = JSON.parse(readFileSync(resolve(process.cwd(), 'content/courses/pawn-endgame-fundamentals.json'), 'utf8')) as { lines: Line[] };
    for (const [lineIndex, lesson] of course.lines.entries()) {
      if (!lesson.id.startsWith('rule-of-the-square-')) continue;
      lesson.mainLine.forEach((step, stepIndex) => {
        if (step.mover !== 'white') return;
        const visual = lessonVisuals('pawn-endgame-fundamentals', lesson, stepIndex, lineIndex);
        expect(visual, `${lesson.id} ply ${step.ply}`).not.toBeNull();
        expect(visual?.squares.some((square) => square.brush === 'y'), `${lesson.id} ply ${step.ply}`).toBe(true);
      });
    }
  });

  it('marks the promotion corner and the defending king\'s real distance to it on Rook Pawn Exception', () => {
    const racing = line({
      id: 'the-wrong-corner',
      startFen: '8/3k4/8/2K5/P7/8/8/8 w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'Kb6',
          moveUci: 'c5b6',
          fenBefore: '8/3k4/8/2K5/P7/8/8/8 w - - 0 1',
          fenAfter: '8/3k4/1K6/8/P7/8/8/8 b - - 1 1',
        },
      ],
    });
    expect(lessonVisuals('rook-pawn-exception', racing, 0, 0)).toEqual({
      arrows: [{ orig: 'c5', dest: 'b6', brush: 'g' }],
      squares: [{ square: 'a8', brush: 'y', fill: true }],
      note: 'Gold marks a8, the promotion corner. The defending king on d7 is 3 king moves away.',
    });
  });

  it('reports zero distance when the defending king already stands on the corner', () => {
    const onCorner = line({
      id: 'why-rook-pawns-are-different',
      startFen: 'k7/8/1K6/P7/8/8/8/8 w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'Kc7',
          moveUci: 'b6c7',
          fenBefore: 'k7/8/1K6/P7/8/8/8/8 w - - 0 1',
          fenAfter: 'k7/2K5/8/P7/8/8/8/8 b - - 1 1',
        },
      ],
    });
    const visual = lessonVisuals('rook-pawn-exception', onCorner, 0, 0);
    expect(visual?.squares).toEqual([]);
    expect(visual?.note).toBe('The defending king already stands on a8, the promotion corner.');
  });

  it('draws the cleared road of the new passed pawn on Breakthrough', () => {
    const sac = line({
      id: 'what-a-breakthrough-is',
      startFen: '7k/8/8/1pp5/1PP5/3K4/8/8 w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'cxb5',
          moveUci: 'c4b5',
          fenBefore: '7k/8/8/1pp5/1PP5/3K4/8/8 w - - 0 1',
          fenAfter: '7k/8/8/1Pp5/1P6/3K4/8/8 b - - 0 1',
        },
      ],
    });
    const visual = lessonVisuals('breakthrough', sac, 0, 0);
    // The capturing pawn on b5 is now passed: a blue arrow shows its road.
    expect(visual?.arrows).toEqual([
      { orig: 'c4', dest: 'b5', brush: 'g' },
      { orig: 'b5', dest: 'b8', brush: 'b' },
    ]);
    expect(visual?.squares).toEqual([]);
    expect(visual?.note).toContain('passed pawn on b5');
  });

  it('shows only the move arrow for a Breakthrough king move that does not touch a pawn', () => {
    const kingMove = line({
      id: 'no-pawn-move',
      startFen: '8/8/2k5/2pp4/1PPP4/8/8/7K w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'Kg2',
          moveUci: 'h1g2',
          fenBefore: '8/8/2k5/2pp4/1PPP4/8/8/7K w - - 0 1',
          fenAfter: '8/8/2k5/2pp4/1PPP4/6K1/8/8 b - - 1 1',
        },
      ],
    });
    expect(lessonVisuals('breakthrough', kingMove, 0, 0)).toEqual({
      arrows: [{ orig: 'h1', dest: 'g2', brush: 'g' }],
      squares: [],
      note: '',
    });
  });

  it('reads key squares back from the coachText itself, never from geometry', () => {
    const keySquare = line({
      id: 'walk-to-the-key-square-direct',
      startFen: '4k3/8/8/3K4/4P3/8/8/8 w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'Kd6',
          moveUci: 'd5d6',
          fenBefore: '4k3/8/8/3K4/4P3/8/8/8 w - - 0 1',
          fenAfter: '4k3/8/3K4/8/4P3/8/8/8 b - - 1 1',
          coachText: "This pawn's key squares are d6, e6 and f6 — reach one and it queens no matter what Black does. Play Kd6.",
        },
      ],
    });
    expect(lessonVisuals('opposition-key-squares', keySquare, 0, 0)).toEqual({
      arrows: [{ orig: 'd5', dest: 'd6', brush: 'g' }],
      squares: [
        { square: 'd6', brush: 'y', fill: true },
        { square: 'e6', brush: 'y', fill: true },
        { square: 'f6', brush: 'y', fill: true },
      ],
      note: "Gold marks this pawn's key squares: d6, e6, f6.",
    });
  });

  it('uses explicit key-square metadata when conversational copy omits coordinates', () => {
    const keySquare = line({
      keySquares: ['e4', 'f4', 'g4'],
      startFen: '5k2/8/8/8/8/8/5P2/4K3 w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'Ke2',
          moveUci: 'e1e2',
          fenBefore: '5k2/8/8/8/8/8/5P2/4K3 w - - 0 1',
          fenAfter: '5k2/8/8/8/8/8/4KP2/8 b - - 1 1',
          coachText: 'The gold squares are your target. Lead the pawn with your King.',
        },
      ],
    });
    expect(lessonVisuals('opposition-key-squares', keySquare, 0, 0)?.squares).toEqual([
      { square: 'e4', brush: 'y', fill: true },
      { square: 'f4', brush: 'y', fill: true },
      { square: 'g4', brush: 'y', fill: true },
    ]);
  });

  it('persists named key squares onto later steps of the same line and still arrows every white move', () => {
    const persisted = line({
      id: 'walk-to-the-key-square-dont-push-early',
      startFen: '8/8/4k3/8/3K4/4P3/8/8 w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'Ke4',
          moveUci: 'd4e4',
          fenBefore: '8/8/4k3/8/3K4/4P3/8/8 w - - 0 1',
          fenAfter: '8/8/4k3/8/4K3/4P3/8/8 b - - 1 1',
          coachText: "This pawn's key squares are d5, e5 and f5. Play Ke4.",
        },
        {
          ply: 2,
          mover: 'black',
          moveSan: 'Kd6',
          moveUci: 'e6d6',
          fenBefore: '8/8/4k3/8/4K3/4P3/8/8 b - - 1 1',
          fenAfter: '8/8/3k4/8/4K3/4P3/8/8 w - - 2 2',
        },
        {
          ply: 3,
          mover: 'white',
          moveSan: 'Kf5',
          moveUci: 'e4f5',
          fenBefore: '8/8/3k4/8/4K3/4P3/8/8 w - - 2 2',
          fenAfter: '8/8/3k4/5K2/4P3/8/8/8 b - - 3 2',
          coachText: 'Kf5 reaches a key square. Play Kf5.',
        },
      ],
    });
    expect(lessonVisuals('opposition-key-squares', persisted, 2, 0)).toEqual({
      arrows: [{ orig: 'e4', dest: 'f5', brush: 'g' }],
      squares: [
        { square: 'd5', brush: 'y', fill: true },
        { square: 'e5', brush: 'y', fill: true },
        { square: 'f5', brush: 'y', fill: true },
      ],
      note: "Gold marks this pawn's key squares: d5, e5, f5.",
    });
  });

  it('still draws the move arrow when the step names no key square, without inventing a highlight', () => {
    const noSquares = line({
      id: 'distant-opposition-even-to-odd',
      startFen: '8/3k4/8/8/3K4/3P4/8/8 w - - 0 1',
      mainLine: [
        {
          ply: 1,
          mover: 'white',
          moveSan: 'Kd4',
          moveUci: 'd4d4',
          fenBefore: '8/3k4/8/8/3K4/3P4/8/8 w - - 0 1',
          fenAfter: '8/3k4/8/8/3K4/3P4/8/8 b - - 1 1',
          coachText: 'Count the squares between the kings. Play Kd4.',
        },
      ],
    });
    expect(lessonVisuals('opposition-key-squares', noSquares, 0, 0)).toEqual({
      arrows: [{ orig: 'd4', dest: 'd4', brush: 'g' }],
      squares: [],
      note: '',
    });
  });

  it('shows the move arrow on ordinary triangulation-course moves without inventing a highlight', () => {
    expect(lessonVisuals('triangulation', line(), 0, 0)).toEqual({
      arrows: [{ orig: 'b5', dest: 'b6', brush: 'g' }],
      squares: [],
      note: '',
    });
  });

  it('shows a move arrow and a note, without painting pieces, on every basic-checkmate move', () => {
    const course = JSON.parse(readFileSync(resolve(process.cwd(), 'content/courses/basic-checkmates.json'), 'utf8')) as { lines: Line[] };
    for (const [lineIndex, lesson] of course.lines.entries()) {
      for (const [stepIndex, step] of lesson.mainLine.entries()) {
        if (step.mover !== 'white') continue;
        const visual = lessonVisuals('basic-checkmates', lesson, stepIndex, lineIndex);
        expect(visual?.arrows, `${lesson.id} ply ${step.ply}`).toEqual([
          { orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' },
        ]);
        expect(visual?.squares, `${lesson.id} ply ${step.ply}`).toEqual([]);
        expect(visual?.note, `${lesson.id} note`).not.toBe('');
      }
    }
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
    expect(lessonVisuals('short-side-defense', shortSide, 0, 1)).toEqual({
      arrows: [{ orig: 'f1', dest: 'g1', brush: 'g' }],
      squares: [],
      note: '',
    });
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
  // The highlight rule for every shipped course: highlights go on empty
  // squares only, never on the square the green arrow already points to, and
  // at most three per step. The rule-of-the-square box is the one zone that
  // is itself the concept.
  it('arrows the move to play on every learner prompt of every shipped course', () => {
    const dir = resolve(process.cwd(), 'content/courses');
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
      const course = JSON.parse(readFileSync(resolve(dir, file), 'utf8')) as { id: string; lines: Line[] };
      for (const [lineIndex, lesson] of course.lines.entries()) {
        for (const [stepIndex, step] of lesson.mainLine.entries()) {
          const visual = lessonVisuals(course.id, lesson, stepIndex, lineIndex);
          if (step.mover !== lesson.sideToMove) {
            expect(visual).toBeNull();
            continue;
          }
          const [orig, dest] = [step.moveUci.slice(0, 2), step.moveUci.slice(2, 4)];
          expect(visual?.arrows, `${course.id}/${lesson.id} ply ${step.ply}`).toContainEqual(expect.objectContaining({ orig, dest, brush: 'g' }));
        }
      }
    }
  });

  it('follows the highlight rules on every step of every shipped course', () => {
    const dir = resolve(process.cwd(), 'content/courses');
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
      const course = JSON.parse(readFileSync(resolve(dir, file), 'utf8')) as { id: string; lines: Line[] };
      for (const [lineIndex, lesson] of course.lines.entries()) {
        for (const [stepIndex, step] of lesson.mainLine.entries()) {
          const visual = lessonVisuals(course.id, lesson, stepIndex, lineIndex);
          if (!visual) continue;
          const where = `${course.id}/${lesson.id} ply ${step.ply}`;
          const board = new Chess(step.fenBefore);
          const greenDests = new Set(visual.arrows.filter((arrow) => arrow.brush === 'g').map((arrow) => arrow.dest));
          const zone = lesson.id.startsWith('rule-of-the-square-');
          if (!zone) expect(visual.squares.length, where).toBeLessThanOrEqual(3);
          for (const { square } of visual.squares) {
            expect(board.get(square as Parameters<Chess['get']>[0]), `${where}: piece on ${square}`).toBeUndefined();
            if (!zone) expect(greenDests.has(square), `${where}: ${square} is the arrow's own target`).toBe(false);
          }
        }
      }
    }
  });
});
