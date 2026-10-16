/**
 * Generate Level 1000 exam positions (queen mate, rook mate, ladder mates),
 * checked against the local Syzygy tablebase (bin/tbserve, see
 * scripts/fetch-syzygy.sh). Nothing here calls Lichess.
 *
 *   npm run generate-mate-exam-positions               # write JSON + SQL seed
 *   npm run generate-mate-exam-positions -- --write    # also upsert into Supabase
 *
 * Env: EXAM_TARGET (default 60 per theme), EXAM_SEED (default 1000).
 *
 * Outputs:
 *   content/practice/exam-1000.json                 every accepted position
 *   supabase/exam_1000_positions_seed.sql           idempotent upsert
 *
 * Every position starts approved=false, as in generate-exam-positions.ts.
 *
 * A position is kept only when the learner is to move, wins, and needs real
 * technique: their king and pieces are scattered, the defending king stands
 * in the middle of the board, no learner piece is attacked, and best play
 * still takes at least MIN_DTZ plies (in these endings DTZ counts plies to
 * mate, since no pawn move or capture can come first).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import {
  FILES, closeTablebase, fenFor, other, positionId, seedSql, seededRandom, tablebase, writeToSupabase,
  type AcceptedPosition, type Piece,
} from './exam-positions-shared';

type Theme = 'queen-mate' | 'rook-mate' | 'ladder-mate';

const JSON_PATH = 'content/practice/exam-1000.json';
const SQL_PATH = 'supabase/exam_1000_positions_seed.sql';
const TARGET = Number(process.env.EXAM_TARGET ?? 60);
const LEVEL = 1000;
const MAX_TRIES = 200_000;
/** At most this many positions per theme share a defending-king square. */
const MAX_PER_KING_SQUARE = 4;

/** `minDtz`: plies to mate with best play; an odd n is mate in (n + 1) / 2. */
const THEMES: Record<Theme, { lessonSlug: string; material: { pieces: PieceSymbol[]; minDtz: number }[] }> = {
  // KQK mates in at most 10 moves; keep mate in 7 or more.
  'queen-mate': { lessonSlug: 'queen-shrink-the-box', material: [{ pieces: ['q'], minDtz: 13 }] },
  // KRK mates in at most 16 moves; keep mate in 11 or more.
  'rook-mate': { lessonSlug: 'rook-build-the-barrier', material: [{ pieces: ['r'], minDtz: 21 }] },
  // Ladders are short even from the centre: two rooks mate in 4 or more,
  // queen and rook in 3 or more.
  'ladder-mate': {
    lessonSlug: 'two-rook-ladder',
    material: [{ pieces: ['r', 'r'], minDtz: 7 }, { pieces: ['q', 'r'], minDtz: 5 }],
  },
};

const random = seededRandom(Number(process.env.EXAM_SEED ?? LEVEL));
const randomSquare = (files = [0, 7], ranks = [1, 8]): Square => {
  const file = files[0] + Math.floor(random() * (files[1] - files[0] + 1));
  const rank = ranks[0] + Math.floor(random() * (ranks[1] - ranks[0] + 1));
  return `${FILES[file]}${rank}` as Square;
};

/** The defending king can take a learner piece, or is in check already. */
function anythingAttacked(fen: string): boolean {
  const game = new Chess(fen);
  if (game.inCheck()) return true;
  const learner = game.turn();
  const flipped = new Chess(fen.replace(` ${learner} `, ` ${other(learner)} `));
  return flipped.moves({ verbose: true }).some((move) => !!move.captured);
}

async function generate(theme: Theme): Promise<AcceptedPosition[]> {
  const config = THEMES[theme];
  const out: AcceptedPosition[] = [];
  const seen = new Set<string>();
  const perKingSquare = new Map<string, number>();
  for (let tries = 0; tries < MAX_TRIES && out.length < TARGET; tries += 1) {
    const learner: Color = random() < 0.5 ? 'w' : 'b';
    const material = config.material[Math.floor(random() * config.material.length)];
    // Defending king in the centre (c3–f6), so the mate needs a real plan.
    const defenderKing = randomSquare([2, 5], [3, 6]);
    const pieces: Piece[] = [
      { square: defenderKing, type: 'k', color: other(learner) },
      { square: randomSquare(), type: 'k', color: learner },
      ...material.pieces.map((type) => ({ square: randomSquare(), type, color: learner })),
    ];
    const fen = fenFor(pieces, learner);
    if (!fen || seen.has(fen) || anythingAttacked(fen)) continue;
    seen.add(fen);
    if ((perKingSquare.get(defenderKing) ?? 0) >= MAX_PER_KING_SQUARE) continue;

    const tb = await tablebase(fen);
    if (!tb || tb.category !== 'win' || tb.dtz === null || tb.dtz < material.minDtz) continue;
    // Not a forced only-move: the learner should have a real first choice.
    const winning = tb.moves.filter((move) => move.category === 'loss');
    if (winning.length < 3) continue;

    perKingSquare.set(defenderKing, (perKingSquare.get(defenderKing) ?? 0) + 1);
    const side = learner === 'w' ? 'white' : 'black';
    out.push({
      id: positionId(theme, fen), theme, level: LEVEL, lessonSlug: config.lessonSlug, fen,
      sideToPlay: side, sideToMove: side, expectedResult: 'win', dtz: tb.dtz,
    });
    process.stdout.write(`  ${theme} ${out.length}/${TARGET}  mate in ${Math.ceil(tb.dtz / 2)}  ${fen}\n`);
  }
  return out;
}

async function main(): Promise<void> {
  const rows: AcceptedPosition[] = [];
  for (const theme of Object.keys(THEMES) as Theme[]) rows.push(...await generate(theme));

  mkdirSync(dirname(JSON_PATH), { recursive: true });
  writeFileSync(JSON_PATH, `${JSON.stringify(rows, null, 2)}\n`);
  writeFileSync(SQL_PATH, seedSql(rows, 'scripts/generate-mate-exam-positions.ts'));
  for (const theme of Object.keys(THEMES) as Theme[]) {
    const themed = rows.filter((row) => row.theme === theme);
    const sides = themed.filter((row) => row.sideToPlay === 'white').length;
    process.stdout.write(`${theme.padEnd(12)} ${themed.length}  white ${sides} / black ${themed.length - sides}\n`);
  }
  process.stdout.write(`Wrote ${JSON_PATH} and ${SQL_PATH}.\n`);

  if (process.argv.includes('--write')) await writeToSupabase(rows, LEVEL);
  closeTablebase();
  if (rows.length < TARGET * Object.keys(THEMES).length) process.exitCode = 1;
}

void main();
