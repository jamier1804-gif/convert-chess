#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for static/courses/short-side-defense.json.
 *
 * Every level opens the same way: Black has left a rook hanging, so White
 * grabs it for free (Rxa1/Rxa2/Rxh3). That collapses the game into a
 * classic Rook vs Pawn ending — but Stockfish confirms (checked at depth
 * 20-24 across every ply of every sampled line) the eval never leaves
 * 0.00. Grabbing the free rook doesn't win, because Black's king already
 * reached a square where it can escort its own pawn home no matter what
 * checks or cut-off tries White's rook throws at it. That "free material
 * doesn't actually help" twist is the whole point of the course, and
 * Level 1's opener explains it directly.
 *
 * The "short side / long side" idea named in the course title is real
 * rook-vs-pawn theory (the side of the board with fewer files to the
 * edge is cramped for a checked king; the far side has more room), but
 * I only assert a directional claim in text where I actually verified
 * the king's escape ran that way (Level 1) — everywhere else the checks
 * are described concretely (what happens, not which side it favours)
 * rather than forcing an unverified geometric claim onto every move.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'static/courses/short-side-defense.json';

const REWRITES = {
  'd-file-defending-king-rook-confined-to-t-1': {
    1: "Welcome to Short-Side Defense — Black's rook on a1 is simply hanging, so take it for free. But don't celebrate yet: what's left is a lone rook against a king-and-pawn team that's already well organised, and grabbing material doesn't always mean winning. Play Rxa1.",
    3: "Check, using the rook actively while there's still a chance to disrupt Black's king. Play Re1+.",
    5: "Bringing your own king in — a rook alone often can't stop a pawn that already has its king's full support, so the king needs to join the fight too. Play Kg7.",
    7: "Continuing to march the king toward the action. Play Kf7.",
    9: "Still closing in, though Black's king is calmly escorting the pawn forward regardless. Play Ke6.",
    11: "Repositioning the rook to try a check from a different angle. Play Rh1.",
    13: "One more step for the king. Play Kd5.",
    15: "Check — but with open squares on this side of the pawn, Black's king can step aside and come straight back to its job. Play Rh3+.",
  },
  'c-file-defending-king-rook-confined-to-t-2': {
    1: "Same idea on a different file — the stray rook is free to take, but Black's king already reached a good square to shepherd its own pawn, so this may hold as a draw regardless. Play Rxa1.",
    3: "Heading toward the corner to bring the king into the game. Play Kh8.",
    5: "Repositioning the rook, looking for a useful checking angle. Play Rh1.",
    7: "Bringing the king further across the board. Play Kg8.",
    9: "Check along the file — Black's king simply steps aside and returns to the pawn, since nothing here forces it away for good. Play Rd1+.",
    11: "Trying a cut-off along the d-file instead. Play Rd6.",
    13: "Shifting the rook onto the pawn's own file. Play Rc6.",
    15: "One more step for the king. Play Kg7.",
  },
  'c-file-defending-king-rook-confined-to-t-3': {
    1: "Free rook, taken — now it's rook and king against a well-escorted pawn, which is a much tougher nut to crack than the material count suggests. Play Rxa1.",
    3: "Heading toward the corner with the king. Play Kf8.",
    5: "One more step in. Play Kg7.",
    7: "Repositioning the rook along the back rank. Play Ra8.",
    9: "Shifting the rook to a different file, probing for a way in. Play Rf8.",
    11: "Bringing the rook down to try a cut-off closer to the pawn. Play Rf1.",
    13: "Continuing to bring the king toward the centre. Play Kf6.",
    15: "One more step for the king. Play Ke5.",
  },
  'e-file-defending-king-rook-confined-to-t-4': {
    1: "Grab the loose rook — but a lone rook against a pawn that already has king support in front of it is a well-known way to end up with nothing to show for the extra material. Play Rxa1.",
    3: "Repositioning the rook to a more useful rank. Play Ra7.",
    5: "Bringing the king in to help. Play Kg7.",
    7: "Cutting along the e-file to restrict Black's king. Play Re7.",
    9: "One more step for the king. Play Kg6.",
    11: "Check, using the rook actively rather than just holding the cut-off. Play Rf7+.",
    13: "Back to the cut-off file after the check achieves nothing lasting. Play Re7.",
    15: "Continuing to bring the king closer. Play Kf6.",
  },
  'd-file-defending-king-rook-confined-to-t-5': {
    1: "Same story again: take the free rook, but don't expect the extra material to translate into an easy win against a pawn this well escorted. Play Rxa1.",
    3: "Check, testing Black's king immediately. Play Re1+.",
    5: "Repositioning to try a different checking line. Play Rh1.",
    7: "Shifting the rook onto the pawn's file to press from behind. Play Rd1.",
    9: "Bringing the king in to help, since the rook alone hasn't managed to slow the pawn down. Play Kg7.",
    11: "Continuing to march the king across. Play Kf6.",
    13: "One more step. Play Ke5.",
    15: "Repositioning the rook once more, still searching for a way to break through. Play Ra1.",
  },
  'e-file-defending-king-rook-confined-to-t-6': {
    1: "Take the loose rook — the real test starts now, seeing whether the rook and king together can actually catch a pawn this far along with its own king already shepherding it. Play Rxa1.",
    3: "Check right away. Play Rf1+.",
    5: "Cutting off Black's king along the f-file. Play Rf6.",
    7: "Shifting the cut-off to the e-file instead. Play Re6.",
    9: "Bringing the king in to help press the point. Play Kg7.",
    11: "One more step for the king. Play Kf6.",
    13: "Continuing to manoeuvre for a way through. Play Kg7.",
    15: "Repositioning again. Play Kg6.",
  },
  'c-file-defending-king-rook-confined-to-t-7': {
    1: "Free rook, taken — now the real question is whether rook and king together can catch up to a pawn that already has its own king in support. Play Rxa1.",
    3: "Bringing the king in to help. Play Kg7.",
    5: "Repositioning the rook to try a cut-off on the pawn's own file. Play Rc1.",
    7: "Shifting to a different file, probing for a better angle. Play Rh1.",
    9: "Sliding the rook down the h-file to attack from behind. Play Rh6.",
    11: "Continuing to reposition along the same file. Play Rh5.",
    13: "One more shift, still hunting for a way in. Play Rh7.",
    15: "Bringing the king further across. Play Kg8.",
  },
  'c-file-defending-king-rook-confined-to-t-8': {
    1: "Take the free rook — with Black's king already well placed to escort its own pawn, the win (if there is one) will have to be earned move by move, not handed over by the extra material. Play Rxa2.",
    3: "Repositioning the rook onto a fresh file. Play Rh2.",
    5: "Check, using the rook actively. Play Rh5+.",
    7: "Sliding along the same file, still probing. Play Rh6.",
    9: "One more shift. Play Rh7.",
    11: "Check again, this time from behind. Play Rc7+.",
    13: "Bringing the king across to help. Play Kf8.",
    15: "Continuing to march the king in. Play Kf7.",
  },
  'c-file-defending-king-rook-confined-to-t-10': {
    1: "Grab the loose rook — the resulting rook-vs-pawn fight is the real lesson, and it's far closer than the material difference makes it look. Play Rxa2.",
    3: "Repositioning to the back rank. Play Ra8.",
    5: "Bringing the king toward the action. Play Kh7.",
    7: "Shifting the rook to cut off the pawn's file directly. Play Rc8.",
    9: "Continuing to march the king in. Play Kg8.",
    11: "One more step toward the corner. Play Kh8.",
    13: "Repositioning the rook again, still searching for a break-in point. Play Rf8.",
    15: "Shifting once more. Play Rd8.",
  },
  'f-file-defending-king-rook-confined-to-t-11': {
    1: "Take the free rook — now it's a straightforward-looking rook-vs-pawn position that's anything but straightforward once Black's king is already in support. Play Rxa2.",
    3: "Check right away, using the rook actively. Play Rg2+.",
    5: "Bringing the king in to help chase the pawn down. Play Kg7.",
    7: "One more step. Play Kf6.",
    9: "Repositioning the rook to a new attacking square. Play Rg5.",
    11: "Continuing to bring the king across. Play Ke7.",
    13: "One more step for the king. Play Kf6.",
    15: "Check again, still probing for a way through. Play Rh5+.",
  },
  'e-file-defending-king-rook-confined-to-t-12': {
    1: "Free rook, taken — the pawn's already advanced with its king close by, so this is the real test of whether a lone rook can actually stop it in time. Play Rxa3.",
    3: "Repositioning the rook to a more useful rank. Play Ra7.",
    5: "Bringing the king in. Play Kg7.",
    7: "Cutting along the e-file. Play Re7.",
    9: "One more step for the king. Play Kf6.",
    11: "Shifting the cut-off closer to the pawn. Play Re6.",
    13: "Repositioning again after the cut-off doesn't quite land. Play Re7.",
    15: "Continuing to bring the king across. Play Kf5.",
  },
  'e-file-defending-king-rook-confined-to-t-13': {
    1: "This time Black's own rook was hanging on h3 instead — take it, and the same story plays out: a lone rook chasing a pawn that's already got its king for company. Play Rxh3.",
    3: "Heading for the corner with the king. Play Ka7.",
    5: "One more step. Play Kb7.",
    7: "Repositioning the rook to attack the pawn from a fresh angle. Play Rh5.",
    9: "Shifting again, still hunting for a way in. Play Rh3.",
    11: "Bringing the king across to help instead. Play Kc6.",
    13: "Cutting the rook onto the pawn's own file. Play Ra3.",
    15: "One more shift, keeping the pressure on. Play Ra1.",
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
