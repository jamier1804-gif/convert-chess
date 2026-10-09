#!/usr/bin/env node
/**
 * Builds the beginner course that teaches every attacking material set used
 * by Mate Rush. The teaching lines are authored around repeatable beginner
 * methods rather than shortest-mate engine play, then every ply is checked
 * against the local Syzygy tables so the win is never thrown away.
 */

import { Chess } from 'chess.js';
import { setTablebaseBackend, tablebase, quitTablebase, saveTbCache } from './lib/tablebase.mjs';
import { buildCourseJson, writeCourseJson, writeCourseReviewReport } from './output.mjs';

setTablebaseBackend('local');

const SETUPS = [
  {
    id: 'queen-shrink-the-box',
    name: 'Queen Mate — Build the Box',
    material: 'queen',
    startFen: '8/8/3k4/8/8/8/8/K3Q3 w - - 0 1',
    summary: 'Build a box with the queen, shrink it around the bare king, then bring your king up to finish.',
    note: 'The complete queen-mate method from an open board: box, shrink, freeze the queen, approach, and mate without stalemating.',
    moves: ['e1e4', 'd6c7', 'e4d5', 'c7b8', 'd5d7', 'b8a8', 'a1a2', 'a8b8', 'a2a3', 'b8a8', 'a3a4', 'a8b8', 'a4a5', 'b8a8', 'a5b6', 'a8b8', 'd7b7'],
    completion: 'Checkmate.\n\nBox the king in, shrink the box, freeze the queen, bring your king, then mate.',
    coaching: [
      'First build the box: place the queen a knight’s move from the bare king, so her lines fence it in.\n\nPlay {move}.',
      'Copy the king’s step with your queen.\n\nKeeping that knight’s-move spacing makes the box smaller without exposing the queen.\n\nPlay {move}.',
      'Shrink the box one final time.\n\nThe king will be limited to two edge squares; after this, freeze the queen to avoid stalemate.\n\nPlay {move}.',
      'The queen’s job is done for now.\n\nLeave the two-square box as it is and start walking your king toward it.\n\nPlay {move}.',
      'Keep the queen still and continue the king walk.\n\nBlack can only shuffle between a8 and b8.\n\nPlay {move}.',
      'Move the king closer while the queen keeps the fence in place.\n\nPlay {move}.',
      'The box is still secure, so improve the king instead of giving a queen check.\n\nPlay {move}.',
      'Bring the king close enough to protect the mating square.\n\nFrom b6 it guards b7.\n\nPlay {move}.',
      'Now the queen can move again: your king protects her, and every escape square is covered.\n\nPlay {move}.',
    ],
  },
  {
    id: 'rook-build-the-barrier',
    name: 'Rook Mate — Build the Box',
    material: 'rook',
    startFen: '8/8/3k4/5R2/4K3/8/8/8 w - - 0 1',
    summary: 'Hold the rook wall, walk your king forward, and squeeze the box one rank at a time toward the board edge.',
    note: 'A full rook-mate box conversion: preserve the barrier with sideways waits, approach with the king, tighten the wall on the sixth and seventh ranks, take opposition, and mate on the back rank.',
    moves: ['f5e5', 'd6c6', 'e5d5', 'c6b6', 'e4d4', 'b6c6', 'd4c4', 'c6c7', 'c4c5', 'c7b7', 'd5d6', 'b7c7', 'c5d5', 'c7b8', 'd6d7', 'b8c8', 'd5c6', 'c8b8', 'd7c7', 'b8a8', 'c6b6', 'a8b8', 'c7c6', 'b8a8', 'c6c8'],
    completion: 'Checkmate.\n\nHold the wall, bring your king, squeeze one rank at a time, and use a waiting move when the king needs to be pushed into the corner.',
    coaching: [
      'Start with the rook wall.\n\nMoving sideways keeps the fifth-rank barrier intact and leaves the defender boxed above it.\n\nPlay {move}.',
      'Make another sideways rook move without releasing the wall.\n\nThis waiting move sends the king further toward the edge.\n\nPlay {move}.',
      'The rook is holding the box, so bring your king closer.\n\nYour king must do the pushing before the wall can advance safely.\n\nPlay {move}.',
      'Keep walking toward the boxed king.\n\nThe rook still stops it crossing the fifth rank.\n\nPlay {move}.',
      'Step into the opposition.\n\nYour king now takes away the forward squares and makes the defender give ground.\n\nPlay {move}.',
      'Tighten the box by raising the rook wall to the sixth rank.\n\nThe defender is now confined to the last two ranks.\n\nPlay {move}.',
      'Follow the retreating king.\n\nKeep your king close, so the rook can advance again without being chased away.\n\nPlay {move}.',
      'Raise the wall to the seventh rank.\n\nOnly the back rank remains inside the box.\n\nPlay {move}.',
      'Bring your king up behind the rook wall.\n\nTogether they stop the defender returning toward the centre.\n\nPlay {move}.',
      'Slide the rook sideways along the seventh rank.\n\nThe wall stays closed while the king is driven into the corner.\n\nPlay {move}.',
      'Take the opposition beside the corner.\n\nYour king controls a7, b7 and c7, so the defender has almost no room.\n\nPlay {move}.',
      'Your king now guards the seventh-rank exits, so drop the rook back for a waiting move.\n\nThe defender is forced into the corner.\n\nPlay {move}.',
      'Your king covers the escape squares.\n\nPut the rook on the back rank to close the last side of the box with checkmate.\n\nPlay {move}.',
    ],
  },
  {
    id: 'two-rook-ladder',
    name: 'Two Rooks — The Ladder Mate',
    material: 'two-rooks',
    startFen: '8/8/8/4k3/8/8/1R6/R6K w - - 0 1',
    summary: 'Alternate the rooks to close one rank at a time until the king has nowhere left to run.',
    note: 'The classic two-rook ladder used by Mate Rush, including when a rook must move out of attack.',
    moves: ['a1a4', 'e5f6', 'b2b5', 'f6e6', 'a4a6', 'e6d7', 'b5b7', 'd7c8', 'a6a7', 'c8d8', 'a7a8'],
    completion: 'Checkmate.\n\nThe rooks took turns stepping past each other, one rank at a time, until the king ran out of board.\n\nIf the king attacks a rook, protect it, or move it far away along its rank, before you carry on.',
    coaching: [
      'Two rooks can mate the king on their own, like climbing a ladder.\n\nOne rook holds a wall while the other steps past it to build the next one.\n\nStart with a wall on the fourth rank: the king is kept above it.\n\nPlay {move}.',
      'Black’s king stepped to f6, away from your rooks.\n\nStep the other rook up to the fifth rank: the king loses another strip of the board.\n\nPlay {move}.',
      'Black’s king moved to e6.\n\nNow the first rook climbs past the second, to the sixth rank, with check.\n\nPlay {move}.',
      'Black’s king went to d7, toward your rooks.\n\nClimb again, to the seventh rank, with check: only the back rank is left.\n\nPlay {move}.',
      'Black’s king went to c8 and attacks your rook on b7.\n\nBring the other rook beside it on the seventh rank, so each protects the other.\n\nPlay {move}.',
      'Black’s king stepped away to d8.\n\nNow the rear rook climbs to the back rank for mate, with its partner covering the seventh rank.\n\nPlay {move}.',
    ],
  },
  {
    id: 'queen-rook-ladder',
    name: 'Queen and Rook — The Fast Ladder',
    material: 'queen-rook',
    startFen: '8/8/8/4k3/8/8/1R6/Q6K w - - 0 1',
    summary: 'Use the queen and rook as a protected ladder to drive the king straight to the edge.',
    note: 'The fastest Mate Rush material set: queen-and-rook coordination without giving either piece away.',
    moves: ['b2f2', 'e5d5', 'a1e1', 'd5c4', 'f2d2', 'c4b3', 'e1c1', 'b3b4', 'd2b2', 'b4a3', 'c1a1'],
    completion: 'Checkmate.\n\nThe queen and rook took turns moving one file closer, always protecting each other, until the king hit the edge.',
    coaching: [
      'Welcome to Basic Checkmating Techniques.\n\nWith a queen and a rook, you can mate the king without any help from your own king.\n\nThe two pieces take turns building walls, each one protecting the other’s next step.\n\nMove the rook to f2: it opens the queen’s diagonal with check and builds a wall on the f-file.\n\nPlay {move}.',
      'Black’s king stepped to d5.\n\nPut your queen on the e-file, next to the rook’s wall: it shuts the king out of the e-file and protects the rook.\n\nPlay {move}.',
      'Black’s king had to step back again, to c4.\n\nNow the rook jumps to the d-file, one file closer, and the queen protects it.\n\nPlay {move}.',
      'Black’s king went to b3.\n\nThe queen moves in to the c-file and protects the rook on d2.\n\nOnly the a- and b-files are left.\n\nPlay {move}.',
      'Black’s king stepped to b4.\n\nCheck from b2: the queen protects the rook, and the king is pushed onto the a-file.\n\nPlay {move}.',
      'The king is on the edge.\n\nThe queen mates from a1, with the rook covering the b-file.\n\nPlay {move}.',
    ],
  },
];

function mirrorFiles(fen) {
  const [board, ...rest] = fen.split(' ');
  const mirrored = board.split('/').map((rank) => {
    const cells = [];
    for (const char of rank) {
      if (/\d/.test(char)) cells.push(...Array(Number(char)).fill(null));
      else cells.push(char);
    }
    cells.reverse();
    let out = '';
    let empty = 0;
    for (const cell of cells) {
      if (!cell) { empty++; continue; }
      if (empty) { out += empty; empty = 0; }
      out += cell;
    }
    if (empty) out += empty;
    return out;
  }).join('/');
  return [mirrored, ...rest].join(' ');
}

function coachText(setup, step, whiteMoveNumber) {
  const play = `Play ${step.san}.`;
  const authored = setup.coaching?.[whiteMoveNumber - 1];
  if (authored) return authored.replace('{move}', step.san);
  if (whiteMoveNumber === 1) return `${setup.summary} ${play}`;
  if (step.san.includes('#')) return `Every escape square is covered; this is the finish. ${play}`;
  if (step.san.includes('+')) return `Use the check to tighten the net without leaving the checking piece loose. ${play}`;
  if (step.san.startsWith('K')) return `Bring your king closer so the heavy pieces can work safely. ${play}`;
  if (setup.material === 'two-rooks') return `Keep the rooks working as a ladder, with one barrier behind the next. ${play}`;
  if (setup.material === 'queen-rook') return `Close the next rank while keeping the queen and rook coordinated. ${play}`;
  if (setup.material === 'queen') return `Make the king's box smaller, but leave it a legal square until your king is ready. ${play}`;
  return `Keep the rook protected and reduce the defender's space. ${play}`;
}

async function buildScriptedLine(setup) {
  const game = new Chess(setup.startFen);
  const steps = [];

  for (let index = 0; index < setup.moves.length; index++) {
    if (game.isGameOver()) throw new Error(`script continues after game over at ply ${index}`);
    const fenBefore = game.fen();
    const mover = game.turn() === 'w' ? 'white' : 'black';
    const position = await tablebase(fenBefore);
    const expectedCategory = mover === 'white' ? 'win' : 'loss';
    if (!position || position.category !== expectedCategory) {
      throw new Error(`script leaves the verified win at ply ${index + 1} (${position?.category ?? 'unavailable'})`);
    }

    const uci = setup.moves[index];
    const tablebaseMove = position.moves.find((move) => move.uci === uci);
    const preservesWin = mover === 'white'
      ? tablebaseMove?.category === 'loss' || tablebaseMove?.checkmate
      : tablebaseMove?.category === 'win';
    if (!tablebaseMove || !preservesWin) {
      throw new Error(`scripted move ${uci} does not preserve the forced win at ply ${index + 1}`);
    }

    const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (!move) throw new Error(`scripted move ${uci} is illegal at ply ${index + 1}`);
    steps.push({
      ply: index + 1,
      mover,
      uci,
      san: move.san,
      fenBefore,
      fenAfter: game.fen(),
      checkpointId: null,
      alternatives: position.moves,
    });
    process.stderr.write(`  ${index + 1}. ${mover === 'black' ? '... ' : ''}${move.san}\n`);
  }

  if (!game.isCheckmate()) throw new Error('script does not end in checkmate');
  return { steps, finalFen: game.fen() };
}

async function main() {
  const lineReports = [];

  try {
    for (const setup of SETUPS) {
      process.stderr.write(`\n--- ${setup.name} ---\n`);
      const root = await tablebase(setup.startFen);
      if (!root || root.category !== 'win') {
        lineReports.push({ ...setup, droppedReason: `start position is ${root?.category ?? 'unavailable'}` });
        continue;
      }

      try {
        const result = await buildScriptedLine(setup);
        let whiteMoveNumber = 0;
        const mainLine = result.steps.map((step) => {
          if (step.mover === 'white') whiteMoveNumber++;
          return {
            ply: step.ply,
            mover: step.mover,
            moveSan: step.san,
            moveUci: step.uci,
            fenBefore: step.fenBefore,
            fenAfter: step.fenAfter,
            ...(step.mover === 'white' ? {
              coachText: coachText(setup, step, whiteMoveNumber),
              acceptedMoves: [
                step.uci,
                ...step.alternatives
                  .filter((move) => move.category === 'loss' || move.checkmate)
                  .filter((move) => move.uci !== step.uci)
                  .map((move) => move.uci),
              ],
            } : {}),
          };
        });
        const coachTextByPly = new Map(
          mainLine.filter((step) => step.coachText).map((step) => [step.ply, step.coachText]),
        );

        lineReports.push({
          ...setup,
          startFen: setup.startFen,
          expectedResult: 'win',
          tb: { category: root.category, dtz: root.dtz },
          checkpointAchievedAtPly: {},
          facts: result.steps.map((step) => ({
            ply: step.ply,
            mover: step.mover,
            san: step.san,
            uci: step.uci,
            fenBefore: step.fenBefore,
            fenAfter: step.fenAfter,
          })),
          coachTextByPly,
          verifyResults: new Map(),
          variants: [{ fen: mirrorFiles(setup.startFen), transform: 'mirror-files' }],
          line: {
            id: setup.id,
            name: setup.name,
            techniqueSummary: setup.summary,
            ...(setup.completion ? { completionText: setup.completion } : {}),
            distinctnessNote: setup.note,
            startFen: setup.startFen,
            sideToMove: 'white',
            expectedResult: 'win',
            mainLine,
            planCheckpoints: [],
            variants: [{
              id: `${setup.id}-variant-1`,
              fen: mirrorFiles(setup.startFen),
              sideToMove: 'white',
              expectedResult: 'win',
              transform: 'mirror-files',
            }],
          },
        });
      } catch (error) {
        lineReports.push({ ...setup, droppedReason: error.message });
      }
    }
  } finally {
    quitTablebase();
    saveTbCache();
  }

  // Start with the easiest coordinated-piece mates, then move into the
  // single-piece techniques where the king has to do more of the work.
  const courseOrder = [
    'queen-rook-ladder',
    'two-rook-ladder',
    'queen-shrink-the-box',
    'rook-build-the-barrier',
  ];
  const orderedReports = courseOrder
    .map((id) => lineReports.find((report) => report.id === id))
    .filter(Boolean);
  const shipped = orderedReports.filter((report) => report.line);
  const course = buildCourseJson({
    id: 'basic-checkmates',
    trackId: 'basic-checkmates',
    title: 'Basic Checkmating Techniques',
    description: 'Learn the full mating methods: build and shrink the box, activate your king, avoid stalemate, and finish on the edge.',
    lines: shipped.map((report) => report.line),
  });
  writeCourseJson('static/courses/basic-checkmates.json', course);
  writeCourseReviewReport('scripts/courses/reports/basic-checkmates-review.md', {
    title: 'Basic Checkmating Techniques',
    lineReports: orderedReports,
  });

  const dropped = orderedReports.filter((report) => report.droppedReason);
  process.stderr.write(`\n=== Basic Checkmating Techniques: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const report of dropped) process.stderr.write(`DROPPED: ${report.name} — ${report.droppedReason}\n`);
  if (dropped.length) process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write(`FATAL ${error?.stack ?? error}\n`);
  quitTablebase();
  process.exit(1);
});
