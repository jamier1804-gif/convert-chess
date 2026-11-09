// The Puzzle Rush pool: the endgame-rush file plus every tactics lesson pool,
// dealt easiest-first inside a ladder band and alternating the two sources.
import { Chess } from 'chess.js';
import type { LadderLevel } from '$lib/arcade/ladder';
import { rushRatingBand } from '$lib/arcade/ladder';
import type { TacticsPuzzle } from '$lib/tactics/pick';
import type { Drill, Step } from '$lib/types';

export const TACTIC_POOL_FILES = [
  'back-rank-1.json',
  'back-rank-2.json',
  'back-rank-3.json',
  'discovered-attack.json',
  'discovered-check.json',
  'double-check.json',
  'fork-bishop-rook.json',
  'fork-knight.json',
  'fork-pawn.json',
  'fork-queen.json',
  'mate-anastasia.json',
  'mate-arabian.json',
  'mate-boden.json',
  'mate-hook.json',
  'mate-smothered.json',
  'open-caro-kann.json',
  'open-french.json',
  'open-italian.json',
  'open-qgd.json',
  'open-ruy-lopez.json',
  'open-scandinavian.json',
  'open-scotch.json',
  'open-sicilian.json',
  'opening-f7.json',
  'opening-mate.json',
  'opening-material.json',
  'pin-king.json',
  'pin-valuable.json',
  'remove-defender.json',
  'skewer.json',
  'strat-open-file.json',
  'strat-outpost.json',
  'strat-seventh.json',
] as const;

/** Same generic miss the endgame pool already uses. Not an explanation of the position. */
const MISS = 'Not the winning move — try again.';

export type RushSource = 'endgame' | 'tactics';

export interface RushDrill extends Drill {
  rating: number;
  source: RushSource;
  themes?: string[];
}

/** Lichess id, with the endgame pool's `li-` prefix removed. */
export function rushKey(id: string): string {
  return id.startsWith('li-') ? id.slice(3) : id;
}

/** A tactics lesson puzzle in the shape TimeTrial already plays (SAN steps, setup move automatic). */
export function tacticPuzzleToDrill(puzzle: TacticsPuzzle): RushDrill {
  const chess = new Chess(puzzle.fen);
  const steps: Step[] = [];
  for (let i = 0; i < puzzle.moves.length; i++) {
    const uci = puzzle.moves[i];
    const played = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined });
    if (!played) throw new Error(`illegal move ${uci} in tactics puzzle ${puzzle.id}`);
    // Even indexes are the opponent (the first is the setup move); odd indexes are the solver.
    steps.push({ move: played.san, uci, auto: i % 2 === 0 });
  }
  if (steps.length < 2) throw new Error(`tactics puzzle ${puzzle.id} has no solver move`);
  const afterSetup = new Chess(puzzle.fen);
  const setup = puzzle.moves[0];
  afterSetup.move({ from: setup.slice(0, 2), to: setup.slice(2, 4), promotion: setup[4] || undefined });
  return {
    id: `li-${rushKey(puzzle.id)}`,
    name: '',
    fen: puzzle.fen,
    orientation: afterSetup.turn() === 'w' ? 'white' : 'black',
    failMessage: MISS,
    concept: 'tactics',
    steps,
    rating: puzzle.rating,
    source: 'tactics',
  };
}

type EndgameRow = Drill & { rating?: number; themes?: string[] };

/**
 * Endgame puzzles win an id clash, so the two positions that also sit in a
 * tactics file are kept once. Tactics files can repeat an id too; the first wins.
 */
export function combineRushPools(endgame: readonly EndgameRow[], tactics: readonly TacticsPuzzle[]): RushDrill[] {
  const byKey = new Map<string, RushDrill>();
  for (const drill of endgame) {
    const key = rushKey(drill.id);
    if (byKey.has(key)) continue;
    byKey.set(key, { ...drill, rating: drill.rating ?? 0, source: 'endgame', themes: drill.themes });
  }
  for (const puzzle of tactics) {
    const key = rushKey(puzzle.id);
    if (byKey.has(key)) continue;
    byKey.set(key, tacticPuzzleToDrill(puzzle));
  }
  return [...byKey.values()];
}

/** The ladder band, or the whole pool when a band is too thin to fill a run. */
export function rushDrillsForLevel(drills: readonly RushDrill[], level: LadderLevel): RushDrill[] {
  const band = rushRatingBand(level);
  const atLevel = drills.filter((drill) => drill.rating >= band.min && drill.rating < band.max);
  return atLevel.length >= 40 ? atLevel : [...drills];
}

/**
 * Easiest first inside each source, alternating sources so a run does not
 * play out one pool before the other. When one source runs out, the rest
 * of the other follows, still easiest first.
 */
export function dealMixedRush(drills: readonly RushDrill[]): RushDrill[] {
  const byRating = (a: RushDrill, b: RushDrill) => a.rating - b.rating || a.id.localeCompare(b.id);
  const endgame = drills.filter((drill) => drill.source === 'endgame').sort(byRating);
  const tactics = drills.filter((drill) => drill.source === 'tactics').sort(byRating);
  const out: RushDrill[] = [];
  const rounds = Math.max(endgame.length, tactics.length);
  for (let i = 0; i < rounds; i++) {
    if (i < endgame.length) out.push(endgame[i]);
    if (i < tactics.length) out.push(tactics[i]);
  }
  return out;
}
