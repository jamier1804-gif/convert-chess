#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/rook-vs-knight.json,
 * PART 1: Levels 1-10 — the draw set. As long as the knight stays right
 * next to its own king, any square the rook attacks it from is also
 * defended by the king, so the rook can never actually win it. All ten
 * lines show the rook (and White's king) probing from every conceivable
 * angle and never finding a crack — a genuine, verified fortress.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/rook-vs-knight.json';

const REWRITES = {
  'draw-king-d5-knight-e5-white-king-g5-rook-f1--1': {
    1: "Welcome to Rook vs Knight. As long as the knight stays right next to its own king, any square the rook attacks it from is also defended — the rook can never actually win it, and this is a dead draw no matter how well White plays. Play Rd1+.",
    3: "Repositioning to try a different angle — Black just has to prove the shelter works there too. Play Ra1.",
    5: "One more shift. Play Ra2.",
    7: "Bringing the king in, though it changes nothing about the shelter. Play Kf6.",
    9: "Repositioning again. Play Ra8.",
    11: "One more step for the king. Play Ke5.",
    13: "Check, still testing every angle. Play Ra3+.",
    15: "Repositioning once more. Play Ra5.",
    17: "One more step. Play Kf4.",
    19: "Continuing. Play Kg4.",
    21: "One more try. Play Kf5.",
    23: "Still no way through — the knight's always sheltered. Play Kg5.",
  },
  'draw-king-d5-knight-e5-white-king-g5-rook-b1--2': {
    1: "Check, probing the shelter. Play Rb5+.",
    3: "Another check. Play Rd5+.",
    5: "Bringing the king across. Play Kf6.",
    7: "One more step. Play Kg7.",
    9: "Continuing. Play Kh8.",
    11: "Back again. Play Kg7.",
    13: "One more step. Play Kf8.",
    15: "Continuing. Play Kf7.",
    17: "One more try. Play Kg7.",
    19: "Continuing. Play Kg8.",
    21: "Back again. Play Kf7.",
    23: "Still nothing to show for it — the knight's always sheltered. Play Kf8.",
  },
  'draw-king-d5-knight-e5-white-king-a5-rook-f1--3': {
    1: "Repositioning, testing a new angle. Play Rf2.",
    3: "One more shift. Play Rf7.",
    5: "Bringing the king across. Play Kb5.",
    7: "Repositioning again. Play Rc7.",
    9: "Check, still probing. Play Rc4+.",
    11: "Repositioning once more. Play Rc8.",
    13: "One more shift. Play Rb8.",
    15: "Continuing to probe. Play Rh8.",
    17: "One more shift. Play Rf8.",
    19: "One more step for the king. Play Ka6.",
    21: "Repositioning again. Play Rb8.",
    23: "Still no crack in the shelter. Play Kb7.",
  },
  'draw-king-d5-knight-e5-white-king-a5-rook-b1--4': {
    1: "Repositioning. Play Rh1.",
    3: "Bringing the king across. Play Kb4.",
    5: "Repositioning again. Play Rb1.",
    7: "One more shift. Play Rb3.",
    9: "One more step for the king. Play Ka4.",
    11: "Repositioning once more. Play Rb6.",
    13: "Continuing. Play Ka3.",
    15: "One more step. Play Kb2.",
    17: "Repositioning again. Play Rb5.",
    19: "One more shift. Play Rb3.",
    21: "Continuing to probe. Play Rb7.",
    23: "Still nothing works — the shelter holds. Play Rh7.",
  },
  'draw-king-d5-knight-e5-white-king-d8-rook-f1--5': {
    1: "Check, testing the shelter. Play Rd1+.",
    3: "Repositioning. Play Rd2.",
    5: "Bringing the king across. Play Kc7.",
    7: "One more shift. Play Rd8.",
    9: "Repositioning again. Play Rd1.",
    11: "One more shift. Play Rg1.",
    13: "Continuing to probe. Play Rc1.",
    15: "One more step for the king. Play Kd6.",
    17: "Repositioning once more. Play Rb1.",
    19: "One more shift. Play Rb8.",
    21: "Continuing. Play Rc8.",
    23: "Still no way through. Play Rc6.",
  },
  'draw-king-d5-knight-e5-white-king-d8-rook-b1--6': {
    1: "Repositioning. Play Rc1.",
    3: "One more shift. Play Rb1.",
    5: "Repositioning again. Play Rg1.",
    7: "Bringing the king across. Play Kc8.",
    9: "One more shift. Play Ra1.",
    11: "One more step for the king. Play Kd7.",
    13: "Repositioning once more. Play Ra7.",
    15: "Continuing. Play Kc6.",
    17: "One more step. Play Kd6.",
    19: "Repositioning again. Play Rh7.",
    21: "One more shift. Play Rh5.",
    23: "Still nothing works. Play Rh1.",
  },
  'draw-king-d5-knight-e5-white-king-d2-rook-f1--7': {
    1: "Bringing the king in first. Play Ke3.",
    3: "Repositioning the rook. Play Ra1.",
    5: "One more shift. Play Ra7.",
    7: "Repositioning again. Play Ra3.",
    9: "One more shift. Play Rb3.",
    11: "One more step for the king. Play Kf4.",
    13: "Continuing. Play Ke4.",
    15: "Repositioning once more. Play Rb7.",
    17: "One more shift. Play Rf7.",
    19: "Continuing to probe. Play Rf3.",
    21: "One more shift. Play Rd3.",
    23: "Still no crack in the shelter. Play Ra3.",
  },
  'draw-king-d5-knight-e5-white-king-d2-rook-b1--8': {
    1: "Bringing the king in. Play Ke3.",
    3: "Check, testing the shelter. Play Rc1+.",
    5: "Repositioning. Play Rg1.",
    7: "One more step for the king. Play Ke4.",
    9: "Check again. Play Rd1+.",
    11: "Repositioning once more. Play Re1.",
    13: "One more shift. Play Rf1.",
    15: "Continuing. Play Ra1.",
    17: "One more shift. Play Ra6.",
    19: "Repositioning again. Play Ra8.",
    21: "One more shift. Play Ra3.",
    23: "Still nothing works — bring the king across instead. Play Kf5.",
  },
  'draw-king-d5-knight-c5-white-king-g5-rook-f1--9': {
    1: "Bringing the king in. Play Kf5.",
    3: "Check, testing the shelter. Play Rd1+.",
    5: "One more step. Play Kf4.",
    7: "Continuing. Play Ke4.",
    9: "Repositioning. Play Rd2.",
    11: "Check again. Play Rc2+.",
    13: "Repositioning once more. Play Rc8.",
    15: "One more shift. Play Rc1.",
    17: "One more step for the king. Play Kf4.",
    19: "Repositioning again. Play Rc2.",
    21: "One more step. Play Ke5.",
    23: "Still no way through — the shelter holds. Play Kd5.",
  },
  'draw-king-d5-knight-c5-white-king-g5-rook-b1--10': {
    1: "Repositioning. Play Re1.",
    3: "One more shift. Play Re5.",
    5: "Repositioning again. Play Rc5.",
    7: "Bringing the king in. Play Kg4.",
    9: "One more step. Play Kg5.",
    11: "Continuing. Play Kf4.",
    13: "One more step. Play Ke4.",
    15: "Continuing. Play Ke3.",
    17: "One more step. Play Kd3.",
    19: "Continuing. Play Kd4.",
    21: "One more step. Play Kc3.",
    23: "Still nothing works — the knight's always sheltered. Play Kc2.",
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
