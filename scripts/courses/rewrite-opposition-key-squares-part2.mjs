#!/usr/bin/env node
/**
 * Continues rewrite-opposition-key-squares.mjs for levels 5-22 (the win
 * levels 5-11 that require a real king race rather than a pre-won key
 * square, and the draw levels 12-22 where the learner's White king loses
 * that race or never gets close, so the ceiling is a hold, not a win).
 *
 * Same contract as part 1: raw text ends with literal "Play <SAN>.",
 * opening move <=70 words, later moves <=55, no banned filler.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const PATH = 'static/courses/opposition-key-squares.json';

const REWRITES = {
  // L5 — Patient Breakthrough: White's king ISN'T on a key square yet (e4;
  // pawn e3 not past midline, key squares d5/e5/f5) — this is a real race,
  // won because White gets to move with room to advance.
  'win-e3-pawn-king-e4-vs-king-e7-white-to-move-1': {
    1: "No shortcut this time — your king isn't on a key square yet, so this is a genuine race, not a formality. Head for e5 and make Black prove they can stop you. Play Ke5.",
    3: "Black tries to get around behind you, but chasing a king around the board takes patience. Follow it back toward the pawn's side. Play Kf6.",
    5: "Every step you take toward the queenside, Black's king has to match — and it's running out of useful replies. Play Kf7.",
    7: "Black's king is getting boxed away from the pawn one square at a time. Play Kg6.",
    9: "Here's the trick: when shuffling the king isn't gaining ground, push the spare pawn instead. It changes nothing about the position except whose move it is — and that's exactly the point. Play e4.",
    11: "Same king dance, new pawn square. Black still can't find the one move that actually holds. Play Kf6.",
    13: "Circling back toward e5 — Black's king is being walked in ever-tighter counter-circles now. Play Ke5.",
    15: "One more lap. This kind of patient repetition is most of what king-and-pawn endgames actually are. Play Kf6.",
    17: "Closing in for real now — there's nowhere left for Black's king to hide from the pawn's path. Play Ke6.",
    19: "Second spare pawn move, same idea as the first: pass Black the move and watch them run out of squares. Play e5.",
  },
  // L6 — Distant Breakthrough: kings aren't even lined up at the start
  // (e4 vs f6) — first job is getting into the race at all.
  'win-e3-pawn-king-e4-vs-king-f6-white-to-move-2': {
    1: "Your king and Black's aren't even facing off yet — before any opposition battle can happen, you need to get lined up. Head toward the pawn's key squares and force the issue. Play Kf4.",
    3: "Stepping back toward the centre keeps every option open while Black commits first. Play Ke4.",
    5: "Now the kings are properly facing off, and it's Black who has to give ground. Play Kf5.",
    7: "Push further and Black's king has less and less of the board left to defend. Play Kg5.",
    9: "A small retreat that actually gains ground — the king's aiming to swing around the other side now. Play Kf5.",
    11: "Around the side and in — Black can't guard both approaches to the pawn's key squares at once. Play Kf6.",
    13: "Deeper still. Black's king is being squeezed toward its own back rank. Play Ke6.",
    15: "Reserve tempo time: the pawn moves instead of the king, so Black has to be the one to give way. Play e4.",
    17: "Around and past — there's no defensive setup left that covers everything. Play Ke7.",
    19: "Last few steps home; Black's king is a spectator at this point. Play Kd6.",
  },
  // L7 — Narrow Breakthrough: king is ALREADY on a key square (e5) — same
  // automatic-win theorem as levels 1-4, just via a pawn still on e3.
  'win-e3-pawn-king-e5-vs-king-e7-white-to-move-3': {
    1: "Same theorem as always, dressed up slightly differently: your king already sits on e5, a key square for this pawn even though the pawn itself is still all the way back on e3. That alone wins it — the rest is just carrying out the technique. Play e4.",
    3: "Black tries to slide around, but e5 already blocks every useful path forward. Play Kf6.",
    5: "Pushing with check keeps Black's king from settling anywhere comfortable. Play e5+.",
    7: "Every check and every step tightens the net a little more. Play Ke6.",
    9: "Advance and let Black's king bounce between squares that all lose eventually. Play Ke7.",
    11: "Back toward the centre — no rush, the win doesn't go anywhere. Play Ke6.",
    13: "Around the side now, herding Black's king toward the edge of the board. Play Kf7.",
    15: "Deeper into Black's half, and there's less board left to run to. Play Kg6.",
    17: "Nearly there — Black's king is running out of corners. Play Kg7.",
    19: "Into the corner it goes. From here it's only a matter of moves. Play Kh8.",
  },
  // L8 — Wide Breakthrough: neither king on a key square nor aligned;
  // genuine race across a wide stretch of the board.
  'win-e3-pawn-king-d4-vs-king-e7-white-to-move-4': {
    1: "No key square banked yet, and the kings aren't lined up either — this one has to be earned the long way, ranging wide across the board. Play Ke5.",
    3: "Testing the kingside first, just to see how Black reacts. Play Kf5.",
    5: "Back toward the centre — sometimes the most useful move is the one that keeps every option open. Play Ke5.",
    7: "Now try the other side entirely. Black's king can't cover both flanks. Play Kd6.",
    9: "Spare pawn move — pass Black the move without giving up any of the ground you've gained. Play e4.",
    11: "Further across the board, and Black's defensive setup is stretched thinner every move. Play Kc6.",
    13: "Back toward the centre again — the king's covering a wide arc while Black's is stuck reacting. Play Kd6.",
    15: "One more probe, this time toward the kingside. Play Ke6.",
    17: "Back to d6 — same square, but Black has one fewer useful reply than last time. Play Kd6.",
    19: "Into the heart of Black's position. The wide detour finally pays off. Play Kd7.",
  },
  // L9 — Hidden Breakthrough: pawn already on e5 (past midline, key
  // squares d6/e6/f6), king on d5 — close but not there yet; a genuinely
  // less obvious route than the earlier levels.
  'win-e5-pawn-king-d5-vs-king-d8-white-to-move-7': {
    1: "The pawn's already on e5, so its key squares are just one rank ahead — d6, e6, f6 — but your king's parked on d5, one square short of all three. Not obvious how to get there without losing the pawn along the way, which is exactly the point. Play Kd6.",
    3: "Straight to a key square — from here the pawn's future is starting to look a lot more certain. Play Ke7.",
    5: "Deeper still, and Black's king is being crowded off the board's most useful squares. Play Ke8.",
    7: "Circling back gives up nothing — the key square's already yours, so there's time to manoeuvre. Play Kd8.",
    9: "Back to d7, tucked in right where the pawn will need protecting later. Play Kd7.",
    11: "Now the pawn finally moves — with the king already in support, there's no rush that could go wrong. Play e6.",
    13: "Guarding the approach to e8 before anything gets close to queening. Play Ke8.",
    15: "Black's running out of squares that don't lose immediately. Play Ke7.",
    17: "Back to d7, still shepherding the pawn's path home. Play Kd7.",
    19: "One more repositioning, and the point is essentially made. Play Kc8.",
  },
  // L10 — Bold Breakthrough: king already on a key square (g6) — won
  // before it starts, but the actual escort takes a long, wandering route.
  'win-f5-pawn-king-g6-vs-king-f8-white-to-move-9': {
    1: "Already won, if you know where to look — g6 is a key square for this pawn, so no matter how this looks over the next several moves, the result was decided before you made a move. Play Kf6.",
    3: "A bold-looking march right past Black's king. It works because the result was never in doubt. Play Ke7.",
    5: "Straight into the thick of it — there's no defensive setup that actually holds here. Play Ke8.",
    7: "Back out again. When you're already winning, there's no need to rush the finish. Play Ke7.",
    9: "Around toward the pawn's side, tightening things up before the final push. Play Kf7.",
    11: "One more loop — Black's king is just being walked in circles at this point. Play Ke7.",
    13: "Back toward the pawn again, closing in on the actual finish. Play Kf7.",
    15: "Chasing Black's king toward the edge of the board now. Play Kg7.",
    17: "Deeper into the corner it goes, with nowhere left to hide. Play Kh6.",
    19: "Last few steps before the technique finally gets to pay off. Play Kg5.",
  },
  // L11 — Steady Breakthrough: king already on a key square (c5) — won
  // from the start; text should emphasise unhurried, methodical escort.
  'win-c3-pawn-king-c5-vs-king-c7-white-to-move-10': {
    1: "Your king's already standing on c5, a key square for this pawn — the win is locked in, so from here it's just steady, unhurried technique. No need to force anything. Play Kb5.",
    3: "With the key square secure, the pawn can finally get moving. Play c4.",
    5: "Back toward the centre — there's no rush, and staying flexible costs nothing here. Play Kb4.",
    7: "One step at a time, methodically closing the distance to the queening square. Play Kb5.",
    9: "Same steady march, another square gained. Play Kb6.",
    11: "Black's king is being nudged further and further from anywhere useful. Play Kb7.",
    13: "Around toward the pawn's own path now, escort duty in full swing. Play Kc7.",
    15: "Back to the centre file — steady as ever, no wasted urgency. Play Kc6.",
    17: "One more step, and the position is basically settled. Play Kd6.",
    19: "Last bit of housekeeping before the pawn's run home. Play Kc6.",
  },

  // ── Draw levels: the learner still plays White, but this time Black's
  // king either already holds the key square/opposition, or wins the race
  // to it — so the ceiling here is holding a draw, not converting a win.
  // These levels teach the OTHER side of the same theorem: recognising
  // when the position in front of you simply isn't winning.

  // L12 — Sharp Key-Square Hold: Black already has the opposition (kings
  // one square apart on the e-file, White to move) — the draw is set from
  // move one, and Black's replies have to be precise to keep it that way.
  'draw-e3-pawn-king-e4-vs-king-e6-white-to-move-1': {
    1: "Black's king already has the opposition here — one square between the kings on the e-file, and it's your move, which is exactly the side you don't want to be on. Try everything you like; there's no way through if Black plays accurately. Play Kf4.",
    3: "A spare tempo, same idea as the winning lines — except this time it's not enough to actually break through. Play e4.",
    5: "Try the other side instead. Black just needs to keep meeting you, move for move. Play Kg4.",
    7: "Back toward the centre. Every route leads to the same conclusion if Black doesn't slip. Play Kf3.",
    9: "One more approach — Black's king has an answer for this one too. Play Ke3.",
    11: "There genuinely isn't a clever try left; this position holds no matter which key square you aim for. Play Kf2.",
    13: "Still nothing. It's worth playing this out anyway — recognising a dead position early is half the skill. Play Kf1.",
    15: "Circling back one more time, mostly to prove to yourself there's no hidden win here. Play Ke2.",
    17: "Last lap. Black's precise replies have held the whole way through. Play Kf3.",
    19: "And there it is — a draw, earned by Black's accuracy rather than given away by White's mistake. Play Kg4.",
  },
  // L13 — Long Key-Square Hold: same close-opposition denial as L12, but
  // White tries a much longer detour before conceding — Black eventually
  // even wins the pawn outright.
  'draw-e3-pawn-king-d4-vs-king-d6-white-to-move-2': {
    1: "Black holds the opposition again — one square apart on the d-file, your move. This time you get a longer run at it before the position gives up its secret. Play Kc4.",
    3: "Trying the queenside flank instead of banging straight into the wall. Play Kb3.",
    5: "Back toward the centre to test whether Black's attention has wandered. It hasn't. Play Kc4.",
    7: "One more probe. Black's king matches every step without needing to think too hard about it. Play Kc5.",
    9: "Retreating doesn't lose anything here — there was nothing to protect in the first place. Play Kc4.",
    11: "A long swing out to the queenside, the most ambitious try yet. Play Kb5.",
    13: "All the way to the edge of the board — and Black still has time to answer. Play Ka6.",
    15: "The detour hasn't achieved anything except taking the scenic route to the same draw. Play Kb7.",
    17: "Eventually Black's king even collects the pawn for free, since there was nothing left defending it. Play Kc7.",
    19: "Losing the pawn doesn't cost the game — a king can't win alone, so the draw was always the ceiling here. Play Kc8.",
  },
  // L14 — Short Key-Square Hold: White's king starts nowhere near the
  // pawn at all, so Black just takes it on move one — the shortest,
  // simplest version of "this was already a draw."
  'draw-e3-pawn-king-e6-vs-king-e4-white-to-move-3': {
    1: "Look at the distances here: your king's on e6, the pawn's on e3, and Black's king is standing right next to it. There's no version of this where the pawn survives, and that's fine — no pawns left means no way for either side to win. Play Kf6.",
    3: "The pawn's already gone in all but name, so there's nothing left to protect. Play Kg5.",
    5: "A bare king can wander wherever it likes now — there's nothing left to calculate. Play Kf6.",
    7: "Still just two kings on an empty board. This is as safe as chess positions get. Play Kg7.",
    9: "No plan required from here — just don't do anything silly enough to lose on time. Play Kf8.",
    11: "Wandering back — it genuinely doesn't matter where either king goes now. Play Kg7.",
    13: "Into the corner and back out again; the result was decided the moment the pawn fell. Play Kh7.",
    15: "One more lap around an empty board. Play Kg6.",
    17: "Still nothing to fight over. Play Kf5.",
    19: "And that's the whole lesson: recognise a dead position the instant it happens, and don't waste energy pretending otherwise. Play Ke4.",
  },
  // L15 — Central Key-Square Hold: Black's king starts ON e5, one of the
  // pawn's own key squares, before White even moves — the check on move 2
  // is the only real try, and it isn't enough.
  'draw-e3-pawn-king-d3-vs-king-e5-black-to-move-4': {
    1: "Black's king already sits on e5 — one of this pawn's own key squares — before you've made a single move. Occupying a key square wins it for whoever gets there first, and this time that's not you. Play e4+.",
    3: "A check is the one try worth making, just to see if Black's king goes somewhere careless. It won't. Play Kc4.",
    5: "Chasing around the centre file, and Black's replies keep mirroring yours exactly. Play Kd4.",
    7: "Advance anyway — there's no harm in it, and it removes any last hope Black had of counterplay. Play e5.",
    9: "Still no way through; Black's king shadows the pawn's every step. Play Kc3.",
    11: "Back to the centre. This particular dance can go on for a very long time without changing anything. Play Kc4.",
    13: "One more approach from a different angle, more out of thoroughness than real hope. Play Kd4.",
    15: "Black's accuracy hasn't wavered once through all of this. Play Kd3.",
    17: "Last few tries, mostly to confirm what was already obvious from move one. Play Kc4.",
    19: "And there's the draw — decided the instant Black's king beat yours to the key square. Play Kd5.",
  },
  // L16 — Flanking Key-Square Hold: genuine race from scratch (neither
  // king starts on a key square) — but Black's flanking route gets there
  // first and eventually wins the pawn.
  'draw-e3-pawn-king-d3-vs-king-e7-black-to-move-5': {
    1: "Neither king has grabbed a key square yet, so this really is a fair race — it's just one Black wins by going around the flank instead of straight down the middle. Play Kc3.",
    3: "Trying the other flank in reply, hoping to beat Black there first. Play Kb2.",
    5: "Black's taking the long way round too. Whoever arrives first at d5, e5 or f5 controls the whole ending. Play Kc1.",
    7: "Back into the fight — the queenside detour hasn't quite paid off yet. Play Kc2.",
    9: "One more step, and Black's king is already closer to the key squares than yours is. Play Kc3.",
    11: "A different angle, mostly out of necessity now rather than real hope. Play Kb3.",
    13: "Black reaches the key square first — from here, the position is a draw no matter what follows. Play Kc4.",
    15: "The pawn falls a few moves later, once there's genuinely nothing left defending it. Play Kc3.",
    17: "Still nothing to be done — the race was lost several moves ago. Play Kc4.",
    19: "Last few shuffles before settling into the inevitable. Play Kc5.",
  },
  // L17 — Timely Key-Square Hold: Black to move first with an even file
  // gap — the reserve pawn tempo (e4) is the key moment, timed to try to
  // seize back the initiative, but it isn't quite enough.
  'draw-e3-pawn-king-d3-vs-king-d6-black-to-move-6': {
    1: "Black moves first here, and with the kings evenly spaced on the d-file, that's enough to keep the initiative out of your hands from the very start. Play Ke4.",
    3: "Pushing forward to contest the centre before Black's king can fully commit anywhere. Play Kf4.",
    5: "Here's the reserve pawn tempo, played at exactly the moment it might matter most — timing this well is the whole skill in these positions. Play e4.",
    7: "Even with the well-timed push, Black's king has an answer ready. Play Ke3.",
    9: "Trying to swing around to the queenside instead. Play Kd4.",
    11: "Further across — Black's replies keep arriving just in time. Play Kc4.",
    13: "One more step in the same direction, testing whether the defence ever cracks. Play Kc3.",
    15: "It doesn't. Every timely try gets a timely answer. Play Kd3.",
    17: "Back toward the centre to wrap things up. Play Kd2.",
    19: "Last move of the sequence, and the draw was never really in doubt once move one passed. Play Ke1.",
  },
  // L18 — Forcing Key-Square Hold: Black has (odd-gap) opposition on the
  // e-file from the start; White tries several forcing tries, none work.
  'draw-e4-pawn-king-e5-vs-king-e7-white-to-move-7': {
    1: "One square apart on the e-file, and it's your move — Black has the opposition again, which means every forcing try from here needs to actually work, not just look active. Play Kf5.",
    3: "Swinging wide to the kingside, forcing Black to commit to a side. Play Kg4.",
    5: "Back toward the centre — Black's reply is exactly as solid as the last one. Play Kf4.",
    7: "Straight back at the key square, more out of persistence than genuine hope. Play Ke5.",
    9: "Trying the queenside instead this time. Play Kd5.",
    11: "Further across — same story on this side of the board. Play Kc5.",
    13: "Back toward the centre one more time. Play Kd4.",
    15: "There's no forcing sequence hiding in here; it's a draw, cleanly. Play Ke3.",
    17: "The pawn advances anyway — it can't hurt, and it removes any last practical chances for Black to go wrong. Play e5.",
    19: "Final few moves, mostly a formality at this point. Play Kf4.",
  },
  // L19 — Deep Key-Square Hold: Black to move, White's king not yet on a
  // key square — a long tussle before Black eventually wins the pawn deep
  // into the sequence.
  'draw-e5-pawn-king-f5-vs-king-e8-black-to-move-8': {
    1: "Black moves first, and your king hasn't reached a key square yet — this one takes a while to resolve, which is exactly why it's worth playing all the way through rather than assuming. Play Kg4.",
    3: "Testing the kingside route while Black's king is still deciding where to commit. Play Kf5.",
    5: "Back toward the centre. Nothing's been settled yet either way. Play Kf4.",
    7: "One more attempt at the key squares — Black's defence hasn't cracked. Play Kg5.",
    9: "Further along the same side, still searching for a gap that isn't there. Play Kh5.",
    11: "Deep into the position now, and the outcome is still genuinely unclear from the board alone. Play Kh6.",
    13: "Circling toward the pawn's own square, more in hope than expectation. Play Kg7.",
    15: "And here it is — Black's king finally reaches the pawn and simply takes it. Play Kf7.",
    17: "With the pawn gone, there's nothing left to fight over. Play Ke8.",
    19: "The rest is just two kings on a board with nothing between them. Play Kd8.",
  },
  // L20 — Clean Key-Square Hold: Black has the (odd-gap) opposition on
  // the c-file from move one — the tidiest, most straightforward denial
  // in the whole draw set.
  'draw-d3-pawn-king-c4-vs-king-c6-white-to-move-9': {
    1: "About as clean as this gets: one square apart on the c-file, your move, and Black already has the opposition. The pawn can still advance, but the king can't force its way past. Play d4.",
    3: "Trying the queenside instead — Black's reply is just as tidy as the last one. Play Kb3.",
    5: "Back toward the centre. There's no messy detour here, just a clean no. Play Kb4.",
    7: "One more attempt from the other side, for completeness. Play Kc3.",
    9: "Same answer as always. Play Kc4.",
    11: "Back again — this position really is as simple as it looked on move one. Play Kb4.",
    13: "Final approach before conceding the point cleanly. Play Kb3.",
    15: "The pawn pushes on anyway, since it costs nothing to try. Play d5.",
    17: "Out toward the edge, just to rule out any last long-shot idea. Play Ka4.",
    19: "And that's a clean draw, no drama required. Play Kb5.",
  },
  // L21 — Tactical Key-Square Hold: neither king aligned at the start;
  // White even tries advancing the pawn twice to force a breakthrough,
  // but Black's king keeps pace throughout.
  'draw-f3-pawn-king-g3-vs-king-f7-white-to-move-10': {
    1: "Nothing's aligned yet, and Black's king is close enough to match you step for step — every tempo here genuinely counts, in either direction. Play Kg4.",
    3: "Pushing toward the centre to contest the key squares directly. Play Kf4.",
    5: "One more step in, and Black's reply is still exactly precise enough. Play Ke4.",
    7: "Advancing the pawn itself this time, trying to force matters rather than out-manoeuvre. Play f4.",
    9: "And again — sometimes the plan really is just to keep pushing and see if the defence ever blinks. Play f5.",
    11: "Back toward the centre to keep the king involved too. Play Ke5.",
    13: "One more shuffle, still level. Play Ke4.",
    15: "Trying yet another angle — thorough, if nothing else. Play Ke3.",
    17: "Back in, no closer to a breakthrough than several moves ago. Play Kf4.",
    19: "Last attempt of the sequence, and the position holds the whole way through. Play Ke5.",
  },
  // L22 — Positional Key-Square Hold: White's king starts miles from the
  // action (b8!) while Black's sits right next to the pawn — the cautionary
  // tale about wandering the king off to nowhere, then losing the pawn.
  'draw-c5-pawn-king-c8-vs-king-c6-white-to-move-11': {
    1: "Your king's all the way up on b8 while Black's is sitting right next to the pawn on c6 — that's not a technique problem, that's a king that wandered off somewhere it shouldn't have. Play Kb8.",
    3: "Heading further into the corner doesn't fix anything — the pawn still isn't defended, and now the king's even further from helping. Play Ka8.",
    5: "Trying to come back and cover some ground, but this is exactly why king placement matters before you even think about the pawn. Play Kb7.",
    7: "Circling back toward the centre, mostly damage control at this point. Play Kc7.",
    9: "Black doesn't rush to grab the pawn immediately, so there's still a little time to reposition. Play Kb8.",
    11: "Back toward the middle of the action, trying to find some useful role for the king. Play Kc8.",
    13: "One more step — there's genuinely no way to protect what's already lost. Play Kd8.",
    15: "And there it is: the pawn falls once Black's king finally decides to take it. Play Kc8.",
    17: "With the pawn gone, the lesson's already been learned — keep the king near the action, not off sightseeing in the corner. Play Kc7.",
    19: "The rest plays itself out as a bare-king draw. Play Kc8.",
  },
};

const course = JSON.parse(readFileSync(PATH, 'utf8'));
let applied = 0;
for (const line of course.lines) {
  const patch = REWRITES[line.id];
  if (!patch) continue;
  for (const step of line.mainLine) {
    if (patch[step.ply] !== undefined) {
      step.coachText = patch[step.ply];
      applied++;
    }
  }
}
writeFileSync(PATH, JSON.stringify(course, null, 2) + '\n');
process.stdout.write(`Applied ${applied} rewritten coachText entries across ${Object.keys(REWRITES).length} levels.\n`);
