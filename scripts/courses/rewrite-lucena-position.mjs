#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for static/courses/lucena-position.json.
 *
 * The Lucena position: king and pawn one step from queening, defending
 * king cut off, defending rook checking to stop the promotion. The full
 * technique ("building a bridge") is: get the rook to the 4th rank on a
 * file next to the pawn, so that when the defender checks along a file,
 * the rook can slide along the 4th rank to interpose and block it — after
 * which the king walks in front of the pawn and it queens next move.
 *
 * This course deliberately separates check DIRECTION, because the right
 * response differs:
 *  - Checks from behind (same file as the king, as it shifts files) are
 *    the hard case that genuinely needs the bridge — verified in Level 1
 *    that the rook only reaches the 4th rank (Rc4) at move 25, right
 *    before the king tucks in at c7 and the checks stop for good.
 *  - Checks from the side (along a rank) let the king just walk toward
 *    the checking rook, since the checks run out once the king gets close
 *    enough — no bridge needed.
 *  - Level 4 ("beside its own king") shows the defending rook checking
 *    from right next to its own king — awkward for the defender, since
 *    the king itself blocks its own rook's escape squares.
 *  - Levels 5-6 are the rook-pawn exception (same idea as the earlier
 *    king-and-pawn course): a rook pawn's corner queening square leaves
 *    no room to build a bridge or dodge, so it's a draw if the defending
 *    king starts close enough for perpetual check (Level 5) and only a
 *    win when it starts far enough away that the king can shake the
 *    checks off across the open board first (Level 6).
 *  - Levels 7-8 are about reaching the position and recognising checks,
 *    not the bridge itself.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { applyLucenaPedagogy } from './lib/lucenaPedagogy.mjs';

const PATH = 'static/courses/lucena-position.json';

const REWRITES = {
  'checks-from-behind': {
    1: "Welcome to The Lucena Position — the single most important technique in rook endgames. King and pawn are one step from queening, but Black's rook keeps checking to stop it. The fix is 'building a bridge': get your rook to the 4th rank so it can block a check by sliding across, instead of your king running forever. Play Re1.",
    3: "Repositioning the rook, watching for the right moment to head to the 4th rank. Play Re5.",
    5: "Check of your own, gaining a tempo while Black's king reacts. Play Rf5+.",
    7: "King heads toward the queening corner — these checks are coming from directly behind, so there's no side to just walk away to yet. Play Ke8.",
    9: "Sidestepping the check. Play Kf8.",
    11: "Repositioning the rook to cut off Black's king from behind. Play Rf7.",
    13: "Back toward the pawn's file. Play Ke8.",
    15: "Shifting the rook toward the 4th rank — the bridge is close now. Play Rf4.",
    17: "Another check to dodge, still no bridge quite in place yet. Play Kf8.",
    19: "Continuing to work toward the corner. Play Ke7.",
    21: "One more check to sidestep. Play Kd6.",
    23: "And another. Play Kc6.",
    25: "Here's the bridge: the rook lands on the 4th rank on the right file, ready to block any check along it by sliding across. Play Rc4.",
    27: "With the bridge built, the king tucks in beside the pawn — Black's checks have nowhere left to land. Play Kc7.",
    29: "Queens with check. The whole point of the last 25 moves was to make this single move possible. Play d8=Q+.",
  },
  'checks-from-the-side-same-side': {
    1: "This time the checks will come from the side, along a rank, rather than from directly behind — a genuinely easier case, since the king can just walk toward them instead of needing the bridge. Play Re1.",
    3: "Check, forcing a reaction. Play Rf1+.",
    5: "Heading toward the queening corner. Play Ke8.",
    7: "Sidestepping — walking toward the side the checks are coming from, not away from it. Play Kd8.",
    9: "Repositioning the rook. Play Rf4.",
    11: "Continuing the walk toward the corner. Play Ke7.",
    13: "One more step, closer to shutting the checks down entirely. Play Kd6.",
    15: "Closer still. Play Kc6.",
    17: "Repositioning the rook to help finish. Play Rc4.",
    19: "Nearly there — Black's checks are running out of useful squares. Play Kc7.",
    21: "Check, using the rook actively now that the king's tucked in safely. Play Rc5+.",
    23: "Continuing to press. Play Rc4+.",
    25: "One more check. Play Rc3+.",
    27: "Last check before the point's made — the king was never in real danger once it reached the corner. Play Rf3+.",
    29: "Queens — no bridge needed this time, just a walk to safety. Play d8=Q.",
  },
  'checks-from-the-side-opposite-side': {
    1: "Same idea, mirrored — checks from the side work the same way no matter which flank they come from. Play Re1.",
    3: "Repositioning the rook out of the way of the check. Play Rh1.",
    5: "Heading toward the corner. Play Ke8.",
    7: "Sidestepping the check by walking toward it, same as always. Play Kf8.",
    9: "Continuing to reposition the rook usefully. Play Rh4.",
    11: "One more shift. Play Rg4.",
    13: "Cutting off Black's king from behind while the walk continues. Play Rg7.",
    15: "Nearly at the corner. Play Kg8.",
    17: "Check, using the rook actively. Play Rg5+.",
    19: "Repositioning once more. Play Rg1.",
    21: "Cutting off the king again. Play Rg7.",
    23: "Queens with check — the side-check case resolves itself once the king's safely tucked away. Play f8=Q+.",
  },
  'beside-own-king': {
    1: "An awkward case for the defender: the checking rook sits right next to its own king, which means the king itself gets in the way of its own rook's escape squares. Play Kb8.",
    3: "Sidestepping the check. Play Kb7.",
    5: "Repositioning the rook, no rush yet. Play Rb1.",
    7: "One more shift. Play Rb4.",
    9: "Sidestepping another check — Black's own king being nearby is actually working against the defence here. Play Ka6.",
    11: "Check of your own, using the rook actively. Play Re4+.",
    13: "Capturing the rook outright — with the defending king crowding its own rook's squares, this tactic was available the whole time. Play Rxe8.",
    15: "Repositioning after winning the exchange. Play Re4.",
    17: "One more shift. Play Re1.",
    19: "Cutting off Black's king from the queening file. Play Re8.",
    21: "Bringing the king across to help finish off what's now a simple win. Play Kb5.",
    23: "One more step. Play Kb6.",
    25: "Continuing to close in. Play Kb5.",
    27: "Repositioning the rook. Play Re7.",
    29: "One more shift. Play Re8.",
    31: "Cutting off the king again. Play Re2.",
    33: "Shifting to the g-file to box Black's king in completely. Play Rg2.",
    35: "Queens — the material won earlier made this a formality. Play a8=Q.",
  },
  'rook-pawn-draw': {
    1: "Here's why rook pawns break even this technique: there's no room to build a bridge or walk the king to safety in the a8 corner, so with Black's king already close enough, the checks simply never stop. Play Rc1+.",
    3: "Sidestepping, but there's nowhere to actually hide from the next one. Play Rd1+.",
    5: "Same story — every square the king tries, Black's rook has an answer. Play Rc1+.",
    7: "And it repeats forever: perpetual check, and a draw no matter how good the technique is otherwise. Play Rd1+.",
  },
  'rook-pawn-win': {
    1: "Same rook-pawn setup, but Black's king starts further away this time — just enough room for White's king to shake off the checks by walking across the open board instead of trying to hide in the corner. Play Kb7.",
    3: "Sidestepping, buying time to get further from the corner. Play Ka6.",
    5: "Another step away from the checks. Play Kb6.",
    7: "Continuing the escape. Play Kc5.",
    9: "One more step — the checks are starting to run out of bite. Play Kb4.",
    11: "With some breathing room finally won, the king can head back toward the pawn. Play Kb5.",
    13: "Repositioning the rook now that the immediate danger's passed. Play Rd1.",
    15: "Shifting toward the pawn's file. Play Rd4.",
    17: "Cutting off Black's king along the a-file. Play Ra4.",
    19: "Bringing the king back toward the action. Play Kb6.",
    21: "One more step. Play Kb7.",
    23: "Check, using the rook actively again now that the position's under control. Play Ra6+.",
    25: "Another check. Play Ra5+.",
    27: "One more. Play Ra4+.",
    29: "Last check before the point's finally made. Play Ra3+.",
    31: "Queens — the extra room at the start was exactly what made this a win instead of a draw. Play a8=Q.",
  },
  'approach': {
    1: "Before you can build a bridge, you have to actually reach the Lucena position in the first place — this level is about that approach, not the technique itself yet. Play Kc6.",
    3: "Sidestepping a check while continuing toward the pawn's queening file. Play Kd6.",
    5: "Another check to dodge. Play Kc7.",
    7: "Heading all the way to the corner — this is the setup, not the bridge yet. Play Kd8.",
    9: "Now that the king's in position, the rook starts getting involved. Play Rf1.",
    11: "Repositioning toward the 4th rank in preparation. Play Rf4.",
    13: "With the setup nearly complete, the king can start the walk that finishes the job. Play Ke7.",
    15: "Sidestepping a check. Play Kf8.",
    17: "Cutting off Black's king from behind. Play Rf7.",
    19: "One more step toward finishing the approach — from here it's the exact same technique as the earlier levels. Play Ke8.",
  },
  'spot-the-check': {
    1: "A short one: the position's already reached, so this is purely about recognising the check and responding with the right idea immediately. Play Re4.",
    3: "Check — and the response is the same as always: head toward the corner. Play Rf4+.",
    5: "Sidestepping. Play Ke7.",
    7: "Another check to spot and answer calmly. Play Kd6.",
    9: "One more — by now the pattern should be obvious every time it appears. Play Kc6.",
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
// Keep this historical entry point safe: the phase-aware, board-derived
// pedagogy is now authoritative and must be the final transformation.
applyLucenaPedagogy(course);
writeFileSync(PATH, JSON.stringify(course, null, 2) + '\n');
process.stdout.write(`Applied ${applied} rewritten coachText entries across ${course.lines.length} live levels.\n`);
