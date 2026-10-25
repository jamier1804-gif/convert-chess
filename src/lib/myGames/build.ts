// Pure logic for positions from the player's games: turning a scan hit into a
// position, keeping the list fresh across rescans, and choosing which one a
// run plays. Fetching and engine work live in client.ts.

import { Chess } from 'chess.js';
import { ENDGAME_CATEGORIES, classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
import type { ReplayableEndgame } from '$lib/import/types';
import { MAX_GAME_POSITIONS, RETRY_HOURS, type GamePosition, type GamePositionResult, type MyGames } from './types';
import { FREE_MY_GAMES_TRAINING_PER_DAY } from '$lib/limits';

/** Move cap for a position from a game; the mode's own rule ends it sooner. */
const GAME_MOVE_CAP = 24;

/** Most common category; ties go to the earlier one in ENDGAME_CATEGORIES. */
export function pickWeakness(categories: readonly EndgameCategory[], fallback: EndgameCategory = 'rook'): EndgameCategory {
  const counts = new Map<EndgameCategory, number>();
  for (const c of categories) counts.set(c, (counts.get(c) ?? 0) + 1);
  let best: EndgameCategory | null = null;
  for (const c of ENDGAME_CATEGORIES) {
    const n = counts.get(c) ?? 0;
    if (n > 0 && (best === null || n > (counts.get(best) ?? 0))) best = c;
  }
  return best ?? fallback;
}

function sanFor(fen: string, uci: string): string | null {
  try {
    return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? 'q' })?.san ?? null;
  } catch {
    return null;
  }
}

/**
 * A misplayed game endgame as a position: you were winning → convert it; it
 * was a tablebase draw → hold it. Starts one move earlier so the opponent's
 * real move from the game is played onto the board first.
 */
export function gamePositionFrom(r: ReplayableEndgame): GamePosition | null {
  if (!r.target) return null;
  const opening = r.fenBefore && r.lastMoveUci && sanFor(r.fenBefore, r.lastMoveUci) ? r : null;
  return {
    kind: r.target === 'win' ? 'convert' : 'hold',
    id: `game:${r.sourceUrl}#${r.ply}`,
    fen: r.fen,
    preFen: opening ? r.fenBefore : null,
    openingUci: opening ? r.lastMoveUci : null,
    moveCap: GAME_MOVE_CAP,
    meta: {
      source: 'game',
      category: r.category ?? classifyEndgame(r.fen),
      gameUrl: r.sourceUrl,
      playedAt: r.playedAt,
      speed: r.speed,
      opponent: r.opponent,
      playedSan: r.blunderSan,
      bestSan: r.bestMoveSan ?? null,
      bestLineSan: r.bestLineSan,
      verdictSource: r.verdictSource,
      originalResult: r.originalResult ?? null,
    },
  };
}

/** Positions from the previous scan the player hasn't beaten yet. */
export function unbeatenPositions(previous: Pick<MyGames, 'positions' | 'reportPositions' | 'results'> | null): GamePosition[] {
  if (!previous) return [];
  const report = Array.isArray(previous.reportPositions) ? previous.reportPositions : previous.positions;
  return report.filter((d) => previous.results[d.id]?.correct !== true);
}

/** What the slip cost in the real game: a whole point for a won game that
 * was lost, half for one drawn or a draw that was lost. */
function slipCost(d: GamePosition): number {
  const r = d.meta.originalResult;
  if (d.kind === 'convert') return r === 'loss' ? 1 : r === 'draw' ? 0.5 : 0;
  return r === 'loss' ? 0.5 : 0;
}

function playedTime(d: GamePosition): number {
  const at = Date.parse(d.meta.playedAt ?? '');
  return Number.isFinite(at) ? at : 0;
}

/**
 * The list kept after a scan: unbeaten positions from before plus the new
 * scan's, one per position, the costliest slips first and then the most
 * recent games.
 */
export function selectPositions(carried: readonly GamePosition[], found: readonly GamePosition[], limit: number = MAX_GAME_POSITIONS): GamePosition[] {
  const seen = new Set<string>();
  return [...carried, ...found]
    .sort((a, b) => slipCost(b) - slipCost(a) || playedTime(b) - playedTime(a))
    .filter((d) => (seen.has(d.id) ? false : (seen.add(d.id), true)))
    .slice(0, limit);
}

/** Stable Free sample: prefer a missed win, then take the most recent position. */
export function selectFreeGameSample(positions: readonly GamePosition[]): GamePosition | null {
  const preferred = positions.some((position) => position.kind === 'convert')
    ? positions.filter((position) => position.kind === 'convert')
    : [...positions];
  return preferred.sort((a, b) => {
    const aTime = a.meta.playedAt ? Date.parse(a.meta.playedAt) : 0;
    const bTime = b.meta.playedAt ? Date.parse(b.meta.playedAt) : 0;
    return bTime - aTime || a.id.localeCompare(b.id);
  })[0] ?? null;
}

/** Stable UTC-day rotation for the free report. `used` advances through the
 * day's three positions as completed replays consume the server quota. */
export function selectFreeDailyTraining(
  positions: readonly GamePosition[],
  used: number,
  now: Date = new Date(),
  limit: number = FREE_MY_GAMES_TRAINING_PER_DAY,
  results: Readonly<Record<string, GamePositionResult>> = {},
): GamePosition[] {
  if (!positions.length || used >= limit) return [];
  const eligible = positions.filter((position) => positionState(results[position.id], now) === 'open');
  if (!eligible.length) return [];
  const day = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86_400_000);
  const start = (day * limit) % eligible.length;
  const rotated = [...eligible.slice(start), ...eligible.slice(0, start)];
  return rotated.slice(0, Math.min(limit - Math.max(0, used), eligible.length));
}

/** Apply one attempt to a position's stored result. Once beaten it stays beaten. */
export function mergeResult(previous: GamePositionResult | undefined, correct: boolean, now: Date = new Date()): GamePositionResult {
  if (previous?.correct) return previous;
  return { correct, at: now.toISOString(), attempts: (previous?.attempts ?? 0) + 1 };
}

export type PositionState = 'open' | 'beaten' | 'resting';

/** A position that slipped again rests for RETRY_HOURS before it comes back. */
export function positionState(result: GamePositionResult | undefined, now: Date = new Date()): PositionState {
  if (!result) return 'open';
  if (result.correct) return 'beaten';
  const back = Date.parse(result.at) + RETRY_HOURS * 3_600_000;
  return Number.isFinite(back) && back > now.getTime() ? 'resting' : 'open';
}

/** The position a run of this mode should play, if any: never tried first,
 * then the one that slipped longest ago. */
export function nextGamePosition(games: Pick<MyGames, 'positions' | 'results'> | null, kind: GamePosition['kind'], now: Date = new Date()): GamePosition | null {
  if (!games) return null;
  const open = games.positions.filter((d) => d.kind === kind && positionState(games.results[d.id], now) === 'open');
  const lastTry = (d: GamePosition) => Date.parse(games.results[d.id]?.at ?? '') || 0;
  return open.sort((a, b) => lastTry(a) - lastTry(b))[0] ?? null;
}

/** "today" / "yesterday" / "5 days ago" for a past date. */
export function describeAgo(at: string, now: Date = new Date()): string {
  const days = Math.floor((now.getTime() - Date.parse(at)) / 86_400_000);
  if (!Number.isFinite(days) || days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

/** "Your blitz game vs bingbonk1, 3 days ago." */
export function positionSource(d: GamePosition): string {
  const m = d.meta;
  const speed = m.speed ? `${m.speed} ` : '';
  const when = m.playedAt ? `, ${describeAgo(m.playedAt)}` : '';
  return `Your ${speed}game${m.opponent ? ` vs ${m.opponent}` : ''}${when}.`;
}
