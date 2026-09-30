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
      note: 'Gold marks the key squares named above: d6, e6, f6.',
    });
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
      note: 'Gold marks the key squares named above: d5, e5, f5.',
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

  it('does not add a generic arrow or enemy-king highlight without a verified concept', () => {
    expect(lessonVisuals('triangulation', line(), 0, 0)).toBeNull();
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

  it('tracks the rook and verified controlled squares throughout queen-versus-rook lessons', () => {
    const course = JSON.parse(readFileSync(resolve(process.cwd(), 'static/courses/queen-vs-rook.json'), 'utf8')) as { lines: Line[] };
    for (const [lineIndex, lesson] of course.lines.entries()) {
      for (const [stepIndex, step] of lesson.mainLine.entries()) {
        if (step.mover !== 'white') continue;
        const rook = new Chess(step.fenBefore).board().flat().find((piece) => piece?.type === 'r' && piece.color === 'b');
        const visual = lessonVisuals('queen-vs-rook', lesson, stepIndex, lineIndex);
        expect(visual?.arrows, `${lesson.id} ply ${step.ply}`).toContainEqual(
          { orig: step.moveUci.slice(0, 2), dest: step.moveUci.slice(2, 4), brush: 'g' },
        );
        expect(visual?.squares, `${lesson.id} ply ${step.ply}`).toContainEqual({
          square: rook?.square,
          brush: 'y',
          fill: true,
        });

        const after = new Chess(step.fenAfter);
        for (const highlighted of visual?.squares.filter((item) => item.brush === 'b') ?? []) {
          expect(after.isAttacked(highlighted.square as Parameters<Chess['isAttacked']>[0], 'w'), `${lesson.id} ${highlighted.square}`).toBe(true);
        }
      }
    }
  });

  it('shows the promotion square, bridge rank, and incoming checks throughout Lucena', () => {
    const course = JSON.parse(readFileSync(resolve(process.cwd(), 'static/courses/lucena-position.json'), 'utf8')) as { lines: Line[] };
    for (const [lineIndex, lesson] of course.lines.entries()) {
      const start = new Chess(lesson.startFen);
      const pawn = start.board().flat().find((piece) => piece?.type === 'p' && piece.color === 'w');
      const promotionSquare = `${pawn!.square[0]}8`;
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
          expect(visual, `${lesson.id} ply ${step.ply}`).toBeNull();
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
        // the king must actually land back on a square it stood on two
        // White moves earlier, with the pawn on the same square throughout.
        const whiteSteps = lesson.mainLine.filter((candidate) => candidate.mover === 'white');
        const index = whiteSteps.indexOf(step);
        expect(index, `${lesson.id} ply ${step.ply}`).toBeGreaterThanOrEqual(2);
        const kingSquare = (fen: string, color: 'w' | 'b') =>
          new Chess(fen).board().flat().find((piece) => piece?.type === 'k' && piece.color === color)?.square;
        const pawnSquare = (fen: string) =>
          new Chess(fen).board().flat().find((piece) => piece?.type === 'p' && piece.color === 'w')?.square;
        const twoAgo = whiteSteps[index - 2];
        const oneAgo = whiteSteps[index - 1];
        expect(kingSquare(step.fenAfter, 'w'), `${lesson.id} ply ${step.ply} returns home`).toBe(kingSquare(twoAgo.fenAfter, 'w'));
        expect(kingSquare(step.fenAfter, 'w'), `${lesson.id} ply ${step.ply} actually left`).not.toBe(kingSquare(oneAgo.fenAfter, 'w'));
        expect(pawnSquare(step.fenAfter), `${lesson.id} ply ${step.ply} pawn unchanged`).toBe(pawnSquare(twoAgo.fenAfter));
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

  it('Outflanking: marks the widening square on outflank plies, the queening square on promote plies, and the key square whenever a king move genuinely lands on one — never otherwise', () => {
    const course = JSON.parse(readFileSync(resolve(process.cwd(), 'static/courses/outflanking.json'), 'utf8')) as { lines: Line[] };
    const fileIndex = (square: string) => square.charCodeAt(0) - 97;

    // Mirrors lessonVisuals.ts's own keySquaresFor: two ranks ahead of the
    // pawn while it's still on ranks 2-4, one rank ahead once it's on
    // ranks 5-7 — recomputed independently here, not imported, so the
    // test can never just be checking the implementation against itself.
    function keySquaresFor(pawnSquare: string): Set<string> {
      const pawnFile = fileIndex(pawnSquare);
      const pawnRank = Number(pawnSquare[1]);
      const keyRank = Math.min(8, pawnRank + (pawnRank <= 4 ? 2 : 1));
      const squares = new Set<string>();
      for (const file of [pawnFile - 1, pawnFile, pawnFile + 1]) {
        if (file >= 0 && file <= 7) squares.add(`${'abcdefgh'[file]}${keyRank}`);
      }
      return squares;
    }

    let outflankStepsSeen = 0;
    let promoteStepsSeen = 0;
    let keySquareStepsSeen = 0;

    for (const [lineIndex, lesson] of course.lines.entries()) {
      const pawnFile = new Chess(lesson.startFen)
        .board()
        .flat()
        .find((piece) => piece?.type === 'p' && piece.color === 'w')?.square[0];
      expect(pawnFile, lesson.id).toBeDefined();

      for (const [stepIndex, step] of lesson.mainLine.entries()) {
        if (step.mover !== 'white') continue;
        const visual = lessonVisuals('outflanking', lesson, stepIndex, lineIndex);
        const to = step.moveUci.slice(2, 4);
        const from = step.moveUci.slice(0, 2);

        if (step.checkpointId === 'promote') {
          promoteStepsSeen += 1;
          expect(visual?.arrows, `${lesson.id} ply ${step.ply}`).toEqual([{ orig: from, dest: to, brush: 'g' }]);
          expect(visual?.squares, `${lesson.id} ply ${step.ply}`).toEqual([{ square: to, brush: 'y', fill: true }]);
          expect(visual?.note, `${lesson.id} ply ${step.ply}`).toContain('queens');
          continue;
        }

        if (step.checkpointId === 'outflank') {
          outflankStepsSeen += 1;
          expect(visual?.arrows, `${lesson.id} ply ${step.ply}`).toEqual([{ orig: from, dest: to, brush: 'g' }]);
          expect(visual?.squares, `${lesson.id} ply ${step.ply}`).toEqual([{ square: to, brush: 'y', fill: true }]);

          // Independently re-derive the widening claim the note makes: the
          // king's file-distance from the pawn's own file must genuinely be
          // greater after this move than before it.
          const offsetBefore = Math.abs(fileIndex(from) - fileIndex(pawnFile as string));
          const offsetAfter = Math.abs(fileIndex(to) - fileIndex(pawnFile as string));
          expect(offsetAfter, `${lesson.id} ply ${step.ply} must widen`).toBeGreaterThan(offsetBefore);
          expect(visual?.note, `${lesson.id} ply ${step.ply}`).toContain(to);
          continue;
        }

        // Not outflank, not promote: a king move that genuinely lands on a
        // key square (recomputed from this ply's own pawn square) gets a
        // blue key-square overlay; every other move (pawn pushes, plain
        // approach shuffles, a king move that misses every key square)
        // gets no overlay at all.
        const beforeBoard = new Chess(step.fenBefore).board().flat();
        const pawnBefore = beforeBoard.find((piece) => piece?.type === 'p' && piece.color === 'w')?.square;
        const isKingMove = from !== to && new Chess(step.fenBefore).get(from as never)?.type === 'k';
        const landsOnKeySquare = isKingMove && pawnBefore && keySquaresFor(pawnBefore).has(to);

        if (landsOnKeySquare) {
          keySquareStepsSeen += 1;
          expect(visual?.arrows, `${lesson.id} ply ${step.ply}`).toEqual([{ orig: from, dest: to, brush: 'g' }]);
          expect(visual?.squares, `${lesson.id} ply ${step.ply}`).toEqual([{ square: to, brush: 'b', fill: true }]);
          expect(visual?.note, `${lesson.id} ply ${step.ply}`).toContain(to);
        } else {
          expect(visual, `${lesson.id} ply ${step.ply}`).toBeNull();
        }
      }
    }
    // The course is supposed to actually teach these tricks somewhere.
    expect(outflankStepsSeen).toBeGreaterThan(0);
    expect(promoteStepsSeen).toBeGreaterThan(0);
    expect(keySquareStepsSeen).toBeGreaterThan(0);
  });

  it('Minor Piece and Pawn vs Minor Piece: marks the capture square on every capture ply, the promotion square on every promote ply, and the blockade square only when the defending piece genuinely stands ahead of the pawn on its own file', () => {
    const course = JSON.parse(
      readFileSync(resolve(process.cwd(), 'static/courses/minor-piece-pawn-vs-minor.json'), 'utf8'),
    ) as { lines: Line[] };
    const fileIndex = (square: string) => square.charCodeAt(0) - 97;
    let captureSeen = 0;
    let promoteSeen = 0;
    let blockadeSeen = 0;

    for (const [lineIndex, lesson] of course.lines.entries()) {
      for (const [stepIndex, step] of lesson.mainLine.entries()) {
        if (step.mover !== 'white') continue;
        const visual = lessonVisuals('minor-piece-pawn-vs-minor', lesson, stepIndex, lineIndex);
        const to = step.moveUci.slice(2, 4);
        const from = step.moveUci.slice(0, 2);

        if (step.checkpointId === 'capture') {
          captureSeen += 1;
          // Independently re-verify the capture: the destination square
          // must have held an enemy piece the move before.
          const beforePieces = new Chess(step.fenBefore).board().flat().filter(Boolean);
          const captured = beforePieces.find((piece) => piece && piece.square === to && piece.color === 'b');
          expect(captured, `${lesson.id} ply ${step.ply} 'capture' checkpoint must be a real capture`).toBeDefined();
          expect(visual?.arrows, `${lesson.id} ply ${step.ply}`).toEqual([{ orig: from, dest: to, brush: 'g' }]);
          expect(visual?.squares, `${lesson.id} ply ${step.ply}`).toEqual([{ square: to, brush: 'y', fill: true }]);
          continue;
        }

        if (step.checkpointId === 'promote') {
          promoteSeen += 1;
          expect(step.moveUci.length, `${lesson.id} ply ${step.ply} 'promote' checkpoint must be a real promotion`).toBe(5);
          expect(visual?.squares, `${lesson.id} ply ${step.ply}`).toEqual([{ square: to, brush: 'y', fill: true }]);
          continue;
        }

        // 'coordinate' or 'hold': only expect an overlay when the defending
        // piece genuinely blocks the pawn's own file in the resulting
        // position — re-derived fresh from fenAfter, not from checkpointId.
        const afterPieces = new Chess(step.fenAfter).board().flat().filter(Boolean);
        const pawn = afterPieces.find((piece) => piece?.type === 'p' && piece.color === 'w');
        const defender = afterPieces.find((piece) => piece && (piece.type === 'n' || piece.type === 'b') && piece.color === 'b');
        const isBlockaded =
          pawn &&
          defender &&
          fileIndex(defender.square) === fileIndex(pawn.square) &&
          Number(defender.square[1]) > Number(pawn.square[1]);

        if (!isBlockaded) {
          expect(visual, `${lesson.id} ply ${step.ply} should get no overlay without a genuine blockade`).toBeNull();
          continue;
        }
        blockadeSeen += 1;
        expect(visual?.squares, `${lesson.id} ply ${step.ply}`).toEqual([
          { square: defender!.square, brush: 'b', fill: true },
        ]);
        expect(visual?.note, `${lesson.id} ply ${step.ply}`).toContain(defender!.square);
      }
    }
    // The course is supposed to actually demonstrate all three moments somewhere.
    expect(captureSeen).toBeGreaterThan(0);
    expect(promoteSeen).toBeGreaterThan(0);
    expect(blockadeSeen).toBeGreaterThan(0);
  });
});
