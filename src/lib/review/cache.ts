// Remembers each game's analysis in this browser so Insights builds up over
// visits instead of re-grading the same games. Only the player's own moves are
// kept, a few bytes each.
import type { GameSummary } from './insights';
import { missedPointer } from './missed';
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

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const COSTLY: ReadonlySet<MoveClass> = new Set(['mistake', 'blunder', 'missedwin']);

/**
 * Reduce a graded game to the player's own moves. A costly move also keeps what
 * it points at (the tactic the better move was, or the kind of ending), so
 * Insights can say what the player keeps missing.
 */
export function summarise(moves: ReviewedMove[], color: 'w' | 'b', startFen: string = START_FEN): GameSummary {
  const out: GameSummary['moves'] = [];
  moves.forEach((m, i) => {
    if (m.color !== color) return;
    const entry: GameSummary['moves'][number] = [m.cls, Math.round(m.loss * 10) / 10, m.phase];
    if (COSTLY.has(m.cls)) {
      const missed = missedPointer(i === 0 ? startFen : moves[i - 1].fen, m.bestUci, m.phase === 'endgame');
      if (missed) entry.push(missed.id);
    }
    out.push(entry);
  });
  return { moves: out };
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
