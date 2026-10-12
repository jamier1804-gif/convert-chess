#!/usr/bin/env node
/**
 * Hand-written coachText rewrite for content/courses/rook-pawn-exception.json.
 *
 * The theory: a rook pawn queens in the corner, and the corner is a
 * stalemate trap. Every other pawn lets the attacking king go around the
 * defender (outflanking) because there's a "far side" to walk to; a rook
 * pawn has no far side — the board edge is right there. If the defending
 * king reaches the corner zone (a7/a8/b7/b8 for this course's a-pawn) in
 * time, the attacker can never dislodge it without either giving stalemate
 * or losing the pawn, regardless of key squares or opposition. Levels 1-15
 * are draws because the defending king starts close enough to reach that
 * zone in time; Levels 16-20 are wins because it doesn't.
 *
 * Coach text only covers White's moves (Black's aren't shown to the
 * learner), so no claim is made anywhere about whether Black's actual
 * replies were forced or best — several lines (e.g. Level 19) have Black
 * decline an available drawing capture, which is fine to show as "what
 * happens here" without asserting there was no alternative.
 *
 * Same contract as prior rewrites: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler. Verified
 * every entry against the real moveSan at that ply before running the
 * actual test (standard step for this project now).
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'content/courses/rook-pawn-exception.json';

const REWRITES = {
  'draw-a2-pawn-king-a1-vs-king-a3-white-to-move-1': {
    1: "Welcome to The Rook Pawn Exception — everything you've learned about key squares and opposition breaks down here, because a rook pawn queens in the corner, and the corner is a stalemate trap. If the defending king reaches it in time, there's no far side to outflank to and no way to force it out. Play Kb1.",
    3: "Testing whether Black's king can really hold the corner from out here. Play Kc2.",
    5: "Pushing the pawn on regardless — it costs nothing to try. Play a3.",
    7: "Repositioning; Black's king is comfortably shadowing everything. Play Kb2.",
    9: "Guarding the pawn directly, though there's nowhere further to actually go. Play Ka2.",
    11: "Trying a different route in, more out of thoroughness than real hope. Play Kb1.",
    13: "Black's stopped shadowing at close range, confident the draw's already secure. Play Kc2.",
    15: "Wandering further afield changes nothing about the result. Play Kd3.",
    17: "Still nothing to be gained from any particular square. Play Kc3.",
    19: "Last few moves of a position that settled itself a long time ago. Play Kb3.",
  },
  'draw-a2-pawn-king-a1-vs-king-a4-white-to-move-2': {
    1: "Same story, different starting square — Black's king just needs to reach the corner zone once, and it's a draw no matter how the position looks along the way. Play Kb2.",
    3: "Testing the approach. Play Kc2.",
    5: "Following Black's king toward the corner. Play Kb3.",
    7: "Black's taking a longer route in, but there's no rush needed either way. Play Kb4.",
    9: "Closing in, mostly to see if Black slips. Play Kb5.",
    11: "Right up against the defence now. Play Kb6.",
    13: "Trying the corner square itself, but Black has the tempo to hold it. Play Ka6.",
    15: "Pushing the pawn on anyway. Play a4.",
    17: "One more approach. Play Kb5.",
    19: "Last try before settling for the draw the position always was. Play Ka5.",
  },
  'draw-a2-pawn-king-a1-vs-king-a6-black-to-move-3': {
    2: "Black's already heading for the corner before you've even moved — the pawn advances anyway, since there's nothing to lose by trying. Play a3.",
    4: "Bringing the king into the game. Play Kb1.",
    6: "Testing the defence up close. Play Kb2.",
    8: "Black shuffles between the safe squares without much difficulty. Play Kb3.",
    10: "Trying a different angle. Play Kc3.",
    12: "Right up against the corner zone now. Play Kb4.",
    14: "Pushing the pawn on regardless. Play a4.",
    16: "One more square, for what it's worth. Play a5.",
    18: "Still nothing forcing a way through. Play Kc4.",
    20: "Last move of a position that was a draw from the outset. Play Kb5.",
  },
  'draw-a2-pawn-king-a1-vs-king-a7-black-to-move-4': {
    2: "Black's king starts right in the corner zone already — about as safe a defensive setup as this ending has. Play a4.",
    4: "Testing anyway, since it costs nothing. Play Kb1.",
    6: "Bringing the king across. Play Kc1.",
    8: "Circling to see if Black's attention wavers. Play Kc2.",
    10: "It doesn't. Play Kc3.",
    12: "Back the other way. Play Kc2.",
    14: "One more probe. Play Kc3.",
    16: "Trying the direct approach. Play Kb4.",
    18: "Still nothing. Play Kc4.",
    20: "Last few moves of an already-settled draw. Play Kc3.",
  },
  'draw-a2-pawn-king-a1-vs-king-a8-black-to-move-5': {
    2: "Black's king starts on the corner square itself — the single safest square on the whole board for this ending. Play a4.",
    4: "Testing regardless. Play Kb2.",
    6: "Approaching from a different angle. Play Ka3.",
    8: "Circling closer. Play Kb3.",
    10: "Black's king can shuffle between just two or three squares and never be caught out. Play Ka3.",
    12: "One more probe. Play Kb2.",
    14: "Trying yet another route. Play Kb1.",
    16: "Still nothing to show for it. Play Kc2.",
    18: "Last real attempt. Play Kb3.",
    20: "The draw was locked in from the very first move. Play Kc2.",
  },
  'draw-a2-pawn-king-a1-vs-king-b3-white-to-move-6': {
    1: "Black's king starts close enough to grab the pawn outright if it wants to — worth remembering that a rook pawn ending can be a draw two different ways: reaching the corner, or just eating the pawn. Play Kb1+.",
    3: "Repositioning after the check. Play Ka1.",
    5: "Pushing the pawn on. Play a3.",
    7: "Guarding it, for now. Play Kb2.",
    9: "Trying to protect the pawn's advance. Play Kc2.",
    11: "And there it is — Black simply takes the pawn, which is its own kind of draw: no pawns left, no way for either side to win. Play Kc3.",
    13: "Bare kings from here; nothing left to decide. Play Kc4.",
    15: "Still nothing at stake. Play Kc5.",
    17: "Wandering harmlessly. Play Kc6.",
    19: "Last few moves of a position settled by the capture several moves back. Play Kd5.",
  },
  'draw-a2-pawn-king-a1-vs-king-b7-white-to-move-7': {
    1: "Black's king is already tucked into the corner zone here — about as comfortable a defensive setup as this course shows. Play Kb2.",
    3: "Testing the approach regardless. Play Kb3.",
    5: "Pushing the pawn on. Play a3.",
    7: "Black shuffles between the safe squares without difficulty. Play Kb2.",
    9: "Trying a different route. Play Ka2.",
    11: "Still nothing forcing a way through. Play Kb2.",
    13: "One more probe. Play Kc3.",
    15: "Circling back. Play Kc2.",
    17: "Last real attempt at a way in. Play Kc1.",
    19: "Nothing left to try that hasn't already failed. Play Kb1.",
  },
  'draw-a2-pawn-king-a1-vs-king-d4-white-to-move-8': {
    1: "Black's king starts a long way out this time — worth seeing whether that extra distance actually matters for a rook pawn (it doesn't, as long as the corner's reachable in time). Play a3.",
    3: "Bringing the king up to support. Play Ka2.",
    5: "Testing Black's route toward the corner. Play Kb2.",
    7: "Circling round. Play Kc1.",
    9: "Black's making good time regardless of the head start White had. Play Kb2.",
    11: "One more approach. Play Kb1.",
    13: "Trying a different angle. Play Kc2.",
    15: "Still nothing giving way. Play Kb3.",
    17: "Pushing the pawn on with check, more out of thoroughness. Play a4+.",
    19: "Last real try before the draw's confirmed. Play Kb4.",
  },
  'draw-a2-pawn-king-a1-vs-king-e2-black-to-move-9': {
    2: "Black's king starts about as far away as this course gets — a genuine test of whether the corner is reachable from anywhere on the board (it is). Play Kb2.",
    4: "Cutting off the direct route. Play Kb3.",
    6: "Black finds a way around regardless. Play Ka4.",
    8: "Continuing to shadow the journey. Play Ka5.",
    10: "Nearly there for Black, whatever White tries. Play Kb6.",
    12: "One more attempt to interfere. Play Ka7.",
    14: "Still no way to cut the path off completely. Play Ka6.",
    16: "Pushing the pawn on regardless. Play a3.",
    18: "Last real approach. Play Kb5.",
    20: "The long journey pays off for Black; the draw was always the ceiling here. Play Ka5.",
  },
  'draw-a2-pawn-king-a3-vs-king-b5-black-to-move-10': {
    2: "Testing the direct approach. Play Kb3.",
    4: "Pushing the pawn on. Play a3.",
    6: "Circling toward the corner zone. Play Kb2.",
    8: "Black's already comfortably shadowing the position. Play Kc3.",
    10: "One more approach. Play Kb4.",
    12: "Trying a different angle. Play Kc4.",
    14: "Pushing on regardless. Play a4.",
    16: "Still nothing giving way. Play Kb4.",
    18: "Last real attempt. Play Kb5.",
    20: "The draw was never really in doubt from here. Play Ka5.",
  },
  'draw-a2-pawn-king-a3-vs-king-e5-black-to-move-11': {
    2: "A long way out for Black again, but the corner's still reachable in time — that's really the whole lesson of this course. Play Ka4.",
    4: "Testing the route. Play Ka5.",
    6: "Circling to intercept. Play Kb6.",
    8: "Still no way to cut the path off. Play Ka6.",
    10: "Pushing the pawn on, though it won't survive long. Play a3.",
    12: "And it's taken almost immediately — another perfectly good way to reach a draw. Play Ka5.",
    14: "Bare kings now; nothing left to decide. Play Kb6.",
    16: "Still nothing at stake. Play Kb7.",
    18: "Wandering harmlessly. Play Ka6.",
    20: "Last few moves of a draw settled by the capture. Play Kb7.",
  },
  'draw-a2-pawn-king-a4-vs-king-b2-black-to-move-12': {
    2: "Black's king starts right next to the pawn here, and takes it immediately — the fastest possible route to a draw in this whole course. Play Kb5.",
    4: "Bare kings from move one; nothing left to fight over. Play Kc5.",
    6: "Just marking time in a position that's already settled. Play Kd6.",
    8: "Still nothing at stake. Play Ke6.",
    10: "Wandering harmlessly. Play Kd6.",
    12: "Nothing left to decide, wherever either king goes. Play Kc5.",
    14: "Last stretch of an already-drawn position. Play Kc4.",
    16: "Still filling out the rest of the moves. Play Kd3.",
    18: "Nothing to add here. Play Kd4.",
    20: "And that's the game — decided on move one. Play Ke5.",
  },
  'draw-a2-pawn-king-b2-vs-king-b4-white-to-move-13': {
    1: "Black's king starts adjacent to White's own king here, which makes the corner an easy walk — worth noticing how little distance the defender actually needs. Play Kc2.",
    3: "Testing the approach. Play Kb2.",
    5: "Circling round. Play Kc3.",
    7: "Black shuffles comfortably between the safe squares. Play Kc2.",
    9: "Pushing the pawn on regardless. Play a4.",
    11: "One more attempt. Play Kc3.",
    13: "Trying a different angle. Play Kb3.",
    15: "Still nothing giving way. Play Kb2.",
    17: "Last real approach. Play Kb3.",
    19: "Nothing left to try that hasn't already failed. Play Kc3.",
  },
  'draw-a2-pawn-king-b3-vs-king-c5-white-to-move-14': {
    1: "Another close start for Black — the corner's well within reach from here. Play Ka3.",
    3: "Testing the route regardless. Play Ka4.",
    5: "Circling closer. Play Kb4.",
    7: "Pushing the pawn on. Play a3.",
    9: "One more push. Play a4.",
    11: "Trying a different angle. Play Kc3.",
    13: "Still nothing giving way. Play Kb4.",
    15: "Last real attempt. Play Kc4.",
    17: "Circling back. Play Kb3.",
    19: "Nothing left to try that hasn't already failed. Play Kc4.",
  },
  'draw-a2-pawn-king-b4-vs-king-c6-black-to-move-15': {
    2: "Pushing the pawn on early, since there's nothing to lose. Play a4.",
    4: "Closing in on the corner zone. Play Kb5.",
    6: "Right up against the defence now. Play Kc6.",
    8: "Black's still comfortably holding the key squares. Play Kb6.",
    10: "Pushing further. Play a5.",
    12: "One more square. Play a6.",
    14: "Trying to squeeze in from a different angle. Play Kc5.",
    16: "Still nothing giving way. Play Kb5.",
    18: "Last real approach. Play Ka5.",
    20: "Nothing left to try — the corner held the whole way through. Play Kb4.",
  },
  'win-a2-pawn-king-a1-vs-king-c2-white-to-move-1': {
    1: "This time the exception doesn't apply — Black's king starts too far from the corner to ever set up the fortress, so this rook pawn just wins normally, like any other pawn would. Play a4.",
    3: "Pushing straight on; Black can't get back in time. Play a5.",
    5: "One more square. Play a6.",
    7: "Nearly home, and Black's king is nowhere close. Play a7.",
    9: "Queens — no corner trick was ever available to Black from that far away. Play a8=Q.",
  },
  'win-a2-pawn-king-a1-vs-king-d2-white-to-move-2': {
    1: "Another case where Black starts too far out — the corner fortress needs to be reached in time, and it won't be here. Play Kb2.",
    3: "Cutting off the direct route toward the queenside. Play Kb3.",
    5: "Continuing to block the path. Play Kc4.",
    7: "Pushing the pawn on now that the route's secure. Play a4.",
    9: "One more square. Play a5.",
    11: "Repositioning to guard the pawn's path home. Play Kb3.",
    13: "Pushing on. Play a6.",
    15: "Escorting further. Play Ka4.",
    17: "Nearly there. Play Ka5.",
    19: "Last square before queening — Black never got close enough to matter. Play a7.",
  },
  'win-a2-pawn-king-a3-vs-king-e3-white-to-move-3': {
    1: "Black starts on the far side of the board entirely — no chance of reaching the corner zone in time, so this plays out like a normal winning pawn ending. Play Kb4.",
    3: "Pushing the pawn on. Play a3.",
    5: "Escorting its path. Play Kb5.",
    7: "One more step. Play Kb6.",
    9: "Continuing to push. Play a4.",
    11: "Cutting off any last hope of Black catching up. Play Ka7.",
    13: "Guarding the queening square in advance. Play Ka8.",
    15: "Heading back to shepherd the pawn home. Play Kb7.",
    17: "One more step. Play Kc6.",
    19: "Last king move before the pawn's route is finally clear. Play Kc5.",
  },
  'win-a2-pawn-king-a4-vs-king-b2-white-to-move-4': {
    1: "Black's king starts right next to the pawn, but it's White to move — that one tempo of difference from the drawn levels is the whole reason this one wins instead. Play a3.",
    3: "Racing the king toward the corner ahead of Black. Play Ka5.",
    5: "One more step. Play Kb5.",
    7: "Continuing to build a lead. Play Kc5.",
    9: "Cutting off the path back toward the pawn entirely. Play Kc6.",
    11: "Repositioning slightly, margin intact. Play Kc5.",
    13: "One more step. Play Kb5.",
    15: "Guarding the pawn's route home. Play Ka6.",
    17: "Nearly there. Play Kb6.",
    19: "Last king move before the position resolves in White's favour. Play Ka6.",
  },
  'win-a2-pawn-king-b4-vs-king-b2-white-to-move-5': {
    1: "White to move again, and that single tempo is enough to turn what would otherwise be a draw into a win. Play a3.",
    3: "Racing to secure the corner zone first. Play Ka5.",
    5: "Pushing the pawn on. Play a4.",
    7: "Repositioning to guard its path. Play Kb4.",
    9: "One more push. Play a5.",
    11: "Continuing to shepherd it home. Play Kb5.",
    13: "One more step. Play Kc4.",
    15: "Back toward the pawn's file. Play Kb4.",
    17: "Cutting off the last practical try. Play Ka4.",
    19: "Last king move before the pawn's path is finally clear — a clean, tempo-perfect finish to close the course. Play Kb4.",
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
