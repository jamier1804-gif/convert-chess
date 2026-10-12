#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/stalemate-perpetual.json.
 *
 * Traced every line's full move sequence (including Black's replies) to
 * get this right — there are three genuinely different saving resources
 * here, not one:
 *  - Levels 1-4: a direct trade. The rook simply captures the queen
 *    right now (sometimes with check), and since two bare kings can
 *    never checkmate each other, that's an immediate, permanent draw.
 *  - Levels 6, 11: a lure, not a direct capture. The rook offers itself
 *    on an undefended square; if the queen takes it, the king recaptures
 *    the QUEEN, reaching the same bare-king draw a move later. Confirmed
 *    by replaying the actual moveUci sequence, since the ply-list alone
 *    made it look like the king was capturing its own rook, which isn't
 *    legal — Black's queen takes the rook first, then White's king
 *    retakes the queen.
 *  - Levels 5, 7, 8, 9, 10, 12: no capture at all. The rook just checks
 *    back and forth along a rank or file forever, since the king can
 *    never catch it or escape the checks — a genuine perpetual check.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/stalemate-perpetual.json';

const REWRITES = {
  'white-king-a1-rook-a2-vs-queen-c2-king-c-2': {
    1: "Welcome to Stalemate and Perpetual Resources — real saving tricks when the material looks hopeless. Down a rook against a queen, the simplest fix is to trade right now: two bare kings can never checkmate each other, so once all the material is off, it's an automatic draw. Play Rxc2+.",
    3: "With nothing left to fight over, the king can go anywhere at all. Play Ka2.",
    5: "One more step, just marking time. Play Kb3.",
    7: "Continuing to shuffle. Play Kb2.",
    9: "One more step. Play Kc3.",
    11: "Continuing. Play Kb3.",
    13: "One more shuffle. Play Ka3.",
    15: "Continuing. Play Ka4.",
    17: "One more step. Play Ka5.",
    19: "Still nothing at stake — the draw was locked in the moment the queen came off. Play Kb6.",
  },
  'white-king-a1-rook-a2-vs-queen-c2-king-d-4': {
    1: "Same saving trick — trade the rook for the queen right away. Play Rxc2+.",
    3: "With the material off, the king can wander freely. Play Ka2.",
    5: "One more step. Play Ka3.",
    7: "Continuing to shuffle. Play Ka4.",
    9: "One more step. Play Ka3.",
    11: "Continuing. Play Kb2.",
    13: "One more shuffle. Play Kc2.",
    15: "Continuing. Play Kd2.",
    17: "One more step. Play Ke2.",
    19: "Still nothing at stake. Play Kf2.",
  },
  'white-king-a1-rook-b1-vs-queen-b3-king-c-7': {
    1: "Same idea, different square — trade the rook for the queen immediately. Play Rxb3+.",
    3: "With nothing left to fight over, the king shuffles freely. Play Kb1.",
    5: "One more step. Play Kb2.",
    7: "Continuing. Play Ka2.",
    9: "One more shuffle. Play Kb2.",
    11: "Continuing. Play Kb3.",
    13: "One more step. Play Kc3.",
    15: "Continuing. Play Kc4.",
    17: "One more step. Play Kc5.",
    19: "Still a dead draw regardless. Play Kb6.",
  },
  'white-king-a1-rook-b1-vs-queen-c1-king-d-9': {
    1: "This time no check is needed — just take the queen. Play Rxc1.",
    3: "With the material off, the king can go anywhere. Play Ka2.",
    5: "One more step. Play Kb3.",
    7: "Continuing to shuffle. Play Ka4.",
    9: "One more step. Play Ka5.",
    11: "Continuing. Play Kb6.",
    13: "One more shuffle. Play Kb7.",
    15: "Continuing. Play Kc6.",
    17: "One more step. Play Kc7.",
    19: "Still nothing at stake — the draw's already locked in. Play Kb7.",
  },
  'white-king-a1-rook-a2-vs-queen-b3-king-c-1': {
    1: "Different resource this time: instead of trading material, the rook just checks forever along the rank — the king can never trap it. Play Rc2+.",
    3: "Another check, sliding along. Play Rd2+.",
    5: "Continuing the perpetual. Play Re2+.",
    7: "One more check. Play Rf2+.",
    9: "Sliding back. Play Re2+.",
    11: "One more check. Play Rf2+.",
    13: "Continuing the chase along the rank. Play Rg2+.",
    15: "Sliding back again. Play Rf2+.",
    17: "One more check. Play Re2+.",
    19: "The rook can keep this up forever — a genuine perpetual check draw. Play Rd2+.",
  },
  'white-king-a1-rook-a2-vs-queen-b3-king-d-3': {
    1: "Check first, pushing the queen to a square it can be lured onto. Play Rb2+.",
    3: "Now offer the rook — if Black takes it, the king recaptures the queen instead, trading down to a dead draw. Play Ra2.",
    5: "With the queen gone, this really is just two bare kings shuffling. Play Kxa2.",
    7: "One more step. Play Ka3.",
    9: "Continuing. Play Kb4.",
    11: "One more shuffle. Play Kb3.",
    13: "Continuing. Play Ka4.",
    15: "One more step. Play Kb3.",
    17: "Continuing. Play Kc3.",
    19: "Still nothing at stake. Play Kc2.",
  },
  'white-king-a1-rook-a2-vs-queen-c2-king-a-6': {
    1: "This time, instead of trading material, the rook just keeps checking forever — it can never be trapped or caught. Play Ra3+.",
    3: "Another check, sliding along. Play Rb3+.",
    5: "Continuing the chase. Play Rb4+.",
    7: "One more check. Play Rb5+.",
    9: "Sliding back. Play Rb4+.",
    11: "One more check. Play Rb5+.",
    13: "Continuing up the file. Play Rb6+.",
    15: "One more. Play Rb7+.",
    17: "Continuing. Play Rb8+.",
    19: "The rook can keep this up forever — a genuine perpetual check. Play Rb7+.",
  },
  'white-king-a1-rook-b1-vs-queen-c2-king-c-8': {
    1: "Same idea — the rook just checks back and forth forever. Play Rb3+.",
    3: "Another check. Play Rb4+.",
    5: "Sliding back. Play Rb3+.",
    7: "One more check. Play Rb4+.",
    9: "Continuing. Play Rb5+.",
    11: "Sliding back again. Play Rb4+.",
    13: "One more check. Play Rb5+.",
    15: "Continuing the shuffle. Play Rb4+.",
    17: "Back again. Play Rb3+.",
    19: "This can repeat forever — a genuine perpetual check draw. Play Rb4+.",
  },
  'white-king-a1-rook-b1-vs-queen-b3-king-e-10': {
    1: "Check, starting the perpetual. Play Rc1+.",
    3: "Another check. Play Rc2+.",
    5: "Sliding along the rank. Play Re2+.",
    7: "One more check. Play Rf2+.",
    9: "Sliding back. Play Re2+.",
    11: "Continuing. Play Rd2+.",
    13: "One more check. Play Rc2+.",
    15: "Sliding back again. Play Rd2+.",
    17: "One more. Play Re2+.",
    19: "The rook can keep this up forever. Play Rd2+.",
  },
  'white-king-a1-rook-b2-vs-queen-b3-king-d-11': {
    1: "Check, starting the perpetual chase along the rank. Play Rc2+.",
    3: "Another check. Play Rd2+.",
    5: "Continuing. Play Re2+.",
    7: "One more check. Play Rf2+.",
    9: "Continuing along the rank. Play Rg2+.",
    11: "Sliding back. Play Rf2+.",
    13: "One more check. Play Rg2+.",
    15: "Sliding back again. Play Rf2+.",
    17: "Continuing. Play Re2+.",
    19: "This can repeat forever — a genuine perpetual check draw. Play Rd2+.",
  },
  'white-king-a1-rook-a3-vs-queen-c2-king-d-12': {
    1: "Offering the rook right away — if the queen takes it, the king recaptures the queen and it's a dead draw. Play Ra2.",
    3: "Recapturing the queen. Play Kxa2.",
    5: "With nothing left on the board, the king just shuffles. Play Ka1.",
    7: "One more step. Play Ka2.",
    9: "Continuing. Play Kb2.",
    11: "One more shuffle. Play Kc3.",
    13: "Continuing. Play Kd4.",
    15: "One more step. Play Ke5.",
    17: "Continuing. Play Kf5.",
    19: "Still nothing at stake — the draw was locked in the moment the queen came off. Play Kg5.",
  },
  'white-king-a1-rook-a2-vs-queen-b3-king-e-5': {
    1: "Same perpetual-check idea, shown in miniature here — the rook just keeps checking along the rank forever. Play Re2+.",
    3: "Another check. Play Rd2+.",
    5: "One more — and this can continue indefinitely, so it's a draw. Play Rc2+.",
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
