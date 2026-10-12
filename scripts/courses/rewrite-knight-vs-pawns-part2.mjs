#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/knight-vs-pawns.json,
 * PART 2: Levels 13-16 — a genuine checkmate, not just a blockade.
 *
 * Verified: every one of these lines ends in real checkmate (Nb3#). The
 * black king gets forced into the a1 corner with its own pawn on a2
 * blocking its only real escape square, while White's king covers b1/b2
 * and the knight delivers check from b3. It's the same "smothered by your
 * own pawn" idea that makes basic corner mates work — the difference from
 * Levels 1-12 is that here the pawn started one square further back
 * (a3, not a2), giving White just enough extra time to force mate outright
 * instead of merely neutralising the promotion.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/knight-vs-pawns.json';

const REWRITES = {
  'wins-black-a3-pawn-white-knight-on-d3-win-for-4': {
    1: "This time the pawn's a square further back on a3, and that's enough extra time for White to do more than just draw — this actually ends in checkmate. Play Kc2.",
    3: "Repositioning the knight toward the mating square. Play Nc1.",
    5: "Checkmate — the pawn on a2 blocks the king's own escape square, and the king covers the only other one. Play Nb3#.",
  },
  'wins-black-a3-pawn-white-knight-on-a4-win-for-1': {
    1: "Bringing the king in to start restricting the corner. Play Kc2.",
    3: "Repositioning the knight toward the mating net. Play Nc5.",
    5: "One more shift. Play Nd3.",
    7: "Repositioning once more, working the knight into the exact mating square. Play Nc1.",
    9: "Checkmate — the pawn blocks its own king's escape, and the knight delivers from b3. Play Nb3#.",
  },
  'wins-black-a3-pawn-white-knight-on-b1-win-for-2': {
    1: "Bringing the king in first. Play Kc2.",
    3: "Repositioning the knight toward the corner. Play Nd2.",
    5: "One more shift. Play Ne4.",
    7: "Continuing to work the knight into position. Play Nc5.",
    9: "One more repositioning. Play Nd3.",
    11: "Getting the knight to the exact square needed for the finish. Play Nc1.",
    13: "Checkmate — the pawn on a2 traps its own king, and the knight covers the rest. Play Nb3#.",
  },
  'wins-black-a3-pawn-white-knight-on-b3-win-for-3': {
    1: "Repositioning the knight toward the corner. Play Nd2.",
    3: "Bringing the king in too. Play Kc2.",
    5: "Repositioning the knight again. Play Ne4.",
    7: "One more shift. Play Nc5.",
    9: "Continuing to work the knight into position. Play Nd3.",
    11: "Getting it to the exact mating square. Play Nc1.",
    13: "Checkmate — the pawn blocks the king's last escape, same idea every time. Play Nb3#.",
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
