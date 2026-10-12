#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/rook-vs-bishop.json,
 * PART 1: Levels 1-9 — the fortress draw. When the defending king is
 * stuck in a corner the wrong colour for its own bishop, the bishop can
 * always find a shelter square right next to the king along its
 * diagonal — verified programmatically for all nine (bishop colour vs
 * a8, a light square, mismatches every time) and the rook can never
 * dislodge it.
 *
 * Level 10 is deliberately handled separately in a follow-up script:
 * Stockfish confirms it's actually mate in 3 for White (1.Kf7! traps the
 * bishop and king), despite the bishop matching the h8 corner's colour
 * and the course labelling this line "draw" — a real data bug, not a
 * fortress. Its coachText is written neutrally (no "this draws" claim)
 * rather than teaching the wrong theory.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/rook-vs-bishop.json';

const REWRITES = {
  'draw-defending-king-in-the-a8-corner-bishop-a-1': {
    1: "Welcome to Rook vs Bishop. When the defending king is stuck in a corner the wrong colour for its own bishop, the bishop can always find a shelter square right next to the king along its diagonal — a real fortress. That's exactly the case here, so this position genuinely draws. Play Ra6.",
    3: "Repositioning, probing for any crack in the fortress. Play Ra2.",
    5: "Shifting to a different file. Play Ra3.",
    7: "Check, still testing the defence. Play Rb3+.",
    9: "Another check. Play Ra3+.",
    11: "Repositioning again. Play Ra1.",
    13: "Bringing the king in, though the fortress holds regardless of how close it gets. Play Kd7.",
    15: "Repositioning the rook once more. Play Re1.",
    17: "One more shift. Play Re2.",
    19: "Continuing to probe from a different angle. Play Rg2.",
    21: "One more shift. Play Rg3.",
    23: "Continuing to march the king. Play Kc6.",
  },
  'draw-defending-king-in-the-a8-corner-bishop-a-2': {
    1: "Check, probing the same fortress from a different angle. Play Rh8+.",
    3: "Repositioning. Play Rd8.",
    5: "Check again. Play Rd7+.",
    7: "Bringing the king across. Play Kb6.",
    9: "Repositioning the rook. Play Rd2.",
    11: "One more shift. Play Re2.",
    13: "Continuing to march the king. Play Kc6.",
    15: "Check, still testing. Play Ra2+.",
    17: "Repositioning. Play Ra3.",
    19: "One more step for the king. Play Kb6.",
    21: "Repositioning once more. Play Rb3.",
    23: "One more shift — the fortress holds no matter the angle. Play Rh3.",
  },
  'draw-defending-king-in-the-a8-corner-bishop-a-3': {
    1: "Check, probing the fortress. Play Rd8+.",
    3: "Repositioning. Play Rc8.",
    5: "One more shift. Play Rg8.",
    7: "Repositioning again. Play Rg4.",
    9: "One more shift. Play Rg3.",
    11: "Bringing the king in. Play Kc7.",
    13: "One more step. Play Kc6.",
    15: "Continuing. Play Kd5.",
    17: "One more step. Play Kc5.",
    19: "Continuing. Play Kd4.",
    21: "Back again. Play Kd5.",
    23: "Still no crack in the fortress. Play Ke6.",
  },
  'draw-defending-king-in-the-a8-corner-bishop-a-4': {
    1: "Bringing the king in first. Play Kd5.",
    3: "Check, probing the defence. Play Ra4+.",
    5: "Repositioning. Play Ra3.",
    7: "One more shift. Play Rd3.",
    9: "Continuing to march the king. Play Ke6.",
    11: "One more step. Play Ke5.",
    13: "Continuing. Play Kd6.",
    15: "Back again. Play Ke5.",
    17: "Repositioning the rook. Play Rd2.",
    19: "One more step. Play Ke4.",
    21: "Repositioning once more. Play Rh2.",
    23: "Continuing — the fortress holds regardless. Play Kd3.",
  },
  'draw-defending-king-in-the-a8-corner-bishop-b-5': {
    1: "Check, bringing the king in. Play Kd7+.",
    3: "One more step. Play Ke8.",
    5: "Repositioning the rook, probing the fortress. Play Rd1.",
    7: "One more shift. Play Rh1.",
    9: "Repositioning again. Play Re1.",
    11: "One more shift. Play Rf1.",
    13: "Continuing to probe. Play Rf8.",
    15: "Bringing the king back. Play Kd8.",
    17: "One more step. Play Kc7.",
    19: "Repositioning once more. Play Rg8.",
    21: "One more shift. Play Rh8.",
    23: "Still no way through. Play Kd7.",
  },
  'draw-defending-king-in-the-a8-corner-bishop-b-6': {
    1: "Check, bringing the king in. Play Kc6+.",
    3: "One more step. Play Kd6.",
    5: "Check, probing the fortress. Play Rb1+.",
    7: "Repositioning. Play Rf1.",
    9: "One more shift. Play Rc1.",
    11: "Repositioning again. Play Rh1.",
    13: "One more shift. Play Ra1.",
    15: "Continuing to march the king. Play Kd5.",
    17: "One more step. Play Ke4.",
    19: "Continuing. Play Kd4.",
    21: "Check, still testing. Play Ra7+.",
    23: "One more shift — nothing breaks through. Play Ra8.",
  },
  'draw-defending-king-in-the-a8-corner-bishop-b-7': {
    1: "Repositioning, probing the defence. Play Rh4.",
    3: "Check. Play Ra4+.",
    5: "Repositioning again. Play Ra3.",
    7: "One more shift. Play Rh3.",
    9: "Repositioning once more. Play Rf3.",
    11: "Back again. Play Ra3.",
    13: "One more shift. Play Rh3.",
    15: "Continuing to probe. Play Rh5.",
    17: "Repositioning. Play Rd5.",
    19: "One more shift. Play Rf5.",
    21: "Check, still hunting for a crack. Play Rf8+.",
    23: "Repositioning once more — the fortress holds regardless. Play Rf4.",
  },
  'draw-defending-king-in-the-a8-corner-bishop-b-8': {
    1: "Repositioning. Play Rd8.",
    3: "One more shift. Play Rd3.",
    5: "Bringing the king in. Play Kb5.",
    7: "Repositioning again. Play Rd5.",
    9: "One more shift. Play Re5.",
    11: "Check, probing the defence. Play Re7+.",
    13: "Continuing to march the king. Play Kc5.",
    15: "Repositioning once more. Play Re4.",
    17: "One more step. Play Kd4.",
    19: "Continuing. Play Kd5.",
    21: "Back again. Play Kd4.",
    23: "One more shift — still no way through. Play Re2.",
  },
  'draw-defending-king-in-the-a8-corner-bishop-b-9': {
    1: "Repositioning, probing the fortress. Play Re3.",
    3: "One more shift. Play Re6.",
    5: "Bringing the king in. Play Kb5.",
    7: "Repositioning again. Play Re4.",
    9: "One more step. Play Kb6.",
    11: "Continuing. Play Kc7.",
    13: "One more step. Play Kc8.",
    15: "Continuing. Play Kd8.",
    17: "Repositioning once more. Play Rc4.",
    19: "One more shift. Play Rc1.",
    21: "Repositioning again. Play Ra1.",
    23: "Still no crack in the fortress. Play Ke8.",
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
