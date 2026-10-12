#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/cutting-off-the-king.json.
 *
 * The mechanism: a rook placed on a file (or, in the rank-cutoff levels,
 * a rank) creates a wall the enemy king can never cross, because doing so
 * means walking into a square the rook attacks. Once that wall is up, the
 * king is permanently locked out of the action and the pawn can be
 * escorted home without interference. Levels 1-16 cut off a file
 * (vertical wall); Levels 17-20 cut off a rank (horizontal wall) instead —
 * same idea, rotated 90 degrees.
 *
 * Several levels (3, 10-15) open with Black still having a rook: White
 * gives a check that Black can only block with that rook, then captures
 * it — winning the exchange before the cutting-off technique even starts.
 * That's called out specifically where it happens, not folded into
 * generic "good move" text.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/cutting-off-the-king.json';

const REWRITES = {
  'file-cutoff-f-file-pawn-on-rank-3-gap-2--9': {
    1: "Welcome to Cutting Off the King — a rook on a file creates a wall the enemy king can never cross, because stepping onto that file means walking into check. Put the rook on g1 and Black's king is permanently locked out of the f-file; the pawn can march home with nobody able to interfere. Play Rg1.",
    3: "With the wall up, the pawn can finally get moving. Play f4.",
    5: "One more step — Black's king can only watch from behind the barrier. Play f5.",
    7: "Continuing on, completely undisturbed. Play f6.",
    9: "One square from queening. Play f7.",
    11: "Queens with check — the wall held the entire way. Play f8=Q+.",
  },
  'file-cutoff-e-file-pawn-on-rank-3-gap-3--20': {
    1: "Bringing the king up first, before worrying about the wall — there's no rush since Black's king hasn't even threatened to cross yet. Play Kf3.",
    3: "Now the rook goes up to build the barrier. Play Rg1.",
    5: "Wall's in place, so the pawn can start its march. Play e4.",
    7: "One more step, completely safe behind the cutoff. Play e5.",
    9: "Continuing on. Play e6.",
    11: "One square left. Play e7.",
    13: "Queens — Black's king never got anywhere near it. Play e8=Q.",
  },
  'file-cutoff-e-file-pawn-on-rank-3-gap-2--12': {
    1: "Here’s a skewer: the check sends the king away and leaves the rook on g8 exposed behind it. The king escapes; the rook misses the bus. Play Rg1+.",
    3: "The king has moved, exposing the rook on g8. Complete the skewer and collect it. Play Rxg8.",
    5: "With the material won and the file cut off, the pawn gets moving. Play e4.",
    7: "One more step, safely behind the wall. Play e5.",
    9: "Continuing on. Play e6.",
    11: "Repositioning the rook back to the cutting file after its detour. Play Rg1.",
    13: "One square from queening. Play e7.",
    15: "Queens — the exchange won at move one made all of this trivial. Play e8=Q.",
  },
  'file-cutoff-d-file-pawn-on-rank-3-gap-2--1': {
    1: "The rook doesn't need to sit still on the cutting file the whole time — sliding along it still keeps the wall up, since every square on that file is still covered. Play Rb1.",
    3: "Repositioning along the file, wall intact throughout. Play Rb4.",
    5: "Back the other way. Play Rb2.",
    7: "Still holding the line. Play Rb4.",
    9: "One more shuffle. Play Rb2.",
    11: "Bringing the king up now that the barrier's well established. Play Kc3.",
    13: "One more step forward. Play Kc4.",
    15: "Repositioning the rook to keep the wall solid before advancing further. Play Rb1.",
  },
  'file-cutoff-e-file-pawn-on-rank-3-gap-2--2': {
    1: "Testing a different square on the file first — the wall works from anywhere along it. Play Rh1.",
    3: "Bringing the king up to help escort the pawn later. Play Kd3.",
    5: "Repositioning the rook again, still holding the same file. Play Rb1.",
    7: "One more shuffle along the barrier. Play Rf1.",
    9: "With everything in place, the pawn starts moving. Play e4.",
    11: "Advancing the king too. Play Kd4.",
    13: "One more step for the pawn. Play e5.",
    15: "Continuing the march, completely unopposed. Play e6.",
  },
  'file-cutoff-c-file-pawn-on-rank-3-gap-2--3': {
    1: "Bringing the king up before touching the pawn — no rush needed with the wall already doing its job. Play Kb2.",
    3: "Now the pawn advances. Play c4.",
    5: "One more step. Play c5.",
    7: "Continuing on, Black's king still stuck behind the barrier. Play c6.",
    9: "Nearly home. Play c7.",
    11: "Repositioning the king slightly before the final push. Play Kb3.",
    13: "Check, just to tidy up before finishing. Play Rf1+.",
    15: "One more step toward the queening square. Play Kc4.",
  },
  'file-cutoff-f-file-pawn-on-rank-3-gap-2--4': {
    1: "Bringing the king across first. Play Ke2.",
    3: "One more step. Play Ke3.",
    5: "Now the rook takes up the cutting file. Play Rh1.",
    7: "With the wall up, the pawn can move. Play f4.",
    9: "Repositioning the rook along the same file — the barrier holds no matter where on it the rook sits. Play Rh5.",
    11: "One more push for the pawn. Play f5.",
    13: "Advancing the king to help finish. Play Ke4.",
    15: "Shifting the rook back to keep everything tidy. Play Rh1.",
  },
  'file-cutoff-d-file-pawn-on-rank-3-gap-2--7': {
    1: "Pushing the pawn straight away — the barrier isn't even needed yet, since Black's king can't get anywhere near it. Play d4.",
    3: "Bringing the king up to help. Play Kc3.",
    5: "One more push. Play d5.",
    7: "Now the rook slides over to build the wall properly. Play Ra1.",
    9: "Pawn keeps going, completely safe. Play d6.",
    11: "One square left. Play d7.",
    13: "Advancing the king for the finish. Play Kd4.",
    15: "One more repositioning to keep the rook useful. Play Rc1.",
  },
  'file-cutoff-c-file-pawn-on-rank-3-gap-2--8': {
    1: "Bringing the king up first, in no particular hurry. Play Kd3.",
    3: "One more step. Play Kd4.",
    5: "Continuing to centralise. Play Ke4.",
    7: "Only now does the rook take up the cutting file — everything before this was just getting the king in position first. Play Ra1.",
    9: "Repositioning further along the wall. Play Rf1.",
    11: "One more shift, same barrier held throughout. Play Rh1.",
    13: "With the king well placed and the wall solid, the pawn finally moves. Play c4.",
    15: "Advancing the king to escort it home. Play Kd5.",
  },
  'file-cutoff-d-file-pawn-on-rank-3-gap-2--11': {
    1: "This check skewers the king against the rook on f8. Once the king moves, the rook is yours. Play Rf1+.",
    3: "The king stepped away, so finish the skewer and take the rook on f8. Play Rxf8.",
    5: "Repositioning to hold the cutting file properly. Play Rf2.",
    7: "With the material won and the wall up, the pawn gets moving. Play d4.",
    9: "One more push. Play d5.",
    11: "Bringing the rook back up the file to keep the barrier active further along. Play Rf8.",
    13: "Pawn keeps going, completely unopposed. Play d6.",
    15: "One square left. Play d7.",
  },
  'file-cutoff-c-file-pawn-on-rank-3-gap-2--13': {
    1: "This check lines up a skewer: the king must move while the rook waits behind it on e8. Play Re1+.",
    3: "Black's king grabs the pawn instead of losing the rook outright — a fair trade, and the position's still winning either way. Play c4+.",
    5: "Capturing the rook now that it's undefended. Play Rxe8.",
    7: "Repositioning to hold the file. Play Re1.",
    9: "Bringing the king up to help finish, since the pawn's gone but the extra rook is more than enough material. Play Kc3.",
    11: "One more step. Play Re3.",
    13: "Continuing to close in. Play Rd3.",
    15: "Advancing the king for the final phase. Play Kd4.",
  },
  'file-cutoff-d-file-pawn-on-rank-3-gap-2--15': {
    1: "Same trick again — the check wins the rook next move. Play Rf1+.",
    3: "Taking what was offered. Play Rxf8.",
    5: "Repositioning to cut off the file properly. Play Rf4.",
    7: "With the exchange won, the pawn can start moving. Play d4.",
    9: "Shifting the rook to keep the wall active in the right place. Play Rf2.",
    11: "Bringing the king up to help escort. Play Kc3.",
    13: "One more step for the king. Play Kc4.",
    15: "Repositioning the rook once more, wall intact the whole way. Play Rd2.",
  },
  'file-cutoff-e-file-pawn-on-rank-3-gap-2--16': {
    1: "Same idea one more time — the check wins material before the real technique even begins. Play Rg1+.",
    3: "Capturing the rook. Play Rxg8.",
    5: "Repositioning the rook further along the file. Play Rh8.",
    7: "One more shift. Play Ra8.",
    9: "Bringing the rook back to hold the cutting file properly. Play Ra1.",
    11: "Another adjustment along the same wall. Play Rf1.",
    13: "One more shift before the pawn gets moving. Play Rg1.",
    15: "With everything in place, the pawn finally advances. Play e4.",
  },
  'file-cutoff-f-file-pawn-on-rank-3-gap-2--17': {
    1: "Winning the rook first, as before. Play Rh1+.",
    3: "Taking it. Play Rxh8.",
    5: "Repositioning along the cutting file. Play Rh4.",
    7: "Another shift, wall still solid. Play Rb4.",
    9: "One more adjustment. Play Rb8.",
    11: "Bringing the king up to help, now that the material's won and the barrier's secure. Play Ke3.",
    13: "One more step. Play Ke2.",
    15: "Final repositioning of the rook before the pawn gets going. Play Rb2.",
  },
  'file-cutoff-f-file-pawn-on-rank-3-gap-2--18': {
    1: "Same exchange-winning check as the last several levels. Play Rd1+.",
    3: "Capturing the rook. Play Rxd8.",
    5: "Repositioning to a more useful square on the same file. Play Rh8.",
    7: "Bringing it back to hold the cutting file directly. Play Rh1.",
    9: "Advancing the king now that everything's secure. Play Ke2.",
    11: "One more step. Play Kd3.",
    13: "Shifting the rook slightly. Play Rf1.",
    15: "One more adjustment before the pawn moves. Play Rf2.",
  },
  'file-cutoff-d-file-pawn-on-rank-3-gap-3--19': {
    1: "Straight to the cutting file this time, no material to win first. Play Rc1.",
    3: "Bringing the king up. Play Ke3.",
    5: "Repositioning the rook further along the wall, toward the action. Play Rc5.",
    7: "Back to a more central square on the file. Play Rc2.",
    9: "Advancing the king further. Play Ke4.",
    11: "Sliding the rook up the file again — it can go almost anywhere on it and the wall holds just the same. Play Rc8.",
    13: "One more repositioning. Play Rg8.",
    15: "Back to a useful square before the pawn finally gets moving. Play Rg2.",
  },
  'rank-cutoff-d-file-pawn-on-rank-2-gap-2--5': {
    1: "This time the wall runs along a rank instead of a file — same idea, rotated: Black's king can't cross this rank without walking into the rook. Play Re4.",
    3: "Sliding along the rank; the barrier holds from any square on it. Play Rg4.",
    5: "Back the other way. Play Re4.",
    7: "Repositioning to a more central square on the same rank. Play Re2.",
    9: "Bringing the king across, now that the wall's solid. Play Kc2.",
    11: "One more shift along the rank. Play Re5.",
    13: "With everything in place, the pawn finally moves. Play d4.",
    15: "Repositioning the rook once more before escorting the pawn home. Play Re2.",
  },
  'rank-cutoff-e-file-pawn-on-rank-2-gap-2--6': {
    1: "Check first, along the rank that's about to become the barrier. Play Rg6+.",
    3: "Repositioning after the check, still on the cutting rank. Play Rh6.",
    5: "Sliding further along it. Play Rh4.",
    7: "One more shift. Play Ra4.",
    9: "Another adjustment — the wall holds no matter where on the rank the rook sits. Play Rf4.",
    11: "Repositioning to a more useful square. Play Rf1.",
    13: "With the barrier well established, the pawn moves. Play e4.",
    15: "One more push. Play e5.",
  },
  'rank-cutoff-c-file-pawn-on-rank-2-gap-2--10': {
    1: "Rook goes to the cutting rank straight away. Play Ra4.",
    3: "Bringing the king up. Play Kd1.",
    5: "Repositioning along the rank, still holding the wall. Play Ra5.",
    7: "Check, tidying up the position slightly. Play Ra7+.",
    9: "Sliding to a different square on the rank. Play Rh7.",
    11: "Advancing the king further. Play Ke1.",
    13: "One more step. Play Ke2.",
    15: "Repositioning the rook once more before the pawn's escort begins in earnest. Play Rh1.",
  },
  'rank-cutoff-d-file-pawn-on-rank-2-gap-3--14': {
    1: "Rook straight to the cutting rank. Play Rf5.",
    3: "Sliding along it. Play Rb5.",
    5: "With the wall up, the pawn can move. Play d3.",
    7: "One more repositioning on the rank. Play Rg5.",
    9: "Bringing the king across. Play Kc1.",
    11: "One more step. Play Kd1.",
    13: "Shifting the rook again — still the same barrier, wherever it sits on the rank. Play Rh5.",
    15: "Final adjustment before the pawn's escort continues. Play Rh1.",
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
