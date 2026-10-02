import { Chess } from 'chess.js';

// Deterministic coachText for the curated Rook Behind the Passed Pawn
// levels — see build-rook-behind-the-passed-pawn.mjs's LEVEL_SPECS. Same
// house style as cuttingOffCoachText.mjs / breakthroughCoachText.mjs: every
// sentence hand-written once, no shared rotation pool, no oracle wording,
// "tablebase" never appears. Level 1 introduces the course and defines
// Tarrasch's Rule in plain words for a first-time learner.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal rook-behind-the-passed-pawn move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

const LEVEL_TEXTS = [
  // Level 1 — Why the Rook Belongs Behind
  [
    'Welcome to Rook Behind the Passed Pawn. Black\'s rook is already checking along the back rank, but White\'s rook ' +
    'can simply block it by sliding down to b1 — and that square isn\'t random: it\'s also directly behind White\'s ' +
    'own pawn, on the same file. That\'s Tarrasch\'s Rule: keep the rook there, and no check down this file can ever ' +
    'land again.',
    'Black\'s rook switches to h8, hoping for one more check once the pawn queens. It still can\'t reach the pawn\'s ' +
    'own file from there — the rule holds. Promote.',
  ],
  // Level 2 — The Basic March
  [
    'The rook is already directly behind the pawn, so Black\'s king has nothing to check with — but it can still ' +
    'wander close enough to attack the rook itself. Slide it to f2 first, out of the king\'s path, before advancing ' +
    'anything.',
    'The king keeps approaching, but the pawn\'s own file is still completely safe. Push forward.',
    'Still no way to interfere. Advance again.',
    'One more step, and the king is no closer to actually stopping this than it was at the start.',
    'Nothing was ever close enough to stop this. Queen the pawn.',
  ],
  // Level 3 — Get Behind First
  [
    'The rook starts on the completely wrong file here — and worse, White\'s own king is standing on b1, blocking ' +
    'the only path across to it. Step the king aside first; the rook can\'t go anywhere until it does.',
    'With the king out of the way, swing the rook over to g1 — directly behind the pawn, on its own file. That\'s ' +
    'worth doing before pushing, since a rook stuck in FRONT of its own pawn only gets in the way.',
    'Black\'s king shuffles back and forth, unable to threaten the rook or the pawn from over there. Start marching.',
    'Keep pushing — nothing on this file can interfere.',
    'One more step toward promotion.',
    'Queen the pawn. The rook never had to move again once it reached the right file.',
  ],
  // Level 4 — Checks From Behind
  [
    'This time Black has the rook, and it\'s already giving checks from behind rather than sitting still. There\'s no ' +
    'rook of your own on this file to shield you, so simply walk the king out of check — toward the action, never ' +
    'away from it.',
    'Another check, from a different square this time. Keep walking the king forward, into safety each time rather ' +
    'than retreating.',
    'One more check to step around. The king has nowhere useful to actually threaten from — it can only chase.',
    'With the king safely out of checking range for a moment, push the pawn — every tempo spent checking is a tempo ' +
    'Black isn\'t spending on anything that actually matters.',
    'Another check arrives. Step the king toward safety again; the pattern repeats however many times Black tries it.',
    'One more check answered the same way.',
    'The king is almost all the way across the board now, completely safe, with the pawn just a couple of ranks from ' +
    'queening.',
    'The final check changes nothing. The king and pawn are both completely safe, and the promotion is unstoppable.',
  ],
  // Level 5 — The Blockade That Can't Hold
  [
    'This time Black\'s king is close enough to actually get involved. Push on regardless — there\'s no need to ' +
    'change plan just because it\'s racing over.',
    'The king keeps coming. Keep advancing.',
    'One more push, and the pawn is one square from home — Black\'s king is about to reach the only square that can ' +
    'physically stand in its way.',
    'While the king scrambles to get in front of the pawn, there\'s no rush on your end — bring your own king up ' +
    'with Kc2.',
    'Sure enough, the king plants itself right on g8, directly blocking promotion. It looks like a problem, but it ' +
    'isn\'t one: a lone king has no other piece to move, so it can\'t just sit there forever. Continue improving your ' +
    'own king with Kd3 — any safe waiting move does the job.',
    'With nothing else to push around, the king is forced to step aside again. The blockade only ever bought it one ' +
    'move. Queen the pawn.',
  ],
  // Level 6 — The Technique Holds on the Rook File Too
  [
    'The pawn queens right in the corner here, on the a-file — but nothing about the technique changes. Push it ' +
    'forward.',
    'Keep advancing — the king is nowhere near catching it from this side.',
    'One more push, with the pawn now just one step from promoting.',
    'The king closes in on the rook — slide it to a5, safely out of reach while still covering the file.',
    'Nothing can reach the file in time. Queen the pawn.',
  ],
  // Level 7 — The Pawn Is Not Always the Point
  [
    'The rook is already behind this b-pawn, but there\'s no rush — bring the king up first with Kh2.',
    'Black\'s king rushes over to attack the pawn directly. Reposition the rook to a2, out of the way.',
    'The king keeps coming. Slide the rook to a7, staying safely behind the action.',
    'Check with Ra5+, buying a tempo rather than just watching the king approach.',
    'With the check answered, push the pawn — every tempo matters less than it looks, since the ending stays won ' +
    'either way.',
    'The king is almost on top of the pawn now. Continue bringing your own king into the game with Kg1.',
    'Reposition the rook to a2, tidying up before what comes next.',
    'Even if the king finally captures the pawn here, push it forward anyway — king and rook against a bare king is a ' +
    'simple win regardless of what happens to this particular pawn.',
  ],
  // Level 8 — Rook Behind the Enemy Pawn
  [
    'This new wrinkle on Tarrasch\'s Rule: Black has the passed pawn, and White\'s rook is already behind it, ' +
    'attacking it at full length. Grabbing it now looks tempting, but Black\'s king stands right next to it and ' +
    'would simply recapture for free — so bring your own king into the game first with Kf3.',
    'Black\'s king abandons the pawn\'s file entirely and heads for the queenside instead. The rook\'s job changes ' +
    'with it — slide over to d7, now cutting off the king\'s path back rather than watching the pawn.',
    'Black\'s king keeps running. Drop the rook back to d3, still blocking the king\'s route back toward its own pawn.',
    'The king tucks toward the corner. Bring your own king across with Ke2 — it still has real work to do before ' +
    'this is finished.',
    'With the king reaching the corner, swing the rook to b3, starting to box it in completely rather than just ' +
    'blocking one file.',
    'The king shuffles back out. Slide the rook to c3 — the box is tightening, and the king is running out of ' +
    'squares.',
    'Black\'s king tries b1 instead. Continue the march with Kd1, bringing your own king in for the mate.',
    'The king retreats to the corner. Kc1 finishes sealing it in.',
    'With nothing left to lose, Black finally pushes the pawn — but it\'s irrelevant now. Ra3 delivers mate: the ' +
    'king on a1 has no square left to run to.',
  ],
  // Level 9 — Final Test
  [
    'White to move and win. Nothing stops the rook from crossing the back rank except your own king — move it out ' +
    'of the way first.',
    'With the rank clear, swing the rook all the way over before doing anything else.',
    'Now start the pawn marching.',
    'Keep advancing.',
    'The king gets close enough to threaten the rook — step it aside, with check.',
    'One more push.',
    'Queen it.',
  ],
];

export function generateRookBehindCoachText(course) {
  if (course.id !== 'rook-behind-the-passed-pawn') {
    throw new Error(`expected rook-behind-the-passed-pawn, received ${course.id}`);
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
