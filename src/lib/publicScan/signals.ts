import type { RawGame, Speed } from '$lib/import/types';

/**
 * Signals that keep the scan honest about what a missed win means. A strong
 * player who drops a rook ending with 5 seconds left, or in bullet, hasn't
 * shown a technique gap; those games are left out of the evidence.
 */

/** Below this many seconds on the player's clock, a missed win is a time scramble. */
export const SCRAMBLE_SECONDS = 30;
/** A kind of endgame must go wrong at least this often to count as a pattern. */
export const MIN_PATTERN = 2;

/** Seconds left after each half-move, from PGN `[%clk h:mm:ss]` comments; null if absent. */
export function parseClocks(pgn: string): number[] | null {
  const body = pgn.replace(/^\[[^\]]*\]\s*$/gm, '');
  const clocks = [...body.matchAll(/\[%clk\s+(\d+):(\d{1,2}):(\d{1,2}(?:\.\d+)?)\]/g)]
    .map(([, h, m, s]) => Number(h) * 3600 + Number(m) * 60 + Number(s));
  return clocks.length ? clocks : null;
}

/** The player's clock after their last move of the game, or null without clock data. */
export function finalPlayerClock(pgn: string, playerColor: 'white' | 'black'): number | null {
  const clocks = parseClocks(pgn);
  if (!clocks) return null;
  const parity = playerColor === 'white' ? 0 : 1;
  for (let ply = clocks.length - 1; ply >= 0; ply -= 1) if (ply % 2 === parity) return clocks[ply];
  return null;
}

export function isTimeScramble(game: Pick<RawGame, 'pgn' | 'speed'>, playerColor: 'white' | 'black'): boolean {
  if (game.speed === 'bullet') return true;
  const clock = finalPlayerClock(game.pgn, playerColor);
  return clock !== null && clock < SCRAMBLE_SECONDS;
}

function header(pgn: string, name: string): string | null {
  const match = pgn.match(new RegExp(`^\\[${name} "([^"]*)"\\]`, 'm'));
  return match ? match[1] : null;
}

export interface PlayerRating { rating: number; speed: Speed | null }

const SPEED_PREFERENCE: (Speed | null)[] = ['rapid', 'classical', 'blitz', 'bullet', 'correspondence', null];

/**
 * The player's rating from their own game headers: the most recent rated game
 * in their slowest commonly played speed (rapid before blitz before bullet).
 */
export function playerRating(games: RawGame[], username: string): PlayerRating | null {
  const name = username.trim().toLowerCase();
  const rated = games
    .map((game) => {
      const color = game.white.toLowerCase() === name ? 'White' : game.black.toLowerCase() === name ? 'Black' : null;
      const rating = color ? Number(header(game.pgn, `${color}Elo`)) : NaN;
      return { game, rating };
    })
    .filter(({ rating }) => Number.isFinite(rating) && rating > 0);
  if (!rated.length) return null;
  const counts = new Map<Speed | null, number>();
  for (const { game } of rated) counts.set(game.speed, (counts.get(game.speed) ?? 0) + 1);
  // Prefer a speed the player actually plays (>=5 games) in slow-to-fast order.
  const speed = SPEED_PREFERENCE.find((candidate) => (counts.get(candidate) ?? 0) >= 5)
    ?? SPEED_PREFERENCE.find((candidate) => counts.has(candidate))!;
  const latest = rated
    .filter(({ game }) => game.speed === speed)
    .sort((a, b) => (Date.parse(b.game.playedAt ?? '') || 0) - (Date.parse(a.game.playedAt ?? '') || 0))[0];
  return { rating: latest.rating, speed };
}
