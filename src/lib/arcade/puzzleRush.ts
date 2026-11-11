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
  'clearance.json',
  'decoy.json',
  'deflection.json',
  'discovered-attack.json',
  'discovered-check.json',
  'double-check.json',
  'exposed-king.json',
  'fork-bishop-rook.json',
  'fork-knight.json',
  'fork-pawn.json',
  'fork-queen.json',
  'hanging-piece.json',
  'interference.json',
  'mate-anastasia.json',
  'mate-arabian.json',
  'mate-boden.json',
  'mate-hook.json',
  'mate-smothered.json',
  'mate-three.json',
  'mate-two.json',
  'open-albin.json',
  'open-caro-kann.json',
  'open-catalan.json',
  'open-ck-advance.json',
  'open-ck-classical.json',
  'open-ck-panov.json',
  'open-colle.json',
  'open-dutch.json',
  'open-englund.json',
  'open-evans.json',
  'open-fr-advance.json',
  'open-fr-exchange.json',
  'open-fr-tarrasch.json',
  'open-fr-winawer.json',
  'open-french.json',
  'open-giuoco-piano.json',
  'open-italian-pianissimo.json',
  'open-italian-two-knights.json',
  'open-italian.json',
  'open-kia.json',
  'open-kid-fianchetto.json',
  'open-kid-normal.json',
  'open-kid-orthodox.json',
  'open-kid.json',
  'open-london-acc.json',
  'open-london.json',
  'open-nimzo.json',
  'open-qga.json',
  'open-qgd-exchange.json',
  'open-qgd.json',
  'open-ruy-berlin.json',
  'open-ruy-lopez.json',
  'open-ruy-morphy.json',
  'open-ruy-steinitz.json',
  'open-scandinavian.json',
  'open-scotch-gambit.json',
  'open-scotch.json',
  'open-semi-slav.json',
  'open-sic-alapin.json',
  'open-sic-dragon.json',
  'open-sic-morra.json',
  'open-sic-najdorf.json',
  'open-sicilian.json',
  'open-slav.json',
  'open-stafford.json',
  'open-tromp.json',
  'opening-discovered.json',
  'opening-f7.json',
  'opening-fork.json',
  'opening-mate.json',
  'opening-material.json',
  'opening-pin.json',
  'overloaded-cd.json',
  'overloaded.json',
  'pin-king.json',
  'pin-valuable.json',
  'remove-defender.json',
  'sacrifice-mate.json',
  'skewer.json',
  'strat-open-file.json',
  'strat-outpost.json',
  'strat-passed-push.json',
  'strat-pawn-break.json',
  'strat-seventh.json',
  'trade-up.json',
  'trapped-piece.json',
  'xray.json',
  'zwischenzug.json',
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

/** How far under the player's rating a run starts: easy enough to warm up on, not so easy it wastes the clock. */
export const RUSH_START_BELOW = 300;

/** The puzzles a run is dealt from: everything from a little under the player's rating upwards, so it climbs from there. */
export function rushFromRating(drills: readonly RushDrill[], rating: number): RushDrill[] {
  const from = drills.filter((drill) => drill.rating >= rating - RUSH_START_BELOW);
  return from.length >= 60 ? from : [...drills].sort((a, b) => b.rating - a.rating).slice(0, 60);
}

/** How far a puzzle's place in the run can move, in rating points, so two runs are not the same without a hard one jumping the queue. */
export const RUSH_JITTER = 150;
/** How much later a puzzle seen in a recent run is dealt, so a new run opens on ones you have not just played. */
export const RUSH_SEEN_PENALTY = 500;

export interface DealOptions {
  /** Random numbers in [0, 1). Leave out for the fixed, easiest-first order. */
  random?: () => number;
  /** Puzzles from recent runs (by `rushKey`), dealt later. */
  recent?: ReadonlySet<string>;
}

/**
 * Easiest first inside each source, alternating sources so a run does not
 * play out one pool before the other. When one source runs out, the rest
 * of the other follows, still easiest first.
 *
 * With `random`, each puzzle's place is nudged by up to RUSH_JITTER rating
 * points, and puzzles in `recent` are pushed back by RUSH_SEEN_PENALTY, so
 * every run climbs from easy to hard but starts on different puzzles.
 */
export function dealMixedRush(drills: readonly RushDrill[], options: DealOptions = {}): RushDrill[] {
  const { random, recent } = options;
  const key = (drill: RushDrill) =>
    drill.rating + (random ? (random() - 0.5) * 2 * RUSH_JITTER : 0) + (recent?.has(rushKey(drill.id)) ? RUSH_SEEN_PENALTY : 0);
  const keyed = new Map(drills.map((drill) => [drill.id, key(drill)]));
  const byKey = (a: RushDrill, b: RushDrill) => keyed.get(a.id)! - keyed.get(b.id)! || a.id.localeCompare(b.id);
  const endgame = drills.filter((drill) => drill.source === 'endgame').sort(byKey);
  const tactics = drills.filter((drill) => drill.source === 'tactics').sort(byKey);
  const out: RushDrill[] = [];
  const rounds = Math.max(endgame.length, tactics.length);
  for (let i = 0; i < rounds; i++) {
    if (i < endgame.length) out.push(endgame[i]);
    if (i < tactics.length) out.push(tactics[i]);
  }
  return out;
}
