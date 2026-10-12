#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/rook-behind-the-passed-pawn.json.
 *
 * The Tarrasch rule: a rook belongs behind its own passed pawn, not in
 * front of or beside it. From behind, every pawn push is free — the rook
 * never has to move out of the way, since it's already on the file the
 * pawn is walking down. Levels 1-20 start with the rook already correctly
 * placed there. Level 21 ("not-yet-behind" in the data) shows the actual
 * process of getting it there first. Level 22 is the other half of the
 * lesson: with the rook already behind the pawn, the enemy rook's checks
 * from behind can't actually stop anything — the king just walks toward
 * squares that escape check, net gaining ground with every one, and
 * "outruns" the checks entirely.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/rook-behind-the-passed-pawn.json';

const REWRITES = {
  'escort-to-promotion': {
    1: "Welcome to Rook Behind the Passed Pawn — the rook belongs on the same file as its own pawn, sitting behind it, not beside it or in front. From back there, every pawn push is completely free: the rook never has to move out of the way. Play Rb1.",
    3: "With the rook already tucked in behind, the pawn just queens — nothing Black's own rook can do about it from over there. Play b8=Q.",
  },
  'g-file-pawn-on-the-4-rook-already-behind-6': {
    1: "The rook's already behind the pawn here, so it can reposition freely without ever blocking the pawn's own path. Play Rc2.",
    3: "Pushing on, completely unbothered by where the rook sits. Play g5.",
    5: "One more step. Play g6.",
    7: "Nearly there. Play g7.",
    9: "Shifting the rook to help finish off Black's king, since the pawn's promotion is already a formality. Play Rb2.",
    11: "Queens — the rook never once had to get out of the pawn's way. Play g8=Q.",
  },
  'f-file-pawn-on-the-4-rook-already-behind-3': {
    1: "Repositioning the rook slightly, still safely behind the pawn's own file. Play Rh2.",
    3: "Back to a more central square, same idea. Play Rc2.",
    5: "With the rook out of the pawn's way (because it never was in it), the pawn moves. Play f5.",
    7: "One more push. Play f6.",
    9: "Nearly home. Play f7.",
    11: "Shifting the rook to help mop up. Play Rb2.",
    13: "Queens — free the whole way. Play f8=Q.",
  },
  'f-file-pawn-on-the-4-rook-already-behind-7': {
    1: "Rook repositions, pawn stays untouched by the move. Play Rc2.",
    3: "Now the pawn advances. Play f5.",
    5: "One more step. Play f6.",
    7: "Bringing the king up to help, since the pawn's escort doesn't need constant rook attention. Play f7.",
    9: "Repositioning the king slightly. Play Kc1.",
    11: "Shifting the rook to help finish. Play Rb2.",
    13: "Queens. Play f8=Q.",
  },
  'd-file-pawn-on-the-4-rook-already-behind-15': {
    1: "Rook shifts across, pawn's path untouched. Play Rf2.",
    3: "Now it advances. Play d5.",
    5: "One more step. Play d6.",
    7: "Nearly home. Play d7.",
    9: "Bringing the king into the game, since there's no urgency left. Play Kf1.",
    11: "Repositioning the rook for the finish. Play Rg2.",
    13: "Queens. Play d8=Q.",
  },
  'd-file-pawn-on-the-4-rook-already-behind-2': {
    1: "Shifting the rook first, still behind the pawn's file. Play Rf2.",
    3: "Pushing on. Play d5.",
    5: "One more step. Play d6.",
    7: "Nearly there. Play d7.",
    9: "Here's the one thing that can go wrong: the rook has to step off the file to give the king room, since Black's king is crowding the queening square. Play Rf7.",
    11: "Back to the file once the king's dealt with. Play Rf2.",
    13: "One more repositioning. Play Rg2.",
    15: "Queens at the end of it. Play d8=Q.",
  },
  'h-file-pawn-on-the-4-rook-already-behind-4': {
    1: "Rook repositions, pawn's path clear. Play Rc2.",
    3: "Advancing. Play h5.",
    5: "One more step. Play h6.",
    7: "Nearly home. Play h7.",
    9: "Bringing the king up, no rush needed. Play Kc1.",
    11: "One more step for the king. Play Kd1.",
    13: "Shifting the rook to help finish. Play Rb2.",
    15: "Queens. Play h8=Q.",
  },
  'd-file-pawn-on-the-4-rook-already-behind-5': {
    1: "Rook shifts, pawn untouched. Play Rf2.",
    3: "Advancing. Play d5.",
    5: "One more step. Play d6.",
    7: "Nearly there. Play d7.",
    9: "Same wrinkle as before — the rook steps aside briefly to give the king room near the queening square. Play Rf7.",
    11: "Back onto the file. Play Rf2.",
    13: "One more repositioning. Play Rg2.",
    15: "Queens. Play d8=Q.",
  },
  'b-file-pawn-on-the-4-rook-already-behind-1': {
    1: "Bringing the king up first — no rush, since the rook behind the pawn already guarantees the technique works. Play Kh2.",
    3: "Repositioning the rook slightly. Play Ra2.",
    5: "Sliding it further up the file, still behind the pawn. Play Ra7.",
    7: "Check, using the rook's reach along the file. Play Ra5+.",
    9: "Now the pawn advances. Play b5.",
    11: "Bringing the king across. Play Kg1.",
    13: "Repositioning the rook again. Play Ra2.",
    15: "Pushing on — Black's king finally gets close enough to grab it, but that's fine, since the whole point was made already. Play b6.",
  },
  'b-file-pawn-on-the-4-rook-already-behind-8': {
    1: "Pushing straight away — the rook's already behind, so there's nothing stopping the advance. Play b5.",
    3: "One more step. Play b6.",
    5: "Nearly home. Play b7.",
    7: "Bringing the king across to help finish. Play Kf2.",
    9: "One more step. Play Ke3.",
    11: "Repositioning the rook to keep supporting from behind. Play Rb6.",
    13: "Continuing to close in on Black's king. Play Kf3.",
    15: "One more square. Play Rb5.",
  },
  'f-file-pawn-on-the-4-rook-already-behind-9': {
    1: "Tidying up the king's position first. Play Ka1.",
    3: "One more step. Play Kb1.",
    5: "Now the pawn moves. Play f5.",
    7: "One more push. Play f6.",
    9: "Nearly there. Play f7.",
    11: "Bringing the king into the action. Play Kb2.",
    13: "Check, from the rook that's been behind the pawn this whole time. Play Rf6+.",
    15: "Continuing to close in. Play Kc3.",
  },
  'a-file-pawn-on-the-4-rook-already-behind-10': {
    1: "Pushing straight away. Play a5.",
    3: "One more step. Play a6.",
    5: "Nearly home. Play a7.",
    7: "Repositioning the rook now that the pawn's basically queening on its own. Play Ra5.",
    9: "Bringing the king up. Play Kf2.",
    11: "Shifting the rook to help cut off Black's king. Play Rb5.",
    13: "One more shift. Play Rh5.",
    15: "Continuing to close the net. Play Rg5.",
  },
  'd-file-pawn-on-the-4-rook-already-behind-11': {
    1: "Pushing on. Play d5.",
    3: "Bringing the king up too. Play Kf2.",
    5: "One more push. Play d6.",
    7: "Nearly there. Play d7.",
    9: "Repositioning the rook, still safely on the pawn's file. Play Rd1.",
    11: "Check, from behind as always. Play Rd6+.",
    13: "Bringing the king closer. Play Kg2.",
    15: "One more shift for the rook. Play Rd5.",
  },
  'h-file-pawn-on-the-4-rook-already-behind-12': {
    1: "Check first, to disrupt Black's king before the pawn even moves. Play Rc2+.",
    3: "Now the pawn advances. Play h5.",
    5: "One more step. Play h6.",
    7: "Nearly home. Play h7.",
    9: "Another check to keep Black's king from settling anywhere useful. Play Re2+.",
    11: "Bringing the king across. Play Kb2.",
    13: "Repositioning the rook back toward the pawn's file. Play Rh2.",
    15: "One more shift, ready to escort the pawn's final step. Play Rh6.",
  },
  'g-file-pawn-on-the-4-rook-already-behind-13': {
    1: "Pushing on. Play g5.",
    3: "Bringing the king up. Play Ka2.",
    5: "Shifting the rook to help control the board while the pawn's path stays clear. Play Re2.",
    7: "One more step for the king. Play Kb2.",
    9: "Repositioning the rook again. Play Rf2.",
    11: "Now the pawn advances further. Play g6.",
    13: "Nearly home. Play g7.",
    15: "Check, closing in for the finish. Play Rf5+.",
  },
  'b-file-pawn-on-the-4-rook-already-behind-14': {
    1: "Repositioning the rook, still safely behind the pawn. Play Rf2.",
    3: "Now it advances. Play b5.",
    5: "One more step. Play b6.",
    7: "Nearly there. Play b7.",
    9: "Bringing the king up, no rush left. Play Kf1.",
    11: "One more step. Play Kg1.",
    13: "Back the other way — Black's king can shuffle, but it changes nothing. Play Kf1.",
    15: "Repositioning the rook one more time to finish things off. Play Rg2.",
  },
  'h-file-pawn-on-the-4-rook-already-behind-16': {
    1: "Repositioning the rook. Play Rg2.",
    3: "Now the pawn advances. Play h5.",
    5: "Shifting the rook again, still on the correct file. Play Re2.",
    7: "One more push. Play h6.",
    9: "Nearly home. Play h7.",
    11: "Bringing the king up. Play Kb3.",
    13: "Repositioning the rook once more. Play Re1.",
    15: "Check, to close things out. Play Re5+.",
  },
  'd-file-pawn-on-the-4-rook-already-behind-17': {
    1: "Pushing on. Play d5.",
    3: "Bringing the king up too. Play Kf2.",
    5: "One more push. Play d6.",
    7: "Nearly there. Play d7.",
    9: "Check, from the rook that's been sitting behind the whole time. Play Rd6+.",
    11: "Bringing the king closer still. Play Kg3.",
    13: "One more step. Play Kf2.",
    15: "Repositioning the rook to keep control. Play Rd1.",
  },
  'h-file-pawn-on-the-4-rook-already-behind-18': {
    1: "Pushing on. Play h5.",
    3: "One more step. Play h6.",
    5: "Bringing the king across. Play Kc2.",
    7: "Repositioning the rook, still behind the pawn's file. Play Re2.",
    9: "Nearly home. Play h7.",
    11: "One more step for the king. Play Kb3.",
    13: "Continuing to close in. Play Kc3.",
    15: "Same idea once more — the position holds however the king manoeuvres. Play Kb3.",
  },
  'd-file-pawn-on-the-4-rook-already-behind-19': {
    1: "Pushing on. Play d5.",
    3: "Check, forcing Black's king to react. Play d6+.",
    5: "Bringing the king up. Play Kf1.",
    7: "Nearly there. Play d7.",
    9: "Repositioning the rook, ready to escort the last step. Play Rd6.",
    11: "One more step for the king. Play Kg2.",
    13: "Continuing to close in. Play Kf2.",
    15: "Last king move before the pawn's escort is complete. Play Ke1.",
  },
  'g-file-pawn-on-the-4-rook-not-yet-behind-20': {
    1: "This time the rook starts on the wrong side of the pawn entirely — job one is getting it behind, not pushing straight away. Play Kc2.",
    3: "Repositioning the rook toward the pawn's file. Play Re1.",
    5: "Not quite the right square yet — trying another approach. Play Rh1.",
    7: "Back the other way. Play Re1.",
    9: "Now the rook's properly behind the pawn — from here it's the exact same technique as every other level. Play Re2.",
    11: "With the rook in place, the pawn finally moves. Play g5.",
    13: "One more step. Play g6.",
    15: "Nearly home — getting the rook behind first was the whole lesson. Play g7.",
  },
  'outrunning-the-cutoff': {
    1: "Last level, and it's the flip side of the lesson: your rook's already behind your own pawn, so Black's rook checking you from behind achieves nothing — just walk the king toward squares that escape check, and you'll outrun every one of them. Play Kf2.",
    3: "Stepping out of check while still moving toward the action — that's the whole trick. Play Ke1.",
    5: "Same idea again. Play Kd1.",
    7: "The pawn advances on its own, since the rook behind it needs no help. Play d6.",
    9: "Another check, another step that both escapes it and makes progress. Play Kc2.",
    11: "Continuing the walk. Play Kd3.",
    13: "One more step, closing in on the pawn's path. Play Ke4.",
    15: "Nearly there — every single check just pushed the king exactly where it needed to go anyway. Play Kf5.",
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
