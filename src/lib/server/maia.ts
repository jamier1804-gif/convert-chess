import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Chess } from 'chess.js';
import { env } from '$env/dynamic/private';
import { maiaProbabilities, maiaTokens } from '$lib/engine/maiaEncoding';
import type { Cookies } from '@sveltejs/kit';
import { getUserFromRequest } from './auth';
import { serverStartRating } from './ratingStart';
import { guestHash, type ExamOwner } from './levelExams';

// Maia-3, the human-move model from the Maia Chess project: given a position
// and a rating, how likely a person of that rating is to play each move. The
// computer side in drills and arcade modes uses it to choose BETWEEN moves the
// tablebase or Stockfish already passed as sound (see $lib/engine/humanPick).
//
// Fetch the model with scripts/fetch-maia.sh. Without it, or with
// MAIA_DISABLED=1, every lookup returns null and the callers play exactly as
// they did before Maia. The session loads at server startup (~120 MB, see
// hooks.server.ts) and runs on one thread; a lookup takes a few milliseconds.

type Session = import('onnxruntime-node').InferenceSession;
type Ort = typeof import('onnxruntime-node');

/** The ratings Maia was trained across; requests are clamped into it. */
export const MAIA_MIN_ELO = 600;
export const MAIA_MAX_ELO = 2600;
export const MAIA_DEFAULT_ELO = 1500;

let loading: Promise<{ ort: Ort; session: Session } | null> | null = null;
// One inference at a time: the instance has half a CPU.
let queue: Promise<unknown> = Promise.resolve();

function load() {
  loading ??= (async () => {
    if (env.MAIA_DISABLED === '1') return null;
    const path = resolve(env.MAIA_MODEL_PATH || 'bin/maia3.onnx');
    if (!existsSync(path)) {
      console.warn(`[maia] no model at ${path}; run scripts/fetch-maia.sh. Playing without Maia.`);
      return null;
    }
    try {
      const ort = await import('onnxruntime-node');
      const session = await ort.InferenceSession.create(path, { intraOpNumThreads: 1, interOpNumThreads: 1 });
      return { ort, session };
    } catch (cause) {
      console.warn('[maia] model failed to load:', cause instanceof Error ? cause.message : cause);
      return null;
    }
  })();
  return loading;
}

/** Start loading the model now (server startup) instead of on the first move. */
export function warmMaia(): void {
  void load();
}

export const clampElo = (elo: number) => Math.round(Math.min(MAIA_MAX_ELO, Math.max(MAIA_MIN_ELO, elo)));

/**
 * How likely a player of `elo` is to play each legal move in `fen`, or null
 * when Maia is unavailable or the position is unusable.
 */
export async function humanMoveProbabilities(fen: string, elo: number): Promise<Map<string, number> | null> {
  const model = await load();
  if (!model) return null;
  let legal: string[];
  try {
    legal = new Chess(fen).moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
  } catch {
    return null;
  }
  if (!legal.length) return null;
  const rating = clampElo(Number.isFinite(elo) ? elo : MAIA_DEFAULT_ELO);
  const run = queue.then(() => model.session.run({
    tokens: new model.ort.Tensor('float32', maiaTokens(fen), [1, 64, 12]),
    elo_self: new model.ort.Tensor('float32', Float32Array.from([rating]), [1]),
    elo_oppo: new model.ort.Tensor('float32', Float32Array.from([rating]), [1]),
  }));
  queue = run.catch(() => {});
  try {
    const output = await run;
    return maiaProbabilities(output.logits_move.data as Float32Array, legal, fen.split(' ')[1] === 'b');
  } catch (cause) {
    console.warn('[maia] inference failed:', cause instanceof Error ? cause.message : cause);
    return null;
  }
}

// The player's endgame rating is a few database reads; keep it a while.
const ELO_CACHE_MS = 15 * 60_000;
const eloCache = new Map<string, { elo: number; at: number }>();

/**
 * The rating Maia imitates for this player: their own endgame estimate (the
 * one the rating test starts from), or the default for an unknown guest.
 */
export async function playerMaiaElo(owner: ExamOwner): Promise<number> {
  const key = owner.userId ? `u:${owner.userId}` : owner.guestHash ? `g:${owner.guestHash}` : null;
  if (!key) return MAIA_DEFAULT_ELO;
  const cached = eloCache.get(key);
  if (cached && Date.now() - cached.at < ELO_CACHE_MS) return cached.elo;
  const elo = clampElo(await serverStartRating(owner).catch(() => MAIA_DEFAULT_ELO));
  if (eloCache.size > 5000) eloCache.clear();
  eloCache.set(key, { elo, at: Date.now() });
  return elo;
}

const tokenElo = new Map<string, { elo: number; at: number }>();

/**
 * playerMaiaElo for whoever sent this request: a signed-in player by their
 * bearer token, a guest by their exam cookie. A token is verified once per
 * ELO_CACHE_MS, not on every move.
 */
export async function requestMaiaElo(request: Request, cookies: Cookies): Promise<number> {
  const token = /^Bearer\s+(.+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]?.trim();
  if (!token) return playerMaiaElo({ userId: null, guestHash: guestHash(cookies, false) });
  const cached = tokenElo.get(token);
  if (cached && Date.now() - cached.at < ELO_CACHE_MS) return cached.elo;
  const user = await getUserFromRequest(request).catch(() => null);
  const elo = await playerMaiaElo({ userId: user?.id ?? null, guestHash: user ? null : guestHash(cookies, false) });
  if (tokenElo.size > 5000) tokenElo.clear();
  tokenElo.set(token, { elo, at: Date.now() });
  return elo;
}
