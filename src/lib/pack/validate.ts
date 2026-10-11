// Server-side shape check for a pack the browser built. The drills are the
// player's own (only they ever see them), so this isn't anti-cheat — it
// stops a broken or hostile client storing junk that would crash /train.

import { Chess } from 'chess.js';
import { asEndgameCategory } from '$lib/endgame/categories';
import { PACK_SIZE, type PackDiagnosis, type PackDrill } from './types';

const KINDS = new Set(['judge', 'solve', 'convert', 'hold']);
const SOURCES = new Set(['game', 'site', 'focus']);
const STAGES = new Set(['replay', 'pattern', 'test']);
const RESULTS = new Set(['win', 'draw', 'loss']);
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
export const MAX_PACK_BYTES = 200_000;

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

function validDrill(d: any): boolean {
  if (!d || typeof d !== 'object' || !KINDS.has(d.kind) || !isStr(d.id) || !isFen(d.fen)) return false;
  const meta = d.meta;
  if (!meta || !SOURCES.has(meta.source) || !asEndgameCategory(meta.category)
      || (meta.stage != null && !STAGES.has(meta.stage))
      || (meta.originalResult != null && !RESULTS.has(meta.originalResult))) return false;
  switch (d.kind) {
    case 'judge':
      return isStr(d.uci, 5) && UCI.test(d.uci) && isStr(d.san, 12) && typeof d.isSafe === 'boolean'
        && isOptUci(d.refutationUci);
    case 'solve':
      return Array.isArray(d.steps) && d.steps.length > 0 && d.steps.length <= 60
        && d.steps.every((s: any) => isStr(s?.move, 12));
    default:
      return (d.preFen == null || isFen(d.preFen)) && isOptUci(d.openingUci)
        && Number.isInteger(d.moveCap) && d.moveCap >= 1 && d.moveCap <= 80;
  }
}

/** The drills, if the whole list is a valid pack; otherwise null. A focus
 * with no rematches (no lost endgames found) stores an empty list. */
export function validatePackDrills(value: unknown, maxSize: number = PACK_SIZE): PackDrill[] | null {
  if (!Array.isArray(value) || value.length > maxSize) return null;
  if (JSON.stringify(value).length > MAX_PACK_BYTES) return null;
  const ids = new Set<string>();
  for (const d of value) {
    if (!validDrill(d) || ids.has(d.id)) return null;
    ids.add(d.id);
  }
  return value as PackDrill[];
}

/** Validate the compact explanation stored beside a pack's selected focus. */
export function validatePackDiagnosis(value: unknown): PackDiagnosis | null {
  if (!value || typeof value !== 'object') return null;
  const d = value as Record<string, unknown>;
  const category = asEndgameCategory(d.category);
  if (!category || !['low', 'medium', 'high'].includes(String(d.confidence))) return null;
  const counts = ['gameMistakes', 'siteMisses', 'carryOvers', 'candidateEndgames'] as const;
  if (counts.some((key) => !Number.isInteger(d[key]) || Number(d[key]) < 0 || Number(d[key]) > 500)) return null;
  if (typeof d.reason !== 'string' || d.reason.length < 1 || d.reason.length > 500) return null;
  return {
    category,
    confidence: d.confidence as PackDiagnosis['confidence'],
    gameMistakes: Number(d.gameMistakes),
    siteMisses: Number(d.siteMisses),
    carryOvers: Number(d.carryOvers),
    candidateEndgames: Number(d.candidateEndgames),
    reason: d.reason,
  };
}
