#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/queen-vs-pawn-7th.json,
 * PART 2: Levels 11-18 — the "draw" set (rook pawn on a2). Traced every
 * line's actual moves: in Levels 11-17 the White king simply starts too
 * far away, and Black's own king escorts the pawn to promotion before
 * checks alone can do anything about it. Level 18 is a genuine trap:
 * grabbing the pawn with Qxa2+ looks like it wins the pawn, but the king
 * was sitting right there and simply recaptures the queen for free
 * (confirmed by replaying the actual moveUci sequence) — after that it's
 * a bare-king draw with nothing left to play for.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/queen-vs-pawn-7th.json';

const REWRITES = {
  'draw-a2-pawn-defending-king-a1-white-king-a7--3': {
    1: "This time it's a rook pawn — and if the king wanders off the direct path like this, Black's own king can simply escort the pawn home in time. Play Ka6.",
    3: "One more step, but the king's heading the wrong way to actually catch up in time. Play Kb6.",
    5: "Continuing — and by the time the king arrives, the pawn's already gone. Play Kc5.",
  },
  'draw-a2-pawn-defending-king-a1-white-king-a7--1': {
    1: "The king heads for the wrong corner entirely, too far from the actual action. Play Ka8.",
    3: "Check — but individual checks don't buy enough time on their own. Play Qb7+.",
    5: "Another check, still not enough. Play Qg7+.",
    7: "By the time the king gets close, Black's pawn has already queened. Play Ka7.",
  },
  'draw-a2-pawn-defending-king-a1-white-king-a8--7': {
    1: "Repositioning the queen, but with no king support nearby this won't be fast enough. Play Qd5.",
    3: "Check, gaining a little time. Play Qb5+.",
    5: "Repositioning again. Play Qe2.",
    7: "One more check. Play Qe1+.",
    9: "Finally bringing the king in — but it's too late, the pawn's already through. Play Kb8.",
  },
  'draw-a2-pawn-defending-king-a1-white-king-b7--8': {
    1: "The king heads the wrong way again. Play Ka8.",
    3: "Check, gaining a little time. Play Qd2+.",
    5: "Another check. Play Qd1+.",
    7: "One more check, still not enough on its own. Play Qd4+.",
    9: "Repositioning — but the pawn's already through by now. Play Qf6.",
  },
  'draw-a2-pawn-defending-king-a1-white-king-a7--2': {
    1: "Bringing the king in, but from too far away to matter in time. Play Kb6.",
    3: "Check, gaining a tempo. Play Qd4+.",
    5: "Another check. Play Qb4+.",
    7: "Repositioning. Play Qf4.",
    9: "One more check. Play Qd2+.",
    11: "Continuing — but Black's own king already escorted the pawn home. Play Kc6.",
  },
  'draw-a2-pawn-defending-king-a1-white-king-a8--5': {
    1: "Repositioning the queen. Play Qg2.",
    3: "Check, gaining a tempo. Play Qg6+.",
    5: "Another check. Play Qh6+.",
    7: "One more check. Play Qh2+.",
    9: "Another check, still not enough on its own without the king's help. Play Qb8+.",
    11: "Repositioning. Play Qe5.",
    13: "One more shift — but the pawn's already queened by now. Play Qg7.",
  },
  'draw-a2-pawn-defending-king-a1-white-king-a7--4': {
    1: "Repositioning the queen. Play Qd5.",
    3: "Check, gaining a tempo. Play Qb5+.",
    5: "Repositioning. Play Qc6.",
    7: "Check again. Play Qb7+.",
    9: "Repositioning once more. Play Qa6.",
    11: "Check. Play Qb5+.",
    13: "One more check. Play Qc4+.",
    15: "Finally bringing the king in — but without it there from the start, checks alone were never going to be fast enough. Play Kb6.",
    17: "Repositioning, though the point's already been made. Play Qc3.",
  },
  'draw-a2-pawn-defending-king-a1-white-king-a8--6': {
    1: "Repositioning the queen. Play Qg5.",
    3: "Check, gaining a tempo. Play Qg1+.",
    5: "Another check. Play Qf2+.",
    7: "Grabbing the pawn with check — but this is the trap: the king was right there, and simply recaptures the queen for free. Play Qxa2+.",
    9: "With the queen gone, this is now a bare-king ending — nothing left to play for but a dead draw. Play Kb8.",
    11: "One more step. Play Kb7.",
    13: "Continuing. Play Ka7.",
    15: "One more step. Play Kb6.",
    17: "Continuing to shuffle. Play Kc7.",
    19: "One more step. Play Kb7.",
    21: "Continuing. Play Ka6.",
    23: "One more step. Play Ka5.",
    25: "Continuing. Play Ka4.",
    27: "One more step. Play Kb3.",
    29: "Continuing — there's simply nothing left to achieve. Play Kc2.",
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
