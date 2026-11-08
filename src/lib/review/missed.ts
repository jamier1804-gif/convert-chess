// "You missed a fork": when the engine's preferred move in a position was a
// recognisable tactic, name it and point at the lesson that teaches it. The
// pattern checks are the same ones that vet the Tactics puzzles (detect.ts),
// run on the position before the player's move, so the sentence is a fact
// about the board, never a guess.
import { Chess } from 'chess.js';
import * as D from '$lib/tactics/detect';

export type MissedId = 'mate-in-one' | 'back-rank' | 'double-check' | 'discovered-check' | 'fork' | 'pin' | 'skewer' | 'discovered-attack';

export interface MissedTactic {
  id: MissedId;
  /** Short name for a chip or a list: "Fork". */
  label: string;
  /** The subject of its lesson, for "Learn forks". */
  topic: string;
  /** What the better move did, from the position. */
  note: string;
  /** The lesson that teaches it. */
  href: string;
}

/** What each pattern is called, and where to learn it, for lists that only have the id. */
export const MISSED_META: Record<MissedId, { label: string; topic: string; href: string }> = {
  'mate-in-one': { label: 'Mate in one', topic: 'mates in one', href: '/learn/tactics/back-rank/back-rank-1' },
  'back-rank': { label: 'Back-rank mate', topic: 'back-rank mates', href: '/learn/tactics/back-rank/back-rank-1' },
  'double-check': { label: 'Double check', topic: 'double checks', href: '/learn/tactics/discovered/double-check' },
  'discovered-check': { label: 'Discovered check', topic: 'discovered checks', href: '/learn/tactics/discovered/discovered-check' },
  fork: { label: 'Fork', topic: 'forks', href: '/learn/tactics/forks/knight-forks' },
  pin: { label: 'Pin', topic: 'pins', href: '/learn/tactics/pins-skewers/pin-to-king' },
  skewer: { label: 'Skewer', topic: 'skewers', href: '/learn/tactics/pins-skewers/skewers' },
  'discovered-attack': { label: 'Discovered attack', topic: 'discovered attacks', href: '/learn/tactics/discovered/discovered-attack' },
};

export const isMissedId = (value: unknown): value is MissedId => typeof value === 'string' && value in MISSED_META;

// Most specific first: a back-rank mate is also a mate, a double check is also a check.
const CHECKS: Array<{ id: MissedId; classify: D.Classifier; href?: string }> = [
  { id: 'back-rank', classify: D.backRankMate(1) },
  { id: 'mate-in-one', classify: D.checkmate },
  { id: 'double-check', classify: D.doubleCheck },
  { id: 'discovered-check', classify: D.discoveredCheck },
  { id: 'fork', classify: D.fork(['n']), href: '/learn/tactics/forks/knight-forks' },
  { id: 'fork', classify: D.fork(['p']), href: '/learn/tactics/forks/pawn-forks' },
  { id: 'fork', classify: D.fork(['q']), href: '/learn/tactics/forks/queen-forks' },
  { id: 'fork', classify: D.fork(['b', 'r']), href: '/learn/tactics/forks/bishop-rook-forks' },
  { id: 'pin', classify: D.pin(true), href: '/learn/tactics/pins-skewers/pin-to-king' },
  { id: 'pin', classify: D.pin(false), href: '/learn/tactics/pins-skewers/pin-to-piece' },
  { id: 'skewer', classify: D.skewer },
  { id: 'discovered-attack', classify: D.discoveredAttack },
];

/** The tactic the engine's best move was, if it was one. `fenBefore` has the mover to play. */
export function missedTactic(fenBefore: string, bestUci: string | null): MissedTactic | null {
  if (!bestUci || bestUci.length < 4) return null;
  for (const check of CHECKS) {
    try {
      const note = check.classify(new Chess(fenBefore), ['-', bestUci]);
      if (note) return { id: check.id, label: MISSED_META[check.id].label, topic: MISSED_META[check.id].topic, note, href: check.href ?? MISSED_META[check.id].href };
    } catch { /* an unreadable position or move: nothing to say */ }
  }
  return null;
}
