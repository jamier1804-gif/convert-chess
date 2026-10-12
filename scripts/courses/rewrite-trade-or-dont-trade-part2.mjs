#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/trade-or-dont-trade.json,
 * PART 2: Levels 11-20 (the "f5/f6 pawn, rooks on the h-file — trading
 * throws it away" group).
 *
 * Verified with Stockfish exactly what "throws it away" means here.
 * Level 11's start (6kr/8/5P2/8/8/8/4K2R/8 w) is genuinely won (#+17,
 * i.e. mate in 17) with the real move order (f7+ first, deflecting the
 * king, THEN Rxh8/Kxh8, THEN f8=Q+ with the pawn already one step from
 * queening). But if White grabs the trade immediately instead — Rxh8+
 * Kxh8 with no pawn push first — Stockfish gives that position dead
 * equal (eval 0.00): a bare king can simply catch the unsupported pawn.
 * Trading the rooks too early really does throw away a completely won
 * position and hand back a draw.
 *
 * Checking every other level's line (13-20) shows the recapture never
 * actually happens except in Level 11 — in every other level, the pawn
 * check(s) deflect Black's king far enough that after Rxh8(+), there's
 * no square from which to recapture at all, so White simply keeps the
 * extra rook outright (sometimes the pawn itself gets swapped for a
 * tempo along the way, which doesn't matter with a full rook banked).
 * The throughline for all ten levels: push the pawn with check FIRST to
 * either avoid the trade entirely or to force it only once the pawn's
 * already guaranteed to queen — never trade rooks on a whim just because
 * they're facing off.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at each ply before running the
 * actual test.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/trade-or-dont-trade.json';

const REWRITES = {
  'f6-pawn-rooks-on-the-h-file-trading-thro-10': {
    1: "This is the key idea for the rest of the course: don't trade rooks just because they're facing each other — push the pawn with check first. Trade immediately instead here and it's only a draw, since a bare king can catch an unsupported pawn on its own. Play f7+.",
    3: "Now that the king's been shoved out of the way, take the rook — the recapture's forced, but by now it no longer matters. Play Rxh8.",
    5: "Queens with check. The whole point of playing f7+ first was making sure the trade came after the pawn was already guaranteed to promote, not before. Play f8=Q+.",
  },
  'f5-pawn-rooks-on-the-h-file-trading-thro-6': {
    1: "Same key idea: push the pawn with check first, so it decides the game rather than a bare trade. Play f6+.",
    3: "Check — and this time the king can't even reach the rook to recapture, so you keep the extra piece outright with no trade at all. Play Rxh8+.",
    5: "With a full rook banked on top of the pawn, bring the king in to help finish things off. Play Kf3.",
    7: "Repositioning the rook, no rush now that the material's safely won. Play Ra8.",
    9: "Continuing to walk the king up toward the action. Play Kf2.",
    11: "One more step. Play Kf1.",
    13: "Time to push the pawn home. Play f7.",
    15: "Queens. Play f8=Q+.",
  },
  'f5-pawn-rooks-on-the-h-file-trading-thro-1': {
    1: "Push the pawn with check to start deflecting the king away from its own rook. Play f6+.",
    3: "Another check, pressing the king further from home. Play f7+.",
    5: "Now grab the rook — the king's too far away to recapture, so this is a clean win, not a trade. Play Rxh8.",
    7: "Bringing the king into the game. Play Kf2.",
    9: "Repositioning the rook, in no hurry with the material safely banked. Play Ra8.",
    11: "Shifting again. Play Rd8.",
    13: "One more repositioning, closing the net. Play Rd1.",
    15: "Switching to a fresh file. Play Rh1.",
    17: "Continuing to herd the king toward the edge. Play Re1.",
    19: "Bringing the king further up to help finish. Play Kf1.",
  },
  'f5-pawn-rooks-on-the-h-file-trading-thro-2': {
    1: "Push the pawn with check, deflecting the king away from defending its own rook. Play f6+.",
    3: "Grab the rook outright — no recapture available, so you simply keep the extra piece for free. Play Rxh8.",
    5: "Repositioning the rook. Play Rc8.",
    7: "Bringing the king into play. Play Ke1.",
    9: "Shifting the rook again. Play Ra8.",
    11: "The pawn's gone now, but a whole extra rook against a bare king is still a completely standard win. Play Rh8.",
    13: "Continuing to bring the king up. Play Kd2.",
    15: "Repositioning once more. Play Re8.",
    17: "Shifting to press from a new angle. Play Re6.",
    19: "One more repositioning, closing in on the finish. Play Re5.",
  },
  'f5-pawn-rooks-on-the-h-file-trading-thro-3': {
    1: "Push the pawn with check first, same idea as always. Play f6+.",
    3: "Check again — and the rook's simply won for free, since the king can't get back in time to defend it. Play Rxh8+.",
    5: "Bringing the king into the game. Play Kd1.",
    7: "One more step. Play Ke1.",
    9: "Repositioning. Play Kd1.",
    11: "Continuing across the board. Play Kd2.",
    13: "With the extra rook safely banked, start herding the king toward the edge. Play Rf8.",
    15: "Repositioning. Play Rg8.",
    17: "Shifting to a fresh square. Play Rg2.",
    19: "One more shift, tightening the net for the finish. Play Rg4.",
  },
  'f5-pawn-rooks-on-the-h-file-trading-thro-4': {
    1: "Push the pawn with check to begin deflecting the king. Play f6+.",
    3: "Another check, pushing it further from the rook. Play f7+.",
    5: "Now the rook's simply won for free — no recapture available. Play Rxh8+.",
    7: "Repositioning, in no rush with the material safely banked. Play Rh1.",
    9: "Bringing the king into the game. Play Kf2.",
    11: "One more step. Play Ke2.",
    13: "Repositioning the rook. Play Rc1.",
    15: "Shifting again. Play Rg1.",
    17: "Continuing to bring the king up to help finish. Play Kf1.",
    19: "One more repositioning, tightening the box around the king. Play Rg6.",
  },
  'f5-pawn-rooks-on-the-h-file-trading-thro-5': {
    1: "Push the pawn with check first, as always. Play f6+.",
    3: "Grab the rook — the king simply can't get back to recapture it. Play Rxh8.",
    5: "Check, using the rook actively while the king's still cut off from the action. Play Re8+.",
    7: "Repositioning. Play Rh8.",
    9: "Shifting again, still herding the king. Play Rh4.",
    11: "Check, tightening the net further. Play Rd4+.",
    13: "Repositioning once more. Play Rd5.",
    15: "Shifting to press from a fresh angle. Play Rb5.",
    17: "Another check. Play Rd5+.",
    19: "One more repositioning, closing in for the finish. Play Rd3.",
  },
  'f6-pawn-rooks-on-the-h-file-trading-thro-7': {
    1: "This time the pawn's check gets met by the king simply capturing it — that's fine, since the real target was always the rook, not the pawn. Play f7+.",
    3: "With the king now on the wrong side of the board entirely, the rook's simply lost for free. Play Rxh8.",
    5: "Repositioning the rook. Play Rh3.",
    7: "Shifting to a fresh square. Play Rh1.",
    9: "Bringing the king into play. Play Kf1.",
    11: "One more step. Play Kg2.",
    13: "Repositioning the rook once more. Play Rh2.",
    15: "Check, tightening the box. Play Rh6+.",
    17: "Continuing to bring the king across. Play Kh3.",
    19: "One more repositioning, closing in for the finish. Play Re6.",
  },
  'f6-pawn-rooks-on-the-h-file-trading-thro-8': {
    1: "The pawn check gets met by the king just taking it — again, that's fine, since winning the rook was always the actual goal. Play f7+.",
    3: "With the king now too far away, the rook's won for free. Play Rxh8.",
    5: "Repositioning the rook. Play Rh4.",
    7: "Bringing the king into the game. Play Ke1.",
    9: "Shifting the rook again. Play Rh3.",
    11: "One more repositioning, still herding the king. Play Rh6.",
    13: "Check, using the rook actively. Play Rc6+.",
    15: "Continuing to bring the king up to help finish. Play Kf1.",
    17: "Repositioning once more. Play Rc5.",
    19: "One more shift, closing in for the finish. Play Rg5.",
  },
  'f6-pawn-rooks-on-the-h-file-trading-thro-9': {
    1: "Same idea: push with check, and the king ends up too far away to defend its own rook. Play f7+.",
    3: "Check, and the rook's simply won outright — no trade needed. Play Rxh8+.",
    5: "Another check, pressing the king back even further. Play Rh7+.",
    7: "Repositioning. Play Ra7.",
    9: "Bringing the king into the game. Play Kf2.",
    11: "Shifting the rook to a fresh square. Play Rf7.",
    13: "Continuing to bring the king across. Play Kg3.",
    15: "One more step. Play Kg2.",
    17: "Repositioning once more. Play Rf2.",
    19: "One more shift, closing in for the finish. Play Rf4.",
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
