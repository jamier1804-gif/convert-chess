import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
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
  it('fills the complete rule-of-the-square zone plus the defending king on the introductory lesson', () => {
    const visual = lessonVisuals('square-of-the-pawn', line(), 0, 0);
    expect(visual?.arrows).toEqual([{ orig: 'b5', dest: 'b6', brush: 'g' }]);
    expect(visual?.squares).toHaveLength(17); // 16-cell square + the defending king's own square
    expect(visual?.squares).toContainEqual({
      square: 'e7',
      brush: 'y',
      fill: true,
    });
    expect(visual?.squares).toContainEqual({
      square: 'a4',
      brush: 'b',
      fill: true,
    });
    expect(visual?.note).toContain('defending king');
  });

  it('draws the box overlay on every square-of-the-pawn level, not just the first', () => {
    expect(lessonVisuals('square-of-the-pawn', line(), 0, 1)).not.toBeNull();
    expect(lessonVisuals('opposition-key-squares', line(), 1, 0)).toBeNull();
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
      squares: [
        { square: 'a8', brush: 'y', fill: true },
        { square: 'd7', brush: 'b', fill: true },
      ],
      note: 'Gold marks a8, the promotion corner. Blue is the defending king on d7, 3 king moves away.',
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
    expect(visual?.squares).toEqual([
      { square: 'a8', brush: 'y', fill: true },
      { square: 'a8', brush: 'b', fill: true },
    ]);
    expect(visual?.note).toBe('Gold marks a8, the promotion corner. Blue is the defending king — already standing on it.');
  });

  it('marks the sacrificed pawn and the file it clears on Breakthrough', () => {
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
    expect(visual?.arrows).toEqual([{ orig: 'c4', dest: 'b5', brush: 'g' }]);
    expect(visual?.squares).toContainEqual({ square: 'c4', brush: 'r', fill: true });
    expect(visual?.squares).toContainEqual({ square: 'b5', brush: 'b', fill: true });
    // b4 is the resulting passed pawn (Black has nothing left on the a, b
    // or c files ahead of it) — its whole file should be gold.
    for (let rank = 1; rank <= 8; rank += 1) {
      expect(visual?.squares).toContainEqual({ square: `b${rank}`, brush: 'y', fill: true });
    }
    expect(visual?.note).toContain('gave itself up on b5');
  });

  it('returns no overlay for a Breakthrough king move that does not touch a pawn', () => {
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
    expect(lessonVisuals('breakthrough', kingMove, 0, 0)).toBeNull();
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

  it('shows the verified mating corner and controlled king-neighbour squares throughout bishop-and-knight lessons', () => {
    const course = JSON.parse(readFileSync(resolve(process.cwd(), 'static/courses/bishop-knight-mate.json'), 'utf8')) as { lines: Line[] };
    for (const [lineIndex, lesson] of course.lines.entries()) {
      for (const [stepIndex, step] of lesson.mainLine.entries()) {
        if (step.mover !== 'white') continue;
        const visual = lessonVisuals('bishop-knight-mate', lesson, stepIndex, lineIndex);
        expect(visual?.arrows, `${lesson.id} ply ${step.ply}`).toEqual([
          { orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' },
        ]);
        const target = visual?.squares.find((item) => item.brush === 'y');
        expect(['a1', 'a8', 'h1', 'h8'], `${lesson.id} target corner`).toContain(target?.square);

        const start = new Chess(lesson.startFen);
        const bishop = start.board().flat().find((piece) => piece?.type === 'b' && piece.color === 'w');
        const squareColour = (value: string) => ((value.charCodeAt(0) - 97) + Number(value[1])) % 2;
        expect(squareColour(target!.square), `${lesson.id} bishop-coloured corner`).toBe(squareColour(bishop!.square));

        const after = new Chess(step.fenAfter);
        for (const highlighted of visual?.squares.filter((item) => item.brush === 'b') ?? []) {
          expect(after.isAttacked(highlighted.square as Parameters<Chess['isAttacked']>[0], 'w'), `${lesson.id} ${highlighted.square}`).toBe(true);
        }
      }
    }
  });

  it('shows a move arrow, destination, supporting piece, and boxed king on every basic-checkmate move', () => {
    const course = JSON.parse(readFileSync(resolve(process.cwd(), 'static/courses/basic-checkmates.json'), 'utf8')) as { lines: Line[] };
    for (const [lineIndex, lesson] of course.lines.entries()) {
      for (const [stepIndex, step] of lesson.mainLine.entries()) {
        if (step.mover !== 'white') continue;
        const visual = lessonVisuals('basic-checkmates', lesson, stepIndex, lineIndex);
        const defendingKing = new Chess(step.fenBefore).board().flat()
          .find((piece) => piece?.type === 'k' && piece.color === 'b');

        expect(visual?.arrows, `${lesson.id} ply ${step.ply}`).toEqual([
          { orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' },
        ]);
        expect(visual?.squares, `${lesson.id} destination`).toContainEqual({
          square: step.moveUci.slice(2, 4),
          brush: 'y',
          fill: true,
        });
        expect(visual?.squares, `${lesson.id} support`).toContainEqual(expect.objectContaining({ brush: 'b', fill: true }));
        expect(visual?.squares, `${lesson.id} boxed king`).toContainEqual({
          square: defendingKing?.square,
          brush: 'r',
          fill: true,
        });
        expect(visual?.note, `${lesson.id} note`).toContain('Yellow');
      }
    }
  });

  it('shows the promotion square, bridge rank, and incoming checks throughout Lucena', () => {
    const course = JSON.parse(readFileSync(resolve(process.cwd(), 'static/courses/lucena-position.json'), 'utf8')) as { lines: Line[] };
    for (const [lineIndex, lesson] of course.lines.entries()) {
      const start = new Chess(lesson.startFen);
      // Normally White's pawn is the one promoting on the 8th rank. The one
      // defensive line in this course (the learner holds a draw with just a
      // rook) flips that: the pawn belongs to Black and promotes on the 1st.
      const whitePawn = start.board().flat().find((piece) => piece?.type === 'p' && piece.color === 'w');
      const blackPawn = start.board().flat().find((piece) => piece?.type === 'p' && piece.color === 'b');
      const pawn = whitePawn ?? blackPawn;
      const promotionSquare = `${pawn!.square[0]}${whitePawn ? '8' : '1'}`;
      for (const [stepIndex, step] of lesson.mainLine.entries()) {
        if (step.mover !== 'white') continue;
        const visual = lessonVisuals('lucena-position', lesson, stepIndex, lineIndex);
        expect(visual?.arrows, `${lesson.id} ply ${step.ply}`).toContainEqual({
          orig: step.moveUci.slice(0, 2),
          dest: step.moveUci.slice(2, 4),
          brush: 'g',
        });
        expect(visual?.squares, `${lesson.id} ply ${step.ply}`).toContainEqual({
          square: promotionSquare,
          brush: 'y',
          fill: true,
        });

        if (step.checkpointId === 'build-bridge') {
          expect(visual?.squares.filter((item) => item.brush === 'b')).toHaveLength(8);
        }

        const before = new Chess(step.fenBefore);
        if (before.inCheck()) {
          const pieces = before.board().flat();
          const rook = pieces.find((piece) => piece?.type === 'r' && piece.color === 'b');
          const king = pieces.find((piece) => piece?.type === 'k' && piece.color === 'w');
          expect(visual?.arrows, `${lesson.id} incoming check`).toContainEqual({
            orig: rook?.square,
            dest: king?.square,
            brush: 'r',
          });
        }
      }
    }
  });

  it('marks the return square only on the ply that completes a real triangulation loop', () => {
    const course = JSON.parse(readFileSync(resolve(process.cwd(), 'static/courses/triangulation.json'), 'utf8')) as { lines: Line[] };
    let triangulateStepsSeen = 0;
    for (const [lineIndex, lesson] of course.lines.entries()) {
      for (const [stepIndex, step] of lesson.mainLine.entries()) {
        if (step.mover !== 'white') continue;
        const visual = lessonVisuals('triangulation', lesson, stepIndex, lineIndex);

        if (step.checkpointId !== 'triangulate') {
          expect(visual?.arrows, `${lesson.id} ply ${step.ply}`).toEqual([
            { orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' },
          ]);
          expect(visual?.squares, `${lesson.id} ply ${step.ply}`).toEqual([]);
          continue;
        }
        triangulateStepsSeen += 1;

        const to = step.moveUci.slice(2, 4);
        expect(visual?.arrows, `${lesson.id} ply ${step.ply}`).toEqual([
          { orig: step.moveUci.slice(0, 2), dest: to, brush: 'g' },
        ]);
        expect(visual?.squares, `${lesson.id} ply ${step.ply}`).toEqual([
          { square: to, brush: 'y', fill: true },
        ]);

        // Mechanically re-derive the claim instead of trusting checkpointId:
        // five king plies repeat the entire placement, but with Black to move.
        const kingSquare = (fen: string, color: 'w' | 'b') =>
          new Chess(fen).board().flat().find((piece) => piece?.type === 'k' && piece.color === color)?.square;
        const endIndex = lesson.mainLine.indexOf(step);
        const sequence = lesson.mainLine.slice(endIndex - 4, endIndex + 1);
        expect(sequence.map((candidate) => candidate.mover), lesson.id).toEqual(['white', 'black', 'white', 'black', 'white']);
        expect(sequence[0].fenBefore.split(' ')[0], `${lesson.id} repeats the placement`).toBe(sequence[4].fenAfter.split(' ')[0]);
        const route = [
          kingSquare(sequence[0].fenBefore, 'w'),
          kingSquare(sequence[0].fenAfter, 'w'),
          kingSquare(sequence[2].fenAfter, 'w'),
        ];
        expect(new Set(route).size, `${lesson.id} uses three White king squares`).toBe(3);
        expect(kingSquare(step.fenAfter, 'w'), `${lesson.id} returns home`).toBe(route[0]);
      }
    }
    // Sanity check the fixture actually exercises the overlay at least once
    // — a suite that only ever hit the null branch would prove nothing.
    expect(triangulateStepsSeen).toBeGreaterThan(0);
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
