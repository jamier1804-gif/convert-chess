import { Chess } from 'chess.js';

// Deterministic coachText for the 4 curated Wrong-Coloured Bishop levels —
// see build-wrong-bishop.mjs's LEVEL_SPECS. Same house style as the other
// curated courses: every sentence hand-written once, no oracle wording,
// "tablebase" never appears. Level 1 introduces the course and defines
// what makes a bishop "wrong-coloured" for a first-time learner. Double
// quotes used throughout this file (rather than escaped single quotes) to
// avoid the exact apostrophe-escaping bug hit while writing
// knightVsPawnsCoachText.mjs.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal wrong-bishop move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

const LEVEL_TEXTS = [
  // Level 1 — Recognise the Wrong-Coloured Bishop
  [
    "Welcome to The Wrong-Coloured Bishop. A rook pawn needs its bishop to control the exact corner square it queens on — " +
    "here that's a8, a light square. This bishop only ever moves on dark squares, so it can NEVER reach a8, no matter how " +
    "many moves it gets. Try anyway: bring it toward the action with Bg5.",
    "Black's king simply stays in the corner it already knows is safe. Continue developing the bishop — there's no harm in " +
    "trying, even though the result can't change.",
    "The king shuffles along the back rank. Bring the king up too; every piece White has can join in and it still won't matter.",
    "Keep advancing the king toward the action.",
    "The bishop can threaten all it likes from d8 — it still can't set foot on a8 itself.",
    "The king ventures out from the corner for a moment, but it can always get back in time. Keep improving the position anyway.",
    "Nothing has actually changed about the corner itself. Continue manoeuvring.",
    "The king is testing how close White can get — it always has a safe retreat available.",
    "Try repositioning again; a fortress like this one survives no matter how patiently White probes it.",
    "However this final approach goes, the king simply steps back into the corner, and the position stays exactly as drawn " +
    "as it was on move one.",
  ],
  // Level 2 — Flip the Bishop's Colour, Flip the Result
  [
    "Same king and pawn as before, but this bishop is light-squared — it DOES control a8, the queening corner, which is " +
    "all the difference in the world. Check first with Bf3+, driving the king away from its only safe square.",
    "The king retreats to b8, still hoping to shelter in the corner. Bring your own king up to join the attack — it has " +
    "nowhere it can hide from both pieces working together.",
    "The king tries to run toward the centre instead. Reroute the bishop with Bg4, keeping the corner covered while chasing.",
    "Still running. Continue the bishop's path toward the king with Bh5.",
    "Bring the king up as well — between the two pieces, Black's king is going to run out of safe squares.",
    "The king is getting boxed in. Keep the bishop actively placed, ready to cut off any escape route.",
    "Reposition to e2, covering key squares while the king closes in from the other side.",
    "The king edges back toward the corner, but it's too late — the corner itself is covered by the bishop now.",
    "Bring the king all the way back around; the defending king has nowhere left that's actually safe.",
    "Slide the bishop back to e2 one more time, keeping a8 covered no matter what the king tries next — there's simply no " +
    "fortress available to a defender facing the right-coloured bishop.",
  ],
  // Level 3 — The Fortress Holds Near the Corner, Not Just On It
  [
    "The king starts on b7 this time instead of sitting directly in the corner — but with the wrong-coloured bishop, that " +
    "changes nothing at all. Bring the king up regardless.",
    "The king simply drifts back toward a8 whenever it wants to. Continue improving your own position.",
    "Develop the bishop toward the action with Bg5 — it still can never actually threaten the corner itself.",
    "The king steps out again, confident it can always get back. Bring your own king closer.",
    "Keep marching; every square you gain here is still meaningless against this particular corner.",
    "Reposition the bishop to e7, probing for any weakness — there genuinely isn't one.",
    "Check with Bd8+, forcing a reply, just to see what happens.",
    "The king steps aside and will simply return to the corner next chance it gets. Continue manoeuvring.",
    "Nothing forces a change here. Keep testing the position anyway.",
    "However this goes, the king gets back to the corner zone, and the fortress holds exactly as it did after move one.",
  ],
  // Level 4 — The Same King Squares, Now a Win
  [
    "The exact same king squares as Level 3 — a1 and b7 — but this bishop is light-squared and genuinely controls the " +
    "corner. Reposition it to b3, keeping the key square covered while the king comes around.",
    "The king tries to run toward the centre instead. Bring your own king up with Kb1.",
    "Keep repositioning the bishop, to a4, always watching the corner.",
    "The king keeps running. Follow with Bb5, still fully covering everything that matters.",
    "Bring the king closer with Kc2.",
    "Advance the pawn now that the corner is completely secure.",
    "The king searches for any shelter — there isn't any. Continue closing in with Kd3.",
    "Reposition the bishop to e8, cutting off another escape route.",
    "Keep tightening the net with Ke3.",
    "One more step with Ke2, and the defending king has nowhere left that's actually safe — there is no fortress " +
    "available to this bishop's colour.",
  ],
  // Level 5 — A New Attacking King Square
  [
    "The attacking king starts on a2 rather than a1 this time, but with the wrong-coloured bishop, that still changes " +
    "nothing. Develop it toward the action with Bg5.",
    "The king shuffles along the back rank. Advance the pawn regardless — there's no harm in trying.",
    "Push again.",
    "Bring the king up with Ka3, just to see if extra support helps.",
    "Reposition the bishop to h4, probing from a new angle.",
    "Continue advancing the king.",
    "Try e7, another square along the diagonal.",
    "Reroute to c5, still hunting for a square that doesn't exist.",
    "Push the pawn one more time, for good measure.",
    "Bring the king up once more — however this goes, the king always gets back to the corner zone, and the fortress " +
    "holds exactly as it did in every earlier draw level.",
  ],
  // Level 6 — The Same Squares Again, a Win
  [
    "Level 5's exact king squares — a2 and a8 — but this bishop is light-squared and genuinely covers the corner. " +
    "Bring the king up with Kb2.",
    "The king tries to shelter nearby. Continue with Kc2.",
    "Keep improving the king's position.",
    "Advance the pawn — the corner is completely secure.",
    "Reposition with Kc1, covering every angle.",
    "Reroute the bishop to g4, adding even more control.",
    "Push the pawn again.",
    "Bring the king forward with Kd2, closing in from another side.",
    "Reposition to f5, still fully in control.",
    "One more repositioning move to e6, and the defending king has nowhere left that's actually safe.",
  ],
  // Level 7 — One More Draw Before the Final Test
  [
    "One more confirmation of the draw, with the defending king on b6 this time — a square not used in any earlier " +
    "level. Bring the king up regardless.",
    "The king shuffles back toward safety. Continue with Ka1.",
    "Try a2, probing from yet another angle.",
    "Reposition the bishop to f4, testing the position.",
    "Reroute to d2, still hunting for a crack.",
    "Bring the king closer with Kb3.",
    "Try c3 with the bishop.",
    "Reposition to b2, covering another square.",
    "One more try, to d4.",
    "However this goes, the king gets back to the corner zone, and the fortress holds exactly as it did in every " +
    "earlier draw level.",
  ],
  // Level 8 — Final Test
  [
    "White to move and win. Work out first whether this bishop can actually reach the queening square before choosing a plan.",
    "Black's king shuffles to a5, still hoping to find shelter near the corner. Push the pawn forward with a4 — the bishop already has the queening square covered.",
    "Black's king tries b6 instead. Reposition the bishop to d1, keeping a8 covered while preparing for the final approach.",
    "Black's king comes to b7, searching for any safe square. Bring your own king up with Ka2 to help close the net.",
    "Black's king retreats all the way to the corner itself, a8 — but the bishop already controls it, so there is no shelter there either. Push on with a5.",
    "Black's king tries b7 again, no closer to safety. Continue advancing your own king with Ka3.",
    "Black's king shuffles to b8. Reposition the bishop to a4, still watching the queening square from a safe angle.",
    "Black's king tries c7, searching further afield. Slide the bishop back to d1, keeping everything covered.",
    "Black's king wanders all the way to d6. Bring your own king closer still with Kb2.",
    "Black's king reaches e6, completely out of touch with its own corner. There is no fortress available here — keep the corner covered and the win follows.",
  ],
];

export function generateWrongBishopCoachText(course) {
  if (course.id !== 'wrong-bishop') {
    throw new Error(`expected wrong-bishop, received ${course.id}`);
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
