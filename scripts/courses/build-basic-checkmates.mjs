#!/usr/bin/env node
/**
 * Builds the beginner course that teaches every attacking material set used
 * by Mate Rush. Lines are generated to checkmate from WDL-verified positions;
 * Stockfish chooses efficient moves while the local Syzygy tables ensure the
 * win is never thrown away.
 */

import { Chess } from 'chess.js';
import { setTablebaseBackend, tablebase, quitTablebase, saveTbCache } from './lib/tablebase.mjs';
import { makeMateRanker, buildMateLine } from './lib/mateLine.mjs';
import { buildCourseJson, writeCourseJson, writeCourseReviewReport } from './output.mjs';

setTablebaseBackend('local');

const SF_PATH = process.env.STOCKFISH_PATH || '/opt/homebrew/bin/stockfish';

const SETUPS = [
  {
    id: 'queen-shrink-the-box',
    name: 'Queen Mate — Shrink the Box',
    material: 'queen',
    startFen: '8/8/8/4k3/8/8/3QK3/8 w - - 0 1',
    summary: 'Use the queen to take away ranks and files, then bring your king in to finish safely.',
    note: 'The full queen-mate method from an open board: restrict, approach, and mate without stalemating.',
  },
  {
    id: 'queen-supported-finish',
    name: 'Queen Mate — The Supported Finish',
    material: 'queen',
    startFen: '7k/8/5K2/8/6Q1/8/8/8 w - - 0 1',
    summary: 'With the king boxed on the edge, coordinate your king and queen for the final mate.',
    note: 'A near-edge queen ending focused on the final supported mating pattern and stalemate awareness.',
  },
  {
    id: 'rook-build-the-barrier',
    name: 'Rook Mate — Build the Barrier',
    material: 'rook',
    startFen: '8/8/8/4k3/8/8/3RK3/8 w - - 0 1',
    summary: 'Cut the king off with the rook, walk your king forward, and force the defender onto the edge.',
    note: 'The complete rook-mate method from the centre, where king opposition is essential.',
  },
  {
    id: 'rook-opposition-finish',
    name: 'Rook Mate — The Opposition Finish',
    material: 'rook',
    startFen: '7k/8/5K2/8/6R1/8/8/8 w - - 0 1',
    summary: 'Use king opposition to hold the defender on the edge, then check along the final rank.',
    note: 'The final rook-mate pattern with the attacking king already close enough to protect the rook.',
  },
  {
    id: 'two-rook-ladder',
    name: 'Two Rooks — The Ladder Mate',
    material: 'two-rooks',
    startFen: '8/8/8/4k3/8/8/1R6/R6K w - - 0 1',
    summary: 'Alternate the rooks to close one rank at a time until the king has nowhere left to run.',
    note: 'The classic two-rook ladder used by Mate Rush, including when a rook must move out of attack.',
  },
  {
    id: 'queen-rook-ladder',
    name: 'Queen and Rook — The Fast Ladder',
    material: 'queen-rook',
    startFen: '8/8/8/4k3/8/8/1R6/Q6K w - - 0 1',
    summary: 'Use the queen and rook as a protected ladder to drive the king straight to the edge.',
    note: 'The fastest Mate Rush material set: queen-and-rook coordination without giving either piece away.',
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
  if (setup.id === 'queen-supported-finish' && whiteMoveNumber === 1) {
    return `Welcome to Basic Checkmating Techniques. Checkmate means the king is in check with no legal way to run, block, or capture the attacker. Qg7 is protected by your king and covers every escape square, so Black’s king has officially run out of doors. ${play}`;
  }
  if (whiteMoveNumber === 1) return `${setup.summary} ${play}`;
  if (step.san.includes('#')) return `Every escape square is covered; this is the finish. ${play}`;
  if (step.san.includes('+')) return `Use the check to tighten the net without leaving the checking piece loose. ${play}`;
  if (step.san.startsWith('K')) return `Bring your king closer so the heavy pieces can work safely. ${play}`;
  if (setup.material === 'two-rooks') return `Keep the rooks working as a ladder, with one barrier behind the next. ${play}`;
  if (setup.material === 'queen-rook') return `Close the next rank while keeping the queen and rook coordinated. ${play}`;
  if (setup.material === 'queen') return `Make the king's box smaller, but leave it a legal square until your king is ready. ${play}`;
  return `Keep the rook protected and reduce the defender's space. ${play}`;
}

async function main() {
  const mateRanker = makeMateRanker(SF_PATH, { depth: 18 });
  await mateRanker.ready;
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
        const result = await buildMateLine(
          setup.startFen,
          mateRanker,
          (message) => process.stderr.write(message + '\n'),
          70,
        );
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
            ...(step.mover === 'white' ? { coachText: coachText(setup, step, whiteMoveNumber) } : {}),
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
    mateRanker.quit();
    quitTablebase();
    saveTbCache();
  }

  const shipped = lineReports
    .filter((report) => report.line)
    .sort((a, b) => {
      const aMoves = a.line.mainLine.filter((step) => step.mover === 'white').length;
      const bMoves = b.line.mainLine.filter((step) => step.mover === 'white').length;
      return aMoves - bMoves;
    });
  const course = buildCourseJson({
    id: 'basic-checkmates',
    trackId: 'basic-checkmates',
    title: 'Basic Checkmating Techniques',
    description: 'Master queen, rook, two-rook, and queen-and-rook mates before proving them at speed in Mate Rush.',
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
