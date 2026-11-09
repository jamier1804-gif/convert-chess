// Arcade "game feel": the combo counter and the "beat your best" line.
// Purely visual, like $lib/juice: nothing here touches score math, which the
// leaderboard server re-checks. Each mode keeps its own run state and calls
// feelAfterRound() when a round ends; <RunHud> shows the result.

import { popScore } from '$lib/juice';
import { get } from 'svelte/store';
import { coachTone } from '$lib/stores/progress';

const GOLD = '#f5c542';

/** Combo lengths that earn a callout, then every fifth after the last. */
const MILESTONES = [3, 5, 7, 10];

export function isComboMilestone(combo: number): boolean {
  return MILESTONES.includes(combo) || (combo > 10 && combo % 5 === 0);
}

export function comboMessage(combo: number, funny: boolean): string {
  if (!funny || combo < 5) return `${combo} in a row!`;
  if (combo < 10) return `${combo} in a row. Bro is cooking!`;
  return `${combo} in a row. The endgame is scared!`;
}

export function celebrateCombo(combo: number, funny: boolean): void {
  if (isComboMilestone(combo)) popScore(comboMessage(combo, funny), { big: true, color: GOLD, ttl: 1100 });
}

/** The in-run line. Hidden until two in a row, so a single correct answer does not flash it. */
export function streakRowLabel(count: number): string | null {
  return count >= 2 ? `${count} in a row` : null;
}

/** Puzzle Rush lights the flame once the run reaches three. */
export function streakFlame(count: number): boolean {
  return count >= 3;
}

export interface BestLine {
  state: 'first' | 'chasing' | 'tied' | 'beaten';
  text: string;
}

/**
 * Where the run stands against the record the player had when it started.
 * `bestAtStart` is captured at run start, because modes persist their best
 * after every round and the live record would otherwise move under the run.
 */
export function bestLine(score: number, bestAtStart: number): BestLine {
  if (bestAtStart <= 0) return { state: 'first', text: 'Best: —' };
  if (score > bestAtStart) return { state: 'beaten', text: `Best: ${score}` };
  if (score === bestAtStart) return { state: 'tied', text: `Best: ${bestAtStart}` };
  return { state: 'chasing', text: `Best: ${bestAtStart}` };
}

export interface FeelPop { text: string; big?: boolean; color: string }

export interface FeelState {
  combo: number;
  longest: number;
  /** Whether the "New best!" callout already fired this run. */
  beatAnnounced: boolean;
}

export const freshFeel = (): FeelState => ({ combo: 0, longest: 0, beatAnnounced: false });

/** The state after a round, plus the callouts to show for it. */
export function feelAfterRound(
  state: FeelState,
  round: { won: boolean; score: number; bestAtStart: number },
): { state: FeelState; pops: FeelPop[] } {
  const combo = round.won ? state.combo + 1 : 0;
  const pops: FeelPop[] = [];
  if (round.won && isComboMilestone(combo)) pops.push({ text: comboMessage(combo, get(coachTone) === 'funny'), big: true, color: GOLD });
  let beatAnnounced = state.beatAnnounced;
  if (!beatAnnounced && round.bestAtStart > 0 && round.score > round.bestAtStart) {
    beatAnnounced = true;
    pops.push({ text: 'New best!', big: true, color: GOLD });
  }
  return { state: { combo, longest: Math.max(state.longest, combo), beatAnnounced }, pops };
}

/** Shows callouts one after another, after the round's own "+score" pop. */
export function playFeel(pops: readonly FeelPop[]): void {
  pops.forEach((pop, index) => {
    setTimeout(() => popScore(pop.text, { big: pop.big, color: pop.color, ttl: 1100 }), 380 + index * 420);
  });
}
