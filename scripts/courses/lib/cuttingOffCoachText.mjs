import { Chess } from 'chess.js';

// Deterministic coachText for the 6 curated Cutting Off the King levels —
// see build-cutting-off-the-king.mjs's LEVEL_SPECS for the curriculum.
// Same house style as breakthroughCoachText.mjs: every sentence hand-written
// once, tied to its exact ply, no shared rotation pool to exhaust, no
// oracle wording ("N moves preserve the win"), the word "tablebase" never
// appears. Level 1's opening move introduces the course and defines what
// "cutting off the king" actually means for a first-time learner.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal cutting-off-the-king move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

const LEVEL_TEXTS = [
  // Level 1 — The Rook Wall
  [
    'Welcome to Cutting Off the King. A rook standing on an open file builds a wall the enemy king can never cross: ' +
    'stepping onto that file would walk straight into check, so the king simply can\'t do it. Put the rook on g1 and ' +
    'Black\'s king is sealed off the f-file for good — the pawn can march home with nothing left to stop it.',
    'Black\'s king is still stuck behind the wall and can only shuffle along its own side of the board. Push the pawn ' +
    'forward — there are two clear ranks ahead of it.',
    'Nothing has changed for Black\'s king; it still can\'t set foot on the f-file. Keep advancing.',
    'Two ranks from promoting now, and the king is exactly as shut out as it was on move one.',
    'One more step and the king still can\'t interfere — it can only watch from the wrong side of the wall.',
    'The wall held the whole way there. Queen the pawn.',
  ],
  // Level 2 — Improve the King First
  [
    'Black\'s king starts much further back this time, so there\'s no need to build the wall or push the pawn just ' +
    'yet. Bring your own king forward first — an active king makes everything that follows easier, and Black can\'t ' +
    'do anything to punish the delay.',
    'Black\'s king edged closer but still can\'t touch anything. Now build the wall: the rook goes to the file in ' +
    'front of the pawn and Black\'s king is locked out of it completely.',
    'The king is sealed off the e-file. Start the pawn marching — nothing is left that can slow it down.',
    'Black\'s king keeps shuffling on its own side of the wall. Keep pushing.',
    'The king edges closer to the wall itself, but distance from the file is all that matters, not distance from the ' +
    'pawn. Advance again.',
    'One rank short of the queening square, and the king is no closer to stopping it than it was five moves ago.',
    'Nothing was ever going to get through. Queen the pawn.',
  ],
  // Level 3 — Cutting Off Along a Rank
  [
    'The same wall works turned on its side: a rook on a rank seals the king out of every square on the far side of ' +
    'that rank, exactly like a rook on a file seals off a file. Black\'s king is already active in the centre, so the ' +
    'rook needs room to breathe — Re4 holds the rank while staying clear of the king\'s path.',
    'Black\'s king edges toward the rook, hoping to harass it into a bad square. Slide along the rank to Rg4 — the ' +
    'cutoff on rank 4 is exactly as solid from here as it was on e4.',
    'The king keeps coming, but a rook on an open rank can retreat to any square along it without ever letting the ' +
    'king cross. Shuffle back to e4.',
    'Still chasing, still getting nowhere near rank 4. Drop the rook to e2, well out of the king\'s reach, while the ' +
    'cutoff stays exactly as effective.',
    'With the rook safely shuffled away from the king, this is the moment to bring your own king into the game — it ' +
    'has no wall to worry about, only the open board.',
    'Black\'s king gave up chasing the rook and heads toward the queenside instead. Swing the rook over to e5 — still ' +
    'on the fourth rank, still an unbreakable barrier, now also eyeing the king\'s new path.',
    'Time to let the pawn join in — advancing it costs no control over the cutoff at all.',
    'Slide the rook back to e2, tucking it away from any future harassment while the king and pawn take over the work.',
  ],
  // Level 4 — Switch the Wall to Win the Rook
  [
    'Black has a rook this time, but it\'s simply hanging on g8 with nothing defending it. Rg1+ does two jobs at ' +
    'once: it checks the king, forcing it off the g-file, and it re-builds the exact same wall one file over — so the ' +
    'free rook next move costs nothing at all.',
    'The king had to step aside from the check, and the loose rook on g8 is still just sitting there. Take it.',
    'A full rook up and the king is still walled off the g-file. Start the pawn marching — there is nothing left to ' +
    'stop it.',
    'The king keeps retreating along its own side of the wall. Keep advancing.',
    'Still no way through for Black. Push again.',
    'The king edges toward the rook itself, but shuffling to g1 keeps the wall exactly as solid while staying out of ' +
    'harm\'s way.',
    'One step from promoting, and material as well as the wall are both completely secure.',
    'Nothing was ever going to change that. Queen the pawn.',
  ],
  // Level 5 — Wider Gap, More Room to Manoeuvre
  [
    'With three files of gap instead of two, the rook has real room to shuffle out of the king\'s way while your own ' +
    'king walks all the way across the board to help. Start with Rc1, tucking the rook onto the back rank where it ' +
    'can\'t be harassed at all.',
    'Black\'s king can only watch from its own side of the wall. Bring your king forward — there is no defender left ' +
    'to react to it.',
    'Black\'s king comes to e6, still unable to do anything productive. Keep marching the rook up to c5 — still an ' +
    'unbreakable cutoff, now also closer to support the king\'s advance.',
    'Black\'s king edges to d7, hoping to get close to the rook. Drop it back to c2, right out of reach, while the ' +
    'wall holds exactly as before.',
    'Black\'s king retreats to d8, with nothing left to contest. Bring your own king forward with Ke4.',
    'Black\'s king comes to e7, but your king is nearly all the way across the board now, with Black\'s king still ' +
    'confined to its own side entirely. Swing the rook over to c8, behind the action, ready to support the final ' +
    'approach from a completely safe square.',
    'Black\'s king returns to d7, still shut out completely. One more shuffle, over to g8, keeping the rook far from ' +
    'any possible harassment while your king closes in for the kill.',
    'Black\'s king tries c6, searching for any way in — there isn\'t one. Slide the rook back to g2, tucking it ' +
    'safely away as the king finishes the job.',
  ],
  // Level 6 — Recognise the Exception
  [
    'This looks exactly like Level 3\'s rank cutoff, but Black has a spare rook sitting on h8 that never even needs to ' +
    'move. That\'s enough to turn the win into a draw — advance the pawn anyway, just to see what happens.',
    'Black\'s king steps up, unbothered. Push again.',
  ],
  // Level 7 — Another File, Same Wall
  [
    'One more file-cutoff wall, on the c-file this time, purely as an extra rep before the final test. Step the king ' +
    'aside to b2 — there\'s no rush with the wall already in place.',
    'Black\'s king shuffles on its own side, unable to do anything. Push the pawn forward.',
    'Keep advancing — nothing has changed.',
    'Another step, still completely safe.',
    'One more push, closing in on the queening square.',
    'Bring the king across to help finish the job.',
    'Reposition the rook to f1 with check, gaining a tempo rather than just waiting.',
    'With the king now supporting the pawn directly, nothing Black does can stop the promotion.',
  ],
  // Level 8 — Final Test
  [
    'White to move and win. Work out what Black\'s rook on f8 is actually doing there before choosing a first move.',
    'Take the rook that was left hanging.',
    'Tuck the rook away from any future harassment while keeping the same file sealed.',
    'Nothing stands between this pawn and the queening square. Advance it.',
    'Keep pushing — the king is nowhere near catching it.',
    'Slide the rook clear of the approaching king, without ever giving up the file.',
    'One more step toward promotion.',
    'The king still can\'t get there in time. Advance again.',
  ],
];

export function generateCuttingOffCoachText(course) {
  if (course.id !== 'cutting-off-the-king') {
    throw new Error(`expected cutting-off-the-king, received ${course.id}`);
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
