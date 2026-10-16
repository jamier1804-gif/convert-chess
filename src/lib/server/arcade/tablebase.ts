// Server-side tablebase lookup for spot-checking submitted arcade runs (see
// verifyRun.ts) and for the public scan. Positions with up to 5 pieces are
// answered by our own Syzygy copy (no rate limit); larger ones, or any local
// failure, go to the Lichess API. Keeps every move's dtz/dtm so a played move
// can be compared with the best one (Syzygy has no DTM, so local dtm is null
// for every move, which keeps comparisons within one lookup consistent).

import { Chess } from 'chess.js';
import { localTablebaseAvailable, probeLocalTablebase } from '../localTablebase';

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

function pieceCount(fen: string): number {
  try {
    return new Chess(fen).board().flat().filter(Boolean).length;
  } catch {
    return 99;
  }
}

/** Null when the lookup fails, times out, or the position is out of range. */
export const lichessTablebase: TablebaseLookup = async (fen) => {
  if (pieceCount(fen) <= 5 && localTablebaseAvailable()) {
    try {
      const local = await probeLocalTablebase(fen);
      return {
        category: local.category,
        moves: local.moves.map((m) => ({ uci: m.uci, category: m.category, dtz: m.dtz, dtm: null })),
      };
    } catch {
      // Fall through to the public API.
    }
  }
  return remoteTablebase(fen);
};

const remoteTablebase: TablebaseLookup = async (fen) => {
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
