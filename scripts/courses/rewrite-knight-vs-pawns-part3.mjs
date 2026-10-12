#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/knight-vs-pawns.json,
 * PART 3: Levels 17-26 — the contrast set. Roles flip: White has the
 * pawn, Black has the lone defending knight, and the pawn queens anyway.
 *
 * Checked every one of these ten openings. In nine of them, Black's
 * knight starts completely undefended right next to either the pawn's
 * own capturing square or White's king, so the very first move simply
 * removes it for free (axb6/cxb6/cxb4/cxb3, or Kxb3/Kxb4/Kxb1 depending
 * on the level). Level 19 is the one exception — the knight isn't
 * captured at all, it just starts too far away (d8) to get back to the
 * corner in time. Either way the message is the same and ties straight
 * back to Levels 1-12: the defending knight only holds the fortress if
 * it stays protected and close enough to help — leave it hanging or too
 * far off and the pawn just queens.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/knight-vs-pawns.json';

const REWRITES = {
  'fails-white-a5-pawn-queens-despite-the-defendi-3': {
    1: "Now the roles flip: White has the pawn, and Black's knight was meant to defend. But it parked itself on b6, directly in the pawn's own capturing path, so the simplest thing possible happens. Play axb6.",
    3: "With the knight gone, the pawn just marches on. Play b7.",
    5: "Bringing the king across too, though it's barely needed now. Play Kd4.",
    7: "Queens. Play b8=Q.",
  },
  'fails-white-c5-pawn-queens-despite-the-defendi-10': {
    1: "Same story, different file — the knight sat on b6, right where White's c-pawn could simply capture it. Play cxb6.",
    3: "Bringing the king across to help usher the pawn home. Play Ka6.",
    5: "The pawn continues. Play b7.",
    7: "Queens. Play b8=Q.",
  },
  'fails-white-a5-pawn-queens-despite-the-defendi-4': {
    1: "This time the knight isn't captured at all — it just started too far away, all the way on d8, to get back to the corner in time. Play a6.",
    3: "Continuing to shepherd the pawn forward. Play Kb6.",
    5: "One more step. Play a7.",
    7: "Bringing the king up, though it's barely needed. Play Kc5.",
    9: "Queens — the knight simply never had enough time to make it back. Play a8=Q.",
  },
  'fails-white-c3-pawn-queens-despite-the-defendi-7': {
    1: "Same idea as the earlier levels — the knight on b4 sat directly in the pawn's capturing path. Play cxb4.",
    3: "With the knight gone, the pawn simply marches on. Play b5.",
    5: "One more step. Play b6.",
    7: "Continuing. Play b7.",
    9: "Queens. Play b8=Q.",
  },
  'fails-white-a2-pawn-queens-despite-the-defendi-1': {
    1: "This time it's White's king that does the eating — the knight on b3 sat right next to it, completely undefended. Play Kxb3.",
    3: "With the knight gone, the pawn can start its march. Play a4.",
    5: "One more step. Play a5.",
    7: "Continuing. Play a6.",
    9: "Bringing the king across to help escort it home. Play Kc3.",
    11: "One more step. Play Kd3.",
    13: "The pawn keeps advancing. Play a7.",
    15: "Continuing to march the king across. Play Ke3.",
    17: "Queens with check. Play a8=Q+.",
  },
  'fails-white-a3-pawn-queens-despite-the-defendi-2': {
    1: "Same lesson again — the knight parked itself right next to White's king with no protection at all. Play Kxb4.",
    3: "Shuffling the king, in no rush with the knight gone. Play Ka5.",
    5: "One more step. Play Ka4.",
    7: "Repositioning. Play Kb4.",
    9: "Now the pawn starts marching. Play a4.",
    11: "One more step. Play a5.",
    13: "Continuing. Play a6.",
    15: "Repositioning the king to help escort it. Play Ka3.",
    17: "The pawn keeps advancing. Play a7.",
    19: "One more step for the king. Play Ka4.",
  },
  'fails-white-c2-pawn-queens-despite-the-defendi-5': {
    1: "Same pattern — the knight sat undefended right next to White's king, so it's simply captured for free. Play Kxb1.",
    3: "With the knight gone and no pawn moved yet, march the king in to support the eventual push. Play Kc1.",
    5: "One more step. Play Kd1.",
    7: "Continuing. Play Kd2.",
    9: "One more step. Play Kd3.",
    11: "Repositioning to stay central. Play Ke2.",
    13: "One more step. Play Ke3.",
    15: "Repositioning again. Play Kd2.",
    17: "One more step. Play Kd3.",
    19: "Continuing to march the king across. Play Kc4.",
  },
  'fails-white-c2-pawn-queens-despite-the-defendi-6': {
    1: "Same lesson — the knight on b3 sat directly where White's c-pawn could just take it. Play cxb3.",
    3: "The pawn advances. Play b4.",
    5: "Bringing the king across to help. Play Kc1.",
    7: "One more step. Play Kc2.",
    9: "Continuing. Play Kc3.",
    11: "One more step. Play Kc4.",
    13: "Repositioning. Play Kb5.",
    15: "One more step. Play Kc5.",
    17: "The pawn continues its march. Play b5.",
    19: "Continuing to bring the king across. Play Kd4.",
  },
  'fails-white-c3-pawn-queens-despite-the-defendi-8': {
    1: "Same idea once more — the knight on b4 sat directly in the pawn's capturing path. Play cxb4.",
    3: "Bringing the king across to help escort the pawn. Play Kd4.",
    5: "One more step. Play Kc4.",
    7: "Repositioning. Play Kd4.",
    9: "One more step. Play Kc5.",
    11: "Continuing. Play Kb6.",
    13: "Repositioning again. Play Kc5.",
    15: "One more step. Play Kc6.",
    17: "The pawn continues its march. Play b5.",
    19: "Continuing to escort it home. Play Kb6.",
  },
  'fails-white-c3-pawn-queens-despite-the-defendi-9': {
    1: "Same lesson to close the course — the knight sat right next to White's king with no defender in sight, so it's simply captured. Play Kxb4.",
    3: "Repositioning, in no rush with the knight gone. Play Kb3.",
    5: "One more step. Play Kb4.",
    7: "Continuing. Play Kc4.",
    9: "Repositioning again. Play Kb5.",
    11: "One more step. Play Kc4.",
    13: "Repositioning. Play Kb3.",
    15: "One more step. Play Ka3.",
    17: "Continuing to shuffle. Play Kb3.",
    19: "One more step. Play Ka3.",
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
