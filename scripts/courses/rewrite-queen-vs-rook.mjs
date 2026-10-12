#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/queen-vs-rook.json.
 *
 * The classic, famously long "Queen vs Rook" technique: the queen gives
 * repeated checks and restricting moves to gradually separate the rook
 * from its own king's protection, until it's finally exposed and falls
 * (often to a direct capture rather than a flashy tactic — the point is
 * the squeeze, not a single trick). Levels are ordered by how well
 * defended the rook starts: cut off entirely (trivial), then
 * progressively better-shielded setups up to the notoriously stubborn
 * corner defence in Level 5. Several of the longer lines genuinely do
 * repeat a check two or three times in a row before real progress shows
 * — that's a real feature of this technique, not an error.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { applyQueenRookPedagogy } from './lib/queenRookPedagogy.mjs';

const PATH = 'content/courses/queen-vs-rook.json';

const REWRITES = {
  'rook-cut-off-from-its-king': {
    1: "Welcome to Queen vs Rook — one of the longest, trickiest basic techniques in chess: winning a lone rook with just a lone queen by using checks to separate the rook from its own king until it can no longer be defended. Here the rook's already stranded, so it's simple. Play Qe8+.",
    3: "With the king pushed away, the undefended rook is just there for the taking. Play Qxa4.",
  },
  'rook-shielding-on-a-central-file': {
    1: "Bringing the king in to help restrict the rook's options. Play Kd4.",
    3: "Check, forcing the king to move and probing for a way to attack the rook next. Play Qh6+.",
    5: "Another check, still hunting for the moment the rook loses its shield. Play Qf8+.",
    7: "Continuing to march the king closer. Play Ke4.",
    9: "One more step. Play Kf4.",
    11: "Check, restricting the king's escape squares further. Play Qf7+.",
    13: "Another check. Play Qh5+.",
    15: "Continuing to close in with the king. Play Kg5.",
    17: "Check, tightening the net around the rook's protector. Play Qg6+.",
    19: "One more check. Play Qf6+.",
    21: "Check, and now the rook's finally exposed. Play Qc6+.",
    23: "With the king forced away, the rook simply falls. Play Qxa8+.",
  },
  'rook-far-from-both-kings': {
    1: "Check, starting the long process of separating the rook from its king. Play Qg7+.",
    3: "Another check, probing the king's position. Play Qd4+.",
    5: "One more check. Play Qd2+.",
    7: "Continuing to check, gradually restricting the king's safe squares. Play Qd6+.",
    9: "Repositioning without a check this time, cutting off a key escape square. Play Qc7.",
    11: "Bringing the king in to help. Play Kg3.",
    13: "Repositioning the queen again. Play Qd8.",
    15: "One more step for the king. Play Kg4.",
    17: "Continuing to march the king closer. Play Kf4.",
    19: "Check, tightening the net further. Play Qd7+.",
    21: "Repositioning, restricting the rook's safe squares. Play Qd4.",
    23: "One more step for the king. Play Kg5.",
    25: "Check, continuing the long process. Play Qe3+.",
    27: "Repositioning again. Play Qd4.",
    29: "Check. Play Qe4+.",
    31: "Another check. Play Qb4+.",
    33: "One more check, still closing in. Play Qd4+.",
    35: "Continuing to march the king. Play Kg6.",
    37: "Check. Play Qe4+.",
    39: "One more check, and now the rook's finally cornered. Play Qd3+.",
    41: "With nowhere left to hide, the rook simply falls. Play Qxf1.",
  },
  'rook-defended-by-king-near-an-edge': {
    1: "Check, beginning the long process of separating this rook from its own king. Play Qg7+.",
    3: "Bringing the king in to help restrict things. Play Kd4.",
    5: "Another check. Play Qg2+.",
    7: "Repositioning, cutting off more of the rook's safe squares. Play Qg4.",
    9: "Check again. Play Qg3+.",
    11: "One more check. Play Qf3+.",
    13: "Continuing to check, still hunting for the right moment. Play Qf7+.",
    15: "Another check. Play Qf5+.",
    17: "Bringing the king closer. Play Kc5.",
    19: "Check, tightening the net. Play Qf4+.",
    21: "One more check. Play Qe4+.",
    23: "Check from a fresh angle. Play Qa8+.",
    25: "Repositioning without check, restricting the rook further. Play Qe8.",
    27: "Check again. Play Qe5+.",
    29: "One more check. Play Qf5+.",
    31: "Continuing to check. Play Qe4+.",
    33: "Another check. Play Qh4+.",
    35: "One more check, closing in. Play Qf4+.",
    37: "Continuing to march the king. Play Kc6.",
    39: "Check. Play Qe3+.",
    41: "One more check, and the rook's finally exposed. Play Qf3+.",
    43: "With nowhere left to hide, the rook falls. Play Qxd1.",
  },
  'rook-defended-by-king-corner-defence': {
    1: "Check, beginning the long process against this well-defended rook, tucked into the corner. Play Qh7+.",
    3: "Bringing the king in to help. Play Kd3.",
    5: "Check. Play Qe4+.",
    7: "Another check. Play Qe6+.",
    9: "One more check, probing from a different angle. Play Qc4+.",
    11: "Repeating the same check — sometimes the position genuinely does repeat before real progress shows. Play Qe6+.",
    13: "Same idea once more. Play Qc4+.",
    15: "And again — patience is the whole game in this particular defence. Play Qe6+.",
    17: "Repositioning without check, restricting a key square. Play Qe7.",
    19: "Continuing to march the king in. Play Kc3.",
    21: "Check, finally making some real progress. Play Qc5+.",
    23: "One more step for the king. Play Kc4.",
    25: "Check. Play Qc6+.",
    27: "Repositioning. Play Qe4.",
    29: "Continuing to march the king. Play Kc5.",
    31: "One more step. Play Kb5.",
    33: "Repositioning again. Play Qd5.",
    35: "Check. Play Qd4+.",
    37: "One more check. Play Qd6+.",
    39: "Continuing to check. Play Qc6+.",
    41: "One more, tightening the net. Play Qb6+.",
    43: "Continuing to march the king. Play Ka6.",
    45: "Repositioning. Play Qd4.",
    47: "One more step. Play Kb5.",
    49: "Check, and now the rook's finally exposed. Play Qe4+.",
    51: "One more check. Play Qf4+.",
    53: "With nowhere left to hide, the rook falls. Play Qxh6.",
  },
  'rook-defended-by-king-centre-board': {
    1: "Repositioning the queen first, restricting the rook's central squares. Play Qe3.",
    3: "One more shift. Play Qf3.",
    5: "Bringing the king in to help. Play Kd3.",
    7: "One more step. Play Ke3.",
    9: "Check, starting to press. Play Qh5+.",
    11: "Continuing to march the king. Play Kd3.",
    13: "Check again. Play Qg6+.",
    15: "Repositioning. Play Qf5.",
    17: "Check. Play Qh7+.",
    19: "One more step for the king. Play Kc4.",
    21: "Continuing. Play Kd4.",
    23: "Check. Play Qg6+.",
    25: "One more check. Play Qf7+.",
    27: "Continuing to check. Play Qf8+.",
    29: "Repeating a check — the position hasn't quite cracked yet. Play Qf7+.",
    31: "Same idea once more. Play Qf8+.",
    33: "One more step for the king. Play Kd5.",
    35: "Check, finally making real progress. Play Qe7+.",
    37: "Another check. Play Qc5+.",
    39: "One more check. Play Qb5+.",
    41: "Continuing to check. Play Qd7+.",
    43: "One more step for the king. Play Kc5.",
    45: "Continuing. Play Kb5.",
    47: "Check, tightening the net. Play Qe8+.",
    49: "One more check. Play Qe4+.",
    51: "Continuing to march the king. Play Kb6.",
    53: "Check, and now the rook's finally exposed. Play Qd4+.",
    55: "With nowhere left to hide, the rook falls. Play Qxa1.",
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
// Keep this historical entry point safe: the phase-aware, board-derived
// pedagogy is now authoritative and must be the final transformation.
applyQueenRookPedagogy(course);
writeFileSync(PATH, JSON.stringify(course, null, 2) + '\n');
process.stdout.write(`Applied ${applied} rewritten coachText entries across ${course.lines.length} live levels.\n`);
