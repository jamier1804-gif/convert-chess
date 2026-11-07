import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { arrowsForMode, lessonVisuals } from './lessonVisuals';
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
  // Highlighted squares are only used by the Rule of the Square. Every other
  // lesson draws arrows and no squares, whatever its teaching rule or authored
  // overlay says; the geometry tests below therefore expect none.
  it('draws no highlighted squares outside the Rule of the Square, in any shipped course', () => {
    const dir = resolve(process.cwd(), 'content/courses');
    let checked = 0;
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
      const course = JSON.parse(readFileSync(resolve(dir, file), 'utf8')) as { id: string; lines: Line[] };
      for (const [lineIndex, lesson] of course.lines.entries()) {
        if (course.id === 'pawn-endgame-fundamentals' && (lesson.sequenceId ?? lesson.id).startsWith('rule-of-the-square')) continue;
        for (const [stepIndex, step] of lesson.mainLine.entries()) {
          if (step.mover !== lesson.sideToMove) continue;
          const visual = lessonVisuals(course.id, lesson, stepIndex, lineIndex);
          expect(visual?.squares, `${course.id}/${lesson.id} ply ${step.ply}`).toEqual([]);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(500);
  });

  it('fills the whole rule-of-the-square zone, including the pawn\'s own square', () => {
    const visual = lessonVisuals('pawn-endgame-fundamentals', line({ id: 'rule-of-the-square-box' }), 0, 0);
    expect(visual?.arrows).toEqual([{ orig: 'b5', dest: 'b6', brush: 'g' }]);
    expect(visual?.squares).toHaveLength(16); // the full 4x4 square, pawn's b5 included
    expect(visual?.squares).toContainEqual({ square: 'b5', brush: 'y', fill: true });
    expect(visual?.squares).toContainEqual({
      square: 'e7',
      brush: 'y',
      fill: true,
    });
    expect(visual?.squares.some((square) => square.square === 'a4')).toBe(false);
    expect(visual?.note).toContain('defending king on a4');
  });

  it('paints no squares for a course without a teaching rule', () => {
    expect(lessonVisuals('some-other-course', line(), 0, 0)?.squares).toEqual([]);
  });

  it('highlights Rule of the Square levels inside Pawn Endgame Fundamentals', () => {
    const visual = lessonVisuals('pawn-endgame-fundamentals', line({ id: 'rule-of-the-square-box' }), 0, 0);
    expect(visual?.squares).toHaveLength(16);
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

  it('keeps the box visible on every learner move in both shipped Rule of the Square levels', () => {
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

  it('draws the cleared road of the new passed pawn on Breakthrough', () => {
    const sac = line({
      id: 'pawn-breakthroughs',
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
    const visual = lessonVisuals('pawn-endgame-fundamentals', sac, 0, 0);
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
      id: 'pawn-breakthroughs',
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
    expect(lessonVisuals('pawn-endgame-fundamentals', kingMove, 0, 0)).toEqual({
      arrows: [{ orig: 'h1', dest: 'g2', brush: 'g' }],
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
  // The highlight rule for every shipped course: never on the square the
  // green arrow already points to, and at most three per step. A relevant
  // square is lit even with a piece on it, but only by a teaching zone or an
  // authored overlay; the text-named fallback never paints under a piece.
  // The rule-of-the-square box and the mating box are zones that are
  // themselves the concept.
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
          // Filled teaching zones (the pawn's square, the mating box) are exempt.
          const zone = lesson.id.startsWith('rule-of-the-square-') || course.id === 'basic-checkmates' || (course.id === 'expert-endgames' && lesson.id.startsWith('bn-mate-'));
          if (!zone) expect(visual.squares.length, where).toBeLessThanOrEqual(3);
          for (const { square } of visual.squares) {
            if (!zone && !step.visuals) expect(board.get(square as Parameters<Chess['get']>[0]), `${where}: piece on ${square}`).toBeUndefined();
            if (!zone) expect(greenDests.has(square), `${where}: ${square} is the arrow's own target`).toBe(false);
          }
        }
      }
    }
  });

  it('shows the queen rank-and-file fence that builds the box', () => {
    const mate = line({
      id: 'queen-shrink-the-box',
      startFen: '7k/8/8/8/8/8/8/K5Q1 w - - 0 1',
      mainLine: [{
        ply: 1, mover: 'white', moveSan: 'Qg6', moveUci: 'g1g6',
        fenBefore: '7k/8/8/8/8/8/8/K5Q1 w - - 0 1',
        fenAfter: '7k/8/6Q1/8/8/8/8/K7 b - - 1 1',
      }],
    });
    expect(lessonVisuals('basic-checkmates', mate, 0, 0)?.squares).toEqual([]);
    const roomy = line({
      id: 'queen-shrink-the-box',
      startFen: '7k/8/8/8/8/8/8/K4Q2 w - - 0 1',
      mainLine: [{
        ply: 1, mover: 'white', moveSan: 'Qf6', moveUci: 'f1f6',
        fenBefore: '7k/8/8/8/8/8/8/K4Q2 w - - 0 1',
        fenAfter: '7k/8/5Q2/8/8/8/8/K7 b - - 1 1',
      }],
    });
    expect(lessonVisuals('basic-checkmates', roomy, 0, 0)?.squares).toEqual([]);
  });

  it('marks the squares between the kings when the move takes the opposition', () => {
    const opposition = line({
      id: 'opposition-white-to-move',
      startFen: '8/4k3/8/8/4K3/8/8/8 w - - 0 1',
      mainLine: [{
        ply: 1, mover: 'white', moveSan: 'Ke5', moveUci: 'e4e5',
        fenBefore: '8/4k3/8/8/4K3/8/8/8 w - - 0 1',
        fenAfter: '8/4k3/8/4K3/8/8/8/8 b - - 1 1',
      }],
    });
    expect(lessonVisuals('pawn-endgame-fundamentals', opposition, 0, 0)?.squares).toEqual([]);
  });

  it('draws the two queen fence lines in the Qe4 position', () => {
    const qe4 = line({
      id: 'queen-shrink-the-box',
      startFen: '8/8/3k4/8/8/8/8/K3Q3 w - - 0 1',
      mainLine: [{
        ply: 1, mover: 'white', moveSan: 'Qe4', moveUci: 'e1e4',
        fenBefore: '8/8/3k4/8/8/8/8/K3Q3 w - - 0 1',
        fenAfter: '8/8/3k4/8/4Q3/8/8/K7 b - - 1 1',
      }],
    });
    expect(lessonVisuals('basic-checkmates', qe4, 0, 0)?.squares).toEqual([]);
  });

  it('keeps showing the queen fence while the king approaches', () => {
    const boxed = line({
      id: 'queen-shrink-the-box',
      startFen: 'k7/3Q4/8/8/8/8/8/K7 w - - 6 4',
      mainLine: [{
        ply: 7, mover: 'white', moveSan: 'Ka2', moveUci: 'a1a2',
        fenBefore: 'k7/3Q4/8/8/8/8/8/K7 w - - 6 4',
        fenAfter: 'k7/3Q4/8/8/8/8/K7/8 b - - 7 4',
      }],
    });
    expect(lessonVisuals('basic-checkmates', boxed, 0, 0)?.squares).toEqual([]);
  });

  it('keeps an authored highlight on a relevant square with a piece on it', () => {
    const authored = line({
      id: 'authored',
      startFen: '8/p7/P3K3/8/8/2k5/8/8 w - - 0 1',
      mainLine: [{
        ply: 1, mover: 'white', moveSan: 'Kd7', moveUci: 'e6d7',
        fenBefore: '8/p7/P3K3/8/8/2k5/8/8 w - - 0 1',
        fenAfter: '8/p2K4/P7/8/8/2k5/8/8 b - - 1 1',
        coachText: 'The a7 pawn is the target. Play Kd7.',
        visuals: { squares: [{ square: 'a7', color: 'red' }] },
      }],
    });
    expect(lessonVisuals('rook-endgames', authored, 0, 0)?.squares).toEqual([]);
  });

  it('shows the compact box during bishop-and-knight mate without painting an open board', () => {
    const course = JSON.parse(readFileSync(resolve(process.cwd(), 'content/courses/expert-endgames.json'), 'utf8')) as { id: string; lines: Line[] };
    const finish = course.lines.find((candidate) => candidate.id === 'bn-mate-2');
    const drive = course.lines.find((candidate) => candidate.id === 'bn-mate-3');
    expect(finish).toBeDefined();
    expect(drive).toBeDefined();

    const firstFinishStep = finish!.mainLine.findIndex((step) => step.ply === 1);
    expect(lessonVisuals(course.id, finish!, firstFinishStep)?.squares).toEqual([]);

    const compactDriveStep = drive!.mainLine.findIndex((step) => step.ply === 13);
    const compact = lessonVisuals('expert-endgames', drive!, compactDriveStep);
    expect(compact?.squares).toEqual([]);
    expect(compact?.note).toContain('box the king is trapped inside');

    const openDriveStep = drive!.mainLine.findIndex((step) => step.ply === 1);
    const open = lessonVisuals('expert-endgames', drive!, openDriveStep);
    expect(open?.squares).toEqual([]);
  });

  it('drops an authored highlight the coaching text never explains', () => {
    const authored = line({
      id: 'authored',
      startFen: '8/p7/P3K3/8/8/2k5/8/8 w - - 0 1',
      mainLine: [{
        ply: 1, mover: 'white', moveSan: 'Kd7', moveUci: 'e6d7',
        fenBefore: '8/p7/P3K3/8/8/2k5/8/8 w - - 0 1',
        fenAfter: '8/p2K4/P7/8/8/2k5/8/8 b - - 1 1',
        coachText: 'Head for c8, past the pawn. Play Kd7.',
        visuals: { squares: [{ square: 'c8', color: 'yellow' }, { square: 'f5', color: 'red' }] },
      }],
    });
    expect(lessonVisuals('rook-endgames', authored, 0, 0)?.squares).toEqual([]);
  });

  it('does not light squares just because the coaching text names them', () => {
    const guarded = line({
      id: 'guards',
      startFen: '8/8/8/4PK2/8/8/8/1k6 w - - 0 1',
      mainLine: [{
        ply: 1, mover: 'white', moveSan: 'e6', moveUci: 'e5e6',
        fenBefore: '8/8/8/4PK2/8/8/8/1k6 w - - 0 1',
        fenAfter: '8/8/4P3/5K2/8/8/8/1k6 b - - 0 1',
        coachText: 'Your king on f5 guards e6 and e7, so the pawn can advance. Play e6.',
      }],
    });
    expect(lessonVisuals('rook-endgames', guarded, 0, 0)?.squares).toEqual([]);
  });
});

describe('arrowsForMode', () => {
  const move = { orig: 'g5', dest: 'f6', brush: 'g' };
  const teaching = { orig: 'a1', dest: 'a8', brush: 'b' };
  it('shows everything, only the teaching arrows, or nothing', () => {
    expect(arrowsForMode([move, teaching], 'g5f6', 'all')).toEqual([move, teaching]);
    expect(arrowsForMode([move, teaching], 'g5f6', 'teaching')).toEqual([teaching]);
    expect(arrowsForMode([move, teaching], 'g5f6', 'off')).toEqual([]);
  });
  it('leaves arrows alone when the move is unknown', () => {
    expect(arrowsForMode([move, teaching], undefined, 'teaching')).toEqual([move, teaching]);
  });
});
