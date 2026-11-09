// Turning many reviewed games into the numbers behind the Insights tab.
// Pure: results and endings come from game metadata, everything about move
// quality from per-game summaries the engine produced earlier.
import { emptyCounts, moveAccuracy } from './grade';
import { MISSED_META, isArea, isMissedId, type MissedId } from './missed';
import type { MoveClass, Phase, RawGame, Termination } from './types';

export type Outcome = 'win' | 'draw' | 'loss';

/** One analysed game, reduced to the player's own moves. */
export interface GameSummary {
  /** [class, win-percent lost, phase, tactic missed] for each of the player's moves. The tactic is only there when the engine's better move was one. */
  moves: Array<[MoveClass, number, Phase, MissedId?]>;
}

export const PHASES: Phase[] = ['opening', 'middlegame', 'endgame'];
export const CLASSES: MoveClass[] = ['brilliant', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'blunder', 'missedwin'];

export function outcomeOf(game: RawGame, me: string): Outcome {
  if (!game.winner) return 'draw';
  return (game.winner === 'black') === (game.black === me) ? 'win' : 'loss';
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function summaryAccuracy(s: GameSummary): number | null {
  return mean(s.moves.map(([, loss]) => moveAccuracy(loss)));
}

export interface Insights {
  total: number;
  outcomes: Record<Outcome, number>;
  /** Games per calendar month, oldest first: key is YYYY-MM. */
  byMonth: Array<{ month: string; games: number }>;
  /** How games ended, per outcome. */
  endings: Record<Outcome, Partial<Record<Termination, number>>>;
  analysed: number;
  accuracy: number | null;
  accuracyByOutcome: Record<Outcome, number | null>;
  phases: Record<Phase, { moves: number; accuracy: number | null; endedHere: number }>;
  quality: Record<MoveClass, number>;
  qualityTotal: number;
  /** What costly moves pointed at (a tactic missed, or a kind of ending), across analysed games, most often first. */
  missed: Array<{ id: MissedId; label: string; topic: string; href: string; count: number }>;
}

export function buildInsights(
  games: RawGame[],
  me: string,
  summaries: Map<string, GameSummary>,
): Insights {
  const outcomes: Record<Outcome, number> = { win: 0, draw: 0, loss: 0 };
  const endings: Insights['endings'] = { win: {}, draw: {}, loss: {} };
  const months = new Map<string, number>();
  const accByOutcome: Record<Outcome, number[]> = { win: [], draw: [], loss: [] };
  const allAcc: number[] = [];
  const phaseLoss: Record<Phase, number[]> = { opening: [], middlegame: [], endgame: [] };
  const endedHere: Record<Phase, number> = { opening: 0, middlegame: 0, endgame: 0 };
  const quality = emptyCounts();
  const analysedSummaries: GameSummary[] = [];
  let analysed = 0;

  for (const g of games) {
    const outcome = outcomeOf(g, me);
    outcomes[outcome]++;
    endings[outcome][g.termination] = (endings[outcome][g.termination] ?? 0) + 1;
    if (g.playedAt) {
      const month = g.playedAt.slice(0, 7);
      months.set(month, (months.get(month) ?? 0) + 1);
    }
    const s = summaries.get(`${g.platform}:${g.id}`);
    if (!s || !s.moves.length) continue;
    analysed++;
    analysedSummaries.push(s);
    const acc = summaryAccuracy(s)!;
    accByOutcome[outcome].push(acc);
    allAcc.push(acc);
    for (const [cls, loss, phase] of s.moves) {
      quality[cls]++;
      phaseLoss[phase].push(moveAccuracy(loss));
    }
    endedHere[s.moves[s.moves.length - 1][2]]++;
  }

  return {
    total: games.length,
    outcomes,
    byMonth: [...months].sort(([a], [b]) => a.localeCompare(b)).map(([month, n]) => ({ month, games: n })),
    endings,
    analysed,
    accuracy: mean(allAcc),
    accuracyByOutcome: { win: mean(accByOutcome.win), draw: mean(accByOutcome.draw), loss: mean(accByOutcome.loss) },
    phases: Object.fromEntries(PHASES.map((p) => [p, { moves: phaseLoss[p].length, accuracy: mean(phaseLoss[p]), endedHere: endedHere[p] }])) as Insights['phases'],
    quality,
    qualityTotal: Object.values(quality).reduce((a, b) => a + b, 0),
    missed: tallyMissed(analysedSummaries),
  };
}

/** The phase the player is weakest in, if there's enough data to say. */
export function weakestPhase(i: Insights): Phase | null {
  const rated = PHASES.filter((p) => i.phases[p].moves >= 20 && i.phases[p].accuracy !== null);
  if (rated.length < 2) return null;
  return rated.reduce((a, b) => (i.phases[a].accuracy! <= i.phases[b].accuracy! ? a : b));
}

/** What the player's analysed games keep pointing at, most often first. Counts only the ids it knows. */
export function tallyMissed(summaries: Iterable<GameSummary>): Array<{ id: MissedId; label: string; topic: string; href: string; count: number }> {
  const counts = new Map<MissedId, number>();
  for (const s of summaries) for (const move of s.moves) if (isMissedId(move[3])) counts.set(move[3], (counts.get(move[3]) ?? 0) + 1);
  return [...counts].sort(([, a], [, b]) => b - a).map(([id, count]) => ({ id, count, ...MISSED_META[id] }));
}

/**
 * What one game says to work on. A missed tactic is specific, so once is enough. A phase of the game (the opening, an ending)
 * is only a pattern if it cost two or more moves, so a single slip never produces a lesson recommendation. Tactics come first.
 */
export function workOn(tally: ReturnType<typeof tallyMissed>, limit = 2): ReturnType<typeof tallyMissed> {
  return tally
    .filter((w) => !isArea(w.id) || w.count >= 2)
    .sort((a, b) => Number(isArea(a.id)) - Number(isArea(b.id)) || b.count - a.count)
    .slice(0, limit);
}
