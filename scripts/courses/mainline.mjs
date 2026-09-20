/**
 * scripts/courses/mainline.mjs
 *
 * Stages 2 and 3: alternately pick the attacker's move (tablebase-winning,
 * preferring whichever still-unmet plan checkpoint it advances, tie-broken
 * by Stockfish's human-like preference) and the defender's move (most
 * stubborn — longest DTZ among moves that don't change the result, tied
 * broken by Stockfish preference), building the full main line.
 *
 * Every move placed in the line is re-verified against the tablebase
 * before being accepted — nothing here is "generated" without a tablebase
 * check backing it.
 */

import { Chess } from 'chess.js';
import { tablebase } from './lib/tablebase.mjs';
import { CHECKPOINTS, evaluateCheckpoints, nextUnmetCheckpoint } from './lib/checkpoints.mjs';

const DEFAULT_MAX_PLIES = 40;

function applyUci(fen, uci) {
  const chess = new Chess(fen);
  const mv = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : 'q' });
  return mv ? { fen: chess.fen(), san: mv.san, flags: mv.flags, mv } : null;
}

/** Rank Stockfish's UCI move preferences against a candidate set — returns
 * the first candidate (by uci) that appears in Stockfish's ranked list, or
 * the first candidate at all if none of them do (e.g. ranker unavailable). */
function pickByStockfishPreference(rankedUcis, candidateUcis) {
  for (const u of rankedUcis) {
    const hit = candidateUcis.find((c) => c === u || c.startsWith(u));
    if (hit) return hit;
  }
  return candidateUcis[0];
}

/**
 * Choose White's (the attacker's) move from `fen`. `achieved` is the Set of
 * checkpoint ids already satisfied earlier in the line — mutated in place
 * when the chosen move newly satisfies one.
 */
async function pickAttackerMove(fen, pawnFile, achieved, ranker) {
  const tb = await tablebase(fen);
  if (!tb) throw new Error(`tablebase lookup failed at ${fen}`);
  if (tb.category !== 'win') throw new Error(`position is no longer a confirmed win at ${fen} (category=${tb.category})`);

  // Moves that keep the win: from the ATTACKER's root lookup, a move's
  // `category` is the result for the side to move AFTER it (the
  // defender) — so a move that keeps White winning shows as 'loss' for
  // Black. Strictly 'loss' only (not cursed-win/blessed-loss) to respect
  // the 50-move rule.
  const winning = tb.moves.filter((m) => m.category === 'loss' || m.checkmate);
  if (!winning.length) throw new Error(`no winning move found at ${fen}`);

  const target = nextUnmetCheckpoint(achieved);
  let tier = winning;
  if (target) {
    const progressing = [];
    for (const m of winning) {
      const applied = applyUci(fen, m.uci);
      if (!applied) continue;
      const cps = evaluateCheckpoints(applied.fen, pawnFile);
      if (cps[target] && !achieved.has(target)) progressing.push(m);
    }
    if (progressing.length) tier = progressing;
  }

  // Within that tier, prefer the FASTEST conversion (smallest |dtz| on the
  // resulting position) — without this, a Stockfish-only tie-break can
  // shuffle indefinitely: Stockfish ranks by general strength, not by
  // tablebase distance-to-zero, so two "both fine" moves can keep getting
  // picked back and forth forever once every checkpoint is already met.
  const minAbsDtz = Math.min(...tier.map((m) => Math.abs(m.dtz ?? Infinity)));
  const fastest = tier.filter((m) => Math.abs(m.dtz ?? Infinity) === minAbsDtz);

  const rankedUcis = ranker ? await ranker.rank(fen) : [];
  const chosenUci = pickByStockfishPreference(rankedUcis, fastest.map((m) => m.uci));
  const chosen = fastest.find((m) => m.uci === chosenUci) ?? fastest[0];
  const applied = applyUci(fen, chosen.uci);
  if (!applied) throw new Error(`could not apply chosen attacker move ${chosen.uci} to ${fen}`);

  const newlyAchieved = [];
  const cps = evaluateCheckpoints(applied.fen, pawnFile);
  for (const cp of CHECKPOINTS) {
    if (cps[cp.id] && !achieved.has(cp.id)) { achieved.add(cp.id); newlyAchieved.push(cp.id); }
  }

  return { uci: chosen.uci, san: applied.san, fenAfter: applied.fen, mv: applied.mv, newlyAchieved, alternatives: tb.moves };
}

/** Choose Black's (the defender's) most stubborn move from `fen`. */
async function pickDefenderMove(fen, ranker) {
  const tb = await tablebase(fen);
  if (!tb) throw new Error(`tablebase lookup failed at ${fen}`);
  if (tb.category !== 'loss') throw new Error(`defender position is not a confirmed loss at ${fen} (category=${tb.category})`);

  // A defender move's `category` is White's result afterward — 'win' means
  // White is still winning (true for every legal reply here, since the
  // root is already lost; this filter mainly guards against tablebase
  // edge cases like an accidental stalemate).
  const stillLosing = tb.moves.filter((m) => m.category === 'win');
  if (!stillLosing.length) throw new Error(`no legal defensive move keeps the loss at ${fen}`);

  const maxDtz = Math.max(...stillLosing.map((m) => m.dtz ?? -Infinity));
  const mostStubborn = stillLosing.filter((m) => (m.dtz ?? -Infinity) === maxDtz);

  const rankedUcis = ranker ? await ranker.rank(fen) : [];
  const chosenUci = pickByStockfishPreference(rankedUcis, mostStubborn.map((m) => m.uci));
  const chosen = mostStubborn.find((m) => m.uci === chosenUci) ?? mostStubborn[0];
  const applied = applyUci(fen, chosen.uci);
  if (!applied) throw new Error(`could not apply chosen defender move ${chosen.uci} to ${fen}`);

  return { uci: chosen.uci, san: applied.san, fenAfter: applied.fen, mv: applied.mv, alternatives: tb.moves, dtz: chosen.dtz };
}

/**
 * Builds the full main line from the canonical position until the pawn
 * promotes (the Lucena technique's actual teaching content — the forced
 * mate that follows with an extra queen is a separate, trivial skill) or
 * MAX_PLIES is hit as a safety bound.
 *
 * Returns { steps, checkpointAchievedAtPly } where `steps` is an ordered
 * list of { ply, mover, uci, san, fenBefore, fenAfter, checkpointId?,
 * alternatives } and `checkpointAchievedAtPly` maps checkpoint id -> ply.
 *
 * `maxPlies` defaults to the full-line bound; the line-planning stage
 * passes a small value to cheaply probe just the opening few plies of a
 * candidate line for distinctness comparison, without paying for a full
 * line it might end up rejecting.
 */
export async function buildMainLine(startFen, pawnFile, ranker, log = () => {}, maxPlies = DEFAULT_MAX_PLIES) {
  const steps = [];
  // Pre-seed from the starting position itself — a candidate whose FEN
  // already structurally satisfies a checkpoint (e.g. the defending king
  // is already cut off before any move is played) must not have that
  // checkpoint "achieved" again at ply 1 by whichever winning move happens
  // to keep it true; that would misattribute credit and skew both the
  // taught step order and any signature computed from checkpoint timing.
  const startCps = evaluateCheckpoints(startFen, pawnFile);
  const achieved = new Set(CHECKPOINTS.filter((cp) => startCps[cp.id]).map((cp) => cp.id));
  const checkpointAchievedAtPly = {};
  for (const id of achieved) checkpointAchievedAtPly[id] = 0; // already true before move 1
  let fen = startFen;
  let ply = 0;

  while (ply < maxPlies) {
    const mover = ply % 2 === 0 ? 'white' : 'black';
    ply++;
    if (mover === 'white') {
      const move = await pickAttackerMove(fen, pawnFile, achieved, ranker);
      for (const cp of move.newlyAchieved) checkpointAchievedAtPly[cp] = ply;
      steps.push({
        ply, mover, uci: move.uci, san: move.san,
        fenBefore: fen, fenAfter: move.fenAfter,
        checkpointId: move.newlyAchieved[0] ?? null,
        alternatives: move.alternatives,
      });
      log(`  ${ply}. ${move.san}${move.newlyAchieved.length ? '  [' + move.newlyAchieved.join(', ') + ']' : ''}`);
      fen = move.fenAfter;
      if (move.mv.flags.includes('p')) { log('  pawn promoted — main line complete.'); break; }
      if (new Chess(fen).isCheckmate()) { log('  checkmate — main line complete.'); break; }
    } else {
      const move = await pickDefenderMove(fen, ranker);
      steps.push({
        ply, mover, uci: move.uci, san: move.san,
        fenBefore: fen, fenAfter: move.fenAfter,
        checkpointId: null,
        alternatives: move.alternatives,
        dtz: move.dtz,
      });
      log(`  ${ply}. ... ${move.san}  (dtz=${move.dtz})`);
      fen = move.fenAfter;
      if (new Chess(fen).isCheckmate()) { log('  checkmate — main line complete.'); break; }
    }
  }

  return { steps, checkpointAchievedAtPly, finalFen: fen };
}
