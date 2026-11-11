// The player's openings, from their own games: which ones they play, how they score in each, and the opening moves
// they got wrong, with the moves that led there, so the opening trainer can drill the line they actually play.
import { Chess } from 'chess.js';
import { pgnHeader } from './skills';
import { isDrillable, type GameRecord, type Moment } from './coach';

const FAMILY_END = /^(Opening|Game|Defen[cs]e|Gambit|Attack|System)$/;
const APOSTROPHE: Record<string, string> = { Queens: "Queen's", Kings: "King's", Bishops: "Bishop's", Alekhines: "Alekhine's", Birds: "Bird's" };
/** Names that keep their hyphen, which the URL slug loses. */
const HYPHENATED = ['Caro-Kann', 'Nimzo-Indian', 'Bogo-Indian', 'Semi-Slav', 'Nimzowitsch-Larsen', 'Neo-Grünfeld', 'Neo-Catalan', 'Two-Knights'];

/**
 * The opening's family name: "Sicilian Defense", "Italian Game". Lichess gives it in an Opening header ("Italian Game:
 * Two Knights Defense"); Chess.com in the ECOUrl's last segment ("Italian-Game-Two-Knights-Defense-4.d4").
 */
export function openingOf(pgn: string): string | null {
  const lichess = pgnHeader(pgn, 'Opening');
  if (lichess && lichess !== '?') return lichess.split(':')[0].trim();
  const url = pgnHeader(pgn, 'ECOUrl');
  const slug = url?.split('/openings/')[1]?.split(/[/?#]/)[0];
  if (!slug) return null;
  const words: string[] = [];
  for (const part of slug.split('-')) {
    // "Defense...3.d3": the name ends at the moves.
    const w = part.split('...')[0];
    if (!w || /\d/.test(w)) break;
    words.push(APOSTROPHE[w] ?? w);
    if (FAMILY_END.test(w) || part.includes('...')) break;
  }
  let name = words.join(' ');
  for (const h of HYPHENATED) name = name.replace(h.replace('-', ' '), h);
  return name || null;
}

/** The opening's full name as the site gives it: "Italian Game: Two Knights Defense", "Van Geet Opening". */
export function openingFullName(pgn: string): string | null {
  const lichess = pgnHeader(pgn, 'Opening');
  if (lichess && lichess !== '?') return lichess;
  const slug = pgnHeader(pgn, 'ECOUrl')?.split('/openings/')[1]?.split(/[/?#]/)[0];
  if (!slug) return null;
  const words: string[] = [];
  for (const part of slug.split('-')) {
    const w = part.split('...')[0];
    if (!w || /\d/.test(w)) break;
    words.push(APOSTROPHE[w] ?? w);
    if (part.includes('...')) break;
  }
  let name = words.join(' ');
  for (const h of HYPHENATED) name = name.replace(h.replace('-', ' '), h);
  return name || null;
}

/** The record with its opening's name, and the moves played before each opening mistake. */
export function withOpening(record: GameRecord, pgn: string): GameRecord {
  const o = openingOf(pgn);
  if (!record.m.some((m) => m.phase === 'opening')) return o ? { ...record, o } : record;
  let sans: string[] = [];
  try { const chess = new Chess(); chess.loadPgn(pgn); sans = chess.history(); } catch { /* no line, just the position */ }
  const m = record.m.map((x) => (x.phase === 'opening' && sans.length >= x.ply ? { ...x, line: sans.slice(0, x.ply - 1) } : x));
  return { ...record, ...(o ? { o } : {}), m };
}

/** "1. e4 e5 2. Nf3 Nc6 3. Bc4": a list of moves from the start, numbered. */
export function lineWords(sans: string[]): string {
  return sans.map((s, i) => (i % 2 ? s : `${i / 2 + 1}. ${s}`)).join(' ');
}

export const OTHER = 'Other openings';

export interface OpeningDrill extends Moment { game: string; opening: string; /** Games this same mistake was made in. */ times: number }

export interface OpeningRow {
  name: string;
  games: number;
  win: number;
  draw: number;
  loss: number;
  /** Opening mistakes to drill, the same position counted once. */
  drills: OpeningDrill[];
}

const lossOf = (m: Moment) => m.wb - m.wa;

/** The player's openings, most played first, each with its opening mistakes, costliest (and most repeated) first. */
export function openingReport(records: Iterable<[string, GameRecord]>): OpeningRow[] {
  const rows = new Map<string, OpeningRow>();
  const seen = new Map<string, OpeningDrill>();
  for (const [game, r] of records) {
    const name = r.o ?? OTHER;
    const row = rows.get(name) ?? { name, games: 0, win: 0, draw: 0, loss: 0, drills: [] };
    row.games++; row[r.result]++;
    rows.set(name, row);
    for (const m of r.m) {
      if (m.phase !== 'opening' || !isDrillable(m)) continue;
      // The same mistake from the same position in another game: one drill, counted twice.
      const key = `${m.fen.split(' ').slice(0, 4).join(' ')}|${m.uci}`;
      const had = seen.get(key);
      if (had) { had.times++; continue; }
      const d: OpeningDrill = { ...m, game, opening: name, times: 1 };
      seen.set(key, d);
      row.drills.push(d);
    }
  }
  for (const row of rows.values()) row.drills.sort((a, b) => b.times - a.times || lossOf(b) - lossOf(a));
  return [...rows.values()].sort((a, b) => Number(a.name === OTHER) - Number(b.name === OTHER) || b.games - a.games);
}
