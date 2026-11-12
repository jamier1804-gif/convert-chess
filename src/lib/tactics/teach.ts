// Taught lessons: the scripted, engine-checked part of a Tactics, Openings or Strategy lesson that comes before the
// practice puzzles. The data is built by scripts/build-teach.mjs from scripts/tactics/lessons/<course>.mjs and lives on
// the server (src/lib/server/teachFiles.ts); the browser fetches it through fetchTaught.

import { Chess } from 'chess.js';
import { authedFetch } from '$lib/authedFetch';

export type TeachColor = 'green' | 'red' | 'blue' | 'yellow';

export interface TeachVisuals {
  arrows: { from: string; to: string; color: TeachColor }[];
  squares: { square: string; color: TeachColor }[];
  note?: string;
}

export interface TeachMove { uci: string; san: string }

export interface TeachStep {
  /** The position the learner moves in. */
  fen: string;
  /** The move the lesson teaches. */
  uci: string;
  san: string;
  /** Said before the move (a test scene says it after, since the learner finds the move alone). */
  text: string[];
  /** Said after the move has been played, in an experiment that fails. */
  after: string[];
  visuals: TeachVisuals;
  /** The opponent's scripted answer. */
  reply?: TeachMove & { fen: string };
  fenAfter: string;
  /** A move the lesson means to fail: the learner is asked to play it and sees why it does not work. */
  flawed?: true;
  /** Every move as good as `uci`, so a good move is never called wrong. */
  accepted?: string[];
  /** Tempting wrong moves, each played out with its own explanation. */
  refutations?: Record<string, { text: string[]; reply?: TeachMove }>;
  hint?: string;
}

export interface TeachScene {
  id: string;
  /** 'experiment' plays a mistake, 'lesson' explains the move, 'test' leaves the learner to find it. */
  role: 'lesson' | 'experiment' | 'test';
  title?: string;
  ask: string[];
  steps: TeachStep[];
  done: string[];
}

export interface TeachLesson {
  intro: string[];
  scenes: TeachScene[];
  takeaway: string[];
}

/** A position as the board and the side to move: the same position whatever the move counters say. */
const positionKey = (fen: string) => fen.split(' ').slice(0, 2).join(' ');

/**
 * The practice puzzles without the positions the taught part already used: a lesson's examples are often taken from
 * the same pool, and meeting one again in the practice tests memory, not the idea. A puzzle is checked before and after
 * its opening move (the learner sees the position after it).
 */
export function withoutTaught<T extends { fen: string; moves: string[] }>(puzzles: T[], taught: TeachLesson | null): T[] {
  if (!taught) return puzzles;
  const seen = new Set<string>();
  for (const scene of taught.scenes) for (const step of scene.steps) {
    seen.add(positionKey(step.fen));
    seen.add(positionKey(step.fenAfter));
    if (step.reply) seen.add(positionKey(step.reply.fen));
  }
  return puzzles.filter((p) => {
    if (seen.has(positionKey(p.fen))) return false;
    try {
      const game = new Chess(p.fen);
      const first = p.moves[0];
      game.move({ from: first.slice(0, 2), to: first.slice(2, 4), promotion: first[4] });
      return !seen.has(positionKey(game.fen()));
    } catch {
      return true;
    }
  });
}

export type TaughtResult =
  /** Open; `lesson` is null when it has no taught part (the practice alone). `allowance`: a free account's daily lessons. */
  | { status: 'ok'; lesson: TeachLesson | null; allowance?: { used: number; limit: number } }
  /** A Premium lesson, and the asker is a guest (sign in for the daily lessons) or not Premium. */
  | { status: 'locked'; reason: 'signin' | 'premium' }
  /** A free account past today's Premium lessons. */
  | { status: 'limit' }
  /** No taught part: the lesson is the practice puzzles alone. */
  | { status: 'none' }
  | { status: 'error' };

/**
 * The taught part of a lesson, from the server. Lessons are not bundled into the page: a Premium one is only sent after
 * the server has checked the session, so a free account gets `locked` and no lesson content.
 */
export async function fetchTaught(courseId: string, lessonId: string, free: boolean): Promise<TaughtResult> {
  try {
    const url = `/api/learn/taught/${encodeURIComponent(courseId)}/${encodeURIComponent(lessonId)}`;
    const response = free ? await fetch(url) : await authedFetch(url);
    if (response.status === 403) return { status: 'locked', reason: (await response.text()).includes('Sign in') ? 'signin' : 'premium' };
    if (response.status === 429) return { status: 'limit' };
    if (response.status === 404) return { status: 'none' };
    if (!response.ok) return { status: 'error' };
    const body = await response.json();
    return { status: 'ok', lesson: (body.lesson ?? null) as TeachLesson | null, allowance: body.allowance };
  } catch {
    return { status: 'error' };
  }
}
