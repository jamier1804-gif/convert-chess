#!/usr/bin/env node
/**
 * scripts/courses/add-practice-variants-bishop-knight-mate.mjs
 *
 * Bishop and Knight Mate shipped with 0 practice variants (flagged in
 * reports/course-audit-excluding-pawn-endgames.md and -v2.md) because it's
 * a pawnless K+B+N vs K position and variants.mjs's generator requires a
 * pawn to anchor its transforms. Uses buildRigidVariants instead — whole
 * board translation/reflection, verified against the tablebase — to add up
 * to 6 variants per level without touching mainLine, coachText, or level
 * selection at all.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { setTablebaseBackend, saveTbCache, quitTablebase } from './lib/tablebase.mjs';
import { sideToMoveFromFen } from './lib/positionLegality.mjs';
import { buildRigidVariants } from './lib/practiceVariants.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

setTablebaseBackend('remote');

const path = 'content/courses/bishop-knight-mate.json';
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
