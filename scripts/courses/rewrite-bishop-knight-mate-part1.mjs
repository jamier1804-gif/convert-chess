#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/bishop-knight-mate.json,
 * PART 1: Levels 1-6, the light-squared bishop (mates on h1 every time).
 *
 * Core theory (verified against every line's actual final combination,
 * which is always Nf1+ Kh1 Bf3# for this bishop): a bishop only ever
 * touches squares of its own colour, so it can only force the lone king
 * into the corner matching that colour — a light-squared bishop can only
 * ever mate in a light corner (h1 or a8; these lines all drive to h1).
 * The recurring technique across every level: shift the bishop along its
 * diagonal to keep squares near the target corner covered, walk the king
 * in to help box the enemy king in, use the knight to guard the escape
 * squares the bishop can't reach, and finish with a knight check that
 * forces the king onto the exact square the bishop's diagonal covers.
 * Level 6 shows the one real complication: the king tries to flee toward
 * the wrong side of the board, so the knight shuffles back (Ne3-Nd1-Ne3)
 * to hold the barrier until the king's fully corralled toward h1.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/bishop-knight-mate.json';

const REWRITES = {
  'light-squared-bishop-king-h1': {
    1: "Welcome to Bishop and Knight Mate — the hardest of the basic checkmates, because a bishop only ever controls squares of one colour. This is a light-squared bishop, so the king can only ever be mated in a light corner: here, that's h1. Everything from now on works toward driving it there. Play Nc2.",
    3: "Repositioning the bishop onto a diagonal that helps box the king toward the corner. Play Be2.",
    5: "Shifting it again to keep the escape squares near h1 covered. Play Bg4.",
    7: "Bringing your own king in — bishop and knight can't finish this alone; the king has to help herd the enemy king the rest of the way. Play Kf5.",
    9: "Repositioning the bishop onto a fresh diagonal. Play Bf3.",
    11: "Continuing to walk the king closer. Play Ke4.",
    13: "One more step. Play Kf4.",
    15: "Repositioning the knight — its job is to guard the key squares near the corner that the bishop's diagonal can't reach. Play Ne3.",
    17: "Shifting the bishop once more to keep the net tight. Play Bd1.",
    19: "Check, pushing the king back toward the corner it can't escape. Play Bg4+.",
    21: "Bringing the king in for the final approach. Play Kf3.",
    23: "One more step. Play Kg3.",
    25: "Repositioning the king to seal off the last escape squares. Play Kf2.",
    27: "The winning idea: a knight check that forces the king onto the exact square the bishop already covers. Play Nf1+.",
    29: "Checkmate — the bishop delivers along the diagonal it's been controlling the whole game. Play Bf3#.",
  },
  'light-squared-bishop-king-g3': {
    1: "This time the enemy king's already fairly central, so bring your own king in first before worrying about the bishop's diagonal. Play Kf5.",
    3: "Repositioning the knight toward the squares near the target corner. Play Nc2.",
    5: "Now get the bishop onto a diagonal that actually restricts the king's escape routes. Play Bd3.",
    7: "Shifting it again. Play Be2.",
    9: "Repositioning to a fresh diagonal covering more of the corner's approach. Play Bh5.",
    11: "Continuing to close in with the king. Play Kg5.",
    13: "One more step. Play Kh4.",
    15: "Shifting the bishop to keep the escape squares sealed. Play Bd1.",
    17: "Bringing the king in for the final phase. Play Kh3.",
    19: "One more step, tightening the box. Play Kg3.",
    21: "Repositioning the bishop for the finishing combination. Play Bf3.",
    23: "One more shift. Play Bg4.",
    25: "Repositioning the knight to guard the last escape square before the corner. Play Ne3.",
    27: "Bringing the king to seal it. Play Kf2.",
    29: "The winning idea: a knight check that forces the king onto the exact square the bishop already covers. Play Nf1+.",
    31: "Checkmate — the bishop finishes it along the diagonal it's owned throughout. Play Bf3#.",
  },
  'light-squared-bishop-king-h2': {
    1: "Bring the king in early here, since the enemy king's already fairly close to the target corner. Play Kf5.",
    3: "Repositioning the knight toward the corner. Play Nc2.",
    5: "Now start restricting the king's escape routes with the bishop. Play Bb5.",
    7: "Shifting the bishop to a fresh diagonal. Play Be2.",
    9: "One more shift, covering more of the approach to the corner. Play Bh5.",
    11: "Repositioning again to seal the escape squares. Play Bd1.",
    13: "Bringing the king closer for the final phase. Play Kf4.",
    15: "One more step. Play Kg4.",
    17: "Continuing to close in on the corner. Play Kh3.",
    19: "One more step, tightening the box. Play Kg3.",
    21: "Shifting the bishop back to keep the net tight. Play Be2.",
    23: "Repositioning the king to seal the last escape squares. Play Kf2.",
    25: "Shifting the bishop onto the finishing diagonal. Play Bg4.",
    27: "Repositioning the knight to guard the corner square directly. Play Ne3.",
    29: "The winning idea: a knight check that forces the king onto the exact square the bishop already covers. Play Nf1+.",
    31: "Checkmate — the bishop finishes it along the diagonal it's owned throughout. Play Bf3#.",
  },
  'light-squared-bishop-king-g1': {
    1: "Same idea as before, from a slightly different starting picture. Play Nc2.",
    3: "Bringing the king in to help do the herding. Play Kf5.",
    5: "Now start restricting the king's escape squares with the bishop. Play Bb5.",
    7: "Shifting to a fresh diagonal. Play Be2.",
    9: "One more shift, covering the approach to the corner. Play Bh5.",
    11: "Continuing to close in with the king. Play Kg5.",
    13: "One more step. Play Kf4.",
    15: "Repositioning the king toward the corner. Play Kg4.",
    17: "One more step, tightening the box. Play Kh3.",
    19: "Continuing to close in. Play Kg3.",
    21: "Shifting the bishop back to keep the net tight. Play Be2.",
    23: "Repositioning the king to seal off the last escape squares. Play Kf2.",
    25: "Shifting the bishop onto the finishing diagonal. Play Bg4.",
    27: "Repositioning the knight to guard the corner square directly. Play Ne3.",
    29: "The winning idea: a knight check that forces the king onto the exact square the bishop already covers. Play Nf1+.",
    31: "Checkmate. Play Bf3#.",
  },
  'light-squared-bishop-king-f4': {
    1: "Repositioning the knight toward the squares near the corner, same idea as always. Play Nc2.",
    3: "Getting the bishop onto a useful diagonal. Play Bd3.",
    5: "Bringing the king in to help. Play Kf6.",
    7: "One more step. Play Ke5.",
    9: "Repositioning the knight to guard a key square. Play Ne3.",
    11: "Continuing to close in with the king. Play Kf6.",
    13: "Shifting the bishop to a fresh diagonal. Play Bc2.",
    15: "One more shift. Play Bf5.",
    17: "Repositioning again, still tightening the net. Play Be4.",
    19: "Bringing the king closer. Play Kf5.",
    21: "Repositioning the knight to a fresh square. Play Ng4.",
    23: "One more step for the king. Play Kf4.",
    25: "Shifting the bishop back. Play Bc2.",
    27: "One more shift, still covering the escape routes. Play Bg6.",
    29: "Repositioning the knight once more. Play Ne3.",
    31: "Shifting the bishop again. Play Bf7.",
    33: "One more shift. Play Bh5.",
    35: "Repositioning onto the finishing diagonal. Play Bf3.",
    37: "Check, pushing the king back toward the corner. Play Bg4+.",
    39: "Bringing the king in for the final approach. Play Kf3.",
    41: "One more step. Play Kg3.",
    43: "Repositioning the king to seal the last escape squares. Play Kf2.",
    45: "The winning idea: a knight check forcing the king onto the square the bishop covers. Play Nf1+.",
    47: "Checkmate. Play Bf3#.",
  },
  'light-squared-bishop-king-e4': {
    1: "Repositioning the knight toward the corner. Play Nc2.",
    3: "Getting the bishop onto a useful diagonal. Play Bd3.",
    5: "Repositioning the knight to guard a key square as the king tries to run. Play Ne3.",
    7: "The king's heading for the wrong side of the board, so the knight steps back to hold the barrier rather than chase it. Play Nd1.",
    9: "Back to the guarding square once the king shifts again. Play Ne3.",
    11: "Shuffling the knight back once more — this back-and-forth is normal here, it just holds the line until the king commits to a direction. Play Nd1.",
    13: "With the king finally boxed toward the right side, bring the king in. Play Ke5.",
    15: "One more step. Play Kf6.",
    17: "Repositioning the knight again to guard the approach. Play Ne3.",
    19: "Continuing to close in with the king. Play Kg6.",
    21: "One more step. Play Kg5.",
    23: "Shifting the knight back toward the corner. Play Nc2.",
    25: "Continuing to march the king across. Play Kf5.",
    27: "Now the bishop starts restricting the escape squares. Play Be2.",
    29: "Shifting to a fresh diagonal. Play Bg4.",
    31: "One more shift. Play Bd1.",
    33: "Bringing the king closer still. Play Kg4.",
    35: "Repositioning the bishop again. Play Be2.",
    37: "Shifting onto the finishing diagonal. Play Bf3.",
    39: "One more step for the king. Play Kg3.",
    41: "Repositioning the bishop. Play Bh5.",
    43: "One more shift. Play Bg4.",
    45: "Repositioning the knight to guard the corner square directly. Play Ne3.",
    47: "Bringing the king to seal it. Play Kf2.",
    49: "The winning idea: a knight check forcing the king onto the square the bishop covers. Play Nf1+.",
    51: "Checkmate — the bishop finishes it along the diagonal it's owned throughout. Play Bf3#.",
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
