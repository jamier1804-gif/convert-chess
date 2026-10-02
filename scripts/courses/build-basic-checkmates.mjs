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
    coaching: [
      'Welcome to Basic Checkmating Techniques. First build the box: place the queen a knight’s move from the bare king so her lines fence it in. Play {move}.',
      'Copy the king’s diagonal step with your queen. Keeping that knight-move spacing makes the box smaller without exposing the queen. Play {move}.',
      'Shrink the box one final time. The king will be limited to two edge squares; after this, freeze the queen to avoid stalemate. Play {move}.',
      'The queen’s job is done for now. Leave the two-square box intact and start walking your king toward it. Play {move}.',
      'Keep the queen frozen and continue the king walk. Black can only shuffle inside the box. Play {move}.',
      'Move the king closer while the queen keeps the same fence in place. Play {move}.',
      'The box is still secure, so improve the king instead of giving another queen check. Play {move}.',
      'Bring the king close enough to protect the mating square. Play {move}.',
      'Now the queen can move again: your king protects her and every escape square is covered. Play {move}.',
    ],
  },
  {
    id: 'rook-build-the-barrier',
    name: 'Rook Mate — Build the Box',
    material: 'rook',
    startFen: '8/8/8/4k3/8/8/8/K6R w - - 0 1',
    summary: 'Build a box with the rook, walk your king up, then shrink the box whenever the kings reach opposition.',
    note: 'The complete rook-mate box method from an open board: make the first wall, approach safely, squeeze in opposition, wait without releasing the king, and mate on the edge.',
    moves: ['h1h4', 'e5d5', 'a1b1', 'd5e5', 'b1c2', 'e5f6', 'h4e4', 'f6g7', 'c2d3', 'g7f6', 'd3e2', 'f6g6', 'e2f3', 'g6f5', 'e4e3', 'f5g5', 'e3e5', 'g5g6', 'f3f4', 'g6f6', 'e5h5', 'f6g6', 'f4g4', 'g6f6', 'h5h6', 'f6g7', 'g4g5', 'g7f7', 'h6h7', 'f7g8', 'g5g6', 'g8f8', 'h7a7', 'f8g8', 'a7a8'],
    coaching: [
      'Build the box with a rook wall. The rook cuts off the fourth rank, so the board edge forms the far side and traps the king above the wall. Play {move}.',
      'Do not give distant checks. The wall holds the box by itself, so start walking your king toward it. Play {move}.',
      'Keep approaching with the king. You need your king close before the rook can safely make the box smaller. Play {move}.',
      'Slide the rook along the same rank to keep the wall intact and safely away from the enemy king. Play {move}.',
      'Continue the king walk while the rook keeps the defender boxed in. Play {move}.',
      'Move toward the enemy king without disturbing the rook wall. Play {move}.',
      'Close the distance again. The goal is opposition: the two kings facing each other with one square between them. Play {move}.',
      'The enemy king attacks the rook, so move it back one rank. You lose a little space, but keep the box and save the rook. Play {move}.',
      'Now your king supports the squeeze. Check with the rook and shrink the box from four ranks to three. Play {move}.',
      'Follow the king into the smaller box. Your rook holds the wall while your king takes away nearby squares. Play {move}.',
      'The kings face each other with one square between them. Slide the rook sideways along the fifth rank: the wall stays put while the waiting move makes the defender step aside. Play {move}.',
      'Step across to restore opposition. Your king blocks the defender while the rook keeps the same three-rank box closed. Play {move}.',
      'The defender has stepped into line with the rook. Advance the wall with check and shrink the box to the last two ranks. Play {move}.',
      'Follow the boxed king. Your king must stay close so the rook can make the next squeeze safely. Play {move}.',
      'Advance the rook wall again with check. The defender is now confined to the back rank. Play {move}.',
      'Take direct opposition. Your king now controls the three escape squares in front of the boxed king. Play {move}.',
      'Slide the rook sideways along the seventh rank. This waiting move preserves the box and forces the king opposite yours. Play {move}.',
      'The king covers every escape square. Move the rook to the back rank and finish the box with checkmate. Play {move}.',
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
    coaching: [
      'The ladder uses one rook as a wall while the other jumps past it to make the next wall. Start the first barrier. Play {move}.',
      'Leap the second rook one rank beyond the first; the king loses another strip of board. Play {move}.',
      'Alternate rooks again and drive the king upward with check. Play {move}.',
      'Raise the other wall with check, forcing the king onto the back rank. Play {move}.',
      'Join the rooks on the seventh rank so they protect each other before the last step. Play {move}.',
      'The rear rook now climbs to the back rank while its partner seals every escape. Play {move}.',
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
    coaching: [
      'Queen and rook can form a protected ladder. Use the rook to make the first file wall while the queen guards the next step. Play {move}.',
      'Move the queen onto the parallel file; together the heavy pieces confine the king to the queenside. Play {move}.',
      'Slide the rook inward and make the box narrower again. Play {move}.',
      'The queen takes the next file, leaving only a tiny strip of board. Play {move}.',
      'Check with the rook and force the king all the way onto the edge file. Play {move}.',
      'The queen delivers mate while the rook covers the final escape squares. Play {move}.',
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

  // Keep the authored teaching order. Difficulty here is conceptual rather
  // than just move count: learn the queen box, learn the rook box, then
  // finish with the two-piece ladders.
  const shipped = lineReports.filter((report) => report.line);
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
    lineReports,
  });

  const dropped = lineReports.filter((report) => report.droppedReason);
  process.stderr.write(`\n=== Basic Checkmating Techniques: ${shipped.length} shipped, ${dropped.length} dropped ===\n`);
  for (const report of dropped) process.stderr.write(`DROPPED: ${report.name} — ${report.droppedReason}\n`);
  if (dropped.length) process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write(`FATAL ${error?.stack ?? error}\n`);
  quitTablebase();
  process.exit(1);
});
