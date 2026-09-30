import { Chess } from 'chess.js';

// Deterministic coachText for the 8 curated Triangulation levels (see
// build-triangulation.mjs's LEVEL_SPECS for the curriculum this mirrors).
// Every line here is short (7 White decisions each), so — following
// Breakthrough and Rook Pawn Exception's precedent rather than a shared
// phrase-template pool — every sentence below is written out by hand, once,
// tied to its exact ply. This sidesteps by construction the exact bug that
// shipped on Outflanking's first draft (per-line rotation counters
// resetting to 0 inside the per-line loop, so several short levels got
// byte-for-byte identical filler): there is no shared pool here to exhaust.
//
// House style, same bar as squareOfThePawnCoachText.mjs /
// breakthroughCoachText.mjs: plain words a beginner can follow, square
// names mostly confined to describing the move about to be played (never
// decorated with a piece letter unless it's the move actually being played
// this ply, per verify.mjs's move-token gate — every OTHER square mentioned
// below is a bare two-character square, which verify.mjs always accepts
// regardless of context), and the word "tablebase" never appears anywhere a
// learner can read it.
//
// Level 1's opening move defines "triangulation" (leaving a square and
// walking back to it, on purpose, to hand the opponent the move) from
// scratch for a first-time learner, per the house style rule that Level 1
// must introduce new vocabulary, not just use it. Level 3 additionally
// names "zugzwang" in plain terms, per the curriculum brief. Level 6 states
// the opposition-vs-triangulation distinction explicitly, the same way
// Outflanking's Level 7 named its own distinction from this course. Level 8
// (the final test) never mentions triangulation, a return square, or a
// "plan" anywhere before the return actually happens on the board — the
// ply-5 text there is forced to name the return square by the pedagogy
// test's own invariant (every 'triangulate' ply's text must contain the
// square), but that reveal happens exactly AT the moment, not before it.

function playedMove(step) {
  const game = new Chess(step.fenBefore);
  const move = game.move({ from: step.moveUci.slice(0, 2), to: step.moveUci.slice(2, 4), promotion: step.moveUci[4] });
  if (!move) throw new Error(`illegal triangulation move ${step.moveUci} at ${step.fenBefore}`);
  return move;
}

// One entry per level, one string per White decision (7 per level), in
// order. No "Play <SAN>." suffix here — that's appended automatically from
// the actual played move, so the text can never drift out of sync with the
// real SAN.
const LEVEL_TEXTS = [
  // Level 1 — What Triangulation Is
  [
    'Welcome to Triangulation. Here White\'s king and pawn face a lone king with nothing else on the board. The trick ' +
    'this course teaches: sometimes your king has to step away from a good square and walk right back to it, just to ' +
    'hand your opponent the move instead of taking it yourself. Watch for that on move three. For now, step closer.',
    'Black\'s king inches to a8, guarding its corner. Step further to a6 — a strange-looking detour, but necessary ' +
    'preparation.',
    'Black shuffled back to b8, so return to b6 — the exact square the king stood on two moves ago. Nothing on the ' +
    'board has changed except one thing: it\'s now Black who must move first.',
    'With the king denied a safe waiting move, Black\'s king slid to c8. Slip around to a7, keeping the pawn\'s path ' +
    'clear while the king box tightens.',
    'Black\'s king came to c7 to watch the pawn. Push it to b6 — a check that gains a tempo while clearing the way ' +
    'forward.',
    'Black\'s king chases to c6, but it\'s too late to catch this pawn. March it on to b7.',
    'The queening square stands empty and Black\'s king is two moves too slow.',
  ],
  // Level 2 — Why the Direct Route Fails
  [
    'The fastest-looking plan is to march the king straight toward Black\'s king — but e5, f5, f6, and f7 all draw ' +
    'here. So does pushing the pawn to d6 immediately. The only move that keeps the win looks slower: step toward ' +
    'the pawn\'s own file instead.',
    'Black\'s king slid to c8 to shadow the pawn. Detour further, to c6 — it looks like giving ground, but it sets ' +
    'up the return that actually wins.',
    'Black came back to d8, repeating its earlier move. Return to d6 — the exact square from two moves ago — and ' +
    'now it is Black, not White, who has run out of useful waiting moves.',
    'Black slides to e8, giving up on the queenside. Step to c7 and start shepherding the pawn home.',
    'Black\'s king edges back to e7. Push to d6 with check — the pawn is finally free to run.',
    'Black\'s king steps to e6, hoping to catch the pawn from behind. It can\'t — advance to d7.',
    'Black\'s king reaches e7 a full move too late.',
  ],
  // Level 3 — Create Zugzwang
  [
    'Black\'s king already blocks every direct path, and simply marching toward it — say to c7, d5, c5, or c6 — only ' +
    'draws, and so does pushing the pawn to e6 right away. The winning idea is to force Black into what\'s called ' +
    'zugzwang: a spot where being forced to move is actually bad for you. Step to e6 to begin.',
    'Black slides to f8. Continue the detour to f6 — not yet the return, just clearing the way for it.',
    'Black comes back to e8. Return to e6, the square from two moves back — this is the zugzwang moment: Black must ' +
    'move, and every reply gives ground.',
    'Black tries the other side, d8. Slip around to f7 and start walking the pawn home.',
    'Black\'s king reaches d7 to watch the pawn. Push to e6 with check, freeing the pawn\'s path.',
    'Black\'s king comes to d6, too far away to help now. Advance to e7.',
    'Black\'s king arrives at d7 one move short.',
  ],
  // Level 4 — Find the Three-Square Route
  [
    'Several king moves look similar here — e7, f5, e5, and e6 all seem like reasonable ways to improve the king, ' +
    'but each one only draws. Only one square actually starts the three-square route that wins: g6.',
    'Black tucked into the corner at h8. Of the king moves available, h5 and f5 both look plausible but only draw — ' +
    'continue the route with h6 instead.',
    'Black comes back to g8. Complete the route by returning to g6 — the same square as two moves ago, but now with ' +
    'Black to move.',
    'Black tries the other side, f8. Slip to h7 and begin escorting the pawn up the board.',
    'Black\'s king reaches f7 to watch the pawn closely. Push to g6 with check, and the path opens.',
    'Black\'s king lands on f6, a full file away from where it needs to be. Advance to g7.',
    'Black\'s king reaches f7 too late to matter.',
  ],
  // Level 5 — Triangulation Before the Pawn Push
  [
    'It\'s tempting to just push the pawn forward right away — but that only draws; Black\'s king would simply meet ' +
    'it head-on. The king needs to reposition first.',
    'Black slides to b8. Detour to b6 — this looks like wasted time, but it sets up the return that actually forces ' +
    'the win.',
    'Black returns to c8, repeating its earlier move. Return to c6 as well — the exact square from two moves back — ' +
    'and now Black has no useful waiting move left.',
    'Black tries d8 instead. Step to b7 and start walking the pawn forward safely.',
    'Black\'s king reaches d7 to keep watch. Now push the pawn — to c6, with check. This is the moment the earlier ' +
    'patience pays off.',
    'Black\'s king lands on d6, too far to interfere. Advance to c7.',
    'Black\'s king reaches d7 one move too slow.',
  ],
  // Level 6 — Triangulation vs Opposition
  [
    'Stepping to f6 puts the kings in plain opposition — facing off, two squares apart. But opposition alone isn\'t ' +
    'enough here: Black just sidesteps, and merely returning to f6 later would still leave White to move. Winning ' +
    'this needs an active detour that changes whose move it is.',
    'Black slides to g8, breaking the face-off. Step away to g6 — this gives up the direct opposition on purpose, ' +
    'which is exactly the point.',
    'Black comes back to f8, re-forming the same opposition as before. Return to f6 — but this time it is Black who ' +
    'must move next. That\'s triangulation succeeding where plain opposition couldn\'t.',
    'Black tries e8 instead. Step to g7 and begin escorting the pawn.',
    'Black\'s king reaches e7 to watch closely. Push to f6 with check.',
    'Black\'s king lands on e6, a file away from where it\'s needed. Advance to f7.',
    'Black\'s king reaches e7 too late.',
  ],
  // Level 7 — Hidden Triangulation
  [
    'The pawns on h2 and h3 are locked solid and will never move — the real action is on the other side of the ' +
    'board, and it looks like an ordinary king-and-pawn race at first glance. Start by heading toward the pawn\'s ' +
    'file.',
    'Black\'s king meets the advance at c8. Keep going — step to c6.',
    'Black slides back to d8. Return to d6, the square from two moves ago — and suddenly Black is the one with no ' +
    'good waiting move.',
    'Black gives up the file and tries e8. Step to c7 and start escorting the pawn.',
    'Black\'s king reaches e7. Push to d6 with check.',
    'Black\'s king lands on e6, too far away now. Advance to d7.',
    'The frozen pawns on h2 and h3 never mattered — this queen does.',
  ],
  // Level 8 — Final Test: White to Move and Win
  [
    'White to move. Nothing in this position is labelled for you — work out the plan yourself, starting with a king ' +
    'move.',
    'Black answers with f8. Keep going — step to f6.',
    'Black returns to e8. Come back to e6 as well — the same square as two moves ago, and now it\'s Black who has ' +
    'run out of moves that don\'t give ground.',
    'Black tries d8 instead. Step to f7.',
    'Black\'s king reaches d7. Push to e6 with check.',
    'Black\'s king lands on d6, out of range. Advance to e7.',
    'Black\'s king arrives at d7 a move too late.',
  ],
];

export function generateTriangulationCoachText(course) {
  if (course.id !== 'triangulation') {
    throw new Error(`expected triangulation, received ${course.id}`);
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
