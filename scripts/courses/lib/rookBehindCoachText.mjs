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
    'Welcome to Rook Behind the Passed Pawn. This is Tarrasch\'s Rule: a rook belongs behind its own passed pawn, on ' +
    'the same file, because from there it shields the pawn from checks along that file — nothing coming from behind ' +
    'can ever land. Slide the rook to b1, directly behind the pawn, and Black\'s checking rook becomes completely ' +
    'harmless.',
    'Black\'s rook switched to h8, hoping for one more check once the pawn queens. It still can\'t reach the pawn\'s ' +
    'own file from there — nothing has changed. Promote.',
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
    'The rook starts on the completely wrong file here, with the king in the way of moving it. Step the king aside ' +
    'first — getting the rook behind the pawn is worth spending several moves on before a single push, because a ' +
    'rook stuck in FRONT of its own pawn only gets in the way.',
    'Black\'s king edges toward the pawn, but there\'s no rush — the rook still isn\'t in position. Swing it over to ' +
    'e1, on its way to the pawn\'s file.',
    'The king keeps coming, unable to actually threaten anything yet. Continue the rook\'s journey to h1.',
    'One more slide, back to e1 — almost in position now.',
    'Finally, e2: directly behind the pawn, on its file, exactly where Tarrasch\'s Rule says it belongs. Everything ' +
    'from here on is safe.',
    'Now that the rook is properly placed, start the pawn marching.',
    'Keep pushing — there is nothing left that can interfere with this file.',
    'One more step toward promotion, with the rook still shielding everything from behind.',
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
  // Level 5 — A Race With Real King Work
  [
    'The rook is already behind this h-pawn, but Black\'s king starts close enough to the queening corner that ' +
    'pushing alone won\'t be enough — first tuck the rook to c2, out of the king\'s path, and get ready to bring your ' +
    'own king into the race too.',
    'The king keeps edging toward the corner. Start the pawn marching regardless — every step brings it closer to ' +
    'safety.',
    'Still no way to actually stop the pawn from this side. Keep advancing.',
    'One more push, with the king now dangerously close to the queening square.',
    'This is the critical moment: rather than just pushing again, bring your own king over with Kc1 — it needs to ' +
    'physically stand in the way of Black\'s king reaching the corner.',
    'The king tries to slip past anyway, but your own king is already in position to cut off exactly the square that ' +
    'mattered. Continue with Kd1, closing the net completely.',
    'With the defending king now sealed away from the corner for good, slide the rook to b2 — a final safety check ' +
    'before queening.',
    'Nothing is left that can reach the corner in time. Queen the pawn.',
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
    'Welcome to this new wrinkle on Tarrasch\'s Rule: this time Black has the passed pawn, and White\'s rook is ' +
    'already behind it — on e7, the side it promoted FROM — attacking it at full length along the file. The king ' +
    'can\'t capture it without losing the rook for nothing, so there\'s no rush: bring your own king into the game ' +
    'first with Kf3.',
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
    'White to move and win. The king is already edging toward the rook — deal with that before advancing anything.',
    'Push the pawn — there is nothing on this file that can interfere.',
    'Keep advancing.',
    'One more step forward.',
    'The king closes in on the rook again — slide it clear, without ever leaving the pawn\'s file undefended.',
    'Nothing was ever close enough. Queen the pawn.',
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
