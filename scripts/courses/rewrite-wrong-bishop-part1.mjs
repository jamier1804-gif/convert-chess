#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/wrong-bishop.json,
 * PART 1: Levels 1-8 — the fortress draw. White has an extra bishop and
 * rook pawn, but the bishop is dark-squared while the pawn queens on the
 * light square a8, so it can never actually help. Verified each level's
 * bishop colour against a8 (light, since file a=1 + rank 8 = 9, odd)
 * programmatically — all eight are dark-squared, matching the course's
 * "wrong-coloured bishop" premise exactly. No matter how the extra piece
 * manoeuvres or the king marches around, the black king can simply shuffle
 * between the corner squares forever; the material is real, but useless.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/wrong-bishop.json';

const REWRITES = {
  'draw-a3-pawn-king-a1-vs-king-a8-dark-squared--1': {
    1: "Welcome to The Wrong-Coloured Bishop. White is up a bishop and a rook pawn, but if the bishop can never control the pawn's queening square, none of that matters — a8 is light, and this bishop is dark-squared, so it can never help there. Play Bg5.",
    3: "Repositioning, but nothing changes the fundamental problem — the bishop simply can't ever guard a8. Play Be7.",
    5: "Bringing the king across, though the corner itself stays out of reach either way. Play Kb1.",
    7: "One more step. Play Ka2.",
    9: "Repositioning the bishop again — it's just marking time now. Play Bd8.",
    11: "Continuing to shuffle the king. Play Kb2.",
    13: "One more step. Play Kc2.",
    15: "Continuing. Play Kb2.",
    17: "One more shuffle. Play Kc1.",
    19: "Continuing — however White plays, the black king simply sits in the corner and can never be dislodged. Play Kd2.",
  },
  'draw-a3-pawn-king-a1-vs-king-a7-dark-squared--2': {
    1: "Same wrong-coloured bishop, different corner square for Black's king to sit in — the fortress works the same way regardless. Play Bg5.",
    3: "Repositioning. Play Be3.",
    5: "Bringing the king across. Play Kb2.",
    7: "One more step. Play Kc3.",
    9: "Repositioning the bishop again. Play Bc1.",
    11: "One more shift. Play Bh6.",
    13: "Continuing to shuffle the king. Play Kc2.",
    15: "One more step. Play Kb3.",
    17: "Continuing. Play Kb2.",
    19: "One more shuffle — nothing breaks the fortress. Play Kc3.",
  },
  'draw-a3-pawn-king-a1-vs-king-b8-dark-squared--3': {
    1: "Bringing the king in first this time. Play Kb2.",
    3: "One more step. Play Ka2.",
    5: "Repositioning the bishop, though it can't actually help reach the corner. Play Bb2.",
    7: "Continuing to march the king. Play Kb3.",
    9: "One more step. Play Ka4.",
    11: "Continuing. Play Kb5.",
    13: "One more step, right up against the corner. Play Ka6.",
    15: "Repositioning the bishop — still just marking time regardless of where White's pieces stand. Play Bg7.",
    17: "One more shift. Play Bh6.",
    19: "Continuing — the black king can simply shuffle between the corner squares forever. Play Bf8.",
  },
  'draw-a3-pawn-king-a1-vs-king-b7-dark-squared--4': {
    1: "Bringing the king across first. Play Kb1.",
    3: "One more step. Play Kb2.",
    5: "Repositioning the bishop, though the fundamental problem never changes. Play Bg5.",
    7: "Continuing to march the king. Play Kc3.",
    9: "One more step. Play Kd3.",
    11: "Repositioning the bishop again. Play Be7.",
    13: "Check, just to see if anything's changed — it hasn't. Play Bd8+.",
    15: "Continuing to shuffle the king. Play Kc2.",
    17: "One more step. Play Kb2.",
    19: "Continuing. Play Kb3.",
  },
  'draw-a3-pawn-king-a1-vs-king-a6-dark-squared--5': {
    1: "Marching the king in. Play Ka2.",
    3: "One more step. Play Kb2.",
    5: "Repositioning the bishop, still unable to help with the actual corner. Play Bf4.",
    7: "One more shift. Play Bd2.",
    9: "Continuing to bring the king across. Play Kb3.",
    11: "Repositioning again. Play Bg5.",
    13: "One more step for the king. Play Ka4.",
    15: "Repositioning the bishop. Play Bh4.",
    17: "One more step. Play Ka5.",
    19: "Continuing to shuffle — the fortress holds regardless. Play Bg3.",
  },
  'draw-a3-pawn-king-a1-vs-king-b6-dark-squared--6': {
    1: "Bringing the king in. Play Kb1.",
    3: "One more step. Play Ka1.",
    5: "Continuing. Play Ka2.",
    7: "Repositioning the bishop, still the wrong colour for the job. Play Bf4.",
    9: "One more shift. Play Bd2.",
    11: "Continuing to march the king. Play Kb3.",
    13: "Repositioning again. Play Bc3.",
    15: "One more shift. Play Bb2.",
    17: "Continuing to shuffle. Play Bd4.",
    19: "One more step for the king. Play Kc4.",
  },
  'draw-a3-pawn-king-a2-vs-king-a8-dark-squared--7': {
    1: "Same fortress idea, but this time the pawn itself gets to advance too — it doesn't matter, since the bishop still can never help it queen. Play Bg5.",
    3: "Pushing the pawn forward. Play a4.",
    5: "One more step. Play a5.",
    7: "Bringing the king across. Play Ka3.",
    9: "Repositioning the bishop. Play Bh4.",
    11: "One more step for the king. Play Kb4.",
    13: "Repositioning again. Play Be7.",
    15: "One more shift. Play Bc5.",
    17: "The pawn advances further still, right up to the 6th rank — and it still doesn't matter. Play a6.",
    19: "Continuing to march the king. Play Kc4.",
  },
  'draw-a3-pawn-king-a2-vs-king-a7-dark-squared--8': {
    1: "Bringing the king in first. Play Ka1.",
    3: "Repositioning the bishop. Play Be3.",
    5: "One more shift. Play Bc5.",
    7: "Repositioning again. Play Be3.",
    9: "Continuing to march the king. Play Kb2.",
    11: "One more step. Play Kc3.",
    13: "Repositioning the bishop. Play Bg5.",
    15: "One more shift. Play Bd8.",
    17: "Pushing the pawn forward — it still can never actually queen safely. Play a4.",
    19: "Continuing to march the king. Play Kc4.",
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
