import { Chess } from 'chess.js';

// Deterministic coachText for the 8 curated Stalemate and Perpetual
// Resources levels — see build-stalemate-perpetual.mjs's LEVEL_SPECS. Same
// house style as the other curated courses: every sentence hand-written
// once, no oracle wording, "tablebase" never appears. Level 1 introduces
// the course and names the three drawing mechanisms for a first-time
// learner. Double quotes throughout to avoid the apostrophe-escaping bug
// hit earlier in this initiative.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal stalemate-perpetual move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

const LEVEL_TEXTS = [
  // Level 1 — The Exchange Sacrifice Into a Dead Draw
  [
    "Welcome to Stalemate and Perpetual Resources. White is down a rook against a queen here — completely lost, on " +
    "material alone. But there are ways to save a hopeless-looking position, and the simplest is to trade what's left " +
    "outright: capture the queen with check, and after the recapture, king against bare king has nothing left to play " +
    "for.",
  ],
  // Level 2 — A Different Way to Offer the Trade
  [
    "Same idea as Level 1, but this time offer the rook rather than capture with it — any other move here just loses " +
    "the queen for nothing, so the trade happens either way. Play Ra2.",
    "Black takes the only move that doesn't lose the queen outright. Recapture, and the position is exactly as drawn " +
    "as a direct exchange would have been.",
  ],
  // Level 3 — The Perpetual Check
  [
    "This time there's no trade available, but the rook can still save the game a different way: by never letting " +
    "Black's king escape check at all. Start the chase with Rc2+.",
    "The king runs to d4, hoping to find shelter. There isn't any — check again.",
    "Still no safe square. Continue the chase to e5.",
    "Follow to f6, check after check.",
    "The king doubles back to e6. Keep the pressure on.",
    "Back to f5 — every square the king tries leads to another check.",
    "Try g4 this time.",
    "Back to f5 again — the king is simply going in circles now.",
    "Follow to e4.",
    "However this goes, the king can never actually get away — the game repeats itself into a draw, no stalemate or " +
    "trade required, just an endless chase.",
  ],
  // Level 4 — The Perpetual Works From Any Corner
  [
    "Same chasing idea as Level 3, but this king is trying to run toward the a-file corner instead of staying central. " +
    "See if that helps it: check with Rb5+.",
    "The king steps to a6, still searching for shelter. Continue with Rb6+.",
    "Try a5 instead — there still isn't anywhere safe.",
    "Keep following with Rb6+.",
    "The king tries a3 this time. Follow with Ra6+.",
    "Try b3 — still nothing.",
    "Meet it with Rb4+.",
    "The king edges back to a3. Answer with Rb3+.",
    "Try a4 again.",
    "However close the king gets to the corner, there's always one more check waiting — the chase draws exactly like " +
    "Level 3, just with different geography.",
  ],
  // Level 5 — The Real Stalemate Trick
  [
    "A third resource: rather than trading for a draw or checking forever, sacrifice the rook so that the only way " +
    "Black can recapture leaves White's own king completely stuck. Start with Re2+.",
    "The king steps to d1, and the rook follows with another check.",
    "One more check, forcing the king to c1 — now the rook offers itself on c2. Whichever way Black responds, " +
    "capturing it is forced, and the resulting position leaves White's king with no legal move left at all: a genuine " +
    "stalemate, not just an ordinary draw.",
  ],
  // Level 6 — The Chase Can Cross the Whole Board
  [
    "A perpetual check doesn't need to stay confined to one corner of the board — the rook can follow the king " +
    "anywhere it runs. Start with Rc2+.",
    "The king runs to c4. Follow with Rd2+.",
    "Back to d4 — check again with Rc2+.",
    "The king heads toward the centre, to e5. Continue the chase with Rd2+.",
    "It keeps running, all the way to f6. Follow with Re2+.",
    "The king doubles back toward the far side of the board, to e7. Keep following with Rf2+.",
    "It reaches all the way to d8 — still no safe square. Continue with Re2+.",
    "Back to e7 again. Follow with Rd2+.",
    "The king tries f7 this time. Meet it with Re2+.",
    "However far the king wanders — this one ends up all the way on g7 — there's always one more check waiting, " +
    "proving the mechanism travels with the king rather than depending on it staying in a small area.",
  ],
  // Level 7 — A Third Exchange Geometry
  [
    "The exchange-sacrifice idea works from completely different starting squares too — what matters is that the " +
    "queen has no way to avoid the trade. Capture with check: Rxb3+, and the recapture leaves nothing on the board " +
    "worth playing for.",
  ],
  // Level 8 — Final Test
  [
    "White to move. Work out which of the non-material drawing resources applies here before committing to a plan.",
    "The king steps aside, and the rook follows.",
    "One more check — however the king tries to escape, there's always another check waiting, and the position draws " +
    "by repetition exactly like the earlier perpetual-check levels.",
  ],
];

export function generateStalemateperpetualCoachText(course) {
  if (course.id !== 'stalemate-perpetual') {
    throw new Error(`expected stalemate-perpetual, received ${course.id}`);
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
