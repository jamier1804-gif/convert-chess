import { Chess } from 'chess.js';

// Deterministic coachText for the 6 curated Knight vs Pawns levels — see
// build-knight-vs-pawns.mjs's LEVEL_SPECS. Same house style as the other
// curated courses: every sentence hand-written once, no oracle wording,
// "tablebase" never appears. Level 1 introduces the course and the idea
// that a knight can blockade a pawn into a fortress draw. Per the build
// script's own note, Levels 1 and 3 never claim Black is FORCED to
// underpromote — that was checked and found untrue (a1=Q draws exactly
// like a1=R here), so the text just describes the move without inventing
// a reason for it.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal knight-vs-pawns move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

const LEVEL_TEXTS = [
  // Level 1 — The Basic Blockade
  [
    'Welcome to Knight vs Pawns. A lone knight, together with its king, can often hold a rook pawn to a dead draw — ' +
    'there\'s no way to force a result at all, no matter what happens next. Check with the knight first, pushing ' +
    'Black\'s king to a square where it can\'t immediately help the pawn.',
    'Black\'s king stepped up, but there\'s still nothing to be done. Bring the king back to b2 — right next to where ' +
    'the pawn will end up. Whatever Black promotes to, the position is already a fortress; it changes nothing.',
  ],
  // Level 2 — Getting the Knight Into Position
  [
    'This time the knight starts further from the pawn, so there\'s work to do first. Begin walking the king over — ' +
    'no need to rush the knight yet, since Black\'s king can\'t make progress on its own either.',
    'Black shadows with its own king, but nothing is actually threatened. Keep advancing.',
    'Send the knight to a1 — directly in front of the pawn now, ready to either blockade it for good or simply take it.',
    'With the knight covering the pawn\'s path, bring the king back across toward the action.',
    'Keep walking the king back. Nothing Black has done has changed anything.',
    'One more step, closing in on both the pawn and Black\'s king.',
    'The king has arrived. Simply take the pawn — there\'s nothing left for Black to hold onto.',
  ],
  // Level 3 — Blockading From the Corner Itself
  [
    'The knight starts directly on the queening square this time, so it never needs to move at all — the king does ' +
    'every bit of the work here. Start marching it up the board.',
    'Black\'s king tries to stay close, but it can\'t actually do anything useful. Keep advancing.',
    'One more step — the king is getting close to cutting Black\'s king off entirely.',
    'Keep pushing. Every square gained here is permanent; Black has no way to undo it.',
    'The king is now fully in control of the position\'s key squares.',
    'Step the knight aside to c2 — it has done its job simply by sitting on the queening square this whole time, and ' +
    'the position is a fortress regardless of what happens to the pawn now.',
  ],
  // Level 4 — When the Blockade Turns Into Mate
  [
    'Black\'s king is already boxed into the corner by its own pawn, which blocks its only escape square. Step the ' +
    'king up to c2, tightening the net.',
    'Black has nothing better than to push the pawn one more square, sealing its own king in even further.',
    'The knight delivers mate: Nb3 covers every square the king could otherwise run to, and its own pawn on a2 blocks ' +
    'the very last one.',
  ],
  // Level 5 — A Hanging Defender Isn't a Fortress
  [
    'Black\'s knight on b6 is meant to be blockading this pawn, but nothing at all is defending it. Simply capture ' +
    'it — a knight that can be taken for free was never actually stopping anything.',
    'With the blockader gone, push the pawn — there\'s no defender left on the board.',
    'Keep marching; Black\'s king is still too far away to catch it.',
    'Nothing is close enough to interfere. Queen the pawn.',
  ],
  // Level 6 — A Longer March Into Position
  [
    'The knight starts further from the pawn here than in any draw position so far — but there\'s no danger in the ' +
    'extra travel time. Check with Nc4+, starting the journey.',
    'Black\'s king steps up, unable to make any real progress. Bring the king back with Kb2.',
    'Continue repositioning with Nd2, heading toward the pawn\'s path.',
    'Take the pawn — the knight has arrived exactly in time, however long the journey took.',
  ],
  // Level 7 — A Longer Path to the Same Mate
  [
    'The same mating idea from before still works here, even though the knight starts on the opposite side of the ' +
    'board. Step the king up to c2 first, keeping Black\'s king boxed into the corner.',
    'Black has nothing better than to shuffle in place. Begin the knight\'s journey with Nd2.',
    'Continue rerouting with Ne4.',
    'Keep the knight moving toward its mating square with Nc5.',
    'Almost there — reposition to Nd3.',
    'One more repositioning move to c1, and the knight is finally in position. Black\'s pawn is forced forward next, ' +
    'sealing its own king in even further.',
    'The knight delivers mate: Nb3 covers every escape square, exactly like the shorter version of this idea.',
  ],
  // Level 8 — Final Test
  [
    'White to move and win. Work out how far Black\'s knight actually is from being able to help before deciding on a plan.',
    'The knight rushes back with check, but capturing it costs a tempo it doesn\'t have to spare — sidestep the king ' +
    'instead and keep the plan moving.',
    'Push the pawn — the knight is still nowhere near stopping it.',
    'Keep marching the king up to support the pawn\'s final steps.',
    'Nothing Black has can reach this pawn in time. Queen it.',
  ],
];

export function generateKnightVsPawnsCoachText(course) {
  if (course.id !== 'knight-vs-pawns') {
    throw new Error(`expected knight-vs-pawns, received ${course.id}`);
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
