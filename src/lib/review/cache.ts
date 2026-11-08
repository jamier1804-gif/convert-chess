// Remembers each game's analysis in this browser so Insights builds up over
// visits instead of re-grading the same games. Only the player's own moves are
// kept, a few bytes each.
import type { GameSummary } from './insights';
import type { MoveClass, Phase, Platform, RawGame, ReviewedMove } from './types';

const KEY = 'cc-review-summaries-v1';
const MAX_GAMES = 400;

type Stored = Record<string, { t: number; m: GameSummary['moves'] }>;

function read(): Stored {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Stored;
  } catch {
    return {};
  }
}

export const gameKey = (platform: Platform, id: string) => `${platform}:${id}`;

export function loadSummaries(): Map<string, GameSummary> {
  return new Map(Object.entries(read()).map(([k, v]) => [k, { moves: v.m }]));
}

/** Reduce a graded game to the player's own moves. */
export function summarise(moves: ReviewedMove[], color: 'w' | 'b'): GameSummary {
  return {
    moves: moves.filter((m) => m.color === color).map((m) => [m.cls, Math.round(m.loss * 10) / 10, m.phase]),
  };
}

export function saveSummary(game: RawGame, summary: GameSummary): void {
  try {
    const all = read();
    all[gameKey(game.platform, game.id)] = { t: Date.now(), m: summary.moves };
    const keys = Object.keys(all);
    if (keys.length > MAX_GAMES) {
      keys.sort((a, b) => all[a].t - all[b].t).slice(0, keys.length - MAX_GAMES).forEach((k) => delete all[k]);
    }
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* storage full or unavailable: Insights just re-analyses next time */ }
}
