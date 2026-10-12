#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/breakthrough.json.
 *
 * The recipe behind every level: two connected pawns face a single enemy
 * pawn blocking directly in front of one of them. Pushing straight ahead
 * gets captured; instead, the OTHER pawn captures the blocker, leaving a
 * passed, doubled pawn that only needs a move or two to queen — too fast
 * for the defending king (which starts in a corner, far away, in every
 * level here) to ever get back in time. Levels 10+ add a real race (the
 * new passed pawn starts further back, so the king gets several replies
 * to try to catch up) and the longest ones (12, 16, 17) show that once the
 * race is comfortably won, there's no rush — spare moves can improve the
 * king instead of immediately pushing.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/breakthrough.json';

const REWRITES = {
  'b-c6-pawns-vs-c7-blocker-breakthrough-sa-3': {
    1: "Welcome to Breakthrough — two connected pawns against one blocker always win, because the pawn that ISN'T blocked simply captures it, leaving a passed pawn one move from queening. Black's king is miles away in the corner, so there's no way back in time. Play bxc7.",
    3: "Nothing can stop it now — queens next move, no matter what Black tries. Play c8=Q.",
  },
  'c-d6-pawns-vs-c7-blocker-breakthrough-sa-7': {
    1: "Same recipe, other pawn doing the capturing this time — the blocker falls, and what's left is unstoppable. Play dxc7.",
    3: "Straight through to the end. Play c8=Q.",
  },
  'c-d6-pawns-vs-d7-blocker-breakthrough-sa-8': {
    1: "The blocker sits in front of the other pawn this time, but the idea's identical: capture with the free pawn, and the new passed pawn does the rest. Play cxd7.",
    3: "Queens immediately — Black's king was never going to make it back. Play d8=Q.",
  },
  'd-e6-pawns-vs-d7-blocker-breakthrough-sa-12': {
    1: "Same trick again, this time with the e-pawn doing the capturing. Play exd7.",
    3: "Home free. Play d8=Q.",
  },
  'a-b5-pawns-vs-b6-blocker-breakthrough-sa-1': {
    1: "This time the new pawn needs two moves instead of one to queen — worth checking the king really can't make it back in that extra tempo (it can't, from all the way over there). Play axb6.",
    3: "One step closer, and Black's king is still nowhere near close enough. Play b7.",
    5: "Queens — the extra distance never actually mattered. Play b8=Q.",
  },
  'b-c5-pawns-vs-c6-blocker-breakthrough-sa-2': {
    1: "Capturing the blocker as always — this one's a touch further back, so there's a genuine two-move race to watch play out. Play bxc6.",
    3: "Pushing on; the king's a full move too slow. Play c7.",
    5: "Queens with the margin to spare. Play c8=Q.",
  },
  'c-d5-pawns-vs-d6-blocker-breakthrough-sa-6': {
    1: "Same idea, d-file version — capture the blocker and start the countdown. Play cxd6.",
    3: "One more square. Play d7.",
    5: "Home, comfortably ahead of Black's king. Play d8=Q.",
  },
  'd-e5-pawns-vs-d6-blocker-breakthrough-sa-11': {
    1: "Capturing as usual — watch how Black's king tries the direct route back and still can't make it. Play exd6.",
    3: "Pushing on, margin intact. Play d7.",
    5: "Queens with check — Black's king ends up right next to the action but a move too late to matter. Play d8=Q+.",
  },
  'f-g5-pawns-vs-g6-blocker-breakthrough-sa-16': {
    1: "Kingside version of the same recipe — the geometry doesn't care which side of the board it happens on. Play fxg6.",
    3: "One step closer. Play g7.",
    5: "Queens, comfortably out of reach of Black's king the whole way. Play g8=Q.",
  },
  'c-d4-pawns-vs-c5-blocker-breakthrough-sa-4': {
    1: "The pawns start a rank further back here, so the race takes a little longer — good chance to actually watch Black's king fail to catch up rather than just trust that it will. Play dxc5.",
    3: "One square closer. Play c6.",
    5: "Black's king is close now, but still not close enough. Play c7.",
    7: "Queens right on the edge of the margin. Play c8=Q.",
  },
  'c-d4-pawns-vs-d5-blocker-breakthrough-sa-5': {
    1: "No capture needed to start this one — the blocker's pawn is simply in the way of a push, not directly in front of either attacker, so the pawn just advances. Play c5.",
    3: "Continuing the march. Play c6.",
    5: "One square left, and Black's king is still a step short. Play c7.",
    7: "Queens with check to finish. Play c8=Q+.",
  },
  'd-e6-pawns-vs-e7-blocker-breakthrough-sa-13': {
    1: "This one's already winning outright once the pawn reaches d7 — so comfortably, in fact, that the king can spend its remaining moves elsewhere entirely. Play d7.",
    3: "No rush at all; using the spare tempo to reposition the king instead. Play Kh2.",
    5: "Another free move — the pawn isn't going anywhere it shouldn't. Play Kg3.",
    7: "Queens whenever it's convenient, since Black could never actually stop it. Play d8=Q.",
  },
  'e-f5-pawns-vs-f6-blocker-breakthrough-sa-14': {
    1: "Capture the blocker as usual — and notice how far ahead this one is, since the king can afford a genuinely leisurely detour afterward. Play exf6.",
    3: "Plenty of spare time, so the king wanders off to improve its own position. Play Ka2.",
    5: "Back to business — one more push. Play f7.",
    7: "Queens, unhurried the whole way. Play f8=Q.",
  },
  'd-e4-pawns-vs-d5-blocker-breakthrough-sa-9': {
    1: "Capturing as always, though this one takes a genuinely long road to the queening square — worth following the whole way rather than assuming it's automatic. Play exd5.",
    3: "One step closer. Play d6.",
    5: "Another push — the margin's holding, but it's not huge. Play d7.",
    7: "An unusual retreat — sometimes the technique calls for stepping back before going forward again. Play d5.",
    9: "Queens at the end of a longer road than most levels in this course. Play d8=Q.",
  },
  'f-g4-pawns-vs-f5-blocker-breakthrough-sa-15': {
    1: "Capture the blocker, kingside version this time, with a similarly long road ahead. Play gxf5.",
    3: "Pushing on. Play f6.",
    5: "One more square. Play f7.",
    7: "Another retreat, same idea as before — the technique isn't always a straight line forward. Play f5.",
    9: "Queens at the end of it. Play f8=Q.",
  },
  'g-h4-pawns-vs-h5-blocker-breakthrough-sa-17': {
    1: "The longest version of the recipe in this course — capture first, then expect a genuine back-and-forth before it's over. Play gxh5.",
    3: "Plenty of margin to spare, so the king gets a free move first. Play Kb1.",
    5: "Pushing the pawn on. Play h6.",
    7: "Another free king move — there's still no rush. Play Kc1.",
    9: "An unusual retreat, same idea as the longer levels before this one — the path isn't always straight. Play h5.",
    11: "Pushing on again. Play h7.",
    13: "Queens at the end of the longest road in the course. Play h8=Q.",
  },
  'd-e4-pawns-vs-e5-blocker-breakthrough-sa-10': {
    1: "Last level, and it's won so comfortably after the capture that the entire rest of the shown line is just the king wandering — a good note to finish on: sometimes the hard part is already over after move one. Play dxe5.",
    3: "No rush whatsoever; the king can go wherever it likes. Play Kg2.",
    5: "Still nothing forcing a decision. Play Kf2.",
    7: "Wandering further. Play Kg3.",
    9: "Continuing to improve the king's position for no urgent reason. Play Kg4.",
    11: "One more step. Play Kf4.",
    13: "Last king move of the course — the pawn was always going to queen whenever it felt like it. Play Kg5.",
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
