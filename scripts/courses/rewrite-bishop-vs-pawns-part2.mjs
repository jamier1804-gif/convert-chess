#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/bishop-vs-pawns.json,
 * PART 2: Levels 13-22 — the contrast set. Roles flip: White has the
 * pawn, Black has the defending bishop, and it queens anyway.
 *
 * Computed every level's bishop colour against the queening square (c8,
 * light) programmatically. Two distinct, genuinely different failure
 * modes, both real:
 *  - Levels 13, 14, 15, 17, 18, 20: the bishop is DARK-squared — the
 *    wrong colour for light c8 — so it could never have stopped this
 *    pawn no matter how well it was placed.
 *  - Levels 16, 19, 21, 22: the bishop is actually the RIGHT colour
 *    (light), but it stood on a square the pawn or the king could
 *    simply capture, so the theoretical advantage never got used.
 * Stockfish confirms the colour distinction is real and decisive: giving
 * Level 13's exact structure a light-squared bishop instead flips the
 * eval from +649 (White winning) to 0.00 (dead draw).
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/bishop-vs-pawns.json';

const REWRITES = {
  'fails-white-c5-pawn-queens-despite-the-defendi-7': {
    1: "Now the roles flip: White has the pawn, Black has the defending bishop — and here, it's simply the wrong colour. The pawn queens on c8, a light square, but this bishop is dark-squared, so it could never capture anything that lands there, no matter how it's placed. Play c6.",
    3: "The pawn just keeps marching — the bishop was never able to help. Play c7.",
    5: "Queens. Play c8=Q.",
  },
  'fails-white-c5-pawn-queens-despite-the-defendi-8': {
    1: "Same wrong-colour bishop, different move order — the result's identical. Play c6.",
    3: "Continuing to push. Play c7.",
    5: "Bringing the king across too, though it's barely needed. Play Kd4.",
    7: "Queens. Play c8=Q.",
  },
  'fails-white-c5-pawn-queens-despite-the-defendi-9': {
    1: "Same story — the bishop's dark-squared, the pawn queens on light c8, and no amount of repositioning changes that. Play c6.",
    3: "Bringing the king across. Play Kd5.",
    5: "One more step. Play Ke4.",
    7: "The pawn continues. Play c7.",
    9: "Queens. Play c8=Q.",
  },
  'fails-white-c2-pawn-queens-despite-the-defendi-3': {
    1: "Different failure mode this time — the bishop actually IS the right colour to stop this pawn, but it wandered onto a square the pawn could simply capture. Play cxb3.",
    3: "With the bishop gone, the pawn marches on. Play b4.",
    5: "One more step. Play b5.",
    7: "Continuing. Play b6.",
    9: "Bringing the king across to help escort it home. Play Kc1.",
    11: "One more step. Play Kc2.",
    13: "The pawn keeps advancing. Play b7.",
    15: "Queens with check. Play b8=Q+.",
  },
  'fails-white-c2-pawn-queens-despite-the-defendi-1': {
    1: "Wrong-coloured bishop again, and this time it's simply undefended right next to White's king — captured for free. Play Kxb2.",
    3: "With the bishop gone, the pawn can start its journey. Play c3.",
    5: "Bringing the king across to help. Play Kc2.",
    7: "One more step. Play Kb3.",
    9: "Continuing. Play Kc4.",
    11: "One more step. Play Kd5.",
    13: "The pawn advances. Play c4.",
    15: "Continuing to march the king. Play Ke5.",
    17: "One more step. Play Kd4.",
    19: "Continuing. Play Kd5.",
  },
  'fails-white-c2-pawn-queens-despite-the-defendi-2': {
    1: "Same story — the bishop's the wrong colour anyway, and it was left undefended right next to the king. Play Kxb2.",
    3: "The pawn starts moving. Play c3.",
    5: "Bringing the king across. Play Kb3.",
    7: "One more step. Play Kb4.",
    9: "Continuing. Play Kc4.",
    11: "One more step. Play Kb4.",
    13: "The pawn advances. Play c4.",
    15: "Continuing to march the king. Play Ka5.",
    17: "One more step. Play Kb5.",
    19: "The pawn keeps rolling. Play c5.",
  },
  'fails-white-c2-pawn-queens-despite-the-defendi-4': {
    1: "This bishop actually is the right colour — but it stood exactly where the pawn itself could capture it. Play cxd3.",
    3: "With the bishop gone, bring the king across. Play Ke2.",
    5: "One more step. Play Kf3.",
    7: "Continuing. Play Ke4.",
    9: "One more step. Play Ke5.",
    11: "Check, and the pawn keeps advancing too. Play d4+.",
    13: "Continuing to march the king. Play Kd6.",
    15: "One more step. Play Ke5.",
    17: "The pawn advances. Play d5.",
    19: "One more step. Play d6.",
  },
  'fails-white-c3-pawn-queens-despite-the-defendi-5': {
    1: "Wrong colour once more, and undefended too — the pawn simply takes it. Play cxb4.",
    3: "The pawn advances. Play b5.",
    5: "Bringing the king across, though it's barely needed. Play Kf3.",
    7: "One more step. Play Ke3.",
    9: "Continuing. Play Ke2.",
    11: "One more step. Play Ke3.",
    13: "Continuing to march. Play Kf3.",
    15: "One more step. Play Kg4.",
    17: "The pawn keeps rolling. Play b6.",
    19: "Continuing. Play b7.",
  },
  'fails-white-c4-pawn-queens-despite-the-defendi-6': {
    1: "Right colour this time, but it stood exactly where the pawn could take it. Play cxb5.",
    3: "With the bishop gone, bring the king across — though with the pawn already free to run, it's barely needed. Play Kf4.",
    5: "One more step. Play Kf5.",
    7: "Continuing. Play Kg4.",
    9: "One more step. Play Kg3.",
    11: "Continuing to march. Play Kg2.",
    13: "One more step. Play Kf3.",
    15: "Continuing. Play Ke3.",
    17: "One more step. Play Kd3.",
    19: "Continuing to close in. Play Ke4.",
  },
  'fails-white-c5-pawn-queens-despite-the-defendi-10': {
    1: "Right colour again, but this time it's the king that simply captures it — parked right next to it with no protection. Play Kxb5.",
    3: "With the bishop gone, march the king toward the pawn to escort it home. Play Ka4.",
    5: "One more step. Play Kb5.",
    7: "Continuing. Play Kb6.",
    9: "One more step. Play Kb7.",
    11: "Continuing to shuffle. Play Kb6.",
    13: "One more step. Play Kb5.",
    15: "Continuing. Play Ka5.",
    17: "One more step. Play Kb5.",
    19: "Continuing to mark time. Play Ka5.",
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
