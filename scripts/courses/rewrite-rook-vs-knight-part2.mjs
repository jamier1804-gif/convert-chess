#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/rook-vs-knight.json,
 * PART 2: Levels 11-20 — the "cutoff" win set. The knight starts far
 * from its own king in every line, so it's undefended and simply gets
 * captured (sometimes directly, sometimes after a deflecting check),
 * collapsing the position into a straightforward win.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/rook-vs-knight.json';

const REWRITES = {
  'win-king-d5-knight-h5-white-king-d8-rook-b1--8': {
    1: "This time the knight's far from its own king — check first. Play Rb5+.",
    3: "With the knight undefended, simply take it. Play Rxh5.",
    5: "Bringing the king in to help finish. Play Kd7.",
    7: "Check, closing in. Play Rb5+.",
    9: "One more step. Play Kc6.",
    11: "Repositioning for the mating net. Play Rb1.",
    13: "One more step. Play Kc7.",
    15: "Checkmate. Play Ra1#.",
  },
  'win-king-d5-knight-a8-white-king-d8-rook-b1--1': {
    1: "Repositioning toward the undefended knight. Play Rb8.",
    3: "Taking it outright. Play Rxa8.",
    5: "Bringing the king in. Play Kc7.",
    7: "One more step. Play Kd8.",
    9: "Repositioning the rook. Play Rb8.",
    11: "One more shift. Play Rb1.",
    13: "Repositioning again. Play Rg1.",
    15: "One more shift. Play Rg5.",
    17: "One more step for the king. Play Kd7.",
    19: "Repositioning once more. Play Rg1.",
    21: "One more shift. Play Rc1.",
    23: "Continuing to close in. Play Ke7.",
  },
  'win-king-d5-knight-a2-white-king-d2-rook-b1--2': {
    1: "Repositioning toward the knight. Play Rb2.",
    3: "The king simply takes it. Play Kxc3.",
    5: "Bringing the king in further. Play Kc2.",
    7: "Repositioning the rook. Play Ra2.",
    9: "One more shift. Play Ra3.",
    11: "Repositioning again. Play Ra6.",
    13: "One more shift. Play Rg6.",
    15: "One more step for the king. Play Kc3.",
    17: "Repositioning once more. Play Rg7.",
    19: "One more shift. Play Rc7.",
    21: "Continuing. Play Rh7.",
    23: "One more step, closing in on the win. Play Kd3.",
  },
  'win-king-d5-knight-h5-white-king-g5-rook-f1--3': {
    1: "Check, deflecting the king. Play Rd1+.",
    3: "With the knight undefended, the king simply takes it. Play Kxh5.",
    5: "Repositioning the rook. Play Rh1.",
    7: "One more shift. Play Rh4.",
    9: "Continuing. Play Rh3.",
    11: "Repositioning again. Play Rb3.",
    13: "One more step for the king. Play Kg6.",
    15: "Repositioning once more. Play Rg3.",
    17: "One more shift. Play Rg2.",
    19: "Check, tightening the net. Play Rg5+.",
    21: "One more step. Play Kg7.",
    23: "Repositioning, closing in on the win. Play Rb5.",
  },
  'win-king-d5-knight-h5-white-king-g5-rook-b1--4': {
    1: "The knight was undefended — the king simply takes it. Play Kxh5.",
    3: "Repositioning the rook. Play Rb2.",
    5: "One more shift. Play Re2.",
    7: "Repositioning again. Play Re8.",
    9: "One more shift. Play Rd8.",
    11: "One more step for the king. Play Kg4.",
    13: "Repositioning once more. Play Ra8.",
    15: "One more shift. Play Re8.",
    17: "Continuing. Play Rb8.",
    19: "One more shift. Play Rf8.",
    21: "Repositioning again. Play Rf4.",
    23: "One more step, closing in on the win. Play Kf5.",
  },
  'win-king-d5-knight-h5-white-king-a5-rook-f1--5': {
    1: "Check, deflecting the king first. Play Rf5+.",
    3: "With the knight undefended, take it. Play Rxh5.",
    5: "Repositioning. Play Rh1.",
    7: "Bringing the king across. Play Ka4.",
    9: "One more step. Play Ka5.",
    11: "Repositioning again. Play Rd1.",
    13: "One more shift. Play Rf1.",
    15: "One more step for the king. Play Kb6.",
    17: "Repositioning once more. Play Rg1.",
    19: "One more shift. Play Ra1.",
    21: "Continuing to march the king. Play Kc6.",
    23: "One more shift, closing in on the win. Play Re1.",
  },
  'win-king-d5-knight-h5-white-king-a5-rook-b1--6': {
    1: "Check, deflecting the king. Play Rb5+.",
    3: "Taking the undefended knight. Play Rxh5.",
    5: "Repositioning. Play Rf5.",
    7: "Bringing the king across. Play Ka4.",
    9: "One more shift. Play Re5.",
    11: "One more step for the king. Play Kb5.",
    13: "Repositioning again. Play Rd5.",
    15: "One more shift. Play Rd8.",
    17: "Continuing. Play Rc8.",
    19: "One more step for the king. Play Kc4.",
    21: "Continuing. Play Kb4.",
    23: "One more step, closing in on the win. Play Kb3.",
  },
  'win-king-d5-knight-h5-white-king-d8-rook-f1--7': {
    1: "Check, deflecting the king. Play Rf5+.",
    3: "Taking the undefended knight. Play Rxh5.",
    5: "Repositioning. Play Rh4.",
    7: "One more shift. Play Rc4.",
    9: "Repositioning again. Play Rc8.",
    11: "One more step for the king. Play Ke8.",
    13: "Continuing. Play Ke7.",
    15: "Repositioning once more. Play Rh8.",
    17: "One more shift. Play Rh5.",
    19: "Continuing to march the king. Play Kd7.",
    21: "Repositioning again. Play Rf5.",
    23: "One more step, closing in on the win. Play Kc7.",
  },
  'win-king-e4-knight-h7-white-king-h4-rook-f8--9': {
    1: "Repositioning the rook. Play Rf7.",
    3: "The king simply takes the undefended knight. Play Kxg5.",
    5: "Repositioning again. Play Rh7.",
    7: "One more step for the king. Play Kf4.",
    9: "Repositioning once more. Play Re7.",
    11: "One more shift. Play Re3.",
    13: "One more step. Play Kf5.",
    15: "Repositioning again. Play Ra3.",
    17: "One more shift. Play Rd3.",
    19: "Check, tightening the net. Play Rd7+.",
    21: "One more step for the king. Play Ke6.",
    23: "Continuing, closing in on the win. Play Kf6.",
  },
  'win-king-e4-knight-b7-white-king-b4-rook-d8--10': {
    1: "Repositioning the rook toward the knight. Play Rd7.",
    3: "One more shift. Play Rd5.",
    5: "Repositioning again. Play Rd3.",
    7: "The king simply takes the undefended knight. Play Kxc5.",
    9: "Repositioning once more. Play Rd5.",
    11: "One more step for the king. Play Kb4.",
    13: "Repositioning again. Play Rf5.",
    15: "One more step. Play Ka3.",
    17: "Continuing. Play Kb3.",
    19: "Repositioning once more. Play Re5.",
    21: "One more step. Play Ka3.",
    23: "Continuing, closing in on the win. Play Rc5.",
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
