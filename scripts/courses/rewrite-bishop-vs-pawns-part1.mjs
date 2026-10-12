#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/bishop-vs-pawns.json,
 * PART 1: Levels 1-12 — a lone bishop holding a draw against Black's
 * advanced a-pawn (a rook pawn, queening on the dark square a1).
 *
 * Verified every level's bishop colour against the queening square (a1,
 * dark) with a small script computing (file+rank) parity. Two distinct,
 * both-verified mechanisms:
 *  - Levels 1, 2, 3, 4, 5, 7: the bishop is DARK-squared, matching a1.
 *    It can sit anywhere on a diagonal crossing a1 and simply capture
 *    whatever promotes there — Level 1 confirmed with Stockfish: after
 *    1.Bd4, if Black promotes to a queen on a1 instead of the bishop
 *    shown in the line, White's best reply is literally Bxa1, since d4
 *    and a1 share the same diagonal.
 *  - Levels 6, 8, 9, 10, 11, 12: the bishop is LIGHT-squared — the WRONG
 *    colour for a1 — so it could never capture anything that reaches the
 *    corner. Stockfish confirms this really does flip the result (a
 *    light-squared bishop in Level 13's structure turns a win back to a
 *    dead draw): these levels instead show the bishop (or the king)
 *    grabbing the pawn directly while it's still on a reachable square,
 *    before it gets out of reach for good.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/bishop-vs-pawns.json';

const REWRITES = {
  'holds-black-a2-pawn-white-bishop-on-b6-draw-fo-10': {
    1: "Welcome to Bishop vs Pawns. The key question for a lone bishop facing a passed pawn: does it control the same colour square as the pawn's queening corner? Here it does — a1 is dark, and this bishop is dark-squared, so it can sit anywhere on that diagonal and simply capture whatever appears there. Play Bd4.",
  },
  'holds-black-a2-pawn-white-bishop-on-c3-draw-fo-11': {
    1: "Same idea, from a different square on the same diagonal — as long as the bishop stays somewhere on the long dark diagonal running through a1, the exact square barely matters. Play Bh8.",
  },
  'holds-black-a2-pawn-white-bishop-on-b4-draw-fo-8': {
    1: "Check, still keeping the bishop on the dark diagonal that covers the queening square. Play Bc5+.",
    3: "Bringing the king in too, in case the newly promoted piece needs mopping up. Play Kb2.",
  },
  'holds-black-a2-pawn-white-bishop-on-c5-draw-fo-12': {
    1: "Check, same idea — staying on the diagonal that covers a1 no matter which exact square along it. Play Bd6+.",
    3: "Bringing the king in to help finish things off. Play Kb2.",
  },
  'holds-black-a2-pawn-white-bishop-on-a5-draw-fo-3': {
    1: "Check, keeping the bishop on the long dark diagonal that covers the corner. Play Bb4+.",
    3: "Repositioning along the same diagonal. Play Bc3.",
    5: "Bringing the king in to help. Play Kb2.",
  },
  'holds-black-a2-pawn-white-bishop-on-b1-draw-fo-6': {
    1: "Different situation here: this bishop is light-squared, and a1 is dark, so it could never capture anything that actually reaches the corner. Instead, it simply grabs the pawn right now, while it's still on a reachable light square. Play Bxa2.",
    3: "With the pawn gone, there's nothing left to defend — just reposition and mark time. Play Bf7.",
    5: "Bringing the king across too. Play Kc3.",
    7: "One more step. Play Kd4.",
    9: "Repositioning the bishop. Play Bh5.",
    11: "Check, still just marking time. Play Bg4+.",
    13: "Repositioning again. Play Bd7.",
    15: "Continuing to march the king across. Play Kc5.",
    17: "One more step. Play Kd6.",
  },
  'holds-black-a2-pawn-white-bishop-on-a1-draw-fo-1': {
    1: "The bishop's already sitting right on the queening square itself, so there's no rush — bring the king across first. Play Kc3.",
    3: "One more step. Play Kc2.",
    5: "Continuing to march the king in. Play Kd3.",
    7: "One more step. Play Kc3.",
    9: "Repositioning. Play Kb3.",
    11: "With the black king pushed back, simply take the pawn. Play Kxa2.",
    13: "Repositioning the king. Play Kb3.",
    15: "Stepping the bishop off a1 now that the pawn's gone and there's nothing left it needs to guard. Play Bb2.",
    17: "Continuing to march the king across. Play Kc4.",
    19: "One more step. Play Kd5.",
  },
  'holds-black-a2-pawn-white-bishop-on-a4-draw-fo-2': {
    1: "This bishop's also light-squared — wrong colour for the dark a1 corner — so it can't help stop the pawn from a distance. It just marks time while the king does the real work. Play Bc2.",
    3: "Repositioning again. Play Bd3.",
    5: "One more shift. Play Be2.",
    7: "Continuing to shuffle. Play Ba6.",
    9: "One more repositioning. Play Bb7.",
    11: "Shifting again. Play Be4.",
    13: "One more. Play Ba8.",
    15: "Repositioning again. Play Bf3.",
    17: "Now the king finally arrives to do the job the bishop couldn't. Play Kb2.",
    19: "Repositioning the bishop once more. Play Be4.",
  },
  'holds-black-a2-pawn-white-bishop-on-b1-draw-fo-4': {
    1: "Wrong-coloured bishop again, so it grabs the pawn immediately, while it's still reachable, rather than trying to control a1 itself. Play Bxa2.",
    3: "With the pawn gone, reposition and mark time. Play Bf7.",
    5: "Bringing the king in too. Play Kb1.",
    7: "One more step. Play Ka2.",
    9: "Continuing to march the king across. Play Kb3.",
    11: "One more step. Play Kc3.",
    13: "Continuing. Play Kd4.",
    15: "One more step. Play Kc5.",
    17: "Repositioning the bishop. Play Bb3.",
    19: "One more shift. Play Bd5.",
  },
  'holds-black-a2-pawn-white-bishop-on-b1-draw-fo-5': {
    1: "Same idea — the bishop's the wrong colour for a1, so it simply takes the pawn right away. Play Bxa2.",
    3: "With nothing left to defend, march the king in to mark time. Play Kd1.",
    5: "One more step. Play Kc2.",
    7: "Continuing. Play Kd2.",
    9: "One more step. Play Ke3.",
    11: "Continuing to march across. Play Kf4.",
    13: "One more step. Play Kg4.",
    15: "Continuing. Play Kf5.",
    17: "One more step. Play Kf4.",
    19: "Continuing to shuffle. Play Kf5.",
  },
  'holds-black-a2-pawn-white-bishop-on-b3-draw-fo-7': {
    1: "Wrong colour for a1 again, so grab the pawn directly while it's still reachable. Play Bxa2.",
    3: "Repositioning now that there's nothing left to defend. Play Bc4.",
    5: "One more shift. Play Bb5.",
    7: "Bringing the king in too. Play Kd3.",
    9: "Check, just marking time. Play Bc6+.",
    11: "Repositioning again. Play Bf3.",
    13: "One more step for the king. Play Kd4.",
    15: "Repositioning the bishop. Play Bg4.",
    17: "One more shift. Play Bd7.",
    19: "Continuing to march the king. Play Kd5.",
  },
  'holds-black-a2-pawn-white-bishop-on-b5-draw-fo-9': {
    1: "This bishop's also the wrong colour for a1, so it won't be the one grabbing the pawn — that job goes to the king instead. Play Bf1.",
    3: "Repositioning again. Play Bb5.",
    5: "The king simply takes the pawn directly. Play Kxa2.",
    7: "With nothing left to defend, the bishop just marks time. Play Bd7.",
    9: "Repositioning again. Play Bh3.",
    11: "One more shift. Play Bf5.",
    13: "Continuing. Play Bb1.",
    15: "One more repositioning. Play Bh7.",
    17: "Bringing the king across too. Play Kb3.",
    19: "One more step. Play Kc4.",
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
