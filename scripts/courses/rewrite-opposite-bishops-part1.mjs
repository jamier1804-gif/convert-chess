#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/opposite-bishops.json,
 * PART 1: Levels 1-12 — the classic opposite-coloured-bishops fortress
 * draw. White (light-squared bishop) is up a pawn, but Black's
 * dark-squared bishop can simply sit on a dark square directly in front
 * of the c-pawn and hold it there forever, since a light-squared bishop
 * can never challenge a dark square no matter how it manoeuvres. The
 * blockade doesn't require Black's bishop to match the pawn's actual
 * queening square colour — occupying any square in the pawn's path
 * physically stops it, and White's own-coloured bishop can never
 * dislodge an enemy piece sitting on the opposite colour.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/opposite-bishops.json';

const REWRITES = {
  'draw-c4-pawn-bishops-b1-a1-kings-a3-c6-draw-1': {
    1: "Welcome to Opposite-Coloured Bishops. Even up a pawn, White struggles here — Black's dark-squared bishop can slide onto a dark square directly in front of the c-pawn and simply sit there forever, since White's light-squared bishop can never challenge a dark square. Play Bh7.",
    3: "Bringing the king across, though the blockade itself doesn't care where the king stands. Play Kb3.",
    5: "One more step. Play Kb4.",
    7: "Repositioning the bishop — it can shuffle anywhere on its own colour, but never onto the blockading square itself. Play Bg6.",
    9: "One more shift. Play Be8.",
    11: "Continuing to march the king. Play Kb3.",
    13: "One more step. Play Ka3.",
    15: "Repositioning the bishop again — still no way through. Play Bc6.",
    17: "One more shift. Play Bd5.",
    19: "Continuing to shuffle — the fortress holds no matter how long White tries. Play Kb2.",
  },
  'draw-c4-pawn-bishops-b1-a1-kings-a3-c7-draw-2': {
    1: "Same fortress idea, different starting square for everyone. Play Bg6.",
    3: "Bringing the king across. Play Kb4.",
    5: "Repositioning the bishop. Play Be8.",
    7: "One more shift. Play Ba4.",
    9: "Continuing to march the king. Play Kc3.",
    11: "Repositioning again. Play Be8.",
    13: "One more step. Play Kb4.",
    15: "Continuing. Play Kb3.",
    17: "One more step. Play Kb4.",
    19: "Continuing to shuffle — the blockade never breaks. Play Kb5.",
  },
  'draw-c4-pawn-bishops-b1-a1-kings-a3-c8-draw-3': {
    1: "Repositioning the bishop, still hunting for a way through that doesn't exist. Play Bh7.",
    3: "Bringing the king across. Play Kb3.",
    5: "Repositioning again. Play Bb1.",
    7: "One more step. Play Ka4.",
    9: "Repositioning the bishop. Play Bd3.",
    11: "Continuing to march the king. Play Kb3.",
    13: "One more shift. Play Bf1.",
    15: "Continuing. Play Ka3.",
    17: "One more step. Play Ka2.",
    19: "Repositioning once more — the fortress holds regardless. Play Bh3.",
  },
  'draw-c4-pawn-bishops-b1-a1-kings-a3-b7-draw-4': {
    1: "This time the pawn gets to push forward first — it still doesn't matter, since Black's bishop can simply meet it on the next dark square. Play c5.",
    3: "Repositioning the bishop. Play Bh7.",
    5: "Bringing the king across. Play Kb4.",
    7: "One more step. Play Kc4.",
    9: "Continuing. Play Kd5.",
    11: "Repositioning again. Play Bg6.",
    13: "One more shift. Play Be4.",
    15: "Check, though it changes nothing about the blockade. Play Ke6+.",
    17: "The pawn advances again — and the bishop simply meets it on the next dark square along the file. Play c6.",
    19: "Repositioning once more. Play Bh7.",
  },
  'draw-c4-pawn-bishops-b1-a1-kings-a3-d7-draw-5': {
    1: "Bringing the king across first. Play Kb4.",
    3: "Pushing the pawn forward. Play c5.",
    5: "Check, still no way to actually dislodge the blockade. Play Bf5+.",
    7: "One more step for the king. Play Kb5.",
    9: "Repositioning the bishop. Play Bb1.",
    11: "One more shift. Play Bf5.",
    13: "Repositioning again. Play Bh3.",
    15: "Continuing to march the king. Play Kc6.",
    17: "Repositioning the bishop. Play Bd7.",
    19: "One more shift — the fortress holds. Play Bh3.",
  },
  'draw-c4-pawn-bishops-b1-a1-kings-a4-c6-draw-6': {
    1: "Bringing the king across first. Play Kb4.",
    3: "Repositioning the bishop. Play Bc2.",
    5: "Check, still no breakthrough. Play Ba4+.",
    7: "Repositioning again. Play Bc2.",
    9: "One more step for the king. Play Kb5.",
    11: "Repositioning the bishop. Play Bb1.",
    13: "One more shift. Play Bf5.",
    15: "Continuing. Play Bd3.",
    17: "One more step. Play Ka5.",
    19: "Continuing to shuffle — nothing changes. Play Kb5.",
  },
  'draw-c4-pawn-bishops-b1-a1-kings-a4-c7-draw-7': {
    1: "Bringing the king across. Play Kb4.",
    3: "One more step. Play Kb5.",
    5: "Repositioning the bishop. Play Bc2.",
    7: "Pushing the pawn forward. Play c5.",
    9: "Continuing to march the king. Play Kc4.",
    11: "Repositioning again. Play Bb3.",
    13: "One more step. Play Kc3.",
    15: "Continuing. Play Kc4.",
    17: "One more step. Play Kd5.",
    19: "Repositioning once more — the blockade holds regardless. Play Ba4.",
  },
  'draw-c4-pawn-bishops-b1-a1-kings-a4-c8-draw-8': {
    1: "Repositioning the bishop. Play Bc2.",
    3: "Bringing the king across. Play Kb5.",
    5: "One more step. Play Kc6.",
    7: "Repositioning the bishop. Play Bb1.",
    9: "Check, still nothing breaks the fortress. Play Bf5+.",
    11: "Repositioning again. Play Bg4.",
    13: "One more step for the king. Play Kd7.",
    15: "Pushing the pawn forward. Play c5.",
    17: "Repositioning the bishop once more. Play Be6.",
    19: "One more shift. Play Bb3.",
  },
  'draw-c4-pawn-bishops-b1-a1-kings-a4-b7-draw-9': {
    1: "Bringing the king across. Play Kb5.",
    3: "Pushing the pawn forward. Play c5.",
    5: "Continuing to march the king. Play Kc4.",
    7: "Repositioning the bishop. Play Bc2.",
    9: "One more step. Play Kd5.",
    11: "Continuing. Play Kd6.",
    13: "One more step. Play Kc6.",
    15: "Repositioning the bishop. Play Bb3.",
    17: "One more shift. Play Bd1.",
    19: "Continuing to shuffle — the fortress holds. Play Ba4.",
  },
  'draw-c4-pawn-bishops-b1-a1-kings-a5-c6-draw-10': {
    1: "Check right away. Play Be4+.",
    3: "Bringing the king across. Play Kb6.",
    5: "Pushing the pawn forward. Play c5.",
    7: "Check again, still nothing breaks through. Play Bf5+.",
    9: "The pawn advances once more. Play c6.",
    11: "Continuing to march the king. Play Kb5.",
    13: "Repositioning the bishop. Play Be4.",
    15: "One more shift. Play Bb1.",
    17: "Repositioning again. Play Bg6.",
    19: "Continuing to shuffle. Play Kc4.",
  },
  'draw-c4-pawn-bishops-b1-a1-kings-a5-c7-draw-11': {
    1: "Repositioning the bishop. Play Bd3.",
    3: "Pushing the pawn forward. Play c5.",
    5: "Bringing the king across. Play Kb5.",
    7: "Repositioning again. Play Bg6.",
    9: "One more step for the king. Play Kc4.",
    11: "Repositioning the bishop. Play Bh7.",
    13: "One more shift. Play Bc2.",
    15: "Continuing. Play Bf5.",
    17: "Repositioning once more. Play Bc2.",
    19: "One more shift — the fortress holds throughout. Play Bb3.",
  },
  'draw-c4-pawn-bishops-b1-a1-kings-a5-c8-draw-12': {
    1: "Bringing the king across. Play Kb6.",
    3: "One more step. Play Kc6.",
    5: "Repositioning the bishop. Play Bh7.",
    7: "One more shift. Play Bg6.",
    9: "Repositioning again. Play Be4.",
    11: "One more shift. Play Bg2.",
    13: "Continuing. Play Bd5.",
    15: "Repositioning once more. Play Be4.",
    17: "One more shift. Play Bh1.",
    19: "With everything in place, the pawn can finally push — though it changes nothing, since the blockade square is still just as reachable. Play c5.",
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
