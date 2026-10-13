#!/usr/bin/env node
// Builds content/challenges/<courseId>.json from scripts/challenges/specs/.
//
//   node scripts/challenges/build-lesson-challenges.mjs            # every spec
//   node scripts/challenges/build-lesson-challenges.mjs --remote   # Lichess API
//
// Nothing a spec says is trusted. For every drill this:
//   1. rejects illegal positions (the same generation-time check courses use)
//   2. computes results with best play from the tablebase:
//        safe-or-blunder — the verdict (does the proposed move change the
//                          result?) and, for a blunder, every move that
//                          punishes it; the author's `expect` must agree
//        convert-it      — the position must be a win for the side to move
//        mate-rush       — likewise, finishing with checkmate
//        hold-the-draw   — the position must be a draw for the side to move
//      and that some, but not all, moves keep the result (a real test)
//   3. checks the drill is decided by its lesson's rule (lib/concepts.mjs):
//        square     — the square rule's catch/promote prediction matches the
//                     tablebase for the position AND after every legal move
//                     (and after a proposed blunder, every reply), and the
//                     result doesn't change with the pawn side's king moved
//                     far away (so the square, not that king, decides)
//        opposition / distant-opposition — every move that keeps the
//                     result puts the kings face to face with one (direct) or
//                     three or five (distant) squares between, so the drill
//                     can't be solved without it (and a proposed blunder is a
//                     move that doesn't)
//        majority   — the majority side has no passed pawn yet, every move
//                     that keeps the result is a pawn move, and a blunder is
//                     punished by the freezing pawn push
//        king-first — every move that keeps the result is a king move, and a
//                     proposed blunder is the premature pawn push
//        race       — a pure race (neither king catches the enemy pawn), every
//                     move that keeps the result is a pawn push, and a
//                     proposed blunder is a king move
//        kp-defence — every holding move goes directly in front of the pawn
//                     or takes the direct opposition
//        outflank   — every winning move is a king move that gets closer to
//                     the enemy pawn without getting closer to the enemy king
//        triangulation — every winning move is a king move, and the spec's
//                     `triangle` returns to the start with the other side to
//                     move, keeping the win
//        sixth-rank — the defending king is in front of the pawn, and every
//                     winning move puts the attacking king on its sixth rank
//                     ahead of its pawn, which then wins whoever is to move
//        zugzwang   — every result-keeping move is a king move that leaves the
//                     opponent worse off than if it were not their move
//        shoulder   — the square rule says the defender catches the pawn, yet
//                     every winning move is a king move that blocks its path
//                     (its route to the promotion square gets longer)
//        connected  — two connected passed pawns with the enemy king beside
//                     them; every winning move is a king move that leaves
//                     them to guard each other
//        corner     — against a rook pawn, every holding move takes the king
//                     closer to the corner in front of it
//        reti       — every saving move is a king move closer to both the
//                     enemy pawn and the own pawn's promotion square
//        decoy      — the mover has an outside passed pawn, and every winning
//                     move pushes it
//        queen-vs-pawn — the pawn threatens to queen, and every winning move
//                     checks, attacks the pawn or covers its promotion square
//        queen-stalemate — a lone rook or bishop pawn one step from promotion
//                     against a queen: winning drills only win with the
//                     attacking king close; a blunder stalemates or lets the
//                     pawn promote; holding moves keep the king by its pawn
//        philidor   — every holding move puts the rook on the third-rank wall
//                     or, once the pawn is on it, far away / checking
//        rook-in-front — attacker: every winning move takes the rook off the
//                     promotion square; defender: rook behind the pawn (or
//                     checking), king on the far g7/h7-type squares
//        back-rank  — defending rook on its back rank: holds against a rook or
//                     knight pawn (rook stays back, checks, or king to the
//                     corner); winning drills use a bishop pawn
//        lucena     — pawn on the seventh, defending king cut off by the rook
//        mate-pattern — bare king against the lesson's material; a safe move
//                     forms the lesson's pattern (queen a knight's move away,
//                     rook barrier, ladder); a blunder stalemates or hangs
//        breakthrough — every move that keeps the result is a pawn
//                     sacrifice (a pawn stepping onto a square an enemy pawn
//                     attacks)
//   4. plays out each claim the copy makes and checks its result (and, when
//      a claim says so, that its last move gives check)
// Any failure aborts the build with every error listed; nothing is written.
//
// The local backend (Syzygy WDL via Stockfish) covers up to 5 pieces; when any
// drill has 6-7 pieces the build switches to the Lichess API on its own
// (responses are cached, so rebuilds are quick).

import { readdirSync, writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Chess } from 'chess.js';
import { resultOf, moveResults } from '../courses/lib/verifyLesson.mjs';
import { setTablebaseBackend, saveTbCache, quitTablebase } from '../courses/lib/tablebase.mjs';
import { validateGeneratedPosition } from '../courses/lib/positionLegality.mjs';
import {
  squareVerdict,
  attackerKingFarAwayCandidates,
  kingsInDirectOpposition,
  kingsInDistantOpposition,
  isPawnSacrifice,
  hasPassedPawn,
  isPawnMove,
  isPureRace,
  inFrontOfEnemyPawn,
  goesRound,
  kingOnSixthAhead,
  enemyKingInFront,
  leavesZugzwang,
  forcesDetour,
  hasConnectedPassers,
  enemyKingTouchesPawns,
  kingToOwnPawns,
  enemyRookPawnCorner,
  kingDistanceTo,
  doubleThreat,
  outsidePasser,
  pawnThreatensToQueen,
  followsQueenRule,
  queenStalemateStructure,
  withKingFarFrom,
  followsPhilidor,
  rookInFrontStructure,
  holdsRookInFront,
  queenKnightsMoveAway,
  rookBarrier,
  ladder,
  withOtherSideToMove,
  fenAfter,
} from './lib/concepts.mjs';

const RANK = { loss: 0, draw: 1, win: 2 };
const SPECS_DIR = resolve('scripts/challenges/specs');
const OUT_DIR = resolve('content/challenges');
const MODES = ['safe-or-blunder', 'convert-it', 'mate-rush', 'hold-the-draw'];

const chebyshev = (a, b) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(Number(a[1]) - Number(b[1])));
const sideToMove = (fen) => (fen.split(' ')[1] === 'b' ? 'black' : 'white');
const otherSide = (side) => (side === 'white' ? 'black' : 'white');
const pawnSide = (fen) => (/P/.test(fen.split(' ')[0]) ? 'white' : 'black');
const uciOf = (move) => move.from + move.to + (move.promotion ?? '');

function legalMoves(fen) {
  return new Chess(fen).moves({ verbose: true }).map(uciOf);
}

/** Moves for the side to move at `fen` that keep its best result. */
async function keepingMoves(fen) {
  const side = sideToMove(fen);
  const result = await resultOf(fen, side);
  const results = await moveResults(fen, side);
  return {
    result,
    total: results.size,
    accepted: [...results].filter(([, r]) => r === result).map(([uci]) => uci),
  };
}

// The square rule must call every move at `fen` the way the tablebase does.
async function checkSquarePartition(fen, label, fail) {
  const side = pawnSide(fen);
  for (const uci of legalMoves(fen)) {
    const after = fenAfter(fen, uci);
    const verdict = squareVerdict(after);
    if (!verdict) continue; // the pawn was captured or promoted
    const actual = await resultOf(after, side);
    const predicted = verdict === 'catch' ? 'draw' : 'win';
    if (actual !== predicted) fail(`${label}after ${uci} the square rule says "${verdict}" but the tablebase says ${actual}`);
  }
}

async function checkSquareConcept(item, fail) {
  const side = pawnSide(item.fen);
  const verdict = squareVerdict(item.fen);
  if (!verdict) return fail('square concept needs exactly one pawn against a bare king');
  const actual = await resultOf(item.fen, side);
  const predicted = verdict === 'catch' ? 'draw' : 'win';
  if (actual !== predicted) {
    fail(`the square rule says "${verdict}" but the tablebase says ${actual} for the pawn's side; the square does not decide this position`);
  }

  const far = attackerKingFarAwayCandidates(item.fen).find((fen) => validateGeneratedPosition(fen).valid);
  if (!far) fail('no legal position with the pawn side\'s king moved far away');
  else if ((await resultOf(far, side)) !== actual) {
    fail(`the pawn side's king decides this, not the square: with it moved away (${far}) the result changes`);
  }

  await checkSquarePartition(item.fen, '', fail);
  if (item.kind === 'safe-or-blunder') {
    const after = fenAfter(item.fen, item.proposedMove);
    if (after) await checkSquarePartition(after, `after ${item.proposedMove}, `, fail);
  }
}

// Every move that keeps the result must take the (direct or distant)
// opposition, and a proposed blunder must be a move that doesn't.
function checkOppositionConcept(item, accepted, takesIt, name, fail) {
  for (const uci of accepted) {
    if (!takesIt(fenAfter(item.fen, uci))) {
      fail(`${uci} keeps the result without taking the ${name}, so the drill does not test it`);
    }
  }
  if (item.kind === 'safe-or-blunder' && takesIt(fenAfter(item.fen, item.proposedMove) ?? item.fen)
    && !accepted.includes(item.proposedMove)) {
    fail(`the proposed blunder ${item.proposedMove} takes the ${name}, so that is not what it gets wrong`);
  }
}

// Every move that keeps the result must be a pawn sacrifice, so the drill
// can't be solved without breaking through.
function checkBreakthroughConcept(item, accepted, fail) {
  for (const uci of accepted) {
    if (!isPawnSacrifice(item.fen, uci)) fail(`${uci} keeps the result without a pawn sacrifice, so the drill does not test the breakthrough`);
  }
}

// Creating a passed pawn from a majority: the majority side has no passed
// pawn yet; for the majority side every result-keeping move is a pawn move
// (there is no time for anything else); for the defender every holding move
// is the freezing pawn advance; and a blunder is punished by that freeze.
function checkMajorityConcept(item, accepted, fail) {
  const pawnCount = (color) => [...item.fen.split(' ')[0]].filter((c) => c === (color === 'w' ? 'P' : 'p')).length;
  const majority = pawnCount('w') > pawnCount('b') ? 'w' : 'b';
  if (pawnCount('w') === pawnCount('b')) return fail('majority concept needs one side with more pawns');
  if (hasPassedPawn(item.fen, majority)) fail('the majority side already has a passed pawn, so there is nothing to create');
  for (const uci of accepted) {
    if (!isPawnMove(item.fen, uci)) fail(`${uci} keeps the result without a pawn move, so the drill does not test the majority`);
  }
  if (item.kind === 'safe-or-blunder' && item.refutationSolution) {
    const after = fenAfter(item.fen, item.proposedMove);
    if (after && !isPawnMove(after, item.refutationSolution)) fail(`the punishment ${item.refutationSolution} should be the freezing pawn push`);
  }
}

// King first, pawn second: every move that keeps the result is a king move,
// and a proposed blunder is the premature pawn push.
function checkKingFirstConcept(item, accepted, fail) {
  for (const uci of accepted) {
    if (isPawnMove(item.fen, uci)) fail(`${uci} keeps the result with a pawn move, so the drill does not test king-first`);
  }
  if (item.kind === 'safe-or-blunder' && !accepted.includes(item.proposedMove) && !isPawnMove(item.fen, item.proposedMove)) {
    fail(`the proposed blunder ${item.proposedMove} is not a pawn push, so it is not the premature push the lesson warns about`);
  }
}

// A pawn race: neither king can catch the enemy pawn on its own, every move
// that keeps the result is a pawn push (race, don't chase), and a proposed
// blunder is a king move.
function checkRaceConcept(item, accepted, fail) {
  if (!isPureRace(item.fen)) fail('not a pure race: a king can catch the enemy pawn, so counting the race is not what decides it');
  for (const uci of accepted) {
    if (!isPawnMove(item.fen, uci)) fail(`${uci} keeps the result without racing, so the drill does not test the race`);
  }
  if (item.kind === 'safe-or-blunder' && !accepted.includes(item.proposedMove) && isPawnMove(item.fen, item.proposedMove)) {
    fail(`the proposed blunder ${item.proposedMove} is a pawn push; the lesson's mistake is chasing with the king`);
  }
}

// Holding a king and pawn ending: every holding move puts the king directly
// in front of the pawn or takes the direct opposition.
function checkKpDefenceConcept(item, accepted, fail) {
  const color = sideToMove(item.fen) === 'white' ? 'w' : 'b';
  for (const uci of accepted) {
    const after = fenAfter(item.fen, uci);
    if (!inFrontOfEnemyPawn(after, color) && !kingsInDirectOpposition(after)) {
      fail(`${uci} holds without getting in front of the pawn or taking the opposition, so the drill does not test it`);
    }
  }
}

// Going round the king: every winning move is a king move that gets closer to
// the enemy pawn without getting closer to the enemy king.
function checkOutflankConcept(item, accepted, fail) {
  for (const uci of accepted) {
    if (!goesRound(item.fen, uci)) fail(`${uci} keeps the result without going round the enemy king, so the drill does not test it`);
  }
}

// Triangulation: every result-keeping move is a king move, and the spec's
// `triangle` (learner, reply, learner, reply, learner) keeps the result and
// returns to the start position with the other side to move.
function checkTriangulationConcept(item, accepted, fail) {
  for (const uci of accepted) {
    if (isPawnMove(item.fen, uci)) fail(`${uci} keeps the result with a pawn move; triangulation is about the king`);
  }
  const line = item.triangle;
  if (!Array.isArray(line) || line.length !== 5) return fail('triangulation needs a five-move `triangle` line');
  let fen = item.fen;
  for (const uci of line) {
    fen = fen && fenAfter(fen, uci);
    if (!fen) return fail(`triangle ${line.join(' ')} contains an illegal move`);
  }
  if (fen.split(' ')[0] !== item.fen.split(' ')[0] || sideToMove(fen) === sideToMove(item.fen)) {
    fail(`triangle ${line.join(' ')} does not return to the start position with the other side to move`);
  }
  // The learner's moves (0, 2, 4) are claims too: each must keep the result.
  item.claims = [...(item.claims ?? []),
    { line: line.slice(0, 1), side: sideToMove(item.fen), result: 'win' },
    { line: line.slice(0, 3), side: sideToMove(item.fen), result: 'win' },
    { line, side: sideToMove(item.fen), result: 'win' },
  ];
}

// The sixth-rank rule: every winning move takes the king to its sixth rank
// ahead of its pawn, and from there it wins whoever is to move.
async function checkSixthRankConcept(item, accepted, fail) {
  const mover = sideToMove(item.fen);
  const color = mover === 'white' ? 'w' : 'b';
  if (!enemyKingInFront(item.fen, color)) fail('the defending king is not in front of the pawn, so the sixth-rank rule is not what decides it');
  for (const uci of accepted) {
    const after = fenAfter(item.fen, uci);
    if (isPawnMove(item.fen, uci) || !kingOnSixthAhead(after, color)) {
      fail(`${uci} keeps the result without putting the king on the sixth rank ahead of its pawn`);
      continue;
    }
    const flipped = withOtherSideToMove(after);
    if (validateGeneratedPosition(flipped).valid && (await resultOf(flipped, mover)) !== 'win') {
      fail(`after ${uci} the set-up only wins with the opponent to move, so the sixth-rank rule is not what decides it`);
    }
  }
}

// Related squares: every result-keeping move is a king move that leaves the
// opponent in zugzwang — worse off than if it were not their move.
async function checkZugzwangConcept(item, accepted, fail) {
  const valid = (fen) => validateGeneratedPosition(fen).valid;
  for (const uci of accepted) {
    if (isPawnMove(item.fen, uci)) { fail(`${uci} keeps the result with a pawn move; related squares are about the kings`); continue; }
    if (!(await leavesZugzwang(fenAfter(item.fen, uci), resultOf, valid))) {
      fail(`${uci} keeps the result without leaving the opponent in zugzwang, so the drill does not test related squares`);
    }
  }
}

// Body-checking: in king and pawn against king, the square rule says the
// defending king catches the pawn, yet every winning move is a king move that
// stands in its way, so its route to the promotion square gets longer.
function checkShoulderConcept(item, accepted, fail) {
  if (squareVerdict(item.fen) !== 'catch') return fail('the defending king is outside the square anyway, so body-checking is not what decides it');
  const pawn = new Chess(item.fen).board().flat().find((p) => p?.type === 'p');
  const target = pawn.square[0] + (pawn.color === 'w' ? '8' : '1');
  const enemy = pawn.color === 'w' ? 'b' : 'w';
  for (const uci of accepted) {
    if (isPawnMove(item.fen, uci) || !forcesDetour(fenAfter(item.fen, uci), enemy, target)) {
      fail(`${uci} keeps the result without getting in the defending king's way`);
    }
  }
}

// Connected passed pawns guard each other: the mover has two of them with
// the enemy king right beside them, and every winning move is a king move
// that does not go back to defend them — they look after themselves.
function checkConnectedConcept(item, accepted, fail) {
  const color = sideToMove(item.fen) === 'white' ? 'w' : 'b';
  if (!hasConnectedPassers(item.fen, color)) return fail('the side to move has no connected passed pawns');
  if (!enemyKingTouchesPawns(item.fen, color)) fail('the enemy king is not next to the pawns, so their self-defence is not being tested');
  const before = kingToOwnPawns(item.fen, color);
  for (const uci of accepted) {
    if (isPawnMove(item.fen, uci)) { fail(`${uci} keeps the result with a pawn move; the drill is about leaving the pawns to guard each other`); continue; }
    if (kingToOwnPawns(fenAfter(item.fen, uci), color) < before) fail(`${uci} keeps the result by going back to defend the pawns`);
  }
}

// Against a rook pawn: every holding move takes the defending king closer
// to the corner in front of the pawn.
function checkCornerConcept(item, accepted, fail) {
  const corner = enemyRookPawnCorner(item.fen);
  if (!corner) return fail('the corner concept needs a single enemy rook pawn');
  const color = sideToMove(item.fen) === 'white' ? 'w' : 'b';
  const before = kingDistanceTo(item.fen, color, corner);
  for (const uci of accepted) {
    if (isPawnMove(item.fen, uci) || kingDistanceTo(fenAfter(item.fen, uci), color, corner) >= before) {
      fail(`${uci} holds without heading for the corner, so the drill does not test it`);
    }
  }
}

// Réti's double threat: every saving move is a king move that gets closer to
// both the enemy pawn and the own pawn's promotion square.
function checkRetiConcept(item, accepted, fail) {
  for (const uci of accepted) {
    if (!doubleThreat(item.fen, uci)) fail(`${uci} keeps the result without approaching both pawns at once`);
  }
}

// The distant passer: the mover has an outside passed pawn, and every
// winning move pushes it — the decoy that drags the enemy king away.
function checkDecoyConcept(item, accepted, fail) {
  const color = sideToMove(item.fen) === 'white' ? 'w' : 'b';
  const passer = outsidePasser(item.fen, color);
  if (!passer) return fail('the side to move has no outside passed pawn');
  for (const uci of accepted) {
    if (uci.slice(0, 2) !== passer) fail(`${uci} keeps the result without pushing the outside passer`);
  }
}

// Queen against a pawn about to queen: the pawn threatens to promote, and
// every winning move is forcing — a check, an attack on the pawn, or control
// of its promotion square. A proposed blunder ignores the threat.
function checkQueenConcept(item, accepted, fail) {
  if (!pawnThreatensToQueen(item.fen)) return fail('the pawn does not threaten to queen, so the drill does not test the rule');
  for (const uci of accepted) {
    if (!followsQueenRule(item.fen, uci)) fail(`${uci} keeps the win without checking, attacking the pawn or covering its promotion square`);
  }
  if (item.kind === 'safe-or-blunder' && !accepted.includes(item.proposedMove) && followsQueenRule(item.fen, item.proposedMove)) {
    fail(`the proposed blunder ${item.proposedMove} follows the rule, so it is not the mistake the lesson warns about`);
  }
}

// Queen against a rook or bishop pawn: the stalemate defence. Winning drills
// must depend on the attacking king being close (moved far away, it is only
// a draw); a blunder stalemates or lets the pawn promote; the defender holds
// by keeping its king beside the pawn or on the promotion square.
async function checkQueenStalemateConcept(item, accepted, fail) {
  const structure = queenStalemateStructure(item.fen);
  if (!structure) return fail('needs a lone rook or bishop pawn one step from promotion, with its king beside it, against a queen');
  const mover = sideToMove(item.fen);
  const moverColor = mover === 'white' ? 'w' : 'b';
  const legal = (fen) => validateGeneratedPosition(fen).valid;
  const queenSide = structure.pawnColor !== moverColor;
  const winningDrill = item.kind === 'convert-it' || item.kind === 'mate-rush' || (item.kind === 'safe-or-blunder' && accepted.includes(item.proposedMove));
  if (queenSide && winningDrill) {
    const far = withKingFarFrom(item.fen, moverColor, structure.pawn, legal);
    if (!far) fail('no legal position with the attacking king far away');
    else if ((await resultOf(far, mover)) !== 'draw') fail('the attacking king is not what decides it: moved far away, it still wins');
  }
  if (item.kind === 'safe-or-blunder' && !accepted.includes(item.proposedMove)) {
    const after = fenAfter(item.fen, item.proposedMove);
    const stalemate = after && new Chess(after).isStalemate();
    const promotes = item.refutationSolution?.length === 5;
    if (!stalemate && !promotes) fail(`the blunder ${item.proposedMove} neither stalemates nor lets the pawn promote`);
  }
  if (item.kind === 'hold-the-draw') {
    for (const uci of accepted) {
      const to = uci.slice(2, 4);
      const kingMove = new Chess(item.fen).get(uci.slice(0, 2))?.type === 'k';
      const staysClose = to === structure.promo || chebyshev(to, structure.pawn) === 1;
      if (!(kingMove && staysClose) && uci.length !== 5) fail(`${uci} holds without the king staying by its pawn`);
    }
  }
}

// Philidor: every holding move is the rook on the third-rank wall, or — once
// the pawn has stepped onto it — far away or checking from behind. A
// proposed blunder breaks that.
function checkPhilidorConcept(item, accepted, fail) {
  for (const uci of accepted) {
    if (!followsPhilidor(item.fen, uci)) fail(`${uci} holds without following Philidor's method`);
  }
  if (item.kind === 'safe-or-blunder' && !accepted.includes(item.proposedMove) && followsPhilidor(item.fen, item.proposedMove)) {
    fail(`the proposed blunder ${item.proposedMove} follows Philidor's method, so it is not the mistake the lesson warns about`);
  }
}

// Rook stuck in front of its pawn: the attacker wins only by moving the rook
// off the promotion square; the defender holds with the rook behind the pawn
// (or checking) and the king far away on the g7/h7-type squares.
function checkRookInFrontConcept(item, accepted, fail) {
  const structure = rookInFrontStructure(item.fen);
  if (!structure) return fail('needs a pawn on the seventh with its rook in front and the enemy rook behind');
  const moverColor = sideToMove(item.fen) === 'white' ? 'w' : 'b';
  if (moverColor === structure.pawnColor) {
    for (const uci of accepted) {
      if (uci.slice(0, 2) !== structure.promo) fail(`${uci} wins without the rook leaving the promotion square`);
    }
    return;
  }
  for (const uci of accepted) {
    if (!holdsRookInFront(item.fen, uci)) fail(`${uci} holds without the rook behind the pawn or the king on its safe squares`);
  }
  if (item.kind === 'safe-or-blunder' && !accepted.includes(item.proposedMove) && holdsRookInFront(item.fen, item.proposedMove)) {
    fail(`the proposed blunder ${item.proposedMove} keeps the defensive set-up, so it is not the lesson's mistake`);
  }
}

// Waiting on the back rank: the defending rook stands on its back rank.
// Against a rook or knight pawn that passive defence holds — every holding
// move keeps the rook on the back rank, checks, or takes the king toward the
// corner; against a bishop pawn it fails, so winning drills use one.
function checkBackRankConcept(item, accepted, fail) {
  const game = new Chess(item.fen);
  const all = game.board().flat().filter(Boolean);
  const pawns = all.filter((p) => p.type === 'p');
  if (pawns.length !== 1) return fail('the back-rank concept needs exactly one pawn');
  const pawn = pawns[0];
  const backRank = pawn.color === 'w' ? '8' : '1';
  const rook = all.find((p) => p.type === 'r' && p.color !== pawn.color);
  if (!rook || rook.square[1] !== backRank) return fail('the defending rook is not on its back rank');
  const defending = sideToMove(item.fen) !== (pawn.color === 'w' ? 'white' : 'black');
  if (!defending) {
    if (!'cf'.includes(pawn.square[0])) fail('a winning drill needs a bishop pawn, where the passive defence fails');
    return;
  }
  if (!'abgh'.includes(pawn.square[0])) fail('the passive defence only holds against a rook or knight pawn');
  const corner = (pawn.square[0] <= 'd' ? 'a' : 'h') + backRank;
  for (const uci of accepted) {
    const piece = game.get(uci.slice(0, 2));
    const to = uci.slice(2, 4);
    const after = new Chess(item.fen);
    after.move({ from: uci.slice(0, 2), to, promotion: uci[4] });
    const ok = piece?.type === 'r' ? (to[1] === backRank || after.inCheck())
      : piece?.type === 'k' && chebyshev(to, corner) < chebyshev(uci.slice(0, 2), corner);
    if (!ok) fail(`${uci} holds without the passive back-rank defence`);
  }
}

// Lucena: the attacker's pawn is on its seventh rank, and the attacking rook
// stands on a file between the defending king and the pawn — cut off.
function checkLucenaConcept(item, fail) {
  const all = new Chess(item.fen).board().flat().filter(Boolean);
  const pawns = all.filter((p) => p.type === 'p');
  if (pawns.length !== 1) return fail('the Lucena concept needs exactly one pawn');
  const pawn = pawns[0];
  const rel = pawn.color === 'w' ? Number(pawn.square[1]) : 9 - Number(pawn.square[1]);
  if (rel !== 7) fail('the pawn is not on its seventh rank');
  const fileOf = (sq) => sq.charCodeAt(0) - 97;
  const defender = all.find((p) => p.type === 'k' && p.color !== pawn.color).square;
  const rook = all.find((p) => p.type === 'r' && p.color === pawn.color)?.square;
  const lo = Math.min(fileOf(defender), fileOf(pawn.square));
  const hi = Math.max(fileOf(defender), fileOf(pawn.square));
  if (!rook || !(fileOf(rook) > lo && fileOf(rook) < hi)) fail('the defending king is not cut off by the rook');
}

// Basic checkmates: a bare king against the lesson's material (`material`:
// 'Q', 'R', 'QR' or 'RR'). A proposed safe move must form the lesson's
// `pattern` (queen-box, barrier or ladder); a proposed blunder must stalemate
// or hang a piece to the king.
const PATTERNS = { 'queen-box': queenKnightsMoveAway, barrier: rookBarrier, ladder };
function checkMatePatternConcept(item, accepted, fail) {
  const game = new Chess(item.fen);
  const me = game.turn();
  const all = game.board().flat().filter(Boolean);
  const theirs = all.filter((p) => p.color !== me);
  if (theirs.length !== 1) return fail('the defender must have a bare king');
  const material = all.filter((p) => p.color === me && p.type !== 'k').map((p) => p.type.toUpperCase()).sort().join('');
  if (material !== [...item.material].sort().join('')) fail(`the attacker has ${material}, not the lesson's ${item.material}`);
  if (item.kind !== 'safe-or-blunder') return;
  const after = fenAfter(item.fen, item.proposedMove);
  if (accepted.includes(item.proposedMove)) {
    const pattern = PATTERNS[item.pattern];
    if (!pattern) return fail(`unknown pattern ${item.pattern}`);
    if (!pattern(after, me)) fail(`the safe move ${item.proposedMove} does not form the ${item.pattern}`);
  } else {
    const stalemate = new Chess(after).isStalemate();
    const capture = item.refutationSolution && new Chess(after).get(item.refutationSolution.slice(2, 4));
    if (!stalemate && !capture) fail(`the blunder ${item.proposedMove} neither stalemates nor hangs a piece`);
  }
}

async function checkClaims(item, fail) {
  for (const claim of item.claims ?? []) {
    let fen = claim.otherSideToMove ? withOtherSideToMove(item.fen) : item.fen;
    const label = `claim ${claim.otherSideToMove ? '(other side to move) ' : ''}${claim.line.join(' ') || '(position)'}`;
    if (!validateGeneratedPosition(fen).valid) { fail(`${label}: start position is illegal`); continue; }
    for (const uci of claim.line) {
      fen = fen && fenAfter(fen, uci);
      if (!fen) break;
    }
    if (!fen) { fail(`${label}: contains an illegal move`); continue; }
    if (claim.check && !new Chess(fen).inCheck()) fail(`${label}: claims the last move gives check, but it doesn't`);
    if (!claim.result) continue;
    const actual = await resultOf(fen, claim.side);
    if (actual !== claim.result) fail(`${label}: claims ${claim.result} for ${claim.side}, the tablebase says ${actual}`);
  }
}

async function buildSafeOrBlunder(item, common, fail) {
  const mover = sideToMove(item.fen);
  const { result: before, accepted } = await keepingMoves(item.fen);
  const after = fenAfter(item.fen, item.proposedMove);
  if (!after) { fail(`proposed move ${item.proposedMove} is illegal`); return { built: null, accepted }; }
  const afterResult = await resultOf(after, mover);
  const verdict = RANK[afterResult] < RANK[before] ? 'blunder' : 'safe';
  if (item.expect && item.expect !== verdict) {
    fail(`expected "${item.expect}", but the tablebase says ${item.proposedMove} is ${verdict} (${before} before, ${afterResult} after)`);
  }

  let refutation = null;
  const gameOver = new Chess(after).isGameOver();
  if (verdict === 'blunder' && gameOver) {
    // e.g. a stalemate: nothing is left to play, the call is the whole drill.
    if (item.refutationSolution) fail('the blunder ends the game, so there is no refutation to play');
  } else if (verdict === 'blunder') {
    const refuter = otherSide(mover);
    const punish = await keepingMoves(after);
    if (punish.accepted.length === punish.total) fail(`every reply punishes ${item.proposedMove}, so the refutation tests nothing`);
    if (!punish.accepted.includes(item.refutationSolution)) {
      fail(`refutation ${item.refutationSolution} does not punish ${item.proposedMove}: it does not keep the ${punish.result} for ${refuter}`);
    }
    if (!item.refutationFailText) fail('a blunder needs refutationFailText');
    refutation = { accepted: punish.accepted, solution: item.refutationSolution, failText: item.refutationFailText };
  } else if (item.refutationSolution) {
    fail('a safe move has nothing to refute; remove refutationSolution');
  }

  return {
    built: { ...common, moverSide: mover, proposedMove: item.proposedMove, verdict, refutation },
    accepted,
  };
}

async function buildPlay(item, common, fail) {
  const learnerSide = sideToMove(item.fen);
  const { result, accepted, total } = await keepingMoves(item.fen);
  if (item.expect && item.expect !== result) fail(`expected a ${item.expect}, but the tablebase gives ${result} for ${learnerSide}`);
  if (accepted.length === 0) fail('no move keeps the result');
  // Mate Rush tests efficiency, not move choice: mating material wins with
  // almost any move, and the move cap is what makes it a test.
  if (accepted.length === total && item.kind !== 'mate-rush') fail('every legal move keeps the result, so nothing is being tested');

  if (item.kind === 'mate-rush') {
    if (result !== 'win') fail('a Mate Rush drill needs a winning position');
    if (!(item.maxLearnerMoves > 0)) fail('maxLearnerMoves must be positive');
    return { built: { ...common, learnerSide, result, goal: 'checkmate', maxLearnerMoves: item.maxLearnerMoves }, accepted };
  }
  if (item.kind === 'convert-it') {
    if (result !== 'win') fail('a Convert It drill needs a winning position');
    if (!['promote', 'bare-king', 'checkmate'].includes(item.goal)) fail(`unknown goal ${item.goal}`);
    if (!(item.maxLearnerMoves > 0)) fail('maxLearnerMoves must be positive');
    return { built: { ...common, learnerSide, result, goal: item.goal, maxLearnerMoves: item.maxLearnerMoves }, accepted };
  }
  if (result !== 'draw') fail('a Hold the Draw drill needs a drawn position');
  if (!['trickiest', 'prefer-pawn-push'].includes(item.attacker)) fail(`unknown attacker ${item.attacker}`);
  if (!(item.surviveMoves > 0)) fail('surviveMoves must be positive');
  return { built: { ...common, learnerSide, result, surviveMoves: item.surviveMoves, attacker: item.attacker }, accepted };
}

async function buildItem(item, fail) {
  const legality = validateGeneratedPosition(item.fen);
  if (!legality.valid) { fail(`illegal position (${legality.reasons.join(', ')})`); return null; }
  if (!MODES.includes(item.kind)) { fail(`unknown drill kind ${item.kind}`); return null; }
  const common = {
    id: item.id,
    kind: item.kind,
    fen: item.fen,
    prompt: item.prompt,
    explanation: item.explanation,
    failText: item.failText,
  };
  const { built, accepted } = item.kind === 'safe-or-blunder'
    ? await buildSafeOrBlunder(item, common, fail)
    : await buildPlay(item, common, fail);

  if (item.concept === 'square') await checkSquareConcept(item, fail);
  else if (item.concept === 'opposition') checkOppositionConcept(item, accepted, kingsInDirectOpposition, 'opposition', fail);
  else if (item.concept === 'distant-opposition') {
    checkOppositionConcept(item, accepted, kingsInDistantOpposition, 'distant opposition', fail);
  }
  else if (item.concept === 'breakthrough') checkBreakthroughConcept(item, accepted, fail);
  else if (item.concept === 'majority') checkMajorityConcept(item, accepted, fail);
  else if (item.concept === 'king-first') checkKingFirstConcept(item, accepted, fail);
  else if (item.concept === 'race') checkRaceConcept(item, accepted, fail);
  else if (item.concept === 'kp-defence') checkKpDefenceConcept(item, accepted, fail);
  else if (item.concept === 'outflank') checkOutflankConcept(item, accepted, fail);
  else if (item.concept === 'triangulation') checkTriangulationConcept(item, accepted, fail);
  else if (item.concept === 'sixth-rank') await checkSixthRankConcept(item, accepted, fail);
  else if (item.concept === 'zugzwang') await checkZugzwangConcept(item, accepted, fail);
  else if (item.concept === 'shoulder') checkShoulderConcept(item, accepted, fail);
  else if (item.concept === 'connected') checkConnectedConcept(item, accepted, fail);
  else if (item.concept === 'corner') checkCornerConcept(item, accepted, fail);
  else if (item.concept === 'reti') checkRetiConcept(item, accepted, fail);
  else if (item.concept === 'decoy') checkDecoyConcept(item, accepted, fail);
  else if (item.concept === 'queen-vs-pawn') checkQueenConcept(item, accepted, fail);
  else if (item.concept === 'queen-stalemate') await checkQueenStalemateConcept(item, accepted, fail);
  else if (item.concept === 'philidor') checkPhilidorConcept(item, accepted, fail);
  else if (item.concept === 'rook-in-front') checkRookInFrontConcept(item, accepted, fail);
  else if (item.concept === 'back-rank') checkBackRankConcept(item, accepted, fail);
  else if (item.concept === 'lucena') checkLucenaConcept(item, fail);
  else if (item.concept === 'mate-pattern') checkMatePatternConcept(item, accepted, fail);
  else fail(`unknown concept ${item.concept}`);
  await checkClaims(item, fail);
  return built;
}

export async function buildCourse(spec) {
  const errors = [];
  const course = JSON.parse(readFileSync(resolve(`content/courses/${spec.courseId}.json`), 'utf8'));
  const out = { courseId: spec.courseId, challenges: {} };

  for (const challenge of spec.challenges) {
    // Same rule as courseLearnLines(): a course without learnLineIds teaches
    // every line as a lesson.
    const lessonIds = course.learnLineIds?.length ? course.learnLineIds : course.lines.map((line) => line.id);
    if (!lessonIds.includes(challenge.lessonId)) {
      errors.push(`${challenge.lessonId}: not a lesson in ${spec.courseId}`);
      continue;
    }
    const items = [];
    for (const item of challenge.items) {
      const fail = (message) => errors.push(`${challenge.lessonId}/${item.id}: ${message}`);
      const built = await buildItem(item, fail);
      if (built) items.push(built);
    }
    out.challenges[challenge.lessonId] = {
      lessonId: challenge.lessonId,
      title: challenge.title,
      intro: challenge.intro,
      items,
      verified: 'tablebase',
    };
  }
  return { out, errors };
}

async function main() {
  const args = process.argv.slice(2);
  const files = readdirSync(SPECS_DIR).filter((name) => name.endsWith('.mjs')).sort();
  const specs = [];
  for (const file of files) specs.push((await import(pathToFileURL(resolve(SPECS_DIR, file)).href)).default);
  // The local Syzygy tables cover 5 pieces; anything bigger needs Lichess.
  const pieceCount = (fen) => fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
  const needsRemote = specs.some((spec) => spec.challenges.some((c) => c.items.some((item) => pieceCount(item.fen) > 5)));
  setTablebaseBackend(args.includes('--remote') || needsRemote ? 'remote' : 'local');
  try {
    const results = [];
    for (const spec of specs) results.push(await buildCourse(spec));
    const errors = results.flatMap((r) => r.errors);
    if (errors.length) {
      console.error(`Lesson challenge verification failed:\n  - ${errors.join('\n  - ')}`);
      process.exitCode = 1;
    } else {
      mkdirSync(OUT_DIR, { recursive: true });
      for (const { out } of results) {
        const path = resolve(OUT_DIR, `${out.courseId}.json`);
        writeFileSync(path, `${JSON.stringify(out, null, 2)}\n`);
        const count = Object.values(out.challenges).reduce((n, c) => n + c.items.length, 0);
        console.log(`Wrote ${path} (${Object.keys(out.challenges).length} challenges, ${count} items, all verified)`);
      }
    }
  } finally {
    saveTbCache();
    quitTablebase();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
