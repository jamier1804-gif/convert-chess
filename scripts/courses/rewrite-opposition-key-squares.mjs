#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for static/courses/opposition-key-squares.json.
 * Applied incrementally (levels 1-4 first) — see conversation for why.
 *
 * Contract enforced by src/lib/courses/courseCoachText.test.ts: raw text
 * must end with the literal "Play <SAN>." instruction, opening moves capped
 * at 70 words, later moves at 55, no banned filler phrases.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'static/courses/opposition-key-squares.json';

const REWRITES = {
  'win-e5-pawn-king-d6-vs-king-d8-white-to-move-5': {
    1: "Your king already sits on d6 — one of this pawn's key squares, the squares that guarantee a win the moment your king reaches one first, no matter whose move it is. Black can shuffle all day; there's no defence left to find. Play e6.",
    3: "Black's king scurries back, but there's nowhere useful to go — d6 already covers every square that could get in the way. Play e7.",
    5: "Don't rush the promotion — e8 sits right next to Black's king, and an undefended new queen is just a free queen for them. Play Kd7.",
    7: "With the king babysitting e8, the pawn finally cashes in and Black's king can't do a thing about it. Play e8=Q+.",
  },
  'win-e5-pawn-king-d6-vs-king-f8-white-to-move-6': {
    1: "Same idea as before — your king already holds d6, a key square for this pawn, so the win is locked in before you've made a move. This time Black legs it toward the kingside instead of standing their ground, but it doesn't matter which way the king runs. Play e6.",
    3: "Black's heading for the far side of the board, so there's no rush — the king can amble over and escort the pawn home. Play Kc7.",
    5: "Same trick as last time: e8 is one square from Black's king, so promoting right now would just hand over a free queen. Play Kd7.",
    7: "King's parked on the queening square's doorstep, so the pawn advances without a second thought. Play e7.",
    9: "Nothing left to stop it — the pawn queens, and Black's king can only watch from a distance. Play e8=Q.",
  },
  'win-c4-pawn-king-d6-vs-king-c8-white-to-move-11': {
    1: "Mirror image of the last couple of positions — swap the file and it's the exact same idea. Your king's already on d6, a key square for this c-pawn, so the win is locked in before a single move happens. Play c5.",
    3: "Black shuffles along the back rank, but there's no square back there that actually helps. Play c6.",
    5: "One step closer to queening, and Black's king isn't nearly close enough to interfere. Play c7.",
    7: "Third time seeing this trick: c8 sits right next to Black's king, so the king guards it before the pawn goes all the way. Play Kd7.",
    9: "Queening square covered, pawn cashes in with check. Textbook finish. Play c8=Q+.",
  },
  'win-f5-pawn-king-f6-vs-king-f8-white-to-move-8': {
    1: "Different picture this time: pushing the pawn straight away would let Black's king plant itself right in front and hold forever. So instead, the king shuffles around hunting for the moment a check changes everything. Play Kg6.",
    3: "Back to f6 — same key square, different moment. Black's king has to keep guessing which way to go. Play Kf6.",
    5: "One more repositioning, and Black's king is running out of useful squares in that corner. Play Ke6.",
    7: "Here's what all that shuffling was for — this check lands now because the king cleared the way first. Play f6+.",
    9: "No king can get back in time to stop this one. Play f7.",
    11: "Same guarding trick as ever: f8 sits right next to Black's king, so the king babysits the queening square first. Play Ke7.",
    13: "Job done — the pawn queens, and that whole opening shuffle finally pays off. Play f8=Q.",
  },
};

const course = JSON.parse(readFileSync(PATH, 'utf8'));
let applied = 0;
for (const line of course.lines) {
  const patch = REWRITES[line.id];
  if (!patch) continue;
  for (const step of line.mainLine) {
    if (patch[step.ply] !== undefined) {
      step.coachText = patch[step.ply];
      applied++;
    }
  }
}
writeFileSync(PATH, JSON.stringify(course, null, 2) + '\n');
process.stdout.write(`Applied ${applied} rewritten coachText entries across ${Object.keys(REWRITES).length} levels.\n`);
