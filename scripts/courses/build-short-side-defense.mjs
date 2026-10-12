#!/usr/bin/env node
/**
 * Build the Short-Side Defence course from a hand-designed curriculum.
 *
 * The old search confused "a position that is drawn" with "a position that
 * teaches short-side defence" and every lesson began by taking a hanging
 * rook. These lessons teach the real rule in stages:
 *
 *   defending king -> short side of the pawn
 *   defending rook -> long side, with checking distance
 *
 * Every supplied move and mirrored practice position is checked against the
 * local five-man Syzygy tables before the JSON is written. The script fails
 * closed if a move is illegal or changes the advertised result.
 */

import { Chess } from 'chess.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { quitTablebase, setTablebaseBackend, tablebase } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const COURSE_PATH = 'content/courses/short-side-defense.json';
const REVIEW_PATH = 'scripts/courses/reports/short-side-defense-review.md';

const lessons = [
  {
    id: 'two-sides-two-jobs',
    name: 'Level 1 — Two Sides, Two Jobs',
    techniqueSummary: 'Put the king on the short side and leave the long side open for distant rook checks.',
    distinctnessNote: 'Introduces the vocabulary before the pawn reaches the critical rank: king short, rook long.',
    startFen: 'R7/1r6/8/4k3/4p3/8/8/5K2 w - - 0 1',
    expectedResult: 'draw',
    moves: ['f1g1', 'e4e3', 'a8a5'],
    coach: {
      1: "Welcome to Short-Side Defence. The e-pawn leaves three files to its right but four to its left. Put your king on the cramped short side so it never blocks the rook's checks from the roomy long side. Play Kg1.",
      3: 'Now give the rook the long side. From the a-file it has enough room to check without being chased down immediately. Play Ra5+.',
    },
  },
  {
    id: 'start-the-side-checks',
    name: 'Level 2 — Start the Side Checks',
    techniqueSummary: 'Check from far away before the attacking king can build shelter around the pawn.',
    distinctnessNote: 'The model position: the first side check is the only move that keeps the draw.',
    startFen: '8/7r/8/R7/8/4k3/4p3/6K1 w - - 0 1',
    expectedResult: 'draw',
    moves: ['a5a3', 'e3e4', 'a3a4', 'e4d5', 'a4a5', 'd5c6'],
    coach: {
      1: 'Black threatens to organise the king, pawn and rook. Do not wait: check from the long side while the king still has no shelter. Play Ra3+.',
      3: 'Keep the checking distance. The king can move, but it cannot escape the next check without abandoning the pawn. Play Ra4+.',
      5: 'Follow the king along the ranks. Your rook stays far enough away that chasing it costs Black time. Play Ra5+.',
    },
  },
  {
    id: 'three-file-rule',
    name: 'Level 3 — The Three-File Rule',
    techniqueSummary: 'Create at least three empty files between the rook and attacking king before checking.',
    distinctnessNote: 'The rook starts too close on c4; sliding to a4 is the only drawing move and creates the required distance.',
    startFen: '8/1r6/8/8/2R1k3/8/4p3/6K1 w - - 0 1',
    expectedResult: 'draw',
    moves: ['c4a4', 'e4d5', 'a4a5'],
    coach: {
      1: 'Count the gap: from c4 the rook is too close to the king on e4. Slide all the way to a4 and check, leaving three empty files between them. Play Ra4+.',
      3: 'Black steps closer, so move with the king and preserve the same checking distance. Play Ra5+.',
    },
  },
  {
    id: 'check-before-shelter',
    name: 'Level 4 — Check Before the King Finds Shelter',
    techniqueSummary: 'Start checking immediately; one quiet rook move gives the attacker time to coordinate.',
    distinctnessNote: 'An f-pawn version where the long side is especially clear and Ra3+ is the only drawing move.',
    startFen: '8/1r6/8/R7/8/5k2/5p2/7K w - - 0 1',
    expectedResult: 'draw',
    moves: ['a5a3', 'f3g4', 'a3a4', 'g4f5', 'a4a5'],
    coach: {
      1: 'The f-pawn makes the kingside tiny, so your king belongs on h1 and your rook belongs far away on the queenside. Check now—waiting loses. Play Ra3+.',
      3: 'The king tries to escape toward the pawn. Keep checking from maximum range. Play Ra4+.',
      5: 'Maintain the ladder of side checks. Black still cannot hide without giving up contact with the pawn. Play Ra5+.',
    },
  },
  {
    id: 'switch-behind-the-pawn',
    name: 'Level 5 — When the King Chases, Go Behind',
    techniqueSummary: 'If the attacking king walks toward the rook, use the lost tempi to get behind the pawn.',
    distinctnessNote: 'Begins after three side checks, when the attacker has chased the rook but left the pawn vulnerable from behind.',
    startFen: '8/7r/2k5/R7/8/8/4p3/6K1 w - - 6 4',
    expectedResult: 'draw',
    moves: ['a5a1', 'e2e1q', 'a1e1'],
    coach: {
      1: "Black's king has spent three moves chasing your rook away from the pawn. That is your cue to stop checking and get behind it. Play Ra1.",
      3: "Promotion looks dramatic, but the new queen is sitting on your rook's rank with no protection. Remove it and the danger is gone. Play Rxe1.",
    },
  },
  {
    id: 'why-two-files-fail',
    name: 'Level 6 — Why Two Files Are Not Enough',
    techniqueSummary: 'Experience the attacking plan: approach a rook that checks from too close, then use the pawn as shelter.',
    distinctnessNote: 'The only lesson played from the stronger side. Black placed the rook two empty files away, so White can chase it and win.',
    startFen: '8/7R/8/1r6/8/4K3/4P3/6k1 w - - 0 1',
    expectedResult: 'win',
    moves: ['e3f4', 'b5b4', 'e2e4', 'b4e4', 'f4e4'],
    coach: {
      1: "Swap roles for one level. Black's rook is checking from too close: only two empty files separate it from your king. Walk toward it and make it move. Play Kf4.",
      3: 'Use the pawn as a shield from the next check while gaining space. The cramped rook is running out of safe squares. Play e4.',
      5: 'Black finally takes the pawn, but the rook lands beside your king. Capture it, leaving the basic rook mate you already know. Play Kxe4.',
    },
  },
  {
    id: 'full-defense-opposite-wing',
    name: 'Level 7 — Full Defence From the Opposite Wing',
    techniqueSummary: 'Combine the whole method: king short, rook long, repeated side checks, then switch behind the pawn.',
    distinctnessNote: 'Final assessment mirrored to the queenside, requiring both phases of the defence without reusing the model position.',
    startFen: '8/r7/8/7R/8/3k4/3p4/1K6 w - - 0 1',
    expectedResult: 'draw',
    moves: ['h5h3', 'd3c4', 'h3h4', 'c4b5', 'h4h5', 'b5a6', 'h5h1', 'd2d1q', 'h1d1'],
    coach: {
      1: 'Final test, opposite wing. Your king is on the short queenside, so the rook checks from the long kingside. Play Rh3+.',
      3: 'Keep the rook far away and follow the king with another side check. Play Rh4+.',
      5: 'One more check forces the king farther from its pawn. Play Rh5+.',
      7: 'The king has chased your rook all the way to a6. Switch jobs now: go behind the pawn before it promotes. Play Rh1.',
      9: 'Exactly as planned—the promotion cannot survive on the back rank. Capture the queen and secure the draw. Play Rxd1.',
    },
  },
];

function resultForWhite(category, turn) {
  if (category === 'draw' || category === 'cursed-win' || category === 'blessed-loss') return 'draw';
  if (turn === 'w') return category === 'win' ? 'win' : 'loss';
  return category === 'loss' ? 'win' : 'loss';
}

function mirrorSquare(square) {
  const files = 'abcdefgh';
  return `${files[7 - files.indexOf(square[0])]}${square[1]}`;
}

function mirrorFen(fen) {
  const [placement, turn, castling, enPassant, halfmove, fullmove] = fen.split(' ');
  const mirrored = placement
    .split('/')
    .map((rank) => {
      const expanded = [];
      for (const char of rank) {
        if (/\d/.test(char)) expanded.push(...Array(Number(char)).fill(null));
        else expanded.push(char);
      }
      expanded.reverse();
      let out = '';
      let empty = 0;
      for (const item of expanded) {
        if (item === null) empty += 1;
        else {
          if (empty) out += empty;
          empty = 0;
          out += item;
        }
      }
      if (empty) out += empty;
      return out;
    })
    .join('/');
  const mirroredEp = enPassant === '-' ? '-' : mirrorSquare(enPassant);
  return `${mirrored} ${turn} ${castling} ${mirroredEp} ${halfmove} ${fullmove}`;
}

async function assertPositionResult(fen, expectedResult, context) {
  const game = new Chess(fen);
  if (game.isGameOver()) throw new Error(`${context}: terminal position ${fen}`);
  const lookup = await tablebase(fen);
  if (!lookup) throw new Error(`${context}: tablebase lookup failed for ${fen}`);
  const actual = resultForWhite(lookup.category, game.turn());
  if (actual !== expectedResult) {
    throw new Error(`${context}: expected White ${expectedResult}, tablebase says ${actual} (${lookup.category})`);
  }
}

async function buildLesson(spec) {
  const start = new Chess(spec.startFen);
  if (start.turn() !== 'w') throw new Error(`${spec.id}: lessons must begin with White to move`);
  if (start.inCheck()) throw new Error(`${spec.id}: start position must not begin in check`);
  await assertPositionResult(spec.startFen, spec.expectedResult, `${spec.id} start`);

  const game = new Chess(spec.startFen);
  const mainLine = [];
  for (let moveIndex = 0; moveIndex < spec.moves.length; moveIndex += 1) {
    const uci = spec.moves[moveIndex];
    const fenBefore = game.fen();
    const mover = game.turn() === 'w' ? 'white' : 'black';
    const move = game.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4],
    });
    if (!move) throw new Error(`${spec.id}: illegal move ${uci} at ply ${moveIndex + 1}`);
    const fenAfter = game.fen();
    const lookup = await tablebase(fenAfter);
    if (!lookup) throw new Error(`${spec.id}: tablebase lookup failed after ${move.san}`);
    const actual = resultForWhite(lookup.category, game.turn());
    if (actual !== spec.expectedResult) {
      throw new Error(`${spec.id}: ${move.san} changes White's result from ${spec.expectedResult} to ${actual}`);
    }
    if (moveIndex < spec.moves.length - 1 && game.isGameOver()) {
      throw new Error(`${spec.id}: line continues after a terminal position at ${move.san}`);
    }
    mainLine.push({
      ply: moveIndex + 1,
      mover,
      moveSan: move.san,
      moveUci: uci,
      fenBefore,
      fenAfter,
      ...(spec.coach[moveIndex + 1] ? { coachText: spec.coach[moveIndex + 1] } : {}),
    });
  }

  const mirroredFen = mirrorFen(spec.startFen);
  await assertPositionResult(mirroredFen, spec.expectedResult, `${spec.id} mirrored variant`);

  return {
    id: spec.id,
    name: spec.name,
    techniqueSummary: spec.techniqueSummary,
    distinctnessNote: spec.distinctnessNote,
    startFen: spec.startFen,
    sideToMove: 'white',
    expectedResult: spec.expectedResult,
    mainLine,
    planCheckpoints: [],
    variants: [
      {
        id: `${spec.id}-mirror`,
        fen: mirroredFen,
        sideToMove: 'white',
        expectedResult: spec.expectedResult,
        transform: 'mirror-files',
      },
    ],
  };
}

try {
  const lines = [];
  for (const lesson of lessons) lines.push(await buildLesson(lesson));

  const course = {
    id: 'short-side-defense',
    trackId: 'rook-endgames',
    title: 'Short-Side Defence',
    description: 'Defend rook endings by putting the king on the short side and checking with the rook from the long side.',
    lines,
  };
  mkdirSync(dirname(COURSE_PATH), { recursive: true });
  writeFileSync(COURSE_PATH, `${JSON.stringify(course, null, 2)}\n`);

  const report = [
    '# Short-Side Defence — reviewed curriculum',
    '',
    'Every start position, main-line move and mirrored practice position was verified with local five-man Syzygy WDL tables.',
    '',
    '| # | Lesson | Result | User moves | Teaching purpose |',
    '|---:|---|---|---:|---|',
    ...lines.map(
      (line, index) =>
        `| ${index + 1} | ${line.name.replace(/^Level \\d+ — /, '')} | ${line.expectedResult} | ${line.mainLine.filter((step) => step.mover === 'white').length} | ${line.distinctnessNote} |`,
    ),
    '',
    'Curriculum rule: king on the short side; rook on the long side; keep at least three empty files of checking distance.',
  ];
  mkdirSync(dirname(REVIEW_PATH), { recursive: true });
  writeFileSync(REVIEW_PATH, `${report.join('\n')}\n`);
  process.stdout.write(`Built ${lines.length} verified Short-Side Defence lessons.\n`);
} finally {
  quitTablebase();
}
