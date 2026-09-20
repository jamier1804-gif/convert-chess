/**
 * scripts/courses/facts.mjs
 *
 * Stage 5: turn the verified main line into per-step fact objects — the
 * ONLY input the coach-text stage is allowed to see. Every claim a fact
 * object makes (a move's category, an alternative's verdict, the
 * defender's reasoning) traces directly back to a tablebase lookup already
 * captured while building the line.
 */

/** Pick 2-4 "tempting" alternatives to the move actually played: prefer
 * ones that look natural but only draw or lose, so the coach text can call
 * them out specifically ("Rd1 looks natural but only draws"). */
function pickAlternatives(playedUci, allMoves, resultFilter) {
  const others = allMoves.filter((m) => m.uci !== playedUci);
  const mistakes = others.filter((m) => !resultFilter(m));
  const nonMistakes = others.filter((m) => resultFilter(m));
  const picked = [...mistakes.slice(0, 4)];
  if (picked.length < 2) picked.push(...nonMistakes.slice(0, 2 - picked.length));
  return picked.slice(0, 4);
}

/**
 * Builds one fact object per mainline step. `expectedResult` is the
 * LINE's overall target ('win' or 'draw') — it changes what counts as
 * "preserving" the result for each mover and how alternatives are worded.
 */
export function buildFacts(mainLineSteps, expectedResult = 'win') {
  return mainLineSteps.map((step) => {
    const isWhite = step.mover === 'white';
    const resultFilter = resultFilterFor(isWhite, expectedResult);

    const alternatives = pickAlternatives(step.uci, step.alternatives, resultFilter).map((m) => ({
      san: m.san,
      uci: m.uci,
      verdict: describeVerdict(m, isWhite, expectedResult),
    }));

    const fact = {
      ply: step.ply,
      mover: step.mover,
      fenBefore: step.fenBefore,
      fenAfter: step.fenAfter,
      san: step.san,
      uci: step.uci,
      checkpointId: step.checkpointId ?? null,
      alternatives,
    };
    if (!isWhite && step.dtz != null) {
      fact.defenderReasoning = `Most stubborn defense available — every other legal move loses faster (dtz ${step.dtz} here vs. less for the alternatives).`;
    }
    return fact;
  });
}

function resultFilterFor(isWhite, expectedResult) {
  if (expectedResult === 'draw') {
    return (m) => m.category === 'draw';
  }
  return isWhite
    ? (m) => m.category === 'loss' || m.checkmate
    : (m) => m.category === 'win';
}

function describeVerdict(move, isWhiteMoverPerspective, expectedResult) {
  // `move.category` is already from the perspective of the side to move
  // AFTER the move (i.e. the opponent of whoever we're describing).
  if (expectedResult === 'draw') {
    if (move.category === 'draw') return isWhiteMoverPerspective ? 'still only draws (best try)' : 'holds the draw';
    if (isWhiteMoverPerspective) {
      if (move.category === 'win' || move.category === 'cursed-win') return 'hands the win away — a real mistake';
      if (move.category === 'loss' || move.category === 'blessed-loss') return 'actually wins (an unexpected extra try)';
      return 'unclear';
    }
    if (move.category === 'win' || move.category === 'cursed-win') return 'loses — lets the win through';
    if (move.category === 'loss' || move.category === 'blessed-loss') return 'actually wins for the defender (an unexpected escape)';
    return 'unclear';
  }
  if (isWhiteMoverPerspective) {
    if (move.category === 'loss' || move.checkmate) return 'still wins';
    if (move.category === 'draw' || move.category === 'blessed-loss') return 'only draws';
    if (move.category === 'win' || move.category === 'cursed-win') return 'throws the win away';
    return 'unclear';
  }
  if (move.category === 'win') return 'still loses (best try)';
  if (move.category === 'draw' || move.category === 'cursed-win') return 'lets the defender escape with a draw';
  if (move.category === 'loss' || move.category === 'blessed-loss') return 'loses faster';
  return 'unclear';
}
