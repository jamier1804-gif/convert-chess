// Where a player's opponents are from, as numbers: per country, how many games,
// how they went, and how well the player played in them. Pure: the countries
// come from the opponent lookup, accuracy from the per-game summaries.
import { outcomeOf, summaryAccuracy, type GameSummary, type Outcome } from './insights';
import type { RawGame } from './types';

export interface CountryRow {
  /** ISO 3166-1 alpha-2, uppercase. */
  code: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  /** Mean accuracy over this country's analysed games, 0–100; null if none are analysed yet. */
  accuracy: number | null;
}

export interface Geography {
  /** Countries with at least one game, most games first. */
  rows: CountryRow[];
  /** Games whose opponent's country is known. */
  located: number;
  /** Games whose opponent has no country to show. */
  unknown: number;
  /** Games not looked up yet. */
  pending: number;
}

/** The username of the other player. */
export const opponentOf = (game: RawGame, me: string) => (game.black === me ? game.white : game.black);

export function buildGeography(
  games: readonly RawGame[],
  me: string,
  /** `platform:username` to country, null for a known "none". Absent means not looked up. */
  countries: ReadonlyMap<string, string | null>,
  summaries: ReadonlyMap<string, GameSummary>,
): Geography {
  const by = new Map<string, { row: CountryRow; acc: number[] }>();
  let located = 0;
  let unknown = 0;
  let pending = 0;

  for (const game of games) {
    const key = `${game.platform}:${opponentOf(game, me)}`;
    if (!countries.has(key)) { pending++; continue; }
    const code = countries.get(key);
    if (!code) { unknown++; continue; }
    located++;
    const entry = by.get(code) ?? { row: { code, games: 0, wins: 0, draws: 0, losses: 0, accuracy: null }, acc: [] };
    const outcome: Outcome = outcomeOf(game, me);
    entry.row.games++;
    if (outcome === 'win') entry.row.wins++;
    else if (outcome === 'draw') entry.row.draws++;
    else entry.row.losses++;
    const summary = summaries.get(`${game.platform}:${game.id}`);
    const acc = summary?.moves.length ? summaryAccuracy(summary) : null;
    if (acc !== null) entry.acc.push(acc);
    by.set(code, entry);
  }

  const rows = [...by.values()].map(({ row, acc }) => ({ ...row, accuracy: acc.length ? acc.reduce((a, b) => a + b, 0) / acc.length : null }));
  rows.sort((a, b) => b.games - a.games || a.code.localeCompare(b.code));
  return { rows, located, unknown, pending };
}

/** Map shade 0 (none) to `levels`, by games, easing so one busy country does not wash out the rest. */
export function shadeFor(games: number, max: number, levels = 4): number {
  if (games <= 0 || max <= 0) return 0;
  return Math.min(levels, Math.max(1, Math.ceil(Math.sqrt(games / max) * levels)));
}
