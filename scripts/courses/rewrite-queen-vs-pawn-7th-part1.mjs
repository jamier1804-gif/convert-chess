#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/queen-vs-pawn-7th.json,
 * PART 1: Levels 1-10 — the "win" set. Standard technique: use checks to
 * gain tempo and force the enemy king back toward (or onto) its own
 * pawn, marching your own king closer with each cycle, until the pawn
 * falls or mate follows. All ten start with the White king already
 * reasonably placed to help.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/queen-vs-pawn-7th.json';

const REWRITES = {
  'win-e2-pawn-defending-king-e1-white-king-e7--6': {
    1: "Welcome to Queen vs Pawn on the 7th. With most pawns, this is a completely forced win: bring your king in while the queen keeps the enemy king boxed near its own pawn, then finish with checks. The real exceptions come later, with rook and bishop pawns. Play Ke6.",
    3: "Continuing to march the king in — the queen alone can restrict the king, but only the king can actually help finish the job. Play Kd5.",
    5: "One more step. Play Ke4.",
    7: "Repositioning the queen to keep the king boxed in near its pawn. Play Qg2.",
    9: "One more shift, closing off more escape squares. Play Qf3.",
    11: "With the king fully restricted, one more step brings everything into range. Play Kd3.",
    13: "Now simply take the pawn, with check. Play Qxe2+.",
    15: "Checkmate. Play Qc2#.",
  },
  'win-e2-pawn-defending-king-e1-white-king-e7--8': {
    1: "Repositioning the queen to start restricting the king. Play Qh2.",
    3: "One more shift. Play Qg2.",
    5: "Check, forcing the king back toward its own pawn. Play Qg1+.",
    7: "Bringing the king in to help. Play Kd6.",
    9: "Repositioning the queen again. Play Qf2.",
    11: "Continuing to march the king. Play Kd5.",
    13: "One more step. Play Kd4.",
    15: "Continuing. Play Kd3.",
    17: "One more step. Play Kd4.",
    19: "Continuing to close in. Play Kc3.",
    21: "Checkmate. Play Qd2#.",
  },
  'win-d2-pawn-defending-king-d1-white-king-d8--10': {
    1: "Repositioning the queen. Play Qc4.",
    3: "Check, gaining a tempo. Play Qe6+.",
    5: "Repositioning again, keeping the king boxed in near its pawn. Play Qd5.",
    7: "Simply take the pawn. Play Qxd1.",
    9: "Check, driving the king back. Play Qe1+.",
    11: "Bringing the king across to help finish. Play Kd7.",
    13: "One more step. Play Ke6.",
    15: "Repositioning the queen. Play Qe3.",
    17: "Continuing to march the king. Play Kf5.",
    19: "Repositioning once more, closing off escape squares. Play Qb3.",
    21: "Checkmate. Play Qh3#.",
  },
  'win-d2-pawn-defending-king-d1-white-king-d7--2': {
    1: "Repositioning the queen. Play Qc6.",
    3: "Check, gaining a tempo. Play Qe6+.",
    5: "Another check. Play Qc4+.",
    7: "One more check, still just herding the king. Play Qh4+.",
    9: "Continuing to check. Play Qe4+.",
    11: "One more check, forcing the king back toward its own pawn. Play Qd3+.",
    13: "Now simply take the pawn, with check. Play Qxd2+.",
    15: "Bringing the king in to help finish. Play Kc6.",
    17: "One more step. Play Kd5.",
    19: "Continuing. Play Ke4.",
    21: "Repositioning the queen. Play Qg2.",
    23: "One more step for the king. Play Kf5.",
    25: "Checkmate. Play Qg6#.",
  },
  'win-b2-pawn-defending-king-b1-white-king-b7--5': {
    1: "Repositioning the queen. Play Qg5.",
    3: "One more shift. Play Qe5.",
    5: "Repositioning again, closing off squares near the king. Play Qe2.",
    7: "Check, gaining a tempo. Play Qe3+.",
    9: "Another check. Play Qf4+.",
    11: "Repositioning once more. Play Qd4.",
    13: "Check, forcing the king back. Play Qb6+.",
    15: "Now simply take the pawn. Play Qxb1.",
    17: "Repositioning the queen. Play Qe1.",
    19: "One more shift. Play Qe3.",
    21: "Repositioning again, boxing the king in for the finish. Play Qg5.",
    23: "Bringing the king in. Play Kc7.",
    25: "One more step. Play Kd6.",
    27: "Continuing. Play Ke6.",
    29: "Checkmate. Play Qg8#.",
  },
  'win-b2-pawn-defending-king-b1-white-king-b7--1': {
    1: "Repositioning the queen. Play Qc6.",
    3: "One more shift. Play Qf6.",
    5: "Check, gaining a tempo. Play Qa6+.",
    7: "Repositioning again. Play Qa4.",
    9: "Check, forcing the king back. Play Qc4+.",
    11: "Another check. Play Qd3+.",
    13: "One more check, still herding the king. Play Qf1+.",
    15: "Repositioning. Play Qf5.",
    17: "One more shift, closing off escape squares. Play Qe4.",
    19: "Repositioning the queen right onto the pawn's file. Play Qb1.",
    21: "Bringing the king across to help finish. Play Ka7.",
    23: "One more step. Play Ka6.",
    25: "Check, and now the pawn's simply won. Play Qc2+.",
    27: "Taking the pawn. Play Qxb2.",
    29: "One more step for the king, closing in on the finish. Play Kb5.",
  },
  'win-e2-pawn-defending-king-e1-white-king-e7--3': {
    1: "Repositioning the queen. Play Qd6.",
    3: "One more shift, right onto the pawn's file. Play Qd3.",
    5: "Check, gaining a tempo. Play Qf5+.",
    7: "Repositioning. Play Qd5.",
    9: "One more shift. Play Qd2.",
    11: "Bringing the king in. Play Ke6.",
    13: "One more step. Play Ke5.",
    15: "Check, forcing the king back. Play Qf4+.",
    17: "Repositioning. Play Qe3.",
    19: "Check again. Play Qf3+.",
    21: "Continuing to march the king. Play Kd4.",
    23: "Check, forcing the king back toward its own pawn once more. Play Qd3+.",
    25: "One more step. Play Ke3.",
    27: "Now simply take the pawn, with check. Play Qxe2+.",
    29: "One more step, closing in on the finish. Play Kf3.",
  },
  'win-e2-pawn-defending-king-e1-white-king-e7--4': {
    1: "Repositioning the queen. Play Qa4.",
    3: "One more shift. Play Qc4.",
    5: "Continuing to close off squares. Play Qd4.",
    7: "Check, gaining a tempo. Play Qf4+.",
    9: "Another check. Play Qe4+.",
    11: "One more check, still herding the king. Play Qf5+.",
    13: "Repositioning right onto the pawn's file. Play Qc2.",
    15: "One more shift. Play Qd3.",
    17: "Continuing to restrict the king. Play Qd2.",
    19: "Bringing the king in. Play Kd6.",
    21: "One more step. Play Ke5.",
    23: "Check, forcing the king back. Play Qf4+.",
    25: "Repositioning. Play Qe3.",
    27: "Check again. Play Qf3+.",
    29: "One more step, closing in on the finish. Play Ke4.",
  },
  'win-b2-pawn-defending-king-b1-white-king-b7--7': {
    1: "Check right away. Play Qg6+.",
    3: "Another check, gaining a tempo. Play Qe6+.",
    5: "One more check, still herding the king. Play Qe4+.",
    7: "Continuing to check. Play Qe1+.",
    9: "One more, forcing the king back toward its own pawn. Play Qf2+.",
    11: "Another check. Play Qc5+.",
    13: "Repositioning. Play Qf5.",
    15: "Check again. Play Qc8+.",
    17: "Repositioning, closing off escape squares. Play Qc4.",
    19: "One more shift. Play Qc3.",
    21: "Continuing to restrict the king. Play Qd2.",
    23: "One more shift, right onto the pawn's file. Play Qd1.",
    25: "Repositioning again. Play Qc2.",
    27: "Check, gaining another tempo. Play Qa4+.",
    29: "Repositioning once more, closing in on the finish. Play Qf4.",
  },
  'win-b2-pawn-defending-king-b1-white-king-b8--9': {
    1: "Repositioning the queen. Play Qc4.",
    3: "One more shift, right onto the pawn's file. Play Qc3.",
    5: "Continuing to restrict the king. Play Qc2.",
    7: "Check, gaining a tempo. Play Qa4+.",
    9: "Repositioning. Play Qc6.",
    11: "Check again. Play Qa6+.",
    13: "Repositioning once more. Play Qf1.",
    15: "One more shift. Play Qg2.",
    17: "Check, still herding the king. Play Qa8+.",
    19: "Repositioning. Play Qd5.",
    21: "Check again. Play Qc6+.",
    23: "One more check. Play Qa4+.",
    25: "Repositioning, closing off the last escape squares. Play Qe4.",
    27: "Now simply take the pawn. Play Qxb1.",
    29: "Check, closing in on the finish. Play Qe4+.",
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
