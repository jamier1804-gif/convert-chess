// Plays every shipped Convert It and Hold the Draw drill to the end against
// the live Lichess tablebase, through the same grade.ts rules, opponent
// choices and lookup client the practice page uses — proof that each drill
// can actually be completed within its move cap / survive target, by a
// perfect learner and by one choosing random correct moves.
// Network-dependent, so opt-in:
//   RUN_LIVE_TABLEBASE=1 npx vitest run src/lib/challenges/playthrough.live.test.ts
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { lookupPosition } from '$lib/courses/tablebase';
import { bestMoves, chooseTrickiestMove, convertGoalReached, countPosition, keepsResult, learnerResultAfterMove, movesKeeping, preferPawnPush } from './grade';
import type { TablebaseLookup } from '$lib/courses/tablebase';
import type { ChallengeFile, PlayItem } from './types';

const dir = resolve(process.cwd(), 'content/challenges');
const playItems: PlayItem[] = readdirSync(dir)
  .filter((name) => name.endsWith('.json'))
  .flatMap((name) => Object.values((JSON.parse(readFileSync(resolve(dir, name), 'utf8')) as ChallengeFile).challenges))
  .flatMap((challenge) => challenge.items.filter((item): item is PlayItem => item.kind !== 'safe-or-blunder'));

// The page shows "try again" when a lookup fails; the test just waits and
// retries, so Lichess rate limits can't fail it.
async function lookup(fen: string) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const result = await lookupPosition(fen, 8000);
    if (result) return result;
    await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
  }
  return null;
}

function seeded(seed: number) {
  return () => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed / 2 ** 31; };
}

type Ending = 'goal' | 'repetition' | 'cap';

// The page's rules exactly, including the repetition rule: a third
// repetition is a draw, so a learner only keeps a win with moves that don't
// repeat a position for the third time. Any move that loses the result
// fails the test outright — the learners here only pick result-keeping moves.
async function opponentMove(item: PlayItem, fen: string, tb: TablebaseLookup): Promise<string | null> {
  if (item.kind !== 'hold-the-draw') return bestMoves(tb)[0] ?? null;
  if (item.attacker === 'prefer-pawn-push') return preferPawnPush(fen, tb);
  return chooseTrickiestMove(fen, tb, item.result, lookup);
}

async function playOut(item: PlayItem, pick: (keeping: string[]) => string): Promise<{ ending: Ending; moves: string[] }> {
  const game = new Chess(item.fen);
  const moves: string[] = [];
  const seen = new Map<string, number>();
  countPosition(seen, item.fen);
  const wouldRepeat = (uci: string) => {
    const next = new Chess(game.fen());
    next.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return (seen.get(next.fen().split(' ').slice(0, 4).join(' ')) ?? 0) >= 2;
  };
  const cap = item.kind === 'hold-the-draw' ? item.surviveMoves : item.maxLearnerMoves;
  for (let learnerMoves = 0; learnerMoves < cap; learnerMoves++) {
    const here = await lookup(game.fen());
    if (!here) throw new Error(`lookup failed at ${game.fen()}`);
    const keeping = movesKeeping(here, item.result);
    const fresh = keeping.filter((uci) => !wouldRepeat(uci));
    const uci = pick(fresh.length ? fresh : keeping);
    const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    moves.push(move.san);
    const after = game.fen();
    const occurrences = countPosition(seen, after);
    const finished = game.isGameOver() || occurrences >= 3;
    const tb = finished ? null : await lookup(after);
    const result = learnerResultAfterMove(after, tb, occurrences);
    expect(result, `lookup failed after ${moves.join(' ')}`).not.toBeNull();
    if (occurrences >= 3 && item.result === 'win') return { ending: 'repetition', moves };
    expect(keepsResult(item.result, result!), `${moves.join(' ')} lost the ${item.result}`).toBe(true);
    if (item.kind !== 'hold-the-draw' ? convertGoalReached(item, after, !!move.promotion) : finished) return { ending: 'goal', moves };
    const reply = await opponentMove(item, after, tb!);
    expect(reply).not.toBeNull();
    moves.push(game.move({ from: reply!.slice(0, 2), to: reply!.slice(2, 4), promotion: reply![4] }).san);
    const repeated = countPosition(seen, game.fen()) >= 3;
    expect(game.isCheckmate()).toBe(false);
    if (game.isGameOver() || repeated) return { ending: item.result === 'draw' ? 'goal' : 'repetition', moves };
  }
  // Hold the Draw: surviving the target is the goal. Convert It: the cap.
  return { ending: item.kind === 'hold-the-draw' ? 'goal' : 'cap', moves };
}

describe.skipIf(!process.env.RUN_LIVE_TABLEBASE)('play items can be completed (live tablebase)', () => {
  for (const item of playItems) {
    it(`${item.id}: perfect learner reaches the goal`, async () => {
      const { ending, moves } = await playOut(item, (keeping) => keeping[0]);
      console.log(`${item.id} (best, ${moves.length} plies): ${moves.join(' ')}`);
      expect(ending).toBe('goal');
      // A Convert It cap leaves room for at least as many detours again.
      if (item.kind !== 'hold-the-draw') expect(Math.ceil(moves.length / 2) * 2).toBeLessThanOrEqual(item.maxLearnerMoves);
    }, 120_000);

    // A sensible-but-imperfect learner (mostly the best move, sometimes any
    // other correct one) must never lose the result — playOut fails the test
    // if it does. In Hold the Draw it must also survive. In Convert It and
    // Mate Rush, where nearly every move keeps the win, wandering long enough
    // to reach the move cap is exactly what the cap is there to stop, so it
    // is only reported; the perfect-learner test above guards the cap's room.
    it(`${item.id}: a learner who keeps the result never loses it`, async () => {
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const random = seeded(seed);
        // Mostly the best move, sometimes any other correct one.
        const { ending, moves } = await playOut(item, (keeping) => (random() < 0.7 ? keeping[0] : keeping[Math.floor(random() * keeping.length)]));
        console.log(`${item.id} (random ${seed}, ${ending}, ${moves.length} plies): ${moves.join(' ')}`);
        if (item.kind === 'hold-the-draw') expect(ending).toBe('goal');
      }
    }, 900_000);
  }
});
