// Lesson Challenge data shape — matches the JSON that
// scripts/challenges/build-lesson-challenges.mjs writes to
// content/challenges/<courseId>.json. No hand-authored challenge JSON: every
// verdict, accepted move and result here is computed by that build from the
// tablebase, which refuses to write a file if any authored claim is false.
//
// A challenge is a short, fixed set of drills for ONE lesson. Each drill uses
// the mechanics of one arcade mode (kind = that mode's GameKey) on positions
// from the lesson — without the arcade's clocks, lives or scoring: retries
// are unlimited and the result is how many were solved first time.

import type { Side } from '$lib/courses/types';

export type ChallengeResult = 'win' | 'draw' | 'loss';

interface ItemBase {
  id: string;
  fen: string;
  // The instruction shown above the board.
  prompt: string;
  // Shown once the drill is solved: why the answer is right.
  explanation: string;
  // Shown when the learner gets it wrong, before they retry.
  failText: string;
}

// Safe or Blunder: a proposed move is shown; call it. A blunder must then be
// punished by playing one of the refuting side's moves that wins (or holds)
// what the blunder gave away.
export interface SafeOrBlunderItem extends ItemBase {
  kind: 'safe-or-blunder';
  // The side making the proposed move (board orientation for the call).
  moverSide: Side;
  proposedMove: string;
  // Computed by the build: does the proposed move change the result?
  verdict: 'safe' | 'blunder';
  // Only for a blunder: the refuting side's moves that punish it (all of
  // them, computed by the build) and the one "Show me" draws. Null for a
  // safe move, and for a blunder that ends the game outright (stalemate).
  refutation: { accepted: string[]; solution: string; failText: string } | null;
}

// Convert It: you're winning — play it out against a perfect defender. One
// move that lets the win slip ends the attempt; retry from just before it.
// Mate Rush is the same mechanic for the checkmate lessons: mate a lone king
// that defends as long as possible (goal is always 'checkmate'), within a
// move cap that only efficient technique fits.
export interface ConvertItem extends ItemBase {
  kind: 'convert-it' | 'mate-rush';
  learnerSide: Side;
  // Always 'win'. Computed by the build.
  result: ChallengeResult;
  // promote   — promote with the win intact (the lesson's goal for pawn
  //             endings; mating with the new queen is another lesson's skill)
  // bare-king — win the opponent's last pawn or piece with the win intact
  //             (queen against pawn: the mate itself is another lesson)
  // checkmate — deliver mate, as in the arcade mode
  goal: 'promote' | 'bare-king' | 'checkmate';
  // Safety cap: reaching it without the goal means no progress was made.
  maxLearnerMoves: number;
}

// Hold the Draw: it's a draw — survive `surviveMoves` of your own moves (or
// reach a dead draw sooner). One losing move ends the attempt and shows the
// move that held.
//   trickiest        — the attacker, like the arcade mode's, picks among its
//                      best moves the one that leaves the fewest holding replies
//   prefer-pawn-push — the attacker pushes its pawn whenever that keeps its
//                      best result, so a Rule of the Square race is a race
export interface HoldItem extends ItemBase {
  kind: 'hold-the-draw';
  learnerSide: Side;
  // Always 'draw'. Computed by the build.
  result: ChallengeResult;
  surviveMoves: number;
  attacker: 'trickiest' | 'prefer-pawn-push';
}

export type PlayItem = ConvertItem | HoldItem;
export type ChallengeItem = SafeOrBlunderItem | PlayItem;

export interface LessonChallenge {
  // Learn-level id this challenge follows (a Course's learnLineIds entry).
  lessonId: string;
  title: string;
  intro: string;
  items: ChallengeItem[];
  verified: 'tablebase';
}

export interface ChallengeFile {
  courseId: string;
  challenges: Record<string, LessonChallenge>;
}
