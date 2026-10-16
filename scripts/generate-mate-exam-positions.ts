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
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

type Theme = 'queen-mate' | 'rook-mate' | 'ladder-mate';

const JSON_PATH = 'content/practice/exam-1000.json';
const SQL_PATH = 'supabase/exam_1000_positions_seed.sql';
const TARGET = Number(process.env.EXAM_TARGET ?? 60);
const LEVEL = 1000;
const FILES = 'abcdefgh';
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

interface TbResponse { category: string; dtz: number | null; moves: { uci: string; category: string; dtz: number | null }[] }
interface Piece { square: Square; type: PieceSymbol; color: Color }
interface Accepted {
  id: string;
  theme: Theme;
  level: number;
  lessonSlug: string;
  fen: string;
  sideToPlay: 'white' | 'black';
  sideToMove: 'white' | 'black';
  expectedResult: 'win';
  /** Plies to mate with best play on both sides. */
  dtz: number;
}

// ── Local tablebase ──────────────────────────────────────────────────────

const prober = spawn('bin/tbserve', ['--path', 'bin/syzygy'], { stdio: ['pipe', 'pipe', 'inherit'] });
const pending = new Map<number, (value: TbResponse | null) => void>();
let nextId = 1;
createInterface({ input: prober.stdout }).on('line', (line) => {
  const data = JSON.parse(line);
  const resolve = pending.get(data.id);
  pending.delete(data.id);
  resolve?.(data.error ? null : data);
});

function tablebase(fen: string): Promise<TbResponse | null> {
  const id = nextId++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    prober.stdin.write(`${JSON.stringify({ id, fen })}\n`);
  });
}

// ── Board helpers ────────────────────────────────────────────────────────

let seed = Number(process.env.EXAM_SEED ?? LEVEL);
/** Deterministic, so a re-run proposes the same positions. */
function random(): number {
  seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31;
  return seed / 2 ** 31;
}
const randomSquare = (files = [0, 7], ranks = [1, 8]): Square => {
  const file = files[0] + Math.floor(random() * (files[1] - files[0] + 1));
  const rank = ranks[0] + Math.floor(random() * (ranks[1] - ranks[0] + 1));
  return `${FILES[file]}${rank}` as Square;
};
const other = (color: Color): Color => (color === 'w' ? 'b' : 'w');

/** A legal FEN with `turn` to move, or null. */
function fenFor(pieces: Piece[], turn: Color): string | null {
  if (new Set(pieces.map((piece) => piece.square)).size !== pieces.length) return null;
  const board = new Chess();
  board.clear();
  for (const piece of pieces) if (!board.put({ type: piece.type, color: piece.color }, piece.square)) return null;
  const placement = board.fen().split(' ')[0];
  try {
    if (new Chess(`${placement} ${other(turn)} - - 0 1`).inCheck()) return null;
    return new Chess(`${placement} ${turn} - - 0 1`).fen();
  } catch {
    return null;
  }
}

/** The defending king can take a learner piece, or is in check already. */
function anythingAttacked(fen: string): boolean {
  const game = new Chess(fen);
  if (game.inCheck()) return true;
  const learner = game.turn();
  const flipped = new Chess(fen.replace(` ${learner} `, ` ${other(learner)} `));
  return flipped.moves({ verbose: true }).some((move) => !!move.captured);
}

const positionId = (theme: Theme, fen: string) =>
  `${theme}-${BigInt(`0x${createHash('sha256').update(fen).digest('hex').slice(0, 12)}`).toString(36).padStart(7, '0').slice(0, 7)}`;

async function generate(theme: Theme): Promise<Accepted[]> {
  const config = THEMES[theme];
  const out: Accepted[] = [];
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

// ── Output ───────────────────────────────────────────────────────────────

const sqlString = (value: string) => `'${value.replaceAll("'", "''")}'`;

function seedSql(rows: Accepted[]): string {
  const values = rows.map((row) =>
    `  (${[row.id, row.lessonSlug, row.fen, row.sideToMove, row.theme].map(sqlString).join(', ')}, ${row.level}, ` +
    `${sqlString(row.sideToPlay)}, ${sqlString(row.expectedResult)}, false)`,
  ).join(',\n');
  return (
    `-- Generated by scripts/generate-mate-exam-positions.ts. Do not edit by hand.\n` +
    `-- Idempotent: keyed by (lesson_slug, fen). Existing rows keep their id and\n` +
    `-- their approval; only a human sets approved = true.\n` +
    `insert into public.practice_positions\n` +
    `  (id, lesson_slug, fen, side_to_move, theme, level, side_to_play, expected_result, approved)\n` +
    `values\n${values}\n` +
    `on conflict (lesson_slug, fen) do update set\n` +
    `  side_to_move = excluded.side_to_move,\n` +
    `  theme = excluded.theme,\n` +
    `  level = excluded.level,\n` +
    `  side_to_play = excluded.side_to_play,\n` +
    `  expected_result = excluded.expected_result;\n`
  );
}

async function writeToSupabase(rows: Accepted[]): Promise<void> {
  const { createClient } = await import('@supabase/supabase-js');
  const env = Object.fromEntries(
    readFileSync('.env', 'utf8').split('\n')
      .filter((line) => line.includes('=') && !line.trimStart().startsWith('#'))
      .map((line) => {
        const index = line.indexOf('=');
        return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^["']|["']$/g, '')];
      }),
  );
  const url = process.env.PUBLIC_SUPABASE_URL ?? env.PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('--write needs PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  const db = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

  const existing = await db.from('practice_positions').select('lesson_slug, fen').eq('level', LEVEL);
  if (existing.error) throw new Error(existing.error.message);
  const known = new Set(existing.data.map((row) => `${row.lesson_slug}|${row.fen}`));
  const fresh = rows.filter((row) => !known.has(`${row.lessonSlug}|${row.fen}`));
  if (fresh.length) {
    const inserted = await db.from('practice_positions').insert(fresh.map((row) => ({
      id: row.id, lesson_slug: row.lessonSlug, fen: row.fen, side_to_move: row.sideToMove,
      theme: row.theme, level: row.level, side_to_play: row.sideToPlay,
      expected_result: row.expectedResult, approved: false,
    })));
    if (inserted.error) throw new Error(inserted.error.message);
  }
  process.stdout.write(`Supabase: inserted ${fresh.length}, ${rows.length - fresh.length} already there.\n`);
}

async function main(): Promise<void> {
  const rows: Accepted[] = [];
  for (const theme of Object.keys(THEMES) as Theme[]) rows.push(...await generate(theme));

  mkdirSync(dirname(JSON_PATH), { recursive: true });
  writeFileSync(JSON_PATH, `${JSON.stringify(rows, null, 2)}\n`);
  writeFileSync(SQL_PATH, seedSql(rows));
  for (const theme of Object.keys(THEMES) as Theme[]) {
    const themed = rows.filter((row) => row.theme === theme);
    const sides = themed.filter((row) => row.sideToPlay === 'white').length;
    process.stdout.write(`${theme.padEnd(12)} ${themed.length}  white ${sides} / black ${themed.length - sides}\n`);
  }
  process.stdout.write(`Wrote ${JSON_PATH} and ${SQL_PATH}.\n`);

  if (process.argv.includes('--write')) await writeToSupabase(rows);
  prober.stdin.end();
  if (rows.length < TARGET * Object.keys(THEMES).length) process.exitCode = 1;
}

void main();
