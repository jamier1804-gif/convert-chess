#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/opposite-bishops.json,
 * PART 2: Levels 13-20 — the contrast set showing the fortress breaking.
 * Two distinct, verified failure modes for the defence:
 *  - Levels 13-16: White's king already stands right beside the pawn at
 *    the start, so it personally escorts the pawn home before Black's
 *    bishop can ever travel back to set up the blockade — the fortress
 *    never gets the chance to form at all.
 *  - Levels 17-20: Black's own bishop starts undefended right next to
 *    White's king and is simply captured on the first move, removing the
 *    entire opposite-bishop dynamic and leaving a completely ordinary
 *    king-and-pawn-vs-king win.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/opposite-bishops.json';

const REWRITES = {
  'win-c5-pawn-bishops-b1-a1-kings-d6-d8-win-7': {
    1: "This time White's king already stands right beside the pawn, and Black's bishop is too far away to reach the blockade in time — the fortress never gets the chance to form. Play c6.",
    3: "Check, and the pawn keeps running with the king's help. Play Bf5+.",
    5: "Check again, one step from queening. Play c7+.",
    7: "Queens with check — the king's head start made all the difference. Play c8=Q+.",
  },
  'win-c5-pawn-bishops-c2-b2-kings-d6-b8-win-8': {
    1: "Same idea — the king's already right there, so the pawn just runs before the bishop can ever set up the blockade. Play c6.",
    3: "Check, one step closer. Play c7+.",
    5: "Bringing the king up to shepherd it home. Play Kd7.",
    7: "Queens. Play c8=Q.",
  },
  'win-c5-pawn-bishops-b1-a1-kings-d6-c8-win-5': {
    1: "Same race — the king's too close for the fortress to ever form. Play c6.",
    3: "Check, still running. Play Bf5+.",
    5: "Check again. Play c7+.",
    7: "Bringing the king up to help finish. Play Ke6.",
    9: "Queens with check. Play c8=Q+.",
  },
  'win-c5-pawn-bishops-b1-a1-kings-d6-b8-win-6': {
    1: "Same idea once more. Play c6.",
    3: "Check, the pawn keeps running. Play c7+.",
    5: "Bringing the king up. Play Kd7.",
    7: "Check, using the bishop too. Play Bd3+.",
    9: "Queens. Play c8=Q.",
  },
  'win-c4-pawn-bishops-b1-a1-kings-a2-c6-win-1': {
    1: "Different failure mode here — Black's own bishop was simply left hanging right next to White's king, so it's captured for free. With the opposite-bishop dynamic gone entirely, this is now a completely ordinary win. Play Kxa1.",
    3: "Repositioning the bishop. Play Ba2.",
    5: "One more shift. Play Bb3.",
    7: "Bringing the king across. Play Kb1.",
    9: "One more step. Play Kb2.",
    11: "Pushing the pawn forward. Play c5.",
    13: "Continuing. Play c6.",
    15: "Repositioning the bishop. Play Bd1.",
    17: "One more shift. Play Bb3.",
    19: "Continuing to march the king. Play Kc3.",
  },
  'win-c4-pawn-bishops-b1-a1-kings-a2-c8-win-2': {
    1: "Same story — the bishop was hanging, so it's simply captured, turning this into a normal win. Play Kxa1.",
    3: "Repositioning the bishop. Play Bf5.",
    5: "One more shift. Play Bh7.",
    7: "Bringing the king across. Play Kb1.",
    9: "One more step. Play Kc2.",
    11: "Repositioning again. Play Bg6.",
    13: "Continuing. Play Kc1.",
    15: "Check, still just repositioning. Play Bf5+.",
    17: "One more step. Play Kd1.",
    19: "Repositioning once more. Play Bg6.",
  },
  'win-c4-pawn-bishops-b1-a1-kings-a2-b7-win-3': {
    1: "Same idea — the hanging bishop is simply captured, and the win is now completely ordinary. Play Kxa1.",
    3: "Bringing the king across. Play Kb2.",
    5: "One more step. Play Kc3.",
    7: "Continuing. Play Kd3.",
    9: "One more step. Play Kd4.",
    11: "Repositioning the bishop. Play Bg6.",
    13: "Continuing to march the king. Play Kc3.",
    15: "Repositioning again. Play Bh7.",
    17: "One more shift. Play Bb1.",
    19: "Continuing. Play Kd3.",
  },
  'win-c4-pawn-bishops-c2-b2-kings-a2-b7-win-4': {
    1: "Check first, deflecting the black king out of the way. Play Be4+.",
    3: "With the black king pushed back, the hanging bishop is simply captured — the win is now completely ordinary. Play Kxb2.",
    5: "Bringing the king across. Play Kc3.",
    7: "Repositioning the bishop. Play Bd3.",
    9: "One more step. Play Kb4.",
    11: "Continuing. Play Ka3.",
    13: "Pushing the pawn forward. Play c5.",
    15: "Continuing to march the king. Play Kb4.",
    17: "Repositioning the bishop. Play Bc4.",
    19: "One more shift, closing in on the win. Play Bf1.",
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
