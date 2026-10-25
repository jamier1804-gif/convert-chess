// Server-side shape check for positions the browser found. They're the
// player's own (only they ever see them), so this isn't anti-cheat — it
// stops a broken or hostile client storing junk that would crash a mode.

import { Chess } from 'chess.js';
import { asEndgameCategory } from '$lib/endgame/categories';
import { MAX_GAME_POSITIONS, type GamePosition } from './types';

const RESULTS = new Set(['win', 'draw', 'loss']);
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
export const MAX_POSITIONS_BYTES = 200_000;

function isFen(value: unknown): boolean {
  if (typeof value !== 'string' || value.length > 120) return false;
  try {
    new Chess(value);
    return true;
  } catch {
    return false;
  }
}

const isStr = (v: unknown, max = 300) => typeof v === 'string' && v.length > 0 && v.length <= max;
const isOptUci = (v: unknown) => v == null || (typeof v === 'string' && UCI.test(v));

/** A stored position in the current shape. Also used to filter rows saved
 * by the old focus page, which can hold other drill kinds. */
export function isGamePosition(d: any): d is GamePosition {
  if (!d || typeof d !== 'object' || (d.kind !== 'convert' && d.kind !== 'hold')) return false;
  if (!isStr(d.id) || !isFen(d.fen)) return false;
  const meta = d.meta;
  if (!meta || meta.source !== 'game' || !asEndgameCategory(meta.category)
      || (meta.originalResult != null && !RESULTS.has(meta.originalResult))) return false;
  if (meta.bestLineSan != null && (!Array.isArray(meta.bestLineSan) || meta.bestLineSan.length > 8
      || meta.bestLineSan.some((move: unknown) => !isStr(move, 30)))) return false;
  if (meta.verdictSource != null && meta.verdictSource !== 'tablebase' && meta.verdictSource !== 'engine') return false;
  return (d.preFen == null || isFen(d.preFen)) && isOptUci(d.openingUci)
    && Number.isInteger(d.moveCap) && d.moveCap >= 1 && d.moveCap <= 80;
}

/** The positions, if the whole list is valid; otherwise null. A scan that
 * found nothing stores an empty list. */
export function validateGamePositions(value: unknown, maxSize: number = MAX_GAME_POSITIONS): GamePosition[] | null {
  if (!Array.isArray(value) || value.length > maxSize) return null;
  if (JSON.stringify(value).length > MAX_POSITIONS_BYTES) return null;
  const ids = new Set<string>();
  for (const d of value) {
    if (!isGamePosition(d) || ids.has(d.id)) return null;
    ids.add(d.id);
  }
  return value as GamePosition[];
}
