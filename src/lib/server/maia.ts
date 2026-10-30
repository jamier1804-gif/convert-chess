import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { Chess } from 'chess.js';
import { env } from '$env/dynamic/private';
import { maiaMoveIndex, maiaProbabilities, maiaTokens, MAIA_MOVE_COUNT } from '$lib/engine/maiaEncoding';
import type { Cookies } from '@sveltejs/kit';
import { getUserFromRequest } from './auth';
import { serverStartRating } from './ratingStart';
import { guestHash, type ExamOwner } from './levelExams';

// Maia-3, the human-move model from the Maia Chess project: given a position
// and a rating, how likely a person of that rating is to play each move. The
// computer side in drills and arcade modes uses it to choose BETWEEN moves the
// tablebase or Stockfish already passed as sound (see $lib/engine/humanPick).
//
// The model runs in its own process (scripts/maia-server.mjs): onnxruntime is
// native code, and a crash there must never take the website down. Fetch the
// model with scripts/fetch-maia.sh. Without it, with MAIA_DISABLED=1, or once
// the process has crashed MAX_CRASHES times, every lookup returns null and the
// callers play exactly as they did before Maia. The process starts with the
// server (~150 MB, see hooks.server.ts); a lookup takes a few milliseconds.

/** The ratings Maia was trained across; requests are clamped into it. */
export const MAIA_MIN_ELO = 600;
export const MAIA_MAX_ELO = 2600;
export const MAIA_DEFAULT_ELO = 1500;

const TIMEOUT_MS = 1500;
const RESTART_DELAY_MS = 30_000;
/** After this many crashes Maia stays off until the next deploy. */
const MAX_CRASHES = 3;

interface Pending { resolve: (logits: number[] | null) => void; timer: NodeJS.Timeout }

let child: ChildProcessWithoutNullStreams | null = null;
let nextId = 1;
let crashes = 0;
let lastExit = 0;
const pending = new Map<number, Pending>();

const modelPath = () => resolve(env.MAIA_MODEL_PATH || 'bin/maia3.onnx');
const scriptPath = () => resolve('scripts/maia-server.mjs');

function settleAll(): void {
  for (const [id, entry] of pending) {
    clearTimeout(entry.timer);
    entry.resolve(null);
    pending.delete(id);
  }
}

function start(): ChildProcessWithoutNullStreams | null {
  if (env.MAIA_DISABLED === '1' || crashes >= MAX_CRASHES) return null;
  if (!existsSync(modelPath()) || !existsSync(scriptPath())) return null;
  if (Date.now() - lastExit < RESTART_DELAY_MS) return null;
  const proc = spawn(process.execPath, [scriptPath(), modelPath()], { stdio: ['pipe', 'pipe', 'pipe'] });
  createInterface({ input: proc.stdout }).on('line', (line) => {
    let message: any;
    try { message = JSON.parse(line); } catch { return; }
    const entry = pending.get(message?.id);
    if (!entry) return;
    pending.delete(message.id);
    clearTimeout(entry.timer);
    entry.resolve(Array.isArray(message.logits) ? message.logits : null);
  });
  proc.stderr.on('data', (chunk) => console.error('[maia]', String(chunk).trim()));
  // A write to a process that just died fails with EPIPE; unhandled, that
  // error would end the website's own process.
  proc.stdin.on('error', () => {});
  const ended = (why: string) => {
    if (child !== proc) return;
    child = null;
    crashes += 1;
    lastExit = Date.now();
    console.error(`[maia] model process ${why}; ${crashes >= MAX_CRASHES ? 'playing without Maia until the next deploy' : 'restarting on a later move'}`);
    settleAll();
  };
  proc.on('exit', (code, signal) => ended(`exited (${signal ?? code})`));
  proc.on('error', (error) => ended(`failed to start: ${error.message}`));
  return proc;
}

/** Start the model process now (server startup) instead of on the first move. */
export function warmMaia(): void {
  if (!child) child = start();
  if (!child && !existsSync(modelPath()) && env.MAIA_DISABLED !== '1') {
    console.warn(`[maia] no model at ${modelPath()}; run scripts/fetch-maia.sh. Playing without Maia.`);
  }
}

export const clampElo = (elo: number) => Math.round(Math.min(MAIA_MAX_ELO, Math.max(MAIA_MIN_ELO, elo)));

/**
 * How likely a player of `elo` is to play each legal move in `fen`, or null
 * when Maia is unavailable or the position is unusable.
 */
export async function humanMoveProbabilities(fen: string, elo: number): Promise<Map<string, number> | null> {
  let legal: string[];
  try {
    legal = new Chess(fen).moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
  } catch {
    return null;
  }
  if (!legal.length) return null;
  if (!child) child = start();
  const proc = child;
  if (!proc) return null;

  const blackToMove = fen.split(' ')[1] === 'b';
  const tokens = maiaTokens(fen);
  const pieces: number[] = [];
  tokens.forEach((value, index) => { if (value) pieces.push(index); });
  const moves = legal.map((uci) => maiaMoveIndex(uci, blackToMove)).filter((index) => index >= 0);
  const id = nextId++;
  const logits = await new Promise<number[] | null>((resolvePromise) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      resolvePromise(null);
    }, TIMEOUT_MS);
    pending.set(id, { resolve: resolvePromise, timer });
    proc.stdin.write(`${JSON.stringify({ id, pieces, elo: clampElo(Number.isFinite(elo) ? elo : MAIA_DEFAULT_ELO), moves })}\n`);
  });
  if (!logits || logits.length !== moves.length) return null;
  const full = new Float32Array(MAIA_MOVE_COUNT);
  moves.forEach((index, i) => { full[index] = logits[i]; });
  return maiaProbabilities(full, legal, blackToMove);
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
