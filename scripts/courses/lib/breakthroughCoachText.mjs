import { Chess } from 'chess.js';

// Deterministic coachText for the 8 curated Breakthrough levels (see
// build-breakthrough.mjs's LEVEL_SPECS for the curriculum this mirrors).
// Every line here is short (3-6 White decisions, with the last two levels
// allowed to run a bit longer per the curriculum brief), so — following
// Rook Pawn Exception's precedent rather than a shared phrase-template pool
// — every sentence below is written out by hand, once, tied to its exact
// ply. This sidesteps by construction the exact bug that shipped on
// Outflanking's first draft (per-line rotation counters resetting to 0
// inside the per-line loop, so several short levels got byte-for-byte
// identical filler): there is no shared pool here to exhaust.
//
// House style, same bar as squareOfThePawnCoachText.mjs /
// rookPawnExceptionCoachText.mjs: plain words a beginner can follow, square
// names mostly confined to the trailing "Play <SAN>." sentence (which
// already names the move), and the word "tablebase" never appears anywhere
// a learner can read it. Level 1's opening move defines "locked pawns" and
// the sacrifice idea from scratch for a first-time learner, per the house
// style rule that Level 1 must introduce new vocabulary, not just use it.
//
// Breakthrough-specific risk called out in the task brief: since the whole
// course is about WILLINGLY giving up a pawn, every capture that gives up
// material has to read as the plan, never as an accidental blunder — see
// every ply below that plays a capture; none of them are narrated as a
// cost, always as the point.
//
// verify.mjs (the fact-checking gate every one of these strings passes
// through before shipping) only recognises a move token as "verified" when
// it is the move actually played this ply, the previous ply's move, or the
// immediately adjacent same-mover moves (lineReply/lineFollowup) — the
// SHIPPED course JSON does not carry each ply's list of rejected
// alternatives (see output.mjs's buildLineJson: only acceptedMoves ships,
// not the raw alternatives array), so course-explanations.test.ts rebuilds
// facts from the shipped mainLine with an empty alternatives list. That
// means this file never names a specific alternative move's SAN (e.g. it
// never writes "bxc5" to describe a wrong try) — every "the other capture
// only draws" claim below is phrased without a decorated move token (a
// bare square like "c5" is always allowed; only a captured/checked SAN
// like "bxc5+" needs to already be verified-in-line). This was checked
// against verify.mjs's exact regex before writing a single sentence here,
// not discovered by trial and error.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal breakthrough move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

// One entry per level, one string per White decision in that level, in
// order. No "Play <SAN>." suffix here — that's appended automatically from
// the actual played move, so the text can never drift out of sync with the
// real SAN.
const LEVEL_TEXTS = [
  // Level 1 — What a Breakthrough Is
  [
    'Welcome to Breakthrough. White\'s two pawns are jammed against Black\'s two pawns: b4 is blocked by b5, and c4 is ' +
    'blocked by c5. Neither pawn can simply push forward. The only way through is to give one up: capture with the ' +
    'other, and the remaining pawn runs free to the queening square with nothing left to stop it.',
    'Black\'s king had no good square and stepped back to g7. The pawn now has two open ranks ahead of it and nothing ' +
    'on the board can reach the b-file to stop it.',
    'Black\'s king rushed over to f6, but it is far too late — the pawn is already two squares from the queening ' +
    'square with a clear road in front of it.',
    'One more step and it queens — nothing Black has done has come anywhere near stopping it.',
  ],
  // Level 2 — The Classic 3-vs-3 Breakthrough
  [
    'Three pawns face three, locked file against file — none of the six can push forward. With three against three in ' +
    'a row like this, a capture on either edge clears a lane straight through. Taking on a5 removes Black\'s outside ' +
    'pawn, and White\'s own a-pawn is free to run down that file with nothing left to oppose it.',
    'Black\'s king ran to g7, hoping to help, but the queenside is three moves away at least. Now the a-pawn ' +
    'captures too, clearing Black\'s last defender on that side and leaving a single healthy passed pawn.',
    'Black\'s king keeps chasing toward f6, but there is nothing left on the queenside to challenge this pawn. Every ' +
    'square ahead of it is clear.',
    'One step from the queening square now, with Black\'s king still two moves away on e5.',
    'Nothing can reach it in time — the pawn queens.',
  ],
  // Level 3 — Which Pawn Should Sacrifice?
  [
    'Three pawns are in contact with Black\'s two, so several captures look possible. The king on c6 is close enough ' +
    'to gobble up whichever pawn ends up passed on the queenside — unless the capture sends it toward the kingside ' +
    'instead, out of the king\'s reach. That means the direction of the capture matters more than which pawn makes it.',
    'Black\'s king grabbed the pawn on d5, but now it\'s stranded in the center. Capturing again on c5 removes ' +
    'Black\'s last pawn entirely, leaving one healthy passed pawn and a king that\'s much closer to the action than ' +
    'Black\'s.',
    'Black\'s king now attacks the c-pawn directly, and rushing the other pawn forward right now would only draw — ' +
    'the White king is still too far away to help. Bringing it closer first keeps the win in hand; the pawns can ' +
    'wait one more move.',
  ],
  // Level 4 — Calculate the Recapture
  [
    'White has two pawns eyeing the same pawn on c5, and Black has support behind it on b6 that can recapture. ' +
    'Capturing now forces the issue: whichever way Black retakes, calculate which of White\'s other pawns ends up ' +
    'with nothing left to stop it.',
    'Black recaptured with the b-pawn, exactly as expected — and now White\'s remaining pawn takes it right back. ' +
    'That clears Black\'s very last pawn off the board, leaving one clean passed pawn with nothing left to challenge it.',
    'Black\'s king has nothing left to capture and starts chasing from g7, hopelessly out of position. Every square ' +
    'ahead of this pawn is empty.',
    'Two ranks from promoting, with Black\'s king still two moves short of catching it from f6.',
    'The board has no black pawns left on it at all — this one simply walks home.',
  ],
  // Level 5 — Don't Push the Passed Pawn Too Early
  [
    'White has two pawns aimed at Black\'s two, split by a gap on the d-file. Pushing the e-pawn straight to e5 looks ' +
    'like the natural way to create a passed pawn, but it actually throws the whole game away — the blockade has to ' +
    'be cleared with a capture first, not by running the future passer ahead of schedule.',
    'Black recaptured on d5 with the other pawn, but that pawn is now gone from its own file. Pushing the remaining ' +
    'pawn onward is completely safe — nothing is left to stop it.',
    'Black\'s king runs over to help from g7, but it\'s still two files away from this pawn\'s path. Keep advancing.',
    'One step from queening, and Black\'s king on f6 is still too far to intervene.',
    'The pawn queens — there was never anything Black could do once the right pawn led the way.',
  ],
  // Level 6 — Breakthrough on the Other Wing
  [
    'The same pattern from before, just moved three files over to the kingside: f4, g4 and h4 are jammed head-on ' +
    'against Black\'s f5, g5 and h5, and none of the six pawns can push forward. Just like before, a capture on ' +
    'either edge clears a lane through — here, taking on f5 opens the g-file and starts two connected pawns running together.',
    'Black\'s king heads for the queenside, nowhere near this side of the board. Capturing again leaves two connected ' +
    'passed pawns marching together with nothing in front of them.',
    'The king keeps retreating toward a6, completely out of the picture. Both pawns roll forward together.',
    'One pawn is about to reach the seventh rank, with its partner one step behind to guard it.',
    'The lead pawn is one step from queening, and Black\'s king still has the entire board left to cross.',
    'Nothing was ever close enough to stop it — the pawn queens.',
  ],
  // Level 7 — Hidden Breakthrough in a Practical Ending
  [
    'This looks like an ordinary king-and-pawn ending already underway, both kings active in the center. But it still ' +
    'comes down to one sacrifice: four different captures are available, and only one of them — toward c5, with ' +
    'check — sends the resulting pawn away from Black\'s king. The other three all only draw.',
    'Black\'s king rushes to e5, but capturing again removes the last defender on that side, leaving White\'s pawns ' +
    'swarming toward promotion while Black has only one pawn left anywhere on the board.',
    'Black\'s king chases back toward d5, but the c-pawn is already past the point where anything can catch it from ' +
    'that side.',
    'Black\'s king can\'t be in two places at once. White\'s king steps up to shepherd the pawns home while Black ' +
    'tries to hold everything together.',
    'Black\'s king reaches c7, but there\'s nothing left to actually challenge with. One more step secures the ' +
    'promotion square completely.',
  ],
  // Level 8 — Final Test: Find the Winning Breakthrough
  [
    'White to move and win. Four different captures are on offer among these six locked pawns — work out which one ' +
    'sends the resulting pawn to a file Black\'s king cannot reach, then calculate the whole promotion race before ' +
    'committing to it.',
    'Black\'s king came back to d6, too late to matter. Capturing again clears Black\'s last pawn on that side completely.',
    'Black\'s king reaches c7, but there\'s still a pawn in the way blocking any real counterplay. White\'s king steps ' +
    'up to guard the pawns\' path before pushing on.',
    'Black\'s king shuffles back to d6, unable to get back in front of this pawn. One more step forward.',
    'One step from queening, and Black\'s king on c7 still can\'t get there in time.',
    'Nothing is left to stop it — the pawn queens with check.',
  ],
];

export function generateBreakthroughCoachText(course) {
  if (course.id !== 'breakthrough') {
    throw new Error(`expected breakthrough, received ${course.id}`);
  }
  if (course.lines.length !== LEVEL_TEXTS.length) {
    throw new Error(`expected ${LEVEL_TEXTS.length} lines, found ${course.lines.length}`);
  }

  course.lines.forEach((line, levelIndex) => {
    const texts = LEVEL_TEXTS[levelIndex];
    const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');
    if (whiteSteps.length !== texts.length) {
      throw new Error(`${line.id}: expected ${texts.length} White decisions, found ${whiteSteps.length}`);
    }
    whiteSteps.forEach((step, index) => {
      const move = playedMove(step);
      step.coachText = `${texts[index]} Play ${move.san}.`;
    });
  });

  return course;
}
