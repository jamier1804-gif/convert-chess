#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/knight-vs-pawns.json,
 * PART 1: Levels 1-12 — a lone knight (plus its king) holding a draw
 * against Black's advanced a-pawn (a rook pawn).
 *
 * The theory: a rook pawn can only ever promote in the corner (a1/a8/h1/h8),
 * and a corner is easy for a king to guard or capture into. So even when
 * the knight can't physically block the pawn's path, the defending king
 * usually reaches the corner in time to capture whatever promotes there
 * (often the very next move) — or the knight picks the pawn off directly
 * with help from a check. Once the pawn is gone (captured, or safely
 * neutralised the moment it promotes), it's a bare-king draw and White
 * can shuffle freely. Several of these lines end right at the moment the
 * point is proven — Black promotes on a1 that's undefended and adjacent
 * to White's king, illustrating why pushing a rook pawn all the way
 * doesn't actually achieve anything for the side that no longer has any
 * real winning try left.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/knight-vs-pawns.json';

const REWRITES = {
  'holds-black-a2-pawn-white-knight-on-b2-draw-fo-7': {
    1: "Welcome to Knight vs Pawns. The good news for the knight's side: a rook pawn can only ever promote in the corner, and a corner is easy to guard — so a lone knight and king can usually hold a draw here even without stopping the pawn outright. Play Nc4+.",
    3: "The king simply steps toward the queening square — if the pawn promotes on a1 next, it lands right next to the king with nothing defending it. Play Kb2.",
  },
  'holds-black-a2-pawn-white-knight-on-b1-draw-fo-6': {
    1: "Different starting square for the knight, but the same idea: king and knight work together, and the king ends up ready to meet the pawn the moment it queens. Play Kc1+.",
    3: "Check, using the knight to buy time rather than letting the king babysit the pawn alone. Play Nd2+.",
    5: "Another check. Play Nc4+.",
    7: "One more repositioning check, still keeping the black king occupied. Play Nd2+.",
    9: "Now step the king in front of the queening square — whatever promotes there next is captured immediately. Play Kb2.",
  },
  'holds-black-a2-pawn-white-knight-on-a1-draw-fo-1': {
    1: "This time the knight starts tucked away in the corner, so bring the king across the board first. Play Kc3.",
    3: "One more step. Play Kc4.",
    5: "Continuing to push the black king back. Play Kc5.",
    7: "One more step. Play Kc6.",
    9: "Repositioning to cut the black king off from helping its own pawn. Play Kd5.",
    11: "With the black king pushed well away, bring the knight back to control the queening square directly. Play Nc2.",
  },
  'holds-black-a2-pawn-white-knight-on-b3-draw-fo-9': {
    1: "Bringing the king across the board. Play Kc3.",
    3: "One more step. Play Kc4.",
    5: "Repositioning the knight to blockade the queening square directly. Play Na1.",
    7: "With the pawn fully blocked, bring the king back to help. Play Kd3.",
    9: "One more step. Play Ke2.",
    11: "Continuing in — the knight can even be given up here, since capturing it just leaves Black with a bare king. Play Kd3.",
    13: "With the knight gone and no pawn left either, this is simply a dead draw. Play Kc2.",
  },
  'holds-black-a2-pawn-white-knight-on-a4-draw-fo-2': {
    1: "Repositioning the knight, no rush yet. Play Nb6.",
    3: "Check, gaining a tempo. Play Nd5+.",
    5: "With the black king pushed away, just take the pawn. Play Kxa2.",
    7: "Repositioning the knight to a fresh square. Play Ne3.",
    9: "Shuffling the king — with no pawn left to defend, there's no rush at all. Play Ka1.",
    11: "Repositioning the knight once more. Play Nd5.",
    13: "One more king shuffle. Play Ka2.",
    15: "Repositioning again. Play Ne3.",
    17: "Continuing to mark time. Play Kb2.",
    19: "One more shuffle. Play Ka2.",
  },
  'holds-black-a2-pawn-white-knight-on-a4-draw-fo-3': {
    1: "Bringing the king in first. Play Kd2.",
    3: "Check, deflecting the king away from its own pawn. Play Nc3+.",
    5: "With the king pushed back, simply take the pawn. Play Nxa2.",
    7: "Repositioning the king to start chasing. Play Kc3.",
    9: "One more step. Play Kc4.",
    11: "Continuing to close in. Play Kc5.",
    13: "Check, using the knight actively. Play Nb4+.",
    15: "Offering the knight — trading it off here just leaves a bare king behind, an easy draw either way. Play Na6.",
    17: "With the knight gone, march the king in to mark time. Play Kd6.",
    19: "One more step. Play Kd5.",
  },
  'holds-black-a2-pawn-white-knight-on-a5-draw-fo-4': {
    1: "Check, same idea as always. Play Nc4+.",
    3: "Stepping the king toward the queening square. Play Kb2.",
    5: "Repositioning the knight. Play Nd2.",
    7: "With the black king kept away, take the pawn. Play Kxa2.",
    9: "Shuffling the king now that there's no pawn left. Play Ka1.",
    11: "Repositioning the knight. Play Nb3.",
    13: "One more king shuffle. Play Kb1.",
    15: "Continuing to mark time. Play Ka1.",
    17: "One more shuffle. Play Kb1.",
    19: "Repositioning the knight once more. Play Nc5.",
  },
  'holds-black-a2-pawn-white-knight-on-a6-draw-fo-5': {
    1: "Repositioning the knight. Play Nc5.",
    3: "Check, deflecting the king. Play Nd3+.",
    5: "Take the pawn. Play Kxa2.",
    7: "Repositioning the knight to a fresh square. Play Nf4.",
    9: "One more shift. Play Ng2.",
    11: "Back again — with no pawn left to worry about, there's all the time in the world. Play Nf4.",
    13: "One more repositioning. Play Nd3.",
    15: "Shuffling the king. Play Ka3.",
    17: "Repositioning the knight again. Play Nf2.",
    19: "Check, just marking time. Play Ne4+.",
  },
  'holds-black-a2-pawn-white-knight-on-b3-draw-fo-8': {
    1: "Repositioning the knight, no rush yet. Play Nc1.",
    3: "Check, and simply take the pawn while the king's out of position to stop it. Play Nxa2+.",
    5: "Repositioning the knight to a fresh square. Play Nb4.",
    7: "Bringing the king in to help mark time. Play Kb2.",
    9: "Repositioning again. Play Na2.",
    11: "One more shift. Play Nc3.",
    13: "Continuing to shuffle. Play Nd1.",
    15: "Check, still just marking time with nothing left to defend. Play Nc3+.",
    17: "Repositioning the king. Play Kc1.",
    19: "One more shift for the knight. Play Ne4.",
  },
  'holds-black-a2-pawn-white-knight-on-b4-draw-fo-10': {
    1: "Repositioning the knight. Play Nd3.",
    3: "Check, deflecting the king. Play Nc5+.",
    5: "Take the pawn. Play Kxa2.",
    7: "Repositioning the knight to a fresh square. Play Nd7.",
    9: "Bringing the king across to help mark time. Play Kb3.",
    11: "One more step. Play Kc4.",
    13: "Continuing to march the king across. Play Kd4.",
    15: "Repositioning the knight again. Play Ne5.",
    17: "One more step for the king. Play Ke3.",
    19: "Repositioning the knight once more. Play Nc4.",
  },
  'holds-black-a2-pawn-white-knight-on-b4-draw-fo-11': {
    1: "Bringing the king in first. Play Kc3.",
    3: "With the black king out of position, simply take the pawn. Play Nxa2.",
    5: "Recapture — even trading the knight off here still leaves a bare-king draw. Play Kc2.",
    7: "Shuffling the king now that there's no material left to fight over. Play Kd1.",
    9: "One more step. Play Kd2.",
    11: "Continuing to mark time. Play Ke2.",
    13: "One more shuffle. Play Kd3.",
    15: "Repositioning again. Play Kd4.",
    17: "One more step. Play Ke4.",
    19: "Continuing to shuffle harmlessly. Play Ke5.",
  },
  'holds-black-a2-pawn-white-knight-on-b4-draw-fo-12': {
    1: "With the black king out of position, simply take the pawn right away. Play Nxa2.",
    3: "Repositioning the knight to a fresh square. Play Nc1.",
    5: "One more shift. Play Na2.",
    7: "Check, still just marking time with nothing left to defend. Play Nb4+.",
    9: "Bringing the king in to help. Play Kd1.",
    11: "Repositioning the knight again. Play Nd3.",
    13: "One more step for the king. Play Kc2.",
    15: "Continuing to march the king across. Play Kc3.",
    17: "One more step. Play Kd4.",
    19: "Repositioning the knight once more. Play Nc5.",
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
