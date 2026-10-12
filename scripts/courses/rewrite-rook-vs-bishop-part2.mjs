#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/rook-vs-bishop.json,
 * PART 2: Level 10 (the mislabelled "draw" — see Part 1's header comment
 * for the Stockfish-confirmed mate-in-3 finding) plus Levels 11-14, the
 * genuine "win" set.
 *
 * Traced every win-set line's actual moves rather than assuming a simple
 * "matching bishop colour always loses" rule — it doesn't reliably hold
 * (Level 14's bishop colour actually mismatches the corner, same as the
 * drawn levels, yet it's genuinely winning per Stockfish because White's
 * king/rook are already well placed). The real mechanism shown here is
 * concrete and tactical: a check forces the bishop to block on its only
 * square, and the rook simply captures it for mate.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/rook-vs-bishop.json';

const REWRITES = {
  'draw-defending-king-in-the-h8-corner-bishop-g-10': {
    1: "Check first. Play Rh6+.",
    3: "Bringing the king across. Play Kf5.",
    5: "One more step. Play Ke4.",
    7: "Continuing. Play Kd3.",
    9: "One more step. Play Ke3.",
    11: "Continuing. Play Kf3.",
    13: "One more step. Play Kf2.",
    15: "Continuing. Play Ke2.",
    17: "Back again. Play Kd3.",
    19: "One more step. Play Ke4.",
    21: "Continuing. Play Kd5.",
    23: "One more step. Play Kc4.",
  },
  'win-defending-king-in-the-a8-corner-bishop-b-1': {
    1: "Now the roles flip: the king's cornered so badly that this check forces the bishop to block on the only available square. Play Rh8+.",
    3: "With the bishop forced to block, simply capture it — checkmate, since the king still has nowhere to go. Play Rxc8#.",
  },
  'win-defending-king-in-the-a8-corner-bishop-a-2': {
    1: "Bringing the king in first to help finish. Play Kc7.",
    3: "Repositioning the rook toward the bishop. Play Ra5.",
    5: "Checkmate — the bishop falls and the king has no escape. Play Rxa6#.",
  },
  'win-defending-king-in-the-a8-corner-bishop-a-3': {
    1: "Repositioning the rook toward the bishop. Play Ra1.",
    3: "Taking the bishop. Play Rxa6.",
    5: "Checkmate — the king's still trapped in the corner with nowhere to run. Play Ra8#.",
  },
  'win-defending-king-in-the-a8-corner-bishop-b-4': {
    1: "Check, forcing the bishop to block again on the only available square. Play Ra1+.",
    3: "Taking the blocking bishop, with check. Play Rxa7+.",
    5: "Repositioning to cut off the last escape square. Play Rc7.",
    7: "Checkmate. Play Rc8#.",
  },
};

const course = JSON.parse(readFileSync(PATH, 'utf8'));
let applied = 0;
for (const line of course.lines) {
  const patch = REWRITES[line.id];
  if (!patch) { console.warn('NO PATCH FOR', line.id); continue; }
  for (const step of line.mainLine) {
    if (patch[step.ply] !== undefined) {
      step.coachText = patch[step.ply];
      applied++;
    }
  }
}
writeFileSync(PATH, JSON.stringify(course, null, 2) + '\n');
process.stdout.write(`Applied ${applied} rewritten coachText entries across ${Object.keys(REWRITES).length} levels.\n`);
