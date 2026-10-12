#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/vancura-position.json.
 *
 * The mechanism: down a pawn, the defending rook attacks it from the SIDE
 * — sitting on the same rank as the pawn, a few files away — rather than
 * trying to blockade it from in front or behind. Because the rook is on
 * that rank, the enemy king can never walk up to shield the pawn without
 * stepping into a check; every attempt to organise the pawn's escort gets
 * interrupted. That's what holds the draw despite the material deficit.
 * Levels vary the file and how far the pawn's already advanced (5th/6th/
 * 7th rank), but the same rook-on-the-rank idea runs through all of them.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/vancura-position.json';

const REWRITES = {
  'e-file-pawn-on-the-6th-typical-attacking-1': {
    1: "Welcome to The Vancura Defense — down a pawn, but the rook attacks it from the side instead of trying to block it head-on. Sitting on the same rank as the pawn means any attempt by Black's king to shield it walks straight into a check. Play Kg2.",
    3: "Tidying up the king's position while the rook holds the side-attack. Play Kf1.",
    5: "One more step. Play Ke2.",
    7: "Continuing to stay active and central. Play Kf3.",
    9: "Sidestepping a check — Black's rook is just spending checks without making real progress. Play Ke2.",
    11: "Another check to answer. Play Ke3.",
    13: "One more. Play Kd2.",
    15: "Repositioning the rook along the rank — it can shift files and the side-attack still holds. Play Rb4.",
  },
  'e-file-pawn-on-the-7th-about-to-queen-at-2': {
    1: "The pawn's already on the 7th here, about as far advanced as it gets — the side-attack still works exactly the same way. Play Kg1.",
    3: "Sidestepping the check. Play Kf2.",
    5: "Repositioning the rook, still attacking along the pawn's rank. Play Rb1.",
    7: "Shifting to keep the pressure on from behind the pawn's own rook. Play Rb8.",
    9: "One more repositioning. Play Ra8.",
    11: "Continuing to hold the rank. Play Rb8.",
    13: "Shifting again — the exact square matters less than staying on the right rank. Play Rb6.",
    15: "Repositioning once more to keep the defence solid. Play Rb1.",
  },
  'd-file-pawn-on-the-6th-typical-attacking-3': {
    1: "Same idea on a different file — tidying up the king first while the rook holds the side-attack. Play Kb1.",
    3: "One more step. Play Kc2.",
    5: "Continuing to centralise. Play Kc3.",
    7: "Sidestepping a check. Play Kc2.",
    9: "One more step for the king. Play Kd2.",
    11: "Repositioning the rook along the attacking rank. Play Rg2.",
    13: "Shifting further along it. Play Rg4.",
    15: "One more repositioning, still holding the same idea. Play Re4.",
  },
  'd-file-pawn-on-the-7th-about-to-queen-at-4': {
    1: "Pawn on the 7th this time — the technique doesn't change at all. Play Kb1.",
    3: "Repositioning the rook to keep attacking from the side. Play Rg7.",
    5: "Bringing the king across. Play Kc2.",
    7: "Repositioning the rook again, same rank held throughout. Play Rg5.",
    9: "One more shift. Play Rg2.",
    11: "Continuing to hold the position. Play Rg1.",
    13: "Repositioning once more. Play Rg7.",
    15: "One more shift, still solid. Play Rg4.",
  },
  'c-file-pawn-on-the-5th-earlier-attacking-6': {
    1: "This time the pawn's earlier in its journey, still on the 5th — the same side-attack idea works just as well this early. Play Kb2.",
    3: "Check, using the rook actively rather than just sitting still. Play Rg4+.",
    5: "Repositioning along the attacking rank. Play Rg3.",
    7: "Shifting further along it. Play Rh3.",
    9: "Continuing to hold the same rank. Play Rh6.",
    11: "Bringing the king across too. Play Kc2.",
    13: "Check, keeping the pressure up. Play Rh4+.",
    15: "Repositioning once more. Play Rh2.",
  },
  'c-file-pawn-on-the-6th-typical-attacking-5': {
    1: "Tidying up the king first. Play Kb2.",
    3: "Repositioning the rook along the attacking rank. Play Rg2.",
    5: "Shifting further. Play Rg3.",
    7: "Continuing to hold the rank from a useful square. Play Rg5.",
    9: "One more shift. Play Rg7.",
    11: "Back to a central square on the same rank. Play Rg3.",
    13: "Bringing the king across. Play Ka3.",
    15: "Repositioning the rook once more. Play Rg1.",
  },
  'c-file-pawn-on-the-7th-about-to-queen-at-7': {
    1: "Tidying up the king. Play Kb2.",
    3: "Repositioning the rook to keep the side-attack active. Play Rh7.",
    5: "Bringing the king a little closer. Play Kb3.",
    7: "One more step. Play Kb4.",
    9: "Check, using the rook actively. Play Rh6+.",
    11: "Repositioning along the rank. Play Rh1.",
    13: "Check again, still holding the same idea. Play Rd1+.",
    15: "Repositioning once more. Play Rg1.",
  },
  'f-file-pawn-on-the-6th-typical-attacking-8': {
    1: "Tidying up the king first. Play Kg2.",
    3: "Check, using the rook actively rather than just holding still. Play Rb5+.",
    5: "Repositioning along the rank. Play Rc5.",
    7: "Bringing the king across. Play Kf1.",
    9: "Check, keeping the pressure on. Play Rc3+.",
    11: "Repositioning once more. Play Rc1.",
    13: "Check again. Play Rc4+.",
    15: "Shifting the rook along the rank one more time. Play Ra4.",
  },
  'b-file-pawn-on-the-5th-earlier-attacking-11': {
    1: "Tidying up the king. Play Ka2.",
    3: "Check, using the rook actively while the pawn's still relatively early in its journey. Play Rg4+.",
    5: "Repositioning along the rank. Play Rh4.",
    7: "Bringing the king across. Play Kb1.",
    9: "Check, keeping the pressure up. Play Rh3+.",
    11: "Continuing to hold the position. Play Kb2.",
    13: "One more step for the king. Play Kb3.",
    15: "Repositioning the rook once more. Play Rh1.",
  },
  'b-file-pawn-on-the-6th-typical-attacking-9': {
    1: "Tidying up the king. Play Kb2.",
    3: "Check, from the side as always. Play Rg5+.",
    5: "Another check. Play Rg4+.",
    7: "One more. Play Rg5+.",
    9: "Repositioning along the rank. Play Rg3.",
    11: "Shifting to a different file on the same rank. Play Rf3.",
    13: "Check, still holding the idea. Play Ra3+.",
    15: "Repositioning once more. Play Rf3.",
  },
  'b-file-pawn-on-the-6th-typical-attacking-10': {
    1: "Tidying up the king. Play Kb2.",
    3: "Bringing the king closer to the action. Play Kc3.",
    5: "Check, using the rook actively. Play Rg5+.",
    7: "One more step for the king. Play Kc4.",
    9: "Sidestepping the check that comes back. Play Kc3.",
    11: "Continuing to hold the position. Play Kb3.",
    13: "Repositioning the rook along the rank. Play Rg2.",
    15: "One more shift. Play Rc2.",
  },
  'b-file-pawn-on-the-7th-about-to-queen-at-12': {
    1: "Pawn's already on the 7th — same idea, same result. Play Kb2.",
    3: "Repositioning the rook to keep the side-attack active. Play Rh7.",
    5: "Shifting along the rank. Play Rh5.",
    7: "One more shift. Play Rh2.",
    9: "Bringing the king across. Play Kc2.",
    11: "Repositioning once more. Play Rh6.",
    13: "Bringing the king back. Play Kb2.",
    15: "One more shift for the rook. Play Rh1.",
  },
  'b-file-pawn-on-the-7th-about-to-queen-at-13': {
    1: "Repositioning the rook to start the side-attack. Play Rg4.",
    3: "Tidying up the king. Play Kb2.",
    5: "Check, using the rook actively. Play Rg5+.",
    7: "Another check. Play Rg4+.",
    9: "Repositioning along the rank. Play Rg3.",
    11: "Shifting further. Play Rg7.",
    13: "Bringing the king across. Play Ka3.",
    15: "One more step, holding the position steady. Play Kb4.",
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
