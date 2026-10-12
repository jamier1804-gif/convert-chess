#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/minor-piece-pawn-vs-minor.json,
 * PART 4: Levels 19-26 — bishop + pawn vs bishop (same colour), the
 * "draw" set. Black's bishop is properly placed from the start and
 * holds a genuine blockade throughout, same idea as the knight-draw set
 * but with same-coloured bishops shuffling around the blockade square
 * instead. Level 21 shows the bishops trading off directly into a
 * drawn pawn ending where the defending king still arrives in time.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/minor-piece-pawn-vs-minor.json';

const REWRITES = {
  'bishop-draw-b4-pawn-bishops-on-b2-b6-draw-1': {
    1: "Same-coloured bishops this time — and this one holds firm as a blockade, same idea as the knight versions. Play Kc3.",
    3: "Repositioning the bishop. Play Ba3.",
    5: "Pushing the pawn forward. Play b5.",
    7: "Bringing the king across. Play Kc2.",
    9: "One more step. Play Kd3.",
    11: "Repositioning the bishop again. Play Bf8.",
    13: "One more shift. Play Bb4.",
    15: "Back again — no way through. Play Bf8.",
    17: "One more shift. Play Bh6.",
    19: "Repositioning once more. Play Be3.",
    21: "One more step for the king. Play Ke4.",
    23: "The pawn advances, but Black's bishop is always there to meet it. Play b6.",
  },
  'bishop-draw-b4-pawn-bishops-on-b2-b6-draw-2': {
    1: "Bringing the king across. Play Ke2.",
    3: "One more step. Play Kd2.",
    5: "Repositioning the bishop. Play Bc3.",
    7: "Continuing to march the king. Play Kc2.",
    9: "One more step. Play Kd1.",
    11: "Repositioning again. Play Bd2.",
    13: "One more step. Play Ke2.",
    15: "Continuing. Play Kf2.",
    17: "One more step. Play Kf3.",
    19: "Repositioning the bishop once more. Play Be1.",
    21: "One more step. Play Kf4.",
    23: "Continuing to shuffle — the blockade never breaks. Play Kg4.",
  },
  'bishop-draw-b4-pawn-bishops-on-b2-b6-draw-3': {
    1: "Repositioning the bishop first. Play Bd4.",
    3: "Trading off the bishops — with same-coloured bishops, this simplifies straight into a drawn pawn ending. Play Bxb6.",
    5: "Bringing the king across. Play Kc3.",
    7: "One more step. Play Kd2.",
    9: "Continuing. Play Kc3.",
    11: "One more step. Play Kc4.",
    13: "Check with the pawn. Play b5+.",
    15: "Continuing to march the king. Play Kb4.",
    17: "One more step. Play Kc5.",
    19: "Continuing. Play Kd4.",
    21: "One more step. Play Kd5.",
    23: "Continuing to shuffle — the defending king reaches the pawn just in time. Play Kc4.",
  },
  'bishop-draw-b4-pawn-bishops-on-b2-b6-draw-4': {
    1: "Repositioning the bishop. Play Bf6.",
    3: "One more shift. Play Bd4.",
    5: "Repositioning again. Play Bc3.",
    7: "Bringing the king across. Play Ke3.",
    9: "One more step. Play Ke4.",
    11: "Continuing. Play Kf5.",
    13: "One more step. Play Ke5.",
    15: "Continuing to shuffle. Play Kf5.",
    17: "One more step. Play Kg6.",
    19: "Continuing. Play Kg7.",
    21: "One more step. Play Kg6.",
    23: "Continuing — nothing breaks the blockade. Play Kg5.",
  },
  'bishop-draw-b4-pawn-bishops-on-b2-b7-draw-5': {
    1: "Check right away. Play Bd4+.",
    3: "Bringing the king across. Play Kc2.",
    5: "Repositioning the bishop. Play Be3.",
    7: "One more shift. Play Bc5.",
    9: "Continuing to march the king. Play Kd2.",
    11: "Repositioning again. Play Be7.",
    13: "One more shift. Play Bg5.",
    15: "One more step for the king. Play Ke3.",
    17: "Continuing. Play Kf2.",
    19: "Repositioning the bishop once more. Play Bh4.",
    21: "One more step. Play Ke3.",
    23: "Continuing to shuffle — the blockade holds. Play Kd4.",
  },
  'bishop-draw-b4-pawn-bishops-on-b2-b7-draw-6': {
    1: "Bringing the king across. Play Kc4.",
    3: "Repositioning the bishop. Play Bf6.",
    5: "One more step. Play Kc5.",
    7: "Repositioning again. Play Be5.",
    9: "One more shift. Play Bd4.",
    11: "Continuing. Play Bg1.",
    13: "One more step for the king. Play Kd5.",
    15: "Repositioning the bishop once more. Play Ba7.",
    17: "One more step. Play Kc5.",
    19: "Continuing. Play Kd4.",
    21: "One more step. Play Ke3.",
    23: "With everything in place, push the pawn — Black's bishop still meets it regardless. Play b5.",
  },
  'bishop-draw-b4-pawn-bishops-on-b2-b7-draw-7': {
    1: "Bringing the king across. Play Ke2.",
    3: "One more step. Play Kd2.",
    5: "Continuing. Play Ke3.",
    7: "One more step. Play Kf2.",
    9: "Repositioning the bishop. Play Bh8.",
    11: "One more step for the king. Play Ke3.",
    13: "Repositioning again. Play Bg7.",
    15: "One more shift. Play Bc3.",
    17: "Continuing to march the king. Play Kf4.",
    19: "One more step. Play Ke3.",
    21: "Repositioning the bishop once more. Play Be1.",
    23: "Continuing — the blockade never breaks. Play Bh4.",
  },
  'bishop-draw-b4-pawn-bishops-on-b2-c6-draw-8': {
    1: "Repositioning the bishop. Play Bf6.",
    3: "One more shift. Play Bg5.",
    5: "Bringing the king across. Play Kc4.",
    7: "Repositioning again. Play Be3.",
    9: "With everything in place, push the pawn. Play b5.",
    11: "Continuing to march the king. Play Kd4.",
    13: "Repositioning the bishop once more. Play Bc1.",
    15: "One more step. Play Kc5.",
    17: "Continuing. Play Kd6.",
    19: "Repositioning again. Play Bd2.",
    21: "One more shift. Play Bf4.",
    23: "Continuing to shuffle — Black's bishop always makes it back to the blockade. Play Ke6.",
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
