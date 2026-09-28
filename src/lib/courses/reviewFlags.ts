// Generated data: static/course-review-flags.json is produced by
// verify/legality/generate_review_flags.py (T003/T003b), never hand-edited.
// It lists every course line whose startFen OR any of whose
// Line.variants[].fen is illegal per verify/legality/checker.py's canonical
// docs/REJECTION_CODES.md reasons. This module is the one place the running
// app reads that file — every route that could otherwise load a flagged
// line into the board goes through here instead of loading the FEN and
// finding out later.
//
// Fetched at runtime (same pattern as course JSON itself, see
// src/routes/courses/[courseId]/+page.ts) rather than statically imported,
// so it stays a plain served asset like every other file under static/.

interface FlaggedLine {
  lineId: string;
  reasons: string[];
}

export interface ReviewFlagsManifest {
  checkedLines: number;
  checkedVariants: number;
  flaggedLineCount: number;
  flagged: Record<string, FlaggedLine[]>;
}

// `null` means the manifest could not be loaded — treated as "unknown",
// never as "nothing is flagged" (AGENTS.md rule 2: fail closed). Every
// isLineUnderReview/getFlaggedLineIds call below hides on null rather than
// showing, because this file is the one thing standing between a shipped
// illegal position and the board.
let cached: Promise<ReviewFlagsManifest | null> | null = null;

// Accepts SvelteKit's load-context `fetch` when called from a `load`
// function, or the global `fetch` from an `onMount` — same convention the
// course-JSON fetches already use elsewhere in this codebase.
export function loadReviewFlags(fetchFn: typeof fetch = fetch): Promise<ReviewFlagsManifest | null> {
  if (!cached) {
    cached = fetchFn('/course-review-flags.json')
      .then((res) => (res.ok ? (res.json() as Promise<ReviewFlagsManifest>) : null))
      .catch(() => null);
  }
  return cached;
}

export function isLineUnderReview(manifest: ReviewFlagsManifest | null, courseId: string, lineId: string): boolean {
  if (manifest === null) return true; // unknown → fail closed, hide it
  return manifest.flagged[courseId]?.some((l) => l.lineId === lineId) ?? false;
}

// `null` (manifest failed to load) is reported as "every line in this
// course" rather than an empty set, for the same fail-closed reason —
// callers that filter a queue or a listing by this set must end up hiding
// everything in the course, not nothing.
export function getFlaggedLineIds(
  manifest: ReviewFlagsManifest | null,
  courseId: string,
  allLineIds: string[],
): Set<string> {
  if (manifest === null) return new Set(allLineIds);
  return new Set(manifest.flagged[courseId]?.map((l) => l.lineId) ?? []);
}
