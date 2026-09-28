// Generated data: static/course-review-flags.json is produced by
// verify/legality/generate_review_flags.py (T003/T003b/T003c), never
// hand-edited. Per line, it records what's actually illegal and where:
// Learn only ever plays startFen + mainLine, Practice only ever plays
// startFen + variants — a line with a bad variant but a fine startFen must
// stay available in Learn and only lose that one variant from Practice's
// pool, never the whole line. This module is the one place the running app
// reads that file — every route that could otherwise load a flagged
// position into the board goes through here instead of loading the FEN and
// finding out later.
//
// Fetched at runtime (same pattern as course JSON itself, see
// src/routes/courses/[courseId]/+page.ts) rather than statically imported,
// so it stays a plain served asset like every other file under static/.

interface FlaggedLine {
  lineId: string;
  // startFen or any mainLine position is illegal — Learn plays both of
  // those and nothing else, so this is exactly what should hide a line
  // from Learn.
  learnBlocked: boolean;
  learnBlockedReasons: string[];
  // A component of learnBlocked, tracked separately because Practice's
  // starting-position pool cares about startFen but not mainLine.
  startFenBlocked: boolean;
  // Indices into Line.variants[] that are illegal.
  blockedVariantIndices: number[];
  // No valid starting position remains for Practice at all
  // (startFenBlocked AND every variant also blocked, or no variants exist).
  practiceBlocked: boolean;
}

export interface ReviewFlagsManifest {
  checkedLines: number;
  checkedVariants: number;
  flaggedLineCount: number;
  flagged: Record<string, FlaggedLine[]>;
}

// `null` means the manifest could not be loaded — treated as "unknown",
// never as "nothing is flagged" (AGENTS.md rule 2: fail closed). Every
// function below hides/blocks on null rather than showing, because this
// file is the one thing standing between a shipped illegal position and
// the board.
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

function findFlagged(manifest: ReviewFlagsManifest, courseId: string, lineId: string): FlaggedLine | null {
  return manifest.flagged[courseId]?.find((l) => l.lineId === lineId) ?? null;
}

// For the course listing and Learn mode: does this line's startFen or
// mainLine make it unplayable in Learn? (Never true because of a variant —
// Learn never touches variants.)
export function isLineUnderReview(manifest: ReviewFlagsManifest | null, courseId: string, lineId: string): boolean {
  if (manifest === null) return true; // unknown → fail closed, hide it
  return findFlagged(manifest, courseId, lineId)?.learnBlocked ?? false;
}

// For Practice: is a specific variant (by its index in Line.variants[])
// illegal and so must be excluded from the random start-position pool?
export function isVariantBlocked(
  manifest: ReviewFlagsManifest | null,
  courseId: string,
  lineId: string,
  variantIndex: number,
): boolean {
  if (manifest === null) return true; // unknown → fail closed, exclude it
  return findFlagged(manifest, courseId, lineId)?.blockedVariantIndices.includes(variantIndex) ?? false;
}

export function isStartFenBlockedForPractice(
  manifest: ReviewFlagsManifest | null,
  courseId: string,
  lineId: string,
): boolean {
  if (manifest === null) return true; // unknown → fail closed, exclude it
  return findFlagged(manifest, courseId, lineId)?.startFenBlocked ?? false;
}

// Does this line have ANY valid starting position left for Practice
// (startFen or at least one variant)? False only when every option is
// exhausted — a line with one bad variant among several good ones is still
// available, just with a smaller pool.
export function isLineAvailableInPractice(
  manifest: ReviewFlagsManifest | null,
  courseId: string,
  lineId: string,
): boolean {
  if (manifest === null) return false; // unknown → fail closed, unavailable
  const entry = findFlagged(manifest, courseId, lineId);
  if (entry === null) return true; // not flagged at all → fully available
  return !entry.practiceBlocked;
}
