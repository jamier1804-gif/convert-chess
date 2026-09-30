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
async function pickAttackerMove(fen, pawnFile, achieved, ranker, seenFens) {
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

  // Even preferring the fastest DTZ tier, several tied candidates can
  // still cycle a position that's already been reached (dtz doesn't
  // strictly decrease every ply — it only resets on a zeroing move, so a
  // king/rook shuffle can revisit an earlier position while nominally
  // "tied for fastest"). Prefer a novel move within the fastest tier;
  // failing that, ANY novel move that still preserves the win (even at a
  // slower dtz — escaping a repeat matters more than staying "optimal"
  // for one ply); only actually repeat a position if every winning move
  // does.
  const isNovel = (m) => {
    const applied = applyUci(fen, m.uci);
    return applied && !seenFens.has(applied.fen.split(' ').slice(0, 4).join(' '));
  };
  const novelFastest = fastest.filter(isNovel);
  const novelAny = tier.filter(isNovel);
  const finalTier = novelFastest.length ? novelFastest : novelAny.length ? novelAny : fastest;

  const rankedUcis = ranker ? await ranker.rank(fen) : [];
  const chosenUci = pickByStockfishPreference(rankedUcis, finalTier.map((m) => m.uci));
  const chosen = finalTier.find((m) => m.uci === chosenUci) ?? finalTier[0];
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
async function pickDefenderMove(fen, ranker, seenFens) {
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

  const isNovel = (m) => {
    const applied = applyUci(fen, m.uci);
    return applied && !seenFens.has(applied.fen.split(' ').slice(0, 4).join(' '));
  };
  const novelStubborn = mostStubborn.filter(isNovel);
  const novelAny = stillLosing.filter(isNovel);
  const finalTier = novelStubborn.length ? novelStubborn : novelAny.length ? novelAny : mostStubborn;

  const rankedUcis = ranker ? await ranker.rank(fen) : [];
  const chosenUci = pickByStockfishPreference(rankedUcis, finalTier.map((m) => m.uci));
  const chosen = finalTier.find((m) => m.uci === chosenUci) ?? finalTier[0];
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
  const seenFens = new Set([startFen.split(' ').slice(0, 4).join(' ')]);
  let completed = false;

  while (ply < maxPlies) {
    const mover = ply % 2 === 0 ? 'white' : 'black';
    ply++;
    if (mover === 'white') {
      const move = await pickAttackerMove(fen, pawnFile, achieved, ranker, seenFens);
      for (const cp of move.newlyAchieved) checkpointAchievedAtPly[cp] = ply;
      steps.push({
        ply, mover, uci: move.uci, san: move.san,
        fenBefore: fen, fenAfter: move.fenAfter,
        checkpointId: move.newlyAchieved[0] ?? null,
        alternatives: move.alternatives,
      });
      log(`  ${ply}. ${move.san}${move.newlyAchieved.length ? '  [' + move.newlyAchieved.join(', ') + ']' : ''}`);
      fen = move.fenAfter;
      seenFens.add(fen.split(' ').slice(0, 4).join(' '));
      if (move.mv.flags.includes('p')) { log('  pawn promoted — main line complete.'); completed = true; break; }
      const position = new Chess(fen);
      if (position.isCheckmate()) { log('  checkmate — main line complete.'); completed = true; break; }
      if (position.isGameOver()) throw new Error(`winning line reached a drawn terminal position at ${fen}`);
    } else {
      const move = await pickDefenderMove(fen, ranker, seenFens);
      steps.push({
        ply, mover, uci: move.uci, san: move.san,
        fenBefore: fen, fenAfter: move.fenAfter,
        checkpointId: null,
        alternatives: move.alternatives,
        dtz: move.dtz,
      });
      log(`  ${ply}. ... ${move.san}  (dtz=${move.dtz})`);
      fen = move.fenAfter;
      seenFens.add(fen.split(' ').slice(0, 4).join(' '));
      const position = new Chess(fen);
      if (position.isCheckmate()) { log('  checkmate — main line complete.'); completed = true; break; }
      if (position.isGameOver()) throw new Error(`winning line reached a drawn terminal position at ${fen}`);
    }
  }

  // A 'win' line that never actually reaches promotion/checkmate within
  // maxPlies is not a taught technique, it's a stub — shipping it left the
  // learner mid-maneuver with no resolution (caught 2026-09-30 in
  // Triangulation: 10 of 20 lines stopped short this way, silently, because
  // this function used to just return whatever partial `steps` it had).
  // Matches buildForcedWinLine's existing "drop rather than ship incomplete"
  // contract in lib/mateLine.mjs.
  if (!completed) {
    throw new Error(`main line did not reach promotion or checkmate within ${maxPlies} plies from ${startFen} — dropping rather than shipping an incomplete line`);
  }

  return { steps, checkpointAchievedAtPly, finalFen: fen };
}

/**
 * For an expectedResult:'draw' line: there's no forced winning sequence to
 * demonstrate (that's the whole point — the pawn side's best try still
 * only draws), so instead of a long taught main line this plays out a
 * short, tablebase-verified demonstration: White's best try each move
 * (Stockfish-preferred among every move that doesn't itself blunder into
 * a loss) against Black's tablebase-safest reply (Stockfish-preferred
 * among every reply that keeps the draw), for `maxPlies`. Every move is
 * still tablebase-checked before being accepted — the only difference
 * from buildMainLine is the goal (hold the result, not force a win).
 */
export async function buildDrawLine(startFen, ranker, log = () => {}, maxPlies = 8) {
  const steps = [];
  let fen = startFen;
  let ply = 0;

  while (ply < maxPlies) {
    const mover = ply % 2 === 0 ? 'white' : 'black';
    ply++;
    const tb = await tablebase(fen);
    if (!tb) throw new Error(`tablebase lookup failed at ${fen}`);
    if (tb.category !== 'draw') { log(`  position is no longer a draw (category=${tb.category}) — stopping demonstration.`); ply--; break; }

    // Both sides just need to not lose their half of the draw: White's
    // candidate moves must not hand Black a win, Black's must not hand
    // White one either. From the root's own per-move `category` (result
    // for the side to move AFTER the move), 'draw' is the only safe value
    // for either side here — 'win'/'loss' from that side means whoever
    // moved just blundered the draw away.
    const safe = tb.moves.filter((m) => m.category === 'draw');
    const pool = safe.length ? safe : tb.moves; // shouldn't happen from a genuine draw, but don't crash if it does
    if (!pool.length) { log('  no legal moves — stopping.'); ply--; break; }

    const rankedUcis = ranker ? await ranker.rank(fen) : [];
    const chosenUci = pickByStockfishPreference(rankedUcis, pool.map((m) => m.uci));
    const chosen = pool.find((m) => m.uci === chosenUci) ?? pool[0];
    const applied = applyUci(fen, chosen.uci);
    if (!applied) throw new Error(`could not apply chosen move ${chosen.uci} to ${fen}`);

    steps.push({
      ply, mover, uci: chosen.uci, san: applied.san,
      fenBefore: fen, fenAfter: applied.fen,
      checkpointId: null,
      alternatives: tb.moves,
    });
    log(`  ${ply}. ${mover === 'black' ? '... ' : ''}${applied.san}`);
    fen = applied.fen;

    if (new Chess(fen).isGameOver()) { log('  terminal position — demonstration complete.'); break; }
  }

  return { steps, checkpointAchievedAtPly: {}, finalFen: fen };
}

/**
 * A checkpoint-free main-line builder for any course whose technique
 * isn't Lucena's (no cut-off-king/king-out/build-bridge vocabulary to
 * steer toward) — every OTHER rook-endgame course uses this. White is
 * always the side the line is taught FROM (by the same convention as
 * everywhere else: expectedResult is White's outcome, regardless of
 * which side actually holds the pawn), and at every ply both sides simply
 * play the tablebase-fastest move that preserves that outcome, novelty-
 * preferring to avoid repetition, tie-broken by Stockfish. Works for
 * 'win' (White forces the result) and 'draw' (both sides hold it) lines
 * alike — reuses the exact result-preservation convention buildMainLine
 * and buildDrawLine already established.
 */
export async function buildGenericLine(startFen, expectedResult, ranker, log = () => {}, maxPlies = DEFAULT_MAX_PLIES) {
  const steps = [];
  const startKey = startFen.split(' ').slice(0, 4).join(' ');
  const seenFens = new Set([startKey]);
  const positionCounts = new Map([[startKey, 1]]);
  let fen = startFen;
  let ply = 0;
  let completed = false;

  while (ply < maxPlies) {
    const mover = new Chess(fen).turn() === 'w' ? 'white' : 'black';
    ply++;

    const tb = await tablebase(fen);
    if (!tb) throw new Error(`tablebase lookup failed at ${fen}`);
    const expectedForMover = mover === 'white' ? expectedResult : (expectedResult === 'win' ? 'loss' : expectedResult);
    if (tb.category !== expectedForMover) throw new Error(`position no longer matches expected result at ${fen} (category=${tb.category}, expected=${expectedForMover})`);

    // A move preserves the target outcome iff the CHILD position (the
    // opponent's, after the move) shows the corresponding flipped value —
    // 'win' for the mover pairs with 'loss' for the child if mover=white
    // targeting 'win', etc. Same convention as buildMainLine/buildDrawLine.
    const preservedChildCategory = mover === 'white'
      ? (expectedResult === 'win' ? 'loss' : 'draw')
      : (expectedResult === 'win' ? 'win' : 'draw');
    const preserving = tb.moves.filter((m) => m.category === preservedChildCategory || (mover === 'white' && expectedResult === 'win' && m.checkmate));
    if (!preserving.length) throw new Error(`no move preserves the expected result at ${fen}`);

    // For 'win' lines, White prefers the fastest conversion and Black the
    // most stubborn defense (mirrors buildMainLine); for 'draw' lines
    // there's no meaningful "fastest", just avoid repeats.
    //
    // Note: Syzygy dtz measures distance to the next zeroing move (the
    // 50-move-rule counter), not distance to promotion/mate — so "minimize
    // |dtz| each ply" does not reliably minimize total game length for an
    // endgame requiring a long king march (verified empirically against
    // Triangulation: retiering novelty-vs-dtz preference here made no
    // difference to any generated line's length). A real fix would need a
    // genuine shortest-path metric (e.g. DTM), which is out of scope here.
    let tier = preserving;
    if (expectedResult === 'win') {
      if (mover === 'white') {
        const minAbsDtz = Math.min(...preserving.map((m) => Math.abs(m.dtz ?? Infinity)));
        tier = preserving.filter((m) => Math.abs(m.dtz ?? Infinity) === minAbsDtz);
      } else {
        const maxDtz = Math.max(...preserving.map((m) => m.dtz ?? -Infinity));
        tier = preserving.filter((m) => (m.dtz ?? -Infinity) === maxDtz);
      }
    }

    const isNovel = (m) => {
      const applied = applyUci(fen, m.uci);
      return applied && !seenFens.has(applied.fen.split(' ').slice(0, 4).join(' '));
    };
    const novelTier = tier.filter(isNovel);
    const novelAny = preserving.filter(isNovel);
    const finalTier = novelTier.length ? novelTier : novelAny.length ? novelAny : tier;

    const rankedUcis = ranker ? await ranker.rank(fen) : [];
    const chosenUci = pickByStockfishPreference(rankedUcis, finalTier.map((m) => m.uci));
    const chosen = finalTier.find((m) => m.uci === chosenUci) ?? finalTier[0];
    const applied = applyUci(fen, chosen.uci);
    if (!applied) throw new Error(`could not apply chosen move ${chosen.uci} to ${fen}`);

    steps.push({
      ply, mover, uci: chosen.uci, san: applied.san,
      fenBefore: fen, fenAfter: applied.fen,
      checkpointId: null,
      alternatives: tb.moves,
      ...(mover === 'black' ? { dtz: chosen.dtz } : {}),
    });
    log(`  ${ply}. ${mover === 'black' ? '... ' : ''}${applied.san}`);
    fen = applied.fen;
    const positionKey = fen.split(' ').slice(0, 4).join(' ');
    seenFens.add(positionKey);
    const occurrence = (positionCounts.get(positionKey) ?? 0) + 1;
    positionCounts.set(positionKey, occurrence);

    if (occurrence >= 3) {
      if (expectedResult === 'win') throw new Error(`winning line reached a claimable threefold repetition at ${fen}`);
      log('  threefold repetition — demonstration complete.');
      completed = true;
      break;
    }

    // A promotion only means "done" if it's the side working toward
    // expectedResult reaching its own goal (White promoting for a
    // 'win' line, or either side promoting for a 'draw' line, where
    // the promotion itself doesn't change who's ahead). If Black
    // promotes in a 'win' line, White hasn't achieved anything yet —
    // the tablebase already confirmed this exact move still preserves
    // White's win, so the demonstration must continue and show White
    // actually winning the newly-created piece, not stop here looking
    // like Black just equalized.
    const promotionCompletes = expectedResult === 'draw' || mover === 'white';
    if (applied.mv.flags.includes('p') && promotionCompletes) { log('  pawn promoted — main line complete.'); completed = true; break; }
    const position = new Chess(fen);
    if (position.isGameOver()) {
      if (expectedResult === 'win' && !position.isCheckmate()) {
        throw new Error(`winning line reached a drawn terminal position at ${fen}`);
      }
      log('  terminal position — main line complete.');
      completed = true;
      break;
    }
  }

  // A 'win' line that exhausts maxPlies without ever promoting/mating is a
  // stub, not a taught technique — it leaves the learner mid-maneuver with
  // no resolution (see mainline.mjs's buildMainLine for the same fix and
  // why it matters; this is the function Triangulation and most other
  // report-driven courses actually go through, since their lineSpecs don't
  // set pawnFile). 'draw' lines are exempt: running out the ply budget
  // while still holding the draw IS the demonstration, same as
  // buildDrawLine.
  if (!completed && expectedResult === 'win') {
    throw new Error(`main line did not reach promotion, checkmate, or a demonstrable stalemate/repetition within ${maxPlies} plies from ${startFen} — dropping rather than shipping an incomplete line`);
  }

  return { steps, checkpointAchievedAtPly: {}, finalFen: fen };
}
