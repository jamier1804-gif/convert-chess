/**
 * Generate reviewed-by-tablebase Lucena practice candidates.
 *
 * Run: npx tsx scripts/generate-lucena.ts
 * Outputs:
 *   content/practice/lucena.json
 *   supabase/lucena_practice_positions_seed.sql
 *
 * Human approval is deliberately separate: every seed row starts with
 * approved=false and the application only serves approved rows.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, type Color, type Square } from 'chess.js';

const TABLEBASE_URL = 'https://tablebase.lichess.ovh/standard';
const CACHE_PATH = 'scripts/.lucena-practice-tbcache.json';
const JSON_PATH = 'content/practice/lucena.json';
const SQL_PATH = 'supabase/lucena_practice_positions_seed.sql';
const TARGET = Number(process.env.LUCENA_POSITION_COUNT ?? 40);
const FILES = 'abcdefgh';

interface TbMove { uci: string; category: string; dtz: number | null }
interface TbResponse { category: string; dtz: number | null; moves: TbMove[] }
interface Candidate { fen: string; attacker: Color }
interface OutputPosition { id: string; fen: string; tag: 'lucena'; sideToMove: 'white' | 'black' }

let cache: Record<string, TbResponse> = {};
try { cache = JSON.parse(readFileSync(CACHE_PATH, 'utf8')); } catch { /* first run */ }
let lastRequest = 0;

const square = (file: number, rank: number): Square => `${FILES[file]}${rank}` as Square;
const mirror = (sq: Square): Square => square(7 - FILES.indexOf(sq[0]), Number(sq[1]));
const rotate = (sq: Square): Square => square(7 - FILES.indexOf(sq[0]), 9 - Number(sq[1]));

async function tablebase(fen: string): Promise<TbResponse | null> {
  const key = fen.split(' ').slice(0, 4).join(' ');
  if (cache[key]) return cache[key];
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const wait = Math.max(0, 90 - (Date.now() - lastRequest));
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequest = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`${TABLEBASE_URL}?fen=${encodeURIComponent(fen)}`, { signal: controller.signal });
      if (response.status === 429) {
        await new Promise((resolve) => setTimeout(resolve, 900 * (attempt + 1)));
        continue;
      }
      if (!response.ok) return null;
      const data = await response.json() as any;
      const cleaned: TbResponse = {
        category: data.category,
        dtz: typeof data.dtz === 'number' ? data.dtz : null,
        moves: (data.moves ?? []).map((move: any) => ({
          uci: move.uci,
          category: move.category,
          dtz: typeof move.dtz === 'number' ? move.dtz : null,
        })),
      };
      cache[key] = cleaned;
      return cleaned;
    } catch {
      if (attempt === 2) return null;
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

function fenFor(
  pieces: Array<{ square: Square; type: 'k' | 'q' | 'r' | 'b' | 'n' | 'p'; color: Color }>,
  turn: Color,
): string | null {
  const board = new Chess();
  board.clear();
  for (const piece of pieces) if (!board.put({ type: piece.type, color: piece.color }, piece.square)) return null;
  const placement = board.fen().split(' ')[0];
  const fen = `${placement} ${turn} - - 0 1`;
  try {
    const legal = new Chess(fen);
    // A legal starting position cannot leave the side that just moved in
    // check. Chess.js validates the board shape but permits that historical
    // impossibility, so probe the opposite turn explicitly.
    const previous = turn === 'w' ? 'b' : 'w';
    const previousProbe = new Chess(`${placement} ${previous} - - 0 1`);
    if (previousProbe.inCheck() || !legal.get(squareOfKing(legal, previous))) return null;
    return legal.fen();
  } catch { return null; }
}

function squareOfKing(game: Chess, color: Color): Square {
  for (const row of game.board()) for (const piece of row) if (piece?.type === 'k' && piece.color === color) return piece.square;
  throw new Error('king missing');
}

function baseCandidates(): Candidate[] {
  const found: Candidate[] = [];
  const seen = new Set<string>();
  for (let pawnFile = 1; pawnFile <= 6; pawnFile += 1) {
    for (const kingDelta of [-3, -2, 2, 3]) {
      const defenderKingFile = pawnFile + kingDelta;
      if (defenderKingFile < 0 || defenderKingFile > 7) continue;
      for (const attackerRookFile of [0, 7, Math.max(0, pawnFile - 1), Math.min(7, pawnFile + 1)]) {
        for (const attackerRookRank of [1, 2, 3]) {
          for (const defenderRookFile of [0, 7]) {
            for (const defenderRookRank of [2, 3, 4]) {
              const original = [
                { square: square(pawnFile, 8), type: 'k' as const, color: 'w' as const },
                { square: square(pawnFile, 7), type: 'p' as const, color: 'w' as const },
                { square: square(attackerRookFile, attackerRookRank), type: 'r' as const, color: 'w' as const },
                { square: square(defenderKingFile, 7), type: 'k' as const, color: 'b' as const },
                { square: square(defenderRookFile, defenderRookRank), type: 'r' as const, color: 'b' as const },
              ];
              if (new Set(original.map((piece) => piece.square)).size !== original.length) continue;
              for (const mirrored of [false, true]) {
                for (const swapped of [false, true]) {
                  const pieces = original.map((piece) => ({
                    ...piece,
                    square: swapped ? rotate(mirrored ? mirror(piece.square) : piece.square) : mirrored ? mirror(piece.square) : piece.square,
                    color: (swapped ? (piece.color === 'w' ? 'b' : 'w') : piece.color) as Color,
                  }));
                  const attacker = (swapped ? 'b' : 'w') as Color;
                  for (const turn of [attacker, attacker === 'w' ? 'b' : 'w'] as Color[]) {
                    const fen = fenFor(pieces, turn);
                    if (!fen) continue;
                    const key = fen.split(' ').slice(0, 4).join(' ');
                    if (!seen.has(key)) { seen.add(key); found.push({ fen, attacker }); }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  // Stable mixing ensures files, colours and sides-to-move appear early even
  // when TARGET stops the scan before every candidate is queried.
  return found.sort((a, b) => hash(a.fen) - hash(b.fen));
}

function hash(value: string): number {
  let result = 2166136261;
  for (const char of value) result = Math.imul(result ^ char.charCodeAt(0), 16777619);
  return result >>> 0;
}

async function needsLucenaTechnique(fen: string, attacker: Color): Promise<boolean> {
  const game = new Chess(fen);
  if (game.turn() !== attacker) return false;
  const lookup = await tablebase(fen);
  if (!lookup || lookup.category !== 'win') return false;
  const winning = lookup.moves.filter((move) => move.category === 'loss');
  const classified = winning.map((move) => ({ move, piece: game.get(move.uci.slice(0, 2) as Square) }));
  if (classified.some(({ piece }) => piece?.type === 'p' || piece?.type === 'k')) return false;
  return classified.some(({ move, piece }) =>
    piece?.type === 'r' && (move.uci[3] === '4' || move.uci[3] === '5'),
  );
}

async function passes(candidate: Candidate): Promise<boolean> {
  const game = new Chess(candidate.fen);
  const root = await tablebase(candidate.fen);
  if (!root) return false;
  if (game.turn() === candidate.attacker) return needsLucenaTechnique(candidate.fen, candidate.attacker);
  if (root.category !== 'loss') return false;

  // Defender-to-move starts are retained only when one of the tablebase-best
  // defences hands the move back to a genuine bridge-building position.
  for (const reply of root.moves.filter((move) => move.category === 'win').slice(0, 6)) {
    const child = new Chess(candidate.fen);
    try { child.move({ from: reply.uci.slice(0, 2), to: reply.uci.slice(2, 4), promotion: reply.uci[4] }); }
    catch { continue; }
    if (await needsLucenaTechnique(child.fen(), candidate.attacker)) return true;
  }
  return false;
}

function sqlString(value: string): string { return `'${value.replaceAll("'", "''")}'`; }

async function main(): Promise<void> {
  const output: OutputPosition[] = [];
  for (const candidate of baseCandidates()) {
    if (output.length >= TARGET) break;
    if (!(await passes(candidate))) continue;
    output.push({
      id: `lucena-${String(output.length + 1).padStart(3, '0')}`,
      fen: candidate.fen,
      tag: 'lucena',
      sideToMove: new Chess(candidate.fen).turn() === 'w' ? 'white' : 'black',
    });
    process.stdout.write(`accepted ${output.length}/${TARGET}: ${candidate.fen}\n`);
  }

  mkdirSync(dirname(JSON_PATH), { recursive: true });
  writeFileSync(JSON_PATH, `${JSON.stringify(output, null, 2)}\n`);
  const values = output.map((position) =>
    `  (${sqlString(position.id)}, 'rook-lucena-1', ${sqlString(position.fen)}, '${position.sideToMove}', false)`,
  ).join(',\n');
  writeFileSync(SQL_PATH,
    `-- Generated by scripts/generate-lucena.ts; human review sets approved=true.\n` +
    `insert into public.practice_positions (id, lesson_slug, fen, side_to_move, approved)\nvalues\n${values}\n` +
    `on conflict (id) do update set\n` +
    `  lesson_slug = excluded.lesson_slug,\n` +
    `  fen = excluded.fen,\n` +
    `  side_to_move = excluded.side_to_move,\n` +
    `  approved = case\n` +
    `    when public.practice_positions.fen = excluded.fen then public.practice_positions.approved\n` +
    `    else false\n` +
    `  end;\n`,
  );
  writeFileSync(CACHE_PATH, JSON.stringify(cache));
  process.stdout.write(`\n${output.length} positions passed. Wrote ${JSON_PATH} and ${SQL_PATH}.\n`);
  if (output.length < TARGET) process.exitCode = 1;
}

void main();
