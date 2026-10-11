// Server-side Lichess tablebase lookup for spot-checking submitted arcade
// runs (see verifyRun.ts). Same API the games themselves use in the browser
// ($lib/engine/tablebase.ts), but keeps every move's dtz/dtm so a played
// move can be compared with the best one.

export interface TbMove {
  uci: string;
  category: string;
  dtz: number | null;
  dtm: number | null;
}

export interface TbResult {
  category: string;
  moves: TbMove[];
}

export type TablebaseLookup = (fen: string) => Promise<TbResult | null>;

const TABLEBASE_URL = 'https://tablebase.lichess.ovh/standard';
const TIMEOUT_MS = 3000;

/** Null when the lookup fails, times out, or the position is out of range. */
export const lichessTablebase: TablebaseLookup = async (fen) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${TABLEBASE_URL}?fen=${encodeURIComponent(fen)}`, { signal: controller.signal });
    if (!res.ok) return null;
    const body = await res.json();
    if (typeof body?.category !== 'string' || !Array.isArray(body.moves)) return null;
    return {
      category: body.category,
      moves: body.moves.map((m: any) => ({
        uci: String(m.uci),
        category: String(m.category),
        dtz: typeof m.dtz === 'number' ? m.dtz : null,
        dtm: typeof m.dtm === 'number' ? m.dtm : null,
      })),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
};
