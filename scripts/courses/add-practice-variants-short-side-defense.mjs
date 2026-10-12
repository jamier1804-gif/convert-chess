#!/usr/bin/env node
/**
 * scripts/courses/add-practice-variants-short-side-defense.mjs
 *
 * Short-Side Defence shipped with 0 practice variants. Unlike the pawnless
 * courses, it does have a pawn on every line, but half its lines start with
 * Black to move (the learner plays the defending side), which variants.mjs
 * can't handle — it hardcodes "w" as the side to move on every generated
 * FEN. Uses buildPawnAnchoredVariants instead: same file-shift/mirror/nudge
 * transforms, but the side to move is taken from the canonical FEN and
 * candidates are matched against the canonical position's own tablebase
 * category rather than a fixed win/draw label.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { setTablebaseBackend, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { sideToMoveFromFen } from './lib/positionLegality.mjs';
import { buildPawnAnchoredVariants } from './lib/practiceVariants.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const path = 'content/courses/short-side-defense.json';
const course = JSON.parse(readFileSync(path, 'utf8'));

async function main() {
  for (const line of course.lines) {
    process.stderr.write(`\n--- ${line.name ?? line.id} ---\n`);
    const log = (msg) => process.stderr.write(`${msg}\n`);
    const variants = await buildPawnAnchoredVariants(line.startFen, { target: 6, log });
    line.variants = variants.map((v, i) => ({
      id: `${line.id}-variant-${i + 1}`,
      fen: v.fen,
      sideToMove: sideToMoveFromFen(v.fen),
      expectedResult: line.expectedResult,
      transform: v.transform,
    }));
    process.stderr.write(`  ${line.variants.length} practice variants\n`);
  }

  writeFileSync(path, `${stringifyAsciiJson(course)}\n`);
  process.stderr.write(`\nwrote ${path}\n`);
  saveTbCache();
  quitTablebase();
}

main().catch((err) => {
  process.stderr.write(`${err.stack || err}\n`);
  saveTbCache();
  quitTablebase();
  process.exitCode = 1;
});
