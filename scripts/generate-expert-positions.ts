/**
 * Generate Level 2000 exam positions (bishop and knight mate, queen against
 * rook, and rook-pawn/short-side defence), checked against the local Syzygy
 * tablebase (bin/tbserve, see scripts/fetch-syzygy.sh). Nothing here calls
 * Lichess.
 *
 *   npm run generate-expert-positions               # write JSON + SQL seed
 *   npm run generate-expert-positions -- --write    # also upsert into Supabase
 *
 * Env: EXAM_TARGET (default 60 per theme), EXAM_SEED (default 2000).
 *
 * Outputs:
 *   content/practice/exam-2000.json                 every accepted position
 *   supabase/exam_2000_positions_seed.sql           idempotent upsert
 *
 * Every position starts approved=false; only a human approves.
 *
 * A position is kept only when the learner is to move, has the theme's
 * result, and needs the technique:
 *   bn-mate        mate in 11 to 25 moves (inside the 40-move limit), no
 *                  learner piece attacked, at least three winning moves.
 *   queen-vs-rook  the rook falls (or mate) in 5 to 20 moves, nothing is
 *                  attacked or free to take, and at most half the learner's
 *                  moves keep the win while making progress.
 *   vancura        the defender holds a rook's pawn (a/h) or a c/f-pawn on
 *                  its 5th or 6th rank; at most a third of the moves hold,
 *                  at least four lose, and no holding move grabs material.
 * In these pawnless or pawn-on-the-board endings DTZ counts plies to the
 * next capture, pawn move or mate, so for the two wins it is the distance
 * to mate or to winning the rook.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import {
  FILES, closeTablebase, fenFor, other, positionId, seedSql, seededRandom, tablebase, writeToSupabase,
  type AcceptedPosition, type Piece,
} from './exam-positions-shared';

type Theme = 'bn-mate' | 'queen-vs-rook' | 'vancura';

const JSON_PATH = 'content/practice/exam-2000.json';
const SQL_PATH = 'supabase/exam_2000_positions_seed.sql';
const TARGET = Number(process.env.EXAM_TARGET ?? 60);
const LEVEL = 2000;
const MAX_TRIES = 400_000;
const MAX_PER_KING_SQUARE = 3;
/** A winning move counts as progress if its DTZ is within this many plies of the best. */
const WIN_PROGRESS_SLACK = 4;

const THEMES: Record<Theme, { lessonSlug: string; goal: 'win' | 'draw' }> = {
  'bn-mate': { lessonSlug: 'bn-mate-1', goal: 'win' },
  'queen-vs-rook': { lessonSlug: 'qvr-1', goal: 'win' },
  vancura: { lessonSlug: 'vancura-1', goal: 'draw' },
};

const random = seededRandom(Number(process.env.EXAM_SEED ?? LEVEL));
const pick = <T,>(values: readonly T[]): T => values[Math.floor(random() * values.length)];
const randomSquare = (files = [0, 7], ranks = [1, 8]): Square => {
  const file = files[0] + Math.floor(random() * (files[1] - files[0] + 1));
  const rank = ranks[0] + Math.floor(random() * (ranks[1] - ranks[0] + 1));
  return `${FILES[file]}${rank}` as Square;
};

/** Pieces for one random candidate, with White as the side that has the extra material. */
function candidate(theme: Theme): { pieces: Piece[]; defenderKing: Square } {
  if (theme === 'bn-mate') {
    const defenderKing = randomSquare();
    return { defenderKing, pieces: [
      { square: defenderKing, type: 'k', color: 'b' },
      { square: randomSquare(), type: 'k', color: 'w' },
      { square: randomSquare(), type: 'b', color: 'w' },
      { square: randomSquare(), type: 'n', color: 'w' },
    ] };
  }
  if (theme === 'queen-vs-rook') {
    // The defending king near an edge, as in practice; the rook close to it.
    const defenderKing = randomSquare([0, 7], [6, 8]);
    return { defenderKing, pieces: [
      { square: defenderKing, type: 'k', color: 'b' },
      { square: randomSquare([0, 7], [5, 8]), type: 'r', color: 'b' },
      { square: randomSquare([0, 7], [3, 7]), type: 'k', color: 'w' },
      { square: randomSquare(), type: 'q', color: 'w' },
    ] };
  }
  // vancura: a pawn on its 5th or 6th rank, the defending king near the queening square.
  const pawnFile = pick([0, 2, 5, 7]);
  const pawn = `${FILES[pawnFile]}${pick([5, 6])}` as Square;
  const defenderKing = randomSquare([Math.max(0, pawnFile - 3), Math.min(7, pawnFile + 3)], [6, 8]);
  return { defenderKing, pieces: [
    { square: pawn, type: 'p', color: 'w' },
    { square: randomSquare(), type: 'r', color: 'w' },
    { square: randomSquare([Math.max(0, pawnFile - 2), Math.min(7, pawnFile + 2)], [3, 7]), type: 'k', color: 'w' },
    { square: defenderKing, type: 'k', color: 'b' },
    { square: randomSquare(), type: 'r', color: 'b' },
  ] };
}

/** Swap colours (and flip ranks) so both sides appear; returns the new pieces. */
function swapped(pieces: Piece[]): Piece[] {
  return pieces.map((piece) => ({
    ...piece,
    color: other(piece.color),
    square: `${piece.square[0]}${9 - Number(piece.square[1])}` as Square,
  }));
}

/** Can the side not to move capture anything, or is the side to move in check? */
function anythingAttacked(fen: string): boolean {
  const game = new Chess(fen);
  if (game.inCheck()) return true;
  const flipped = new Chess(fen.replace(` ${game.turn()} `, ` ${other(game.turn())} `));
  return flipped.moves({ verbose: true }).some((move) => !!move.captured);
}

async function accept(theme: Theme, fen: string): Promise<number | null> {
  const game = new Chess(fen);
  if (game.isGameOver()) return null;
  const tb = await tablebase(fen);
  if (!tb || tb.dtz === null) return null;
  const moves = tb.moves;

  if (theme === 'bn-mate') {
    if (tb.category !== 'win' || anythingAttacked(fen)) return null;
    if (tb.dtz < 21 || tb.dtz > 49) return null;
    if (moves.filter((move) => move.category === 'loss').length < 3) return null;
    return tb.dtz;
  }

  if (theme === 'queen-vs-rook') {
    if (tb.category !== 'win' || anythingAttacked(fen)) return null;
    if (tb.dtz < 9 || tb.dtz > 39) return null;
    // No free capture for the learner either.
    if (game.moves({ verbose: true }).some((move) => !!move.captured)) return null;
    const progress = moves.filter((move) => move.category === 'loss' && Math.abs(move.dtz ?? 999) <= tb.dtz! - 1 + WIN_PROGRESS_SLACK);
    if (!progress.length || progress.length / moves.length > 0.5 || moves.length - progress.length < 3) return null;
    return tb.dtz;
  }

  // vancura: the defender to move holds.
  if (tb.category !== 'draw' || game.inCheck()) return null;
  const holding = moves.filter((move) => move.category === 'draw');
  if (!holding.length || holding.length / moves.length > 1 / 3 || moves.length - holding.length < 4) return null;
  for (const move of holding) {
    const played = new Chess(fen).move({ from: move.uci.slice(0, 2), to: move.uci.slice(2, 4), promotion: move.uci[4] });
    if (played.captured) return null;
  }
  return tb.dtz;
}

async function generate(theme: Theme): Promise<AcceptedPosition[]> {
  const out: AcceptedPosition[] = [];
  const seen = new Set<string>();
  const perKingSquare = new Map<string, number>();
  const learnerIsAttacker = THEMES[theme].goal === 'win';
  for (let tries = 0; tries < MAX_TRIES && out.length < TARGET; tries += 1) {
    const { pieces: base, defenderKing } = candidate(theme);
    const swap = random() < 0.5;
    const pieces = swap ? swapped(base) : base;
    const attacker: Color = swap ? 'b' : 'w';
    const learner = learnerIsAttacker ? attacker : other(attacker);
    const fen = fenFor(pieces, learner);
    if (!fen || seen.has(fen)) continue;
    seen.add(fen);
    const kingKey = `${swap}:${defenderKing}`;
    if ((perKingSquare.get(kingKey) ?? 0) >= MAX_PER_KING_SQUARE) continue;

    const dtz = await accept(theme, fen);
    if (dtz === null) continue;
    perKingSquare.set(kingKey, (perKingSquare.get(kingKey) ?? 0) + 1);
    const side = learner === 'w' ? 'white' : 'black';
    out.push({
      id: positionId(theme, fen), theme, level: LEVEL, lessonSlug: THEMES[theme].lessonSlug, fen,
      sideToPlay: side, sideToMove: side, expectedResult: THEMES[theme].goal, dtz,
    });
    process.stdout.write(`  ${theme} ${out.length}/${TARGET}  dtz ${dtz}  ${fen}\n`);
  }
  return out;
}

async function main(): Promise<void> {
  const rows: AcceptedPosition[] = [];
  for (const theme of Object.keys(THEMES) as Theme[]) rows.push(...await generate(theme));

  mkdirSync(dirname(JSON_PATH), { recursive: true });
  writeFileSync(JSON_PATH, `${JSON.stringify(rows, null, 2)}\n`);
  writeFileSync(SQL_PATH, seedSql(rows, 'scripts/generate-expert-positions.ts'));
  for (const theme of Object.keys(THEMES) as Theme[]) {
    const themed = rows.filter((row) => row.theme === theme);
    const sides = themed.filter((row) => row.sideToPlay === 'white').length;
    process.stdout.write(`${theme.padEnd(14)} ${themed.length}  white ${sides} / black ${themed.length - sides}\n`);
  }
  process.stdout.write(`Wrote ${JSON_PATH} and ${SQL_PATH}.\n`);

  if (process.argv.includes('--write')) await writeToSupabase(rows, LEVEL);
  closeTablebase();
  if (rows.length < TARGET * Object.keys(THEMES).length) process.exitCode = 1;
}

void main();
