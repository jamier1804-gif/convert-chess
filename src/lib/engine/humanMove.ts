// Browser side of the human-like computer opponent: asks the server's Maia
// model (/api/engine/human-move) how likely the player's peers are to play
// each move, then picks among the moves a mode has already judged sound.
// See humanPick.ts for why this can't introduce a blunder.
//
// Modes start the request (requestHumanProbabilities) as soon as the
// computer is to move, alongside their own tablebase or Stockfish check, so
// the round trip is hidden behind work they do anyway.

import { Chess } from 'chess.js';
import { authedFetch } from '$lib/authedFetch';
import { pickHumanMove } from './humanPick';

/** Past this the computer just moves without Maia rather than keep the player waiting. */
const HUMAN_MOVE_TIMEOUT_MS = 600;

export type HumanProbabilities = Map<string, number> | null;

export async function fetchHumanProbabilities(
  fen: string,
  ucis: string[],
  timeoutMs = HUMAN_MOVE_TIMEOUT_MS,
  elo?: number,
): Promise<HumanProbabilities> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await authedFetch('/api/engine/human-move', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fen, moves: ucis, ...(elo !== undefined ? { elo } : {}) }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const body = await res.json();
    if (!body?.probabilities || typeof body.probabilities !== 'object') return null;
    return new Map(Object.entries(body.probabilities as Record<string, number>).filter(([, p]) => typeof p === 'number'));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Maia's probabilities for every legal move in `fen`. Never rejects. */
export function requestHumanProbabilities(fen: string): Promise<HumanProbabilities> {
  let ucis: string[];
  try {
    ucis = new Chess(fen).moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
  } catch {
    return Promise.resolve(null);
  }
  return ucis.length > 1 ? fetchHumanProbabilities(fen, ucis) : Promise.resolve(null);
}

/** Maia's likeliest move among the probabilities, if any. */
export function likeliestMove(probabilities: HumanProbabilities): string | null {
  let best: string | null = null;
  let bestP = 0;
  for (const [uci, p] of probabilities ?? []) if (p > bestP) { best = uci; bestP = p; }
  return best;
}

/**
 * The most human of `ucis` (all already sound) for the position `fen`.
 * Pass probabilities already requested for `fen` to skip the round trip;
 * without Maia it's a uniform pick, as the modes did before.
 */
export async function chooseHumanMove(
  fen: string,
  ucis: string[],
  probabilities?: HumanProbabilities | Promise<HumanProbabilities>,
  random: () => number = Math.random,
): Promise<string | null> {
  if (ucis.length <= 1) return ucis[0] ?? null;
  const probs = probabilities !== undefined ? await probabilities : await fetchHumanProbabilities(fen, ucis);
  return pickHumanMove(ucis, probs, random);
}
