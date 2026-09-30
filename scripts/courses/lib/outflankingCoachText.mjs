import { Chess } from 'chess.js';

// Regenerates coachText for every Outflanking line. Rewritten from scratch
// for the curated 9-level curriculum (see build-outflanking.mjs) to match
// the tone bar set by squareOfThePawnCoachText.mjs: plain words a
// beginner can follow, counting instead of geometry jargon, and square
// names kept almost entirely out of the body text — they show up mainly
// in the trailing "Play <SAN>." sentence, which the SAN move itself
// already names. The word "tablebase" never appears anywhere here; every
// claim about a position's result is phrased as "wins" / "only draws" /
// "loses", never attributed to the tool that checked it.
//
// Level 1's opening move gets the course's one "Welcome to Outflanking"
// line and defines the term for a first-time learner (per the
// house style rule: Level 1 must introduce new vocabulary, not just use
// it). Levels 2-9 each open with a short, position-specific framing that
// states THIS level's particular teaching point (see build-outflanking.mjs's
// LEVEL_SPECS for the curriculum this mirrors) — never generic filler.

const FILES = 'abcdefgh';

function findPiece(game, type, color) {
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === type && piece.color === color) return piece.square;
    }
  }
  return null;
}

function fileOf(square) {
  return FILES.indexOf(square[0]);
}

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal outflanking move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

function pick(pool, seed) {
  return pool[((seed % pool.length) + pool.length) % pool.length];
}

// --- Generic phase-based templates (used for every ply that isn't a
// level's own opening move) --------------------------------------------

const APPROACH_KING_TEMPLATES = [
  () => 'The defending king is still blocking the front door, so there is no need to commit to a side yet — just bring the king a little closer.',
  () => 'Another quiet king move. Nothing forcing yet — just closing the distance before the real decision.',
  () => 'Still just improving the king\'s position. The moment to step around will come, but not yet.',
];

const APPROACH_PAWN_TEMPLATES = [
  () => 'The pawn can advance for free here — the defending king has not had to give ground yet, so there is no rush with the king.',
  () => 'A free push. The king still has work to do, but the pawn can bank this square in the meantime.',
];

const OUTFLANK_TEMPLATES = [
  () => 'Now the king goes around, not through — stepping wide of the defending king instead of trying to pass it directly.',
  () => 'This is the sidestep. The king moves further from the pawn for a moment so it can get past the block.',
  () => 'Around it goes. The king widens the gap here on purpose — that is what clears the way.',
];

const ESCORT_TRANSITION_TEMPLATES = [
  () => 'With the sidestep done, the king now cuts back in to finish escorting the pawn home.',
  () => 'The detour did its job — no need to stay wide any longer, so the king comes back toward the pawn.',
];

const ESCORT_HOLD_TEMPLATES = [
  () => 'The king holds this ground rather than rushing back — the defending king still has no way to get in front of the pawn.',
  () => 'No need to come all the way back yet. This just keeps the escort moving.',
];

const ESCORT_KING_TEMPLATES = [
  () => 'Just technique now — the king keeps clearing the way for the pawn.',
  () => 'The king keeps shepherding the pawn home. Nothing fancy left to find.',
  () => 'Onward. The defending king cannot get back into this in time.',
  () => 'Another step, staying close enough to protect the pawn the rest of the way.',
  () => 'The hard decision is already behind. This is just seeing it through.',
];

const ESCORT_PAWN_TEMPLATES = [
  () => 'The road is clear, so the pawn simply walks forward.',
  () => 'The defending king lost the race around the side and cannot hold this back.',
  () => 'One more step for the pawn, fully escorted.',
];

function promotionText(move) {
  const check = move.san.includes('+') ? ', with check' : '';
  return `The pawn queens${check} — the outflanking manoeuvre cleared the road, and this is the payoff.`;
}

// --- Level-specific opening lines ---------------------------------------

const LEVEL_OPENERS = [
  // Level 1 — What Outflanking Is
  () =>
    'Welcome to Outflanking. Two kings can never stand right next to each other, so when the defending king blocks the ' +
    'square straight ahead, the attacking king cannot just walk into it. The only way through is around: step to the ' +
    'side, past the block, instead of trying to go straight at it.',
  // Level 2 — Why Direct Opposition Isn't Enough
  () =>
    'Facing the king straight on does not make progress here — there is nowhere forward to go. Going around is not a ' +
    'fallback plan, it is the only plan. Watch how a sideways step, not a forward one, is what actually wins.',
  // Level 3 — The First Side-Step
  () =>
    'Either side works from here — going around on the left or the right both get the king past. This time, go right.',
  // Level 4 — Go Around, Not Forward
  () =>
    'Watch the king over the next few moves: it is about to step further from the pawn, almost like it is retreating. ' +
    'That is normal. Going around often means widening the gap first, before the king can curl back in behind the defender.',
  // Level 5 — Outflanking to Reach a Key Square
  () =>
    'The point of going around is not the detour itself — it is the square at the end of it. The king is heading for a ' +
    'square the defending king can never contest again once it gets there.',
  // Level 6 — Choose the Correct Side
  () =>
    'Two king moves look almost identical here, but only one of them actually wins — the other only lets Black escape ' +
    'with a draw, no matter what White tries afterward. Choosing the right one matters.',
  // Level 7 — Outflanking vs Triangulation
  () =>
    'Watch the king closely: it never comes back to a square it already stood on, it just keeps moving further round the ' +
    'side. That is what outflanking really is — changing the route. It is a different trick from stepping back to an old ' +
    'square on purpose just to hand the move back to the other side, which is its own idea for another day.',
  // Level 8 — Outflanking in a Practical Pawn Ending
  () =>
    'There is a second pawn on the board this time, sitting far away and doing nothing. Ignore it completely — it never ' +
    'moves and has no say in how this position is won. The winning idea is exactly the same as before: go around the ' +
    'defending king instead of meeting it face to face.',
  // Level 9 — Final Test: Find the Route
  () =>
    'No hints this time. Work out why meeting the king head-on gets nowhere, which side to go around from, and how to ' +
    'bring the pawn all the way home.',
];

function buildOpening(levelIndex, move) {
  const text = LEVEL_OPENERS[levelIndex]();
  return `${text} Play ${move.san}.`;
}

// --- Main export ----------------------------------------------------------

export function generateOutflankingCoachText(course) {
  if (course.id !== 'outflanking') {
    throw new Error(`expected outflanking, received ${course.id}`);
  }

  // Counters live OUTSIDE the per-line loop, accumulating across the whole
  // course rather than resetting to 0 for each line. Most of these 9 levels
  // share the same short approach/escort/promote shape, so per-line
  // counters would draw pool index 0 every single time and ship identical
  // sentences on level after level — hoisting them here is what actually
  // makes the pool rotation do anything.
  const counters = { approachKing: 0, approachPawn: 0, outflank: 0, escortTransition: 0, escortKing: 0, escortPawn: 0 };

  course.lines.forEach((line, levelIndex) => {
    const start = new Chess(line.startFen);
    const pawnSquare = findPiece(start, 'p', 'w');
    if (!pawnSquare) throw new Error(`${line.id} has no white pawn`);
    const pawnFile = fileOf(pawnSquare);

    const whiteSteps = line.mainLine.filter((step) => step.mover === 'white');

    whiteSteps.forEach((step, index) => {
      const move = playedMove(step);

      if (index === 0) {
        step.coachText = buildOpening(levelIndex, move);
        return;
      }

      let body;
      if (step.checkpointId === 'promote') {
        body = promotionText(move);
      } else if (step.checkpointId === 'outflank') {
        body = pick(OUTFLANK_TEMPLATES, counters.outflank++)();
      } else if (move.piece === 'p') {
        const isEscort = step.checkpointId === 'escort';
        body = isEscort
          ? pick(ESCORT_PAWN_TEMPLATES, counters.escortPawn++)()
          : pick(APPROACH_PAWN_TEMPLATES, counters.approachPawn++)();
      } else {
        const isEscort = step.checkpointId === 'escort';
        const previousWasOutflank = index > 0 && whiteSteps[index - 1].checkpointId === 'outflank';
        if (isEscort && previousWasOutflank) {
          const before = new Chess(step.fenBefore);
          const kingBefore = findPiece(before, 'k', 'w');
          const kingAfter = findPiece(new Chess(step.fenAfter), 'k', 'w');
          const offsetBefore = Math.abs(fileOf(kingBefore) - pawnFile);
          const offsetAfter = Math.abs(fileOf(kingAfter) - pawnFile);
          body = offsetAfter < offsetBefore
            ? pick(ESCORT_TRANSITION_TEMPLATES, counters.escortTransition++)()
            : pick(ESCORT_HOLD_TEMPLATES, counters.escortTransition++)();
        } else if (isEscort) {
          body = pick(ESCORT_KING_TEMPLATES, counters.escortKing++)();
        } else {
          body = pick(APPROACH_KING_TEMPLATES, counters.approachKing++)();
        }
      }

      step.coachText = `${body} Play ${move.san}.`;
    });
  });

  return course;
}
