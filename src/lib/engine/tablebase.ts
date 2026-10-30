// Lichess tablebase lookups for the ≤5-piece endgames used by Mate Rush.
// The defending king should resist optimally — maximise moves-to-mate,
// not just "the engine's best guess" — which needs a real tablebase, not
// heuristic search. Stockfish's eval has nothing to grade lone-king
// endgames on until it stumbles into a forced mate within its search
// horizon, so without this the defender can walk into mate early and a
// player never has to learn the actual technique.
//
// The API returns each side's candidate moves already sorted best-first
// for the side to move, so the best defensive move is simply moves[0].

export type TablebaseCategory =
  | 'win'
  | 'syzygy-win'
  | 'maybe-win'
  | 'cursed-win'
  | 'draw'
  | 'blessed-loss'
  | 'maybe-loss'
  | 'syzygy-loss'
  | 'loss'
  | 'unknown';

interface TablebaseMove {
  uci: string;
  category: TablebaseCategory;
  dtz?: number | null;
  /** Distance to mate after this move, in plies, when the tables carry it. */
  dtm?: number | null;
}

interface TablebaseResponse {
  category: TablebaseCategory;
  dtz: number | null;
  // Distance to mate, in plies — not always populated (Lichess's 7-man
  // extension tables carry DTZ but not DTM for every position), unlike
  // dtz which is present whenever category is a confident win/loss.
  dtm: number | null;
  moves: TablebaseMove[];
}

const TABLEBASE_URL = 'https://tablebase.lichess.ovh/standard';

// Returns the best defensive move as a uci string (e.g. "e4d5"), or null if
// the lookup fails or times out — callers should fall back to engine search.
export async function getTablebaseMove(fen: string, timeoutMs = 2500): Promise<string | null> {
  const res = await fetchTablebase(fen, timeoutMs);
  return res?.moves?.[0]?.uci ?? null;
}

// Same lookup, but also surfaces the root position's category/dtz (from the
// side-to-move's own POV) — used by Convert It's defender to know whether
// the position it's defending is a tablebase loss/draw/win for it, not just
// which move to play.
export async function getTablebaseCategoryAndMove(
  fen: string,
  timeoutMs = 2500,
): Promise<{ uci: string | null; category: TablebaseResponse['category'] | null; dtz: number | null; dtm: number | null }> {
  const res = await fetchTablebase(fen, timeoutMs);
  if (!res) return { uci: null, category: null, dtz: null, dtm: null };
  return { uci: res.moves?.[0]?.uci ?? null, category: res.category, dtz: res.dtz ?? null, dtm: res.dtm ?? null };
}

// Full lookup: the root category plus every legal move with its own
// win/draw/loss verdict (from the POV of the side to move in the position
// AFTER that move). Hold the Draw uses this to count how many of the
// defender's replies still hold the draw — "1 of N moves holds" is the
// whole point of the mode, and there's no way to get that from a single
// best-move lookup.
export async function getTablebaseAll(
  fen: string,
  timeoutMs = 2500,
): Promise<
  | { category: TablebaseResponse['category']; dtz: number | null; moves: TablebaseMove[] }
  | null
> {
  const res = await fetchTablebase(fen, timeoutMs);
  if (!res) return null;
  return { category: res.category, dtz: res.dtz ?? null, moves: res.moves ?? [] };
}

async function fetchTablebase(fen: string, timeoutMs: number): Promise<TablebaseResponse | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `${TABLEBASE_URL}?fen=${encodeURIComponent(fen)}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
