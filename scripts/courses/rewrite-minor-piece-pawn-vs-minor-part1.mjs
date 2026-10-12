#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/minor-piece-pawn-vs-minor.json,
 * PART 1: Levels 1-7 — knight + pawn vs knight, the "win" set. Every
 * level's opening move captures the defending knight outright (it starts
 * undefended), collapsing the position into a simple king + knight +
 * pawn vs bare king win. Contrast with Part 2, where the defending
 * knight is properly placed and holds.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/minor-piece-pawn-vs-minor.json';

const REWRITES = {
  'knight-win-b5-pawn-knights-on-d5-c7-win-4': {
    1: "Welcome to Minor Piece and Pawn vs Minor Piece. Whether the extra pawn wins usually comes down to one question: can the defending piece find a permanent blockading square, or is it just hanging? Here, Black's knight is undefended — take it for free. Play Nxc7+.",
    3: "With the defending knight gone, this is now a simple escort job. Play Ne8.",
    5: "Bringing the king across to help. Play Kc4.",
    7: "Repositioning the knight. Play Ng7.",
    9: "One more step for the king. Play Kc5.",
    11: "Pushing the pawn forward. Play b6.",
    13: "Repositioning the knight again. Play Nf5.",
    15: "The pawn advances. Play b7.",
    17: "One more shift. Play Nd6.",
    19: "Queens. Play b8=Q.",
  },
  'knight-win-b4-pawn-knights-on-d4-c6-win-1': {
    1: "Same idea — the defending knight was hanging, so take it. Play Nxc6+.",
    3: "Repositioning the knight. Play Nd4.",
    5: "One more shift. Play Nc2.",
    7: "Repositioning again. Play Na3.",
    9: "Bringing the king across. Play Kd2.",
    11: "Pushing the pawn forward. Play b5.",
    13: "Continuing to march the king. Play Kd1.",
    15: "One more step. Play Kc1.",
    17: "Continuing. Play Kc2.",
    19: "Repositioning the knight once more. Play Nb1.",
    21: "One more step for the king. Play Kb3.",
    23: "Continuing to close in. Play Kb4.",
  },
  'knight-win-b4-pawn-knights-on-d4-c6-win-2': {
    1: "Grab the hanging knight right away. Play Nxc6+.",
    3: "Repositioning. Play Ne7.",
    5: "One more shift. Play Nf5.",
    7: "Repositioning again. Play Nd4.",
    9: "Bringing the king across. Play Ke2.",
    11: "One more step. Play Ke1.",
    13: "Continuing. Play Kf1.",
    15: "Pushing the pawn forward. Play b5.",
    17: "Repositioning the knight. Play Nc2.",
    19: "One more step for the king. Play Ke2.",
    21: "Repositioning again. Play Ne1.",
    23: "Continuing to march the king. Play Kf3.",
  },
  'knight-win-b4-pawn-knights-on-d4-c6-win-3': {
    1: "Grab the hanging knight. Play Nxc6+.",
    3: "Repositioning. Play Ne5.",
    5: "Bringing the king across. Play Kc3.",
    7: "Repositioning the knight again. Play Nf7.",
    9: "One more shift. Play Nh8.",
    11: "Back again — with the defender gone there's no rush at all. Play Nf7.",
    13: "One more shift. Play Nh6.",
    15: "Repositioning. Play Nf5.",
    17: "One more shift. Play Nh4.",
    19: "Repositioning again. Play Nf3.",
    21: "One more shift. Play Ne5.",
    23: "Bringing the king in to help finish. Play Kd3.",
  },
  'knight-win-d4-pawn-knights-on-b4-c6-win-5': {
    1: "Grab the hanging knight with check. Play Nxc6+.",
    3: "Bringing the king across. Play Ka2.",
    5: "Repositioning the knight. Play Nb4.",
    7: "Check again, just repositioning. Play Nc6+.",
    9: "One more shift. Play Ne5.",
    11: "Continuing to march the king. Play Kb3.",
    13: "One more step. Play Kc3.",
    15: "Repositioning the knight. Play Nd3.",
    17: "One more shift. Play Nc5.",
    19: "Continuing to march the king. Play Kd2.",
    21: "One more step. Play Kd3.",
    23: "Continuing to close in. Play Kd2.",
  },
  'knight-win-d4-pawn-knights-on-b4-c6-win-6': {
    1: "Grab the hanging knight. Play Nxc6+.",
    3: "Repositioning. Play Nb4.",
    5: "Check, just repositioning further. Play Na6+.",
    7: "Back again — no rush with the defender gone. Play Nb4.",
    9: "Bringing the king across. Play Kd3.",
    11: "Repositioning the knight. Play Na2.",
    13: "Pushing the pawn forward. Play d5.",
    15: "Continuing to march the king. Play Kc2.",
    17: "One more step. Play Kd3.",
    19: "Repositioning the knight once more. Play Nc3.",
    21: "Continuing. Play Ke2.",
    23: "One more step, closing in. Play Kf2.",
  },
  'knight-win-d4-pawn-knights-on-f4-e6-win-7': {
    1: "Grab the hanging knight. Play Nxe6+.",
    3: "Repositioning. Play Nf4.",
    5: "Bringing the king across. Play Ke1.",
    7: "Repositioning the knight again. Play Ne2.",
    9: "One more step. Play Kf1.",
    11: "Continuing. Play Kf2.",
    13: "One more step. Play Kg1.",
    15: "Continuing to shuffle. Play Kf1.",
    17: "One more step. Play Kf2.",
    19: "Continuing. Play Kf3.",
    21: "With everything in place, push the pawn. Play d5.",
    23: "One more step, closing in. Play Kg2.",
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
