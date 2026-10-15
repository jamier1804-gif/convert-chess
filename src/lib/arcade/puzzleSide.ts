import type { Drill } from '$lib/types';

/**
 * Lichess-format drills often begin with one automatic opponent move.
 * Show the board from the actual solver's point of view, not necessarily
 * from the first move's FEN. Explicit orientations remain authoritative.
 */
export function puzzleSolverSide(drill: Pick<Drill, 'fen' | 'steps' | 'orientation'>): 'white' | 'black' {
  if (drill.orientation === 'white' || drill.orientation === 'black') return drill.orientation;
  const sideAtFen = drill.fen.split(' ')[1] === 'b' ? 'black' : 'white';
  return drill.steps[0]?.auto ? (sideAtFen === 'white' ? 'black' : 'white') : sideAtFen;
}
