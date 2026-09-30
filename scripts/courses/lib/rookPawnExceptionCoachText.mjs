import { Chess } from 'chess.js';

// Deterministic coachText for the 7 curated Rook Pawn Exception levels (see
// build-rook-pawn-exception.mjs's LEVEL_SPECS for the curriculum this
// mirrors). Every one of these lines is short (1-8 White decisions), and
// each level demonstrates one specific, hand-picked idea — so rather than a
// generic phrase-template pool (the approach square-of-the-pawn and
// outflanking use for their longer, more repetitive lines), every single
// sentence below is written out by hand, once, tied to its exact ply. This
// sidesteps the exact bug that shipped on Outflanking's first draft
// (per-line counters resetting to 0 and drawing the same pool index on
// every short level, so several levels got byte-for-byte identical filler)
// by construction: there is no shared pool to exhaust.
//
// House style, same bar as squareOfThePawnCoachText.mjs / outflankingCoachText.mjs:
// plain words a beginner can follow, square names mostly confined to the
// trailing "Play <SAN>." sentence (which already names the move), and the
// word "tablebase" never appears anywhere a learner can read it. Level 1's
// opening move defines "rook pawn" and the board-edge idea from scratch for
// a first-time learner, per the house style rule that Level 1 must
// introduce new vocabulary, not just use it.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal rook-pawn-exception move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

// One entry per level, one string per White decision in that level, in
// order. No "Play <SAN>." suffix here — that's appended automatically from
// the actual played move, so the text can never drift out of sync with the
// real SAN.
const LEVEL_TEXTS = [
  // Level 1 — Why Rook Pawns Are Different
  [
    'Welcome to The Rook Pawn Exception. A pawn on the a-file or h-file is different from every other pawn: the edge of ' +
    'the board removes squares the king would normally use to get around the defender. That turns some positions any ' +
    'other pawn would win into simple draws. Watch closely — if the defending king reaches the corner in time, nothing ' +
    'forces it back out.',
    'The black king had only one safe square and stepped back to a7. The pawn advances a rank, but on its own that ' +
    'still proves nothing — the defending king is about to show exactly why the corner holds.',
    'Black went straight back to the corner, which is the whole point: from a8, the white king cannot dislodge it. ' +
    'Bring the king around to support one last push.',
    'Black is squeezed out to b8, so the pawn reaches the seventh rank with check. It looks like the winning moment — ' +
    'watch what the black king does next.',
  ],
  // Level 2 — King in Front of the Pawn
  [
    'This time the white king already stands directly in front of its own pawn — normally the winning setup, since the ' +
    'king can later step sideways and go around the defender. Against a rook pawn there is nowhere to step around to: ' +
    'the board edge is right there.',
    'Black had only one square that held and returned straight to the corner. Trying the other side looks tempting, ' +
    'but there is still no room behind the black king to slip past on that side either.',
    'Black simply walked back to a8, and nothing about the position has actually changed. Whichever side the white ' +
    'king tries, the corner always has room for the black king to meet it there.',
  ],
  // Level 3 — The Wrong Corner
  [
    'Here the black king starts well away from the action, on d7. Watch it race back toward the corner — as long as ' +
    'it arrives in time, the position only draws no matter how promising things look for White right now.',
    'Only Kc8 actually held the draw — every other square lost outright. The black king made it back just in time, so ' +
    'the pawn simply advances while the white king keeps the key squares covered.',
    'Black is pushed back again, still just barely holding on by a single square each time. One more push, and the ' +
    'classic corner defense gets tested directly.',
  ],
  // Level 4 — Same Setup, Non-Rook Pawn
  [
    'Slide this exact king-and-pawn shape one file to the right — a b-pawn instead of an a-pawn, same squares apart — ' +
    'and it wins easily, because the king can step around the defender. On the a-file there is no room to step around, ' +
    'so the same position only draws.',
    'Black returns to the only square that holds, a8. Pushing the pawn to the seventh rank looks like the final step ' +
    'forward, but from here it does not just fail to make progress — it stalemates Black immediately and seals the draw for good.',
  ],
  // Level 5 — Can the Defending King Reach the Corner?
  [
    'Black\'s king is sprinting for the corner from e7. Count the squares carefully: whether it gets there in time ' +
    'depends on exactly whose move it is right now — with White to move, the corner arrives one tempo too late.',
    'Black heads back toward d6 and the corner, but the white king has now cut straight across that path home. There ' +
    'is no square left that reaches a8 in time.',
    'With the corner now out of reach for good, the result stops being in question — from here it is just a matter of ' +
    'walking the pawn home.',
    'Black keeps shuffling between d6 and d7, unable to do anything about the pawn advancing. Another step forward.',
    'One square short of promoting now, and the white king still blocks every path back to the corner.',
    'Nothing stands in the way any longer — the new queen finishes what the footrace started.',
  ],
  // Level 6 — When the Rook Pawn Still Wins
  [
    'Every level so far has ended in a draw, but that is not the whole story. Here the black king starts on c8, too ' +
    'far from the corner to interfere at all — so this rook pawn wins exactly like any other pawn would, with no edge ' +
    'trick left to save the defender.',
    'Black\'s king only made it as far as d7, nowhere near the corner in time. Nothing is left to stop the pawn from ' +
    'promoting right now.',
  ],
  // Level 7 — Final Practical Test
  [
    'No hints this time. Work out for yourself whether Black\'s king can reach the corner before the pawn queens, then ' +
    'find the moves that actually make it happen.',
    'Black cuts back toward the queenside to try to get into the race. Keep closing the gap before committing the ' +
    'pawn to anything.',
    'The white king now blocks the most direct route back toward the corner. Every step from here matters.',
    'Black keeps sprinting across the board, but each path back to the corner keeps getting cut off in turn.',
    'Almost there — the white king takes over control of the queening square itself.',
    'With the corner fully out of reach now, the result stops being in doubt.',
    'One step from promoting, and nothing Black tries gets back in time to stop it.',
    'The race is over.',
  ],
];

export function generateRookPawnExceptionCoachText(course) {
  if (course.id !== 'rook-pawn-exception') {
    throw new Error(`expected rook-pawn-exception, received ${course.id}`);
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
