#!/usr/bin/env node

// Builds src/lib/courses/fixtures/course-tablebase.json: an offline oracle
// for src/lib/courses/courseTablebase.test.ts (CI has no network). Scans
// every content/courses/*.json for positions with <=7 pieces — a line's
// startFen, or any step's fenBefore/fenAfter — and records the tablebase
// result for the side to move. For a learner step's fenBefore, it also
// records every legal move's result for the mover, read off the same
// tablebase lookup's per-move categories (one lookup per position, not one
// per move).
//
// Backend: the Lichess tablebase API (the same default backend the course
// builders' gate uses), through the disk cache in
// scripts/courses/lib/tablebase.mjs, so a warm cache makes this offline.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Chess } from 'chess.js';
import { tablebase, saveTbCache } from './lib/tablebase.mjs';

const COURSES_DIR = resolve('content/courses');
const OUT_PATH = resolve('src/lib/courses/fixtures/course-tablebase.json');

function pieceCount(fen) {
  return fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
}

function fenKey(fen) {
  return fen.split(' ').slice(0, 4).join(' ');
}

// cursed-win / blessed-loss only win or lose if the 50-move rule is ignored;
// treat both as a draw, matching scripts/courses/lib/verifyLesson.mjs.
function normalize(category) {
  if (category === 'win' || category === 'loss' || category === 'draw') return category;
  if (category === 'cursed-win' || category === 'blessed-loss') return 'draw';
  throw new Error(`unexpected tablebase category: ${category}`);
}

const SHORT = { win: 'w', draw: 'd', loss: 'l' };

async function probe(fen) {
  const entry = await tablebase(fen);
  if (!entry?.category) throw new Error(`tablebase lookup failed for ${fen}`);
  return entry;
}

// Result for the side to move at fen, as 'w'|'d'|'l'.
async function rootResult(fen) {
  const game = new Chess(fen);
  if (game.isCheckmate()) return 'l';
  if (game.isStalemate() || game.isInsufficientMaterial()) return 'd';
  const entry = await probe(fen);
  return SHORT[normalize(entry.category)];
}

// Every legal move's result for the mover, as 'w'|'d'|'l', keyed by UCI.
async function moveResultsForMover(fen) {
  const game = new Chess(fen);
  const legal = game.moves({ verbose: true });
  const entry = await probe(fen);
  const byUci = new Map(entry.moves.map((m) => [m.uci, m]));
  const results = {};
  for (const move of legal) {
    const uci = move.from + move.to + (move.promotion ?? '');
    const child = new Chess(fen);
    child.move(move);
    if (child.isCheckmate()) { results[uci] = 'w'; continue; }
    if (child.isStalemate() || child.isInsufficientMaterial()) { results[uci] = 'd'; continue; }
    const moveEntry = byUci.get(uci);
    if (!moveEntry || moveEntry.category == null) throw new Error(`tablebase has no entry for move ${uci} at ${fen}`);
    const forChild = normalize(moveEntry.category);
    results[uci] = forChild === 'win' ? 'l' : forChild === 'loss' ? 'w' : 'd';
  }
  return results;
}

const courseFiles = readdirSync(COURSES_DIR).filter((file) => file.endsWith('.json')).sort();
const courses = courseFiles.map((file) => JSON.parse(readFileSync(resolve(COURSES_DIR, file), 'utf8')));

const positions = Object.create(null);
let learnerStepCount = 0;

for (const course of courses) {
  for (const line of course.lines) {
    const candidates = [line.startFen, ...line.mainLine.flatMap((step) => [step.fenBefore, step.fenAfter])];
    for (const fen of candidates) {
      if (pieceCount(fen) > 7) continue;
      const key = fenKey(fen);
      if (!positions[key]) positions[key] = { r: await rootResult(fen) };
    }
    for (const step of line.mainLine) {
      if (pieceCount(step.fenBefore) > 7 || step.mover !== line.sideToMove) continue;
      const key = fenKey(step.fenBefore);
      if (!positions[key].m) {
        positions[key].m = await moveResultsForMover(step.fenBefore);
        learnerStepCount++;
      }
    }
  }
}

saveTbCache();

const sortedPositions = Object.create(null);
for (const key of Object.keys(positions).sort()) sortedPositions[key] = positions[key];

const output = {
  source: 'scripts/courses/build-tb-fixture.mjs: Lichess Syzygy tablebase API (https://tablebase.lichess.ovh). r = result for the side to move; m = result of each legal move for the player making it. w/d/l; cursed-win and blessed-loss count as d.',
  generatedFrom: courses.map((course) => course.id),
  positions: sortedPositions,
};

mkdirSync(dirname(OUT_PATH), { recursive: true });
writeFileSync(OUT_PATH, JSON.stringify(output));

process.stdout.write(`wrote ${Object.keys(sortedPositions).length} positions (${learnerStepCount} with a move table) from ${courses.length} courses to ${OUT_PATH}\n`);
