// Game-list / PGN-header helpers shared by the my-blunders import flow.
// Pure functions: parsing string headers, formatting time-controls, mapping
// player rating to a difficulty multiplier. Keep these dependency-free so
// other features (diagnosis, profile) can pull them in without dragging
// component state along.

export interface GameListItem {
  pgn: string;
  white: string;
  black: string;
  whiteRating?: number;
  blackRating?: number;
  result: string;
  date: string;
  timeControl: string;
}

// Lichess and Chess.com both ship multi-game PGN exports as a flat text
// blob separated by [Event "..."] tags. We split on the lookahead so each
// chunk keeps its own headers.
export function splitPgns(text: string): string[] {
  return text.split(/(?=\[Event\s)/g).map(s => s.trim()).filter(Boolean);
}

export function parseGameHeader(pgn: string): GameListItem {
  const get = (tag: string) => pgn.match(new RegExp(`\\[${tag}\\s+"([^"]*)"\\]`))?.[1] ?? '';
  const parseRating = (s: string) => { const n = parseInt(s); return n > 0 ? n : undefined; };
  return {
    pgn,
    white: get('White') || '?',
    black: get('Black') || '?',
    whiteRating: parseRating(get('WhiteElo')),
    blackRating: parseRating(get('BlackElo')),
    result: get('Result') || '*',
    date: get('UTCDate') || get('Date') || '',
    timeControl: get('TimeControl') || '',
  };
}

// Bumps blunder/mistake thresholds so a 1000-rated player isn't drowning in
// red badges that a 2200 wouldn't see. The multiplier is applied to the base
// win% drop thresholds in the analysis pipeline.
export function ratingMultiplier(rating: number): number {
  if (rating < 800)  return 0.6;
  if (rating < 1200) return 0.7;
  if (rating < 1600) return 0.8;
  if (rating < 2000) return 0.9;
  return 1.0;
}

export function formatTimeControl(tc: string): string {
  if (!tc || tc === '-') return '?';
  const secs = parseInt(tc.split('+')[0]);
  if (isNaN(secs)) return tc;
  if (secs >= 3600) return `${secs / 3600}h`;
  if (secs >= 60)   return `${Math.round(secs / 60)} min`;
  return `${secs}s`;
}

export function formatDate(d: string): string {
  const parts = d.replace(/\//g, '.').split('.');
  if (parts.length < 3) return d;
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${parseInt(parts[2])} ${months[parseInt(parts[1]) - 1] ?? parts[1]} ${parts[0]}`;
}

export function timeControlType(tc: string): 'bullet' | 'blitz' | 'rapid' | '' {
  if (!tc || tc === '-') return '';
  const secs = parseInt(tc.split('+')[0]);
  if (isNaN(secs)) return '';
  if (secs < 180) return 'bullet';
  if (secs < 600) return 'blitz';
  return 'rapid';
}
