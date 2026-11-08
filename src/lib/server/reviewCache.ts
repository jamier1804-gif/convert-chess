// The review of a graded position (eval bar, move badges, "watch it play
// out"), built once and shared. The turn endpoint starts it the moment a
// position is graded, so by the time the board asks for it (a beat later)
// it's usually ready: building it can mean several Lichess lookups.
import { buildReview, type PositionReview } from '$lib/practice/review';
import { lookupMateInfo, lookupPracticeTablebase } from './practiceTablebase';
import { examPositionViews, lineOf, type ExamRow } from './levelExams';
import { isTacticId } from './ratingRounds';

const REVIEW_CACHE_MS = 2 * 60_000;
const cache = new Map<string, { at: number; review: Promise<PositionReview> }>();

/** The review of position `index`, built once per exam and position. */
export function reviewFor(exam: ExamRow, index: number, fallbackMoves: string[] = []): Promise<PositionReview> | null {
  const result = exam.results[String(index)];
  if (!result) return null;
  // A tactics round is a stored puzzle, not a tablebase position: there is no tablebase review of it.
  if (isTacticId(exam.positions[index]?.id ?? '')) return null;
  const key = `${exam.id}:${index}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < REVIEW_CACHE_MS) return hit.review;
  for (const [k, v] of cache) if (Date.now() - v.at >= REVIEW_CACHE_MS) cache.delete(k);
  const review = (async () => {
    const view = (await examPositionViews(exam)).find((position) => position.index === index);
    if (!view) throw new Error('position_not_found');
    const stored = lineOf(exam, index);
    return buildReview({
      fen: view.fen,
      sideToPlay: view.sideToPlay,
      // The line the server accepted; older sessions didn't store one.
      moves: stored.length ? stored : fallbackMoves,
      lookup: lookupPracticeTablebase,
      mateInfo: lookupMateInfo,
      // A solved position needs no "what happens next".
      continuationPlies: result.passed ? 0 : undefined,
    });
  })();
  cache.set(key, { at: Date.now(), review });
  review.catch(() => cache.delete(key));
  return review;
}
