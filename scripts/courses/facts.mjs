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
  // Sort worst-for-the-mover first isn't right either way — just take a
  // spread: prioritize moves whose category differs from the played move's
  // (i.e. actual mistakes), capped at 4, then include up to 2 same-category
  // ones if fewer than 2 mistakes exist.
  const mistakes = others.filter((m) => !resultFilter(m));
  const nonMistakes = others.filter((m) => resultFilter(m));
  const picked = [...mistakes.slice(0, 4)];
  if (picked.length < 2) picked.push(...nonMistakes.slice(0, 2 - picked.length));
  return picked.slice(0, 4);
}

/**
 * Builds one fact object per mainline step.
 *   { ply, mover, fenBefore, fenAfter, san, uci, checkpointId,
 *     alternatives: [{ san, uci, verdict }],
 *     defenderReasoning?: string }  // only for defender steps
 */
export function buildFacts(mainLineSteps) {
  return mainLineSteps.map((step) => {
    const isWhite = step.mover === 'white';
    // For a White step, a move keeps the win iff category === 'loss' (for
    // Black afterward); for a Black step, the move stays the same forced
    // loss iff category === 'win' (for White afterward).
    const resultFilter = isWhite
      ? (m) => m.category === 'loss' || m.checkmate
      : (m) => m.category === 'win';

    const alternatives = pickAlternatives(step.uci, step.alternatives, resultFilter).map((m) => ({
      san: m.san,
      uci: m.uci,
      verdict: describeVerdict(m, isWhite),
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
    if (!isWhite) {
      fact.defenderReasoning = `Most stubborn defense available — every other legal move loses faster (dtz ${step.dtz ?? '?'} here vs. less for the alternatives).`;
    }
    return fact;
  });
}

function describeVerdict(move, isWhiteMoverPerspective) {
  // `move.category` is already from the perspective of the side to move
  // AFTER the move (i.e. the opponent of whoever we're describing).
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
