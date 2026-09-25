#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for static/courses/philidor-position.json.
 *
 * Two related but distinct ideas share this course:
 *
 * Level 1 is the genuine, classic Philidor defense: hold the defending
 * king off the position with your rook, meeting side-checks by walking
 * the king toward them (same idea as the Lucena course's side-check
 * levels) rather than letting the enemy king ever organise real progress.
 *
 * Levels 2-21 open by capturing Black's rook outright (Rxh1/Rxa1) — which
 * looks like winning a whole rook for free, but what's left (a lone rook
 * against a pawn that's already advanced and shielded by its own king) is
 * its own genuine endgame category: Rook vs Pawn. A lone rook often can't
 * stop such a pawn, because capturing a king-guarded pawn just hands the
 * rook straight back, and checks alone don't stop promotion forever if
 * the attacking king is too far away to help. The level names track how
 * far the pawn already is (4th/5th/6th rank) at the moment the material
 * simplifies — the more advanced it already is, the harder the draw.
 *
 * Level 22 is the rook-pawn version of the same third-rank idea, echoing
 * the rook-pawn exceptions from earlier courses.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'static/courses/philidor-position.json';

const REWRITES = {
  'third-rank-defense': {
    1: "Welcome to The Philidor Position — the key drawing technique when your king can't stop a pawn, but your rook can hold the position instead. Keep the enemy king from crossing your side of the board, and meet any checks by walking your own king toward them rather than running. Play Kf1.",
    3: "Sidestepping the check by walking toward the checking rook, not away from it. Play Kf2.",
    5: "Repositioning the rook to increase the pressure, since Black's pawn hasn't managed to advance at all yet. Play Ra7.",
    7: "Continuing to hold the position — Black's king hasn't found a way through. Play Ke3.",
    9: "Another side-check, another sidestep. Play Kf2.",
    11: "Same idea again. Play Kf3.",
    13: "And again — these checks are just costing Black tempo, not making progress. Play Ke2.",
    15: "Shifting the rook to keep the pressure on from a different angle. Play Rh7.",
  },
  'e-file-pawn-still-on-the-4th-early-defen-3': {
    1: "Capturing the rook looks like winning material outright, but what's left is its own genuine puzzle: a lone rook against a pawn that's still fairly far back, with its own king right there to shield it. Play Rxh1.",
    3: "Repositioning to keep the pawn boxed in from behind. Play Rh3.",
    5: "One more shift. Play Rh4.",
    7: "Cutting off the pawn's file entirely. Play Rf4.",
    9: "Bringing the king across — it's a long way off, and that distance is exactly the problem. Play Kf7.",
    11: "Repositioning the rook once more. Play Rf1.",
    13: "Continuing to bring the king closer. Play Kf8.",
    15: "One more shift for the rook, still holding the pawn back for now. Play Rd1.",
  },
  'e-file-pawn-still-on-the-4th-early-defen-4': {
    1: "Same idea — capture the rook, then find out whether the lone rook can actually stop this pawn alone. Play Rxh1.",
    3: "Bringing the king in, since the rook alone won't be enough if the king can't help in time. Play Ke6.",
    5: "One more step. Play Kd5.",
    7: "Repositioning the rook as the pawn advances. Play Rb1.",
    9: "Continuing to close the distance with the king. Play Ke4.",
    11: "One more step, right up close to the action now. Play Kf4.",
  },
  'e-file-pawn-on-the-5th-typical-defending-1': {
    1: "Capturing the rook, same as always — the real test starts now, with the pawn already a rank further advanced than the last couple of levels. Play Rxh1.",
    3: "Bringing the king in immediately; there's less time to spare with the pawn this far along. Play Kd7.",
    5: "Check, using the rook actively while the king continues closing in. Play Rf1+.",
    7: "Repositioning to keep pressure on the pawn's path. Play Rf5.",
    9: "Continuing to bring the king closer. Play Ke6.",
    11: "Another check. Play Rd5+.",
    13: "Shifting the rook once more. Play Re5.",
    15: "One more step for the king — every tempo matters this close to the pawn's goal. Play Ke7.",
  },
  'e-file-pawn-on-the-5th-typical-defending-2': {
    1: "Bringing the king in first this time, before worrying about the rook trade. Play Kf6.",
    3: "Check, forcing a reaction while the king closes in. Play Re1+.",
    5: "Continuing toward the pawn. Play Kf7.",
    7: "Capturing the rook now that the king's close enough to actually make the resulting position matter. Play Kxe8.",
    9: "One more step. Play Ke7.",
    11: "Closing right in on the pawn. Play Kf6.",
    13: "Nearly there. Play Ke5.",
    15: "Repositioning the rook for the final phase. Play Ra1.",
  },
  'e-file-pawn-already-on-the-6th-critical--5': {
    1: "The pawn's already on the 6th rank here — about as far advanced as this course gets, and correspondingly the hardest version to hold. Play Re3+.",
    3: "Repositioning the rook, watching Black's reply carefully. Play Re1.",
    5: "Another check. Play Rd1+.",
    7: "One more. Play Re1+.",
    9: "Capturing the pawn directly, since the king's finally close enough to make that safe. Play Rxe6.",
    11: "Bringing the king in to help finish. Play Kd6.",
    13: "Repositioning the rook. Play Re5.",
    15: "One more step for the king. Play Kc7.",
  },
  'e-file-pawn-already-on-the-6th-critical--6': {
    1: "Check first, before the king commits to capturing the advanced pawn. Play Rb5+.",
    3: "Capturing the pawn now that it's safe to do so. Play Kxe6.",
    5: "Bringing the king further in. Play Ke7.",
    7: "One more step. Play Kd8.",
    9: "Repositioning the rook to help control the board. Play Rd5.",
    11: "Continuing to close the position down. Play Ra5.",
    13: "Check, tightening the net. Play Ra4+.",
    15: "One more repositioning before the position's fully settled. Play Ra1.",
  },
  'e-file-pawn-already-on-the-6th-critical--7': {
    1: "Check first, same idea as the last level. Play Ra5+.",
    3: "Capturing the advanced pawn now that it's safe. Play Kxe6.",
    5: "One more step for the king. Play Kd6.",
    7: "Check, using the rook actively. Play Ra4+.",
    9: "Repositioning. Play Ra1.",
    11: "Continuing to close in. Play Kd5.",
    13: "One more step. Play Ke6.",
    15: "Bringing the king back to keep control of the position. Play Kd6.",
  },
  'e-file-pawn-already-on-the-6th-critical--8': {
    1: "Check before capturing, same pattern as before. Play Ra5+.",
    3: "Taking the pawn now that it's safe. Play Kxe6.",
    5: "One more step for the king. Play Ke7.",
    7: "Repositioning the rook. Play Ra6.",
    9: "Continuing to close in. Play Ra3.",
    11: "Bringing the king further across. Play Kd7.",
    13: "Check, tightening the position. Play Ra5+.",
    15: "One more step for the king. Play Kc7.",
  },
  'd-file-pawn-already-on-the-6th-critical--9': {
    1: "Check to disrupt Black's king before dealing with the pawn. Play Rd1+.",
    3: "Bringing the king in. Play Ke6.",
    5: "One more step. Play Kf6.",
    7: "Capturing the pawn now that it's safe to do so. Play Rxd6.",
    9: "Continuing to close the position down. Play Ke6.",
    11: "Repositioning the rook. Play Rd1.",
    13: "One more step for the king. Play Kd7.",
    15: "Final repositioning before the position's settled. Play Ra1.",
  },
  'c-file-pawn-still-on-the-4th-early-defen-11': {
    1: "Capturing the rook, pawn still fairly far back so there's time to work with. Play Rxa1.",
    3: "Bringing the king in. Play Kc7.",
    5: "One more step. Play Kc6.",
    7: "Repositioning the rook as the pawn starts to advance. Play Rf1.",
    9: "Continuing to close in with the king. Play Kb6.",
    11: "One more step. Play Kc6.",
    13: "Closing right in on the pawn's path. Play Kd5.",
    15: "One more step before the position resolves. Play Kd4.",
  },
  'c-file-pawn-on-the-5th-typical-defending-10': {
    1: "Capturing the rook, pawn a rank further along than the last level. Play Rxa1.",
    3: "Bringing the king in without delay. Play Kd6.",
    5: "Repositioning the rook to help control the pawn's path. Play Rc1.",
    7: "Continuing to close the distance. Play Kd5.",
    9: "One more step, right up close now. Play Kd4.",
    11: "Repositioning the rook for the final phase. Play Rh1.",
  },
  'c-file-pawn-already-on-the-6th-critical--12': {
    1: "Bringing the king in first, since the pawn's already deep and there's a rook still on the board to deal with too. Play Kb7.",
    3: "Check, while continuing to close in. Play Rg5+.",
    5: "Another check. Play Rg6+.",
    7: "Capturing the pawn now that the position allows it. Play Rxc6.",
    9: "Repositioning after the capture, king still nearby. Play Kc7.",
    11: "One more step. Play Kd7.",
    13: "Repositioning the rook. Play Rc7.",
    15: "Continuing to close the position down. Play Ra7.",
  },
  'c-file-pawn-already-on-the-6th-critical--13': {
    1: "Check first, same pattern as the deeper levels. Play Rg5+.",
    3: "Capturing the pawn once it's safe. Play Kxc6.",
    5: "Check, using the rook actively. Play Rb5+.",
    7: "Another check. Play Rc5+.",
    9: "Repositioning. Play Rc2.",
    11: "Continuing to close things down. Play Rg2.",
    13: "One more step for the king. Play Kd5.",
    15: "Last repositioning before the position settles. Play Kd4.",
  },
  'c-file-pawn-already-on-the-6th-critical--14': {
    1: "Check to disrupt things first. Play Rh5+.",
    3: "Another check, still holding off on the capture. Play Rh4+.",
    5: "Now it's safe to take the pawn. Play Kxc6.",
    7: "Check, keeping the pressure on. Play Rh5+.",
    9: "Repositioning. Play Rh3.",
    11: "One more shift, cutting off more of the board. Play Rh8.",
    13: "Bringing the king back to help finish. Play Kd7.",
    15: "One more check to close things out. Play Rh5+.",
  },
  'f-file-pawn-still-on-the-4th-early-defen-16': {
    1: "Capturing the rook, plenty of time left with the pawn this far back. Play Rxh1.",
    3: "Repositioning to keep the pawn boxed in. Play Rh5.",
    5: "Cutting off the pawn's own file. Play Rf5.",
    7: "Bringing the king across. Play Kf6.",
    9: "One more step. Play Ke5.",
    11: "Capturing the pawn outright now that it's safe. Play Rxf2+.",
    13: "Bringing the king in to finish. Play Kf4.",
    15: "One more step to close things out. Play Kg4.",
  },
  'f-file-pawn-on-the-5th-typical-defending-15': {
    1: "Capturing the rook, pawn a rank further along than the last level. Play Rxh1.",
    3: "Bringing the king in right away. Play Kg7.",
    5: "One more step. Play Kf7.",
    7: "Continuing to close in. Play Kg6.",
    9: "Repositioning the rook to keep the pressure on. Play Rd1.",
    11: "One more step for the king. Play Kh5.",
    13: "Repositioning the rook again. Play Ra1.",
    15: "Closing right in for the finish. Play Kg6.",
  },
  'f-file-pawn-already-on-the-6th-critical--17': {
    1: "Check first, before dealing with the advanced pawn. Play Ra5+.",
    3: "Capturing it, now that it's safe. Play Kxf6.",
    5: "Check, keeping the pressure up. Play Ra4+.",
    7: "Another check. Play Ra3+.",
    9: "Repositioning. Play Ra1.",
    11: "Bringing the king back to help finish. Play Kg7.",
    13: "One more step. Play Kf6.",
    15: "Continuing to close down the position. Play Ke6.",
  },
  'b-file-pawn-on-the-5th-typical-defending-18': {
    1: "Capturing the rook, same idea as always. Play Rxa1.",
    3: "Bringing the king in without delay. Play Ka7.",
    5: "One more step. Play Kb6.",
    7: "Repositioning the rook. Play Rh1.",
    9: "Closing right in on the pawn's path. Play Kb5.",
    11: "Repositioning once more. Play Re1.",
    13: "Last step before the position resolves. Play Ka4.",
  },
  'b-file-pawn-on-the-5th-typical-defending-19': {
    1: "Capturing the rook outright this time, since it's undefended. Play Kxa8.",
    3: "Bringing the king back toward the pawn. Play Ka7.",
    5: "Repositioning the rook to keep control. Play Rg8.",
    7: "Continuing to close in with the king. Play Kb6.",
    9: "Check, tightening the position. Play Ra8+.",
    11: "Repositioning the rook again. Play Rf8.",
    13: "One more step for the king. Play Kc5.",
    15: "Final repositioning before the position settles. Play Rb8.",
  },
  'b-file-pawn-on-the-5th-typical-defending-20': {
    1: "Capturing the rook, since it's simply undefended there. Play Kxa8.",
    3: "Bringing the king back toward the action. Play Ka7.",
    5: "Repositioning the rook. Play Rh8.",
    7: "Closing right in on the pawn. Play Kb6.",
    9: "One more step. Play Kc5.",
    11: "Last step before the position resolves. Play Kc4.",
  },
  'rook-pawn-corner': {
    1: "Last level, and it's the rook-pawn version of the third-rank idea — same rules break down here as they did for king-and-pawn endings: no room to build anything extra in the corner. Play Ka2.",
    3: "Repositioning the rook to keep control. Play Rf3.",
    5: "One more shift. Play Rh3.",
    7: "Cutting off the king from a different angle. Play Rh7.",
    9: "Repositioning back. Play Rh3.",
    11: "Check, using the rook actively. Play Rb3+.",
    13: "Repositioning once more. Play Rh3.",
    15: "Last shift before the position settles into its final shape. Play Rh2.",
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
