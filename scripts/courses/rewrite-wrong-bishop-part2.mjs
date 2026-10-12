#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/wrong-bishop.json,
 * PART 2: Levels 9-16 — the contrast set. Same a-pawn and king setups as
 * Part 1, but here the bishop is light-squared, matching a8 (light), so
 * the extra material is genuinely winning. Verified all eight levels'
 * bishop colour against a8 programmatically to confirm the flip.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/wrong-bishop.json';

const REWRITES = {
  'win-a3-pawn-king-a1-vs-king-a8-light-squared-1': {
    1: "Now the bishop is light-squared instead — the right colour for the light a8 corner, so this time the extra material is genuinely winning. Check first. Play Bf3+.",
    3: "Bringing the king across to help finish. Play Ka2.",
    5: "Repositioning the bishop to keep covering the approach to the corner. Play Bg4.",
    7: "One more shift. Play Bh5.",
    9: "Continuing to march the king. Play Ka1.",
    11: "Repositioning again. Play Bf3.",
    13: "One more shift. Play Be2.",
    15: "Continuing to bring the king in. Play Ka2.",
    17: "Repositioning the bishop toward the corner. Play Ba6.",
    19: "One more shift, closing in on the win. Play Be2.",
  },
  'win-a3-pawn-king-a1-vs-king-a7-light-squared-2': {
    1: "Right-coloured bishop again, so the pawn can start marching immediately. Play a4.",
    3: "Repositioning the bishop. Play Be2.",
    5: "One more shift. Play Bc4.",
    7: "Bringing the king across. Play Ka2.",
    9: "Repositioning again. Play Be6.",
    11: "One more shift. Play Bh3.",
    13: "Continuing to reposition. Play Bg4.",
    15: "One more shift. Play Bf5.",
    17: "Continuing to march the king. Play Ka3.",
    19: "Repositioning once more, closing in. Play Bb1.",
  },
  'win-a3-pawn-king-a1-vs-king-b8-light-squared-3': {
    1: "Pushing the pawn forward right away. Play a4.",
    3: "Repositioning the bishop toward the corner. Play Bf3.",
    5: "One more shift. Play Ba8.",
    7: "Bringing the king across. Play Ka2.",
    9: "One more step. Play Kb2.",
    11: "The pawn advances further. Play a5.",
    13: "Repositioning the bishop. Play Bb7.",
    15: "One more shift. Play Bg2.",
    17: "Continuing to march the king. Play Kc3.",
    19: "The pawn keeps rolling. Play a6.",
  },
  'win-a3-pawn-king-a1-vs-king-b7-light-squared-4': {
    1: "Repositioning the bishop first. Play Bb3.",
    3: "Bringing the king across. Play Kb1.",
    5: "Repositioning again. Play Ba4.",
    7: "One more shift. Play Bb5.",
    9: "Continuing to march the king. Play Kc2.",
    11: "Pushing the pawn forward. Play a4.",
    13: "Continuing. Play Kd3.",
    15: "Repositioning the bishop. Play Be8.",
    17: "Continuing to march the king. Play Ke3.",
    19: "One more step, closing in. Play Ke2.",
  },
  'win-a3-pawn-king-a1-vs-king-a6-light-squared-5': {
    1: "Check right away. Play Be2+.",
    3: "Pushing the pawn forward. Play a4.",
    5: "Bringing the king across. Play Kb2.",
    7: "The pawn advances further. Play a5.",
    9: "Continuing to march the king. Play Ka3.",
    11: "One more step. Play Ka4.",
    13: "The pawn keeps rolling, right up to the 6th. Play a6.",
    15: "And onward to the 7th — one step from queening. Play a7.",
    17: "Repositioning the bishop to help finish. Play Bc4.",
    19: "One more step for the king, closing in on the win. Play Kb3.",
  },
  'win-a3-pawn-king-a1-vs-king-b6-light-squared-6': {
    1: "Repositioning the bishop first. Play Bb3.",
    3: "Pushing the pawn forward. Play a4.",
    5: "Repositioning again. Play Bd1.",
    7: "Bringing the king across. Play Ka2.",
    9: "The pawn advances further. Play a5.",
    11: "Continuing to march the king. Play Ka3.",
    13: "Repositioning the bishop. Play Ba4.",
    15: "One more shift. Play Bd1.",
    17: "Continuing to march the king. Play Kb2.",
    19: "One more step, closing in. Play Ka2.",
  },
  'win-a3-pawn-king-a2-vs-king-a8-light-squared-7': {
    1: "Bringing the king in first. Play Kb2.",
    3: "One more step. Play Kc2.",
    5: "Continuing. Play Kb2.",
    7: "Pushing the pawn forward. Play a4.",
    9: "Continuing to march the king. Play Kc1.",
    11: "Repositioning the bishop to help. Play Bg4.",
    13: "The pawn advances further. Play a5.",
    15: "Continuing to march the king. Play Kd2.",
    17: "Repositioning the bishop again. Play Bf5.",
    19: "One more shift, closing in on the win. Play Be6.",
  },
  'win-a3-pawn-king-a2-vs-king-a7-light-squared-8': {
    1: "Repositioning the bishop first. Play Ba4.",
    3: "One more shift. Play Be8.",
    5: "Repositioning again. Play Ba4.",
    7: "Bringing the king across. Play Kb1.",
    9: "Repositioning the bishop once more. Play Bd7.",
    11: "One more shift. Play Be8.",
    13: "Continuing to march the king. Play Kc2.",
    15: "Repositioning again. Play Ba4.",
    17: "Continuing to march the king. Play Kb2.",
    19: "One more shift, closing in on the win. Play Bb5.",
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
