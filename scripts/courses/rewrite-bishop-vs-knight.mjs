#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/bishop-vs-knight.json.
 *
 * Small course (5 levels), but a genuinely clean theoretical point once
 * decoded: every level's opening move captures the defending minor piece
 * outright (undefended), collapsing the position into a simple king +
 * minor piece + pawn vs bare king. What determines whether THAT is
 * winning: a knight helper is never restricted by square colour, so it
 * always escorts a rook pawn home regardless (Levels 1-3, all a-pawns).
 * A bishop helper, though (Level 4), genuinely needs the right colour —
 * here the very capture that removes the defending knight (axb6) happens
 * to shift the pawn onto a file the bishop actually controls, which is
 * exactly why it still works. Level 5 uses a knight with a non-rook (c)
 * pawn, where colour was never going to be a question either way.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/bishop-vs-knight.json';

const REWRITES = {
  'a4-pawn-with-a-knight-this-wins-with-a-b-4': {
    1: "Welcome to Bishop vs Knight. Whether your own minor piece is a bishop or a knight can decide whether a rook pawn actually queens, since a knight isn't limited to one square colour the way a bishop is. Here, White's king simply grabs the undefended bishop first. Play Kxa6.",
    3: "Bringing the king back to escort the pawn. Play Kb6.",
    5: "Pushing the pawn forward — with a knight, not a bishop, doing the supporting work, the pawn's colour is never in question. Play a5.",
    7: "Continuing. Play a6.",
    9: "One more step. Play a7.",
    11: "Queens with check. Play a8=Q+.",
  },
  'a4-pawn-with-a-knight-this-wins-with-a-b-1': {
    1: "Same idea — grab the undefended bishop first. Play Kxa6.",
    3: "Bringing the king across. Play Ka5.",
    5: "Repositioning the knight to help control the pawn's path. Play Nb5.",
    7: "Continuing to march the king. Play Kb6.",
    9: "One more step. Play Kc6.",
    11: "Pushing the pawn forward. Play a5.",
    13: "Continuing to escort it. Play Kb6.",
    15: "The pawn advances again. Play a6.",
    17: "One more step, closing in on promotion. Play a7.",
    19: "Check, using the knight to keep chasing the black king away. Play Nd4+.",
  },
  'a4-pawn-with-a-knight-this-wins-with-a-b-3': {
    1: "Grabbing the undefended bishop right away. Play Kxa6.",
    3: "Repositioning the knight to help escort the pawn. Play Nc2.",
    5: "One more shift. Play Nd4.",
    7: "Bringing the king across. Play Kb6.",
    9: "Repositioning the knight again. Play Nb5.",
    11: "Continuing to march the king. Play Kc5.",
    13: "One more shift for the knight. Play Nd6.",
    15: "With everything in place, the pawn can push. Play a5.",
    17: "Continuing. Play a6.",
    19: "One more step, closing in on promotion. Play a7.",
  },
  'a4-pawn-with-a-bishop-this-wins-with-a-k-2': {
    1: "This time White's own minor piece is the bishop instead of the knight — and it matters, since a bishop needs the right colour for wherever the pawn ends up queening. Play a5.",
    3: "Capturing the undefended knight — and conveniently, this shifts the pawn onto the b-file, a colour this bishop actually controls. Play axb6.",
    5: "Repositioning the bishop to help escort the pawn home. Play Bf6.",
    7: "Bringing the king across. Play Kc6.",
    9: "The pawn advances. Play b7.",
    11: "Repositioning the bishop once more. Play Be5.",
    13: "Queens — the bishop and the promotion square turned out to be the same colour, exactly what a bishop escort needs. Play b8=Q.",
  },
  'c4-pawn-with-a-knight-this-wins-with-a-b-5': {
    1: "Here it's the knight itself that grabs the undefended bishop, rather than the king. Play Nxc6.",
    3: "Check, repositioning while gaining a tempo. Play Ne5+.",
    5: "Bringing the king in to help. Play Kc6.",
    7: "Repositioning the knight. Play Nd3.",
    9: "One more shift. Play Ne1.",
    11: "With the defender gone and this pawn not even a rook pawn, colour was never going to be an issue — push it forward. Play c5.",
    13: "Continuing to march the king. Play Kb5.",
    15: "Repositioning the knight once more. Play Nf3.",
    17: "One more step for the king. Play Ka6.",
    19: "Repositioning the knight, closing in on the win. Play Ng1.",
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
