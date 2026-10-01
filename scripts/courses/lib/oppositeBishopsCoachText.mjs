import { Chess } from 'chess.js';

// Deterministic coachText for the 5 curated Opposite-Coloured Bishops
// levels — see build-opposite-bishops.mjs's LEVEL_SPECS. Same house style
// as the other curated courses: every sentence hand-written once, no
// oracle wording, "tablebase" never appears. Level 1 introduces the course
// and defines the opposite-bishop fortress for a first-time learner.
// Double quotes throughout to avoid the apostrophe-escaping bug hit
// earlier in this initiative.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal opposite-bishops move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

const LEVEL_TEXTS = [
  // Level 1 — The Fortress Draw
  [
    "Welcome to Opposite-Coloured Bishops. When each side's bishop moves on a different colour of square, the side " +
    "with the extra pawn can still be held to a draw — a defended bishop that blockades one key square in front of " +
    "the pawn is a wall the other bishop can never help attack, since it only ever reaches the OTHER colour. Probe " +
    "with Bh7 anyway, just to see.",
    "Black's king shuffles to c6, completely unbothered. Continue improving your own king's position with Kb3.",
    "Black's bishop tries d4, hunting for a square that might actually matter — there isn't one. Keep the king " +
    "advancing with Kb4.",
    "Black's king comes to b6, still perfectly safe. Swing the bishop over to g6, probing from a new angle.",
    "Black's king shuffles to b6 again, unbothered. Continue the bishop's tour with Be8.",
    "Black answers with a check from c5 — answering it costs nothing at all. Step the king back to b3.",
    "Black tries f2 with the bishop this time, still hunting for a crack that doesn't exist. Reroute your own king " +
    "to a3.",
    "Black probes with Bg3 instead. Slide the bishop over to c6, trying yet another angle.",
    "Black's king comes back to c5, calmly meeting every attempt. Try the bishop on d5 as well.",
    "However this final try goes — Black answers with Be1 — the blockade never actually breaks. Bring the king up " +
    "to b2; the fortress was real from the very first move.",
  ],
  // Level 2 — The Fortress Holds However Deep the King Goes
  [
    "Same fortress idea as before, but this time the attacking king starts much further advanced — right next to " +
    "Black's own king. See if that changes anything: bring the king up to b6.",
    "Black's bishop repositions to c3, still unable to touch the light squares the fortress depends on. Advance the " +
    "king further with Kc6.",
    "Black's bishop tries e1 instead, probing yet another square along the diagonal. Still nothing changes — try " +
    "the bishop on h7.",
    "Black's bishop shifts to g3. Reroute yours to g6 as well — there is no square that actually threatens the " +
    "blockade.",
    "Black probes with Bc7 this time. Continue testing with Be4.",
    "Black tries g3 again. Reroute the bishop to g2.",
    "Black shifts to e1 once more. Try d5 with the bishop.",
    "Black tries b4, still hunting. Probe from e4 instead.",
    "Black's bishop goes to a5. Try h1 with the bishop as well.",
    "However deep the king marches or however many squares the bishop tries — Black's king retreats to d8 — the " +
    "blockade never actually falls. Push the pawn anyway, just to see, and the position is exactly as drawn as it " +
    "started.",
  ],
  // Level 3 — A Hanging Bishop Isn't a Fortress
  [
    "Black's bishop is meant to be blockading this pawn, but it's sitting on a1 completely undefended. There is no " +
    "fortress if the blockading piece can simply be captured for free — take it immediately.",
    "With the bishop gone, there's nothing left to blockade anything. Reposition yours to a2, ready to support the pawn.",
    "Bring the bishop to b3, clearing the path further.",
    "Black's king tries to rush back, but it's far too late for that. Continue improving.",
    "Keep marching the king forward.",
    "Push the pawn — nothing is left that can stop it.",
    "Keep advancing.",
    "One more step for the bishop, tidying up before the final push.",
    "Reroute again, covering every angle.",
    "Nothing Black has done has changed anything. Continue toward promotion.",
  ],
  // Level 4 — When the King Is Already Too Close
  [
    "This time the defending bishop on a1 is never even going to matter — the attacking king is already right next to " +
    "the pawn, close enough to escort it home before any blockade could possibly form. Push straight ahead with c6.",
    "Black's king has no good square and steps into the corner. Check with Bf5+, forcing it even further back.",
    "The king is boxed in completely now. Push again, with check.",
    "There's nothing left that can stop this pawn from queening with check.",
  ],
  // Level 5 — One More Fortress to Confirm It
  [
    "Both kings start further apart here than in the earlier fortress levels — see if that changes anything by " +
    "bringing the king up with Kb4.",
    "Black's king comes forward too. Continue with Kb5.",
    "Reposition the bishop to c2, testing the position from a new angle.",
    "Push the pawn, just to see.",
    "Bring the king closer with Kc4.",
    "Try b3 with the bishop.",
    "Continue with Kc3.",
    "Try c4 again.",
    "Advance the king to d5.",
    "One more try, to a4 — however this goes, the blockade never actually breaks, and the fortress holds exactly as " +
    "it did in every earlier draw level.",
  ],
  // Level 6 — A Hanging Bishop Again
  [
    "Black's bishop on a1 is undefended again here, just like Level 3 — only the defending king starts on c8 this " +
    "time. Take the free piece immediately.",
    "With the bishop gone, reroute yours to f5, ready to support the pawn.",
    "Continue to h7, clearing the path further.",
    "Bring the king up with Kb1.",
    "Keep marching with Kc2.",
    "Reposition the bishop to g6, covering the pawn's path.",
    "Advance the king to c1.",
    "Check with Bf5+, gaining a tempo rather than just waiting.",
    "Continue the march with Kd1.",
    "One more repositioning to g6, and nothing Black has done has changed anything — continue toward promotion.",
  ],
  // Level 7 — Check First, Then Capture
  [
    "This time the defending bishop on b2 isn't immediately capturable — but a check first solves that. Play Be4+, " +
    "forcing the king to move before dealing with the bishop.",
    "With the king pushed aside, simply take the bishop now that it's no longer defended by the king's presence.",
    "Bring the king up with Kc3, now that the blockader is gone.",
    "Reposition the bishop to d3, supporting the pawn's future path.",
    "Continue advancing with Kb4.",
    "Reroute to a3, covering another angle.",
    "Push the pawn now that everything is in place.",
    "Bring the king back to b4, ready to escort the pawn home.",
    "Reposition the bishop to c4, clearing the last obstacles.",
    "One more repositioning to f1, and there's nothing left that can stop this pawn from queening.",
  ],
  // Level 8 — Final Test
  [
    "White to move and win. Work out whether the defending bishop can actually do anything here before committing to a plan.",
    "Black's bishop tries to blockade from a new angle, but the attacking king is already too close for that to matter. " +
    "Push on with check.",
    "The king has to step aside. Bring your own king up to finish the job.",
    "Black's king edges away. Deliver check to clear the last square the bishop was covering.",
    "With the king pushed back and the key square finally clear, queen the pawn.",
  ],
];

export function generateOppositeBishopsCoachText(course) {
  if (course.id !== 'opposite-bishops') {
    throw new Error(`expected opposite-bishops, received ${course.id}`);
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
