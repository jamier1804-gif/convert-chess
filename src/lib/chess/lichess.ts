// "Analyse on Lichess" links. Lichess opens an analysis board straight from
// a PGN in the URL (lichess.org/analysis/pgn/<pgn>), so the exact drill —
// its starting position plus every move played — goes across without an
// account or an import, and nothing is created on Lichess.

import { Chess } from 'chess.js';

export interface LichessAnalysisOptions {
  /** Shown as the PGN's Event, e.g. "ConvertChess · Convert It". */
  event?: string;
  /** Board orientation on Lichess; the player's side. */
  orientation?: 'white' | 'black';
}

/**
 * A Lichess analysis-board URL for a game that started at `startFen` and
 * continued with `sans`. Stops at the first move that isn't legal, so a bad
 * history still yields a usable link to the position.
 */
export function lichessAnalysisUrl(startFen: string, sans: readonly string[], opts: LichessAnalysisOptions = {}): string {
  const chess = new Chess(startFen);
  for (const san of sans) {
    try {
      chess.move(san);
    } catch {
      break;
    }
  }
  // chess.pgn() always writes the Seven Tag Roster full of "?" placeholders
  // (and, with no moves, no blank line before the movetext); keep only the
  // non-header lines and set the headers that matter, so the URL stays short.
  const movetext = chess.pgn().split('\n').filter((line) => !line.startsWith('[')).join(' ').trim();
  const headers = [
    opts.event ? `[Event "${opts.event.replace(/"/g, "'")}"]` : null,
    '[SetUp "1"]',
    `[FEN "${startFen}"]`,
  ].filter(Boolean);
  const pgn = `${headers.join('\n')}\n\n${movetext}`;
  const color = opts.orientation === 'black' ? '?color=black' : '';
  return `https://lichess.org/analysis/pgn/${encodeURIComponent(pgn)}${color}`;
}
