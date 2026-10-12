#!/usr/bin/env node
/**
 * scripts/courses/add-practice-variants-stalemate-perpetual.mjs
 *
 * Stalemate and Perpetual Resources shipped with 0 practice variants (same
 * gap as Bishop and Knight Mate) because every position is a pawnless K+R
 * vs K+Q shape — no pawn to anchor variants.mjs's generator. Uses the same
 * buildRigidVariants approach: whole-board translation/reflection, verified
 * against the tablebase, up to 6 variants per level.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { setTablebaseBackend, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { sideToMoveFromFen } from './lib/positionLegality.mjs';
import { buildRigidVariants } from './lib/practiceVariants.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const path = 'content/courses/stalemate-perpetual.json';
const course = JSON.parse(readFileSync(path, 'utf8'));

async function main() {
  for (const line of course.lines) {
    process.stderr.write(`\n--- ${line.name ?? line.id} ---\n`);
    const log = (msg) => process.stderr.write(`${msg}\n`);
    const variants = await buildRigidVariants(line.startFen, { target: 6, log });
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
