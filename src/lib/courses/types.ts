// Course data shape — matches the JSON scripts/courses/*.mjs generates into
// static/tracks.json and static/courses/*.json exactly. No hand-authored
// course JSON; this type exists so the app and the generator agree on the
// contract.
//
// Hierarchy: Track (a grouping heading on the homepage, e.g. "Rook Endgame
// Essentials" — not a page of its own, just a section label + ordering)
// -> Course (one technique, e.g. "The Lucena Position", target 10-15 lines)
// -> Line (a genuinely distinct situation within that technique — a
//    different defensive try, a different starting setup, a pawn file
//    where the method changes) -> Variant (the same line shifted/mirrored
//    on the board; randomized Practice starting positions, NOT separate
//    lines).

export type Side = 'white' | 'black';
export type LineResult = 'win' | 'draw';

// static/tracks.json: the full track registry the homepage reads.
export interface TracksFile {
  tracks: Track[];
}

export interface Track {
  id: string;
  title: string;
  description: string;
  courses: CourseListing[];
}

// One entry in a track's course list. `available: false` courses have no
// JSON yet and render as "coming soon" — everything past `available` is
// optional until the course is actually generated.
export interface CourseListing {
  id: string;
  title: string;
  description: string;
  available: boolean;
  // Planned lesson titles for an unavailable course. These let the homepage
  // show the approved syllabus before any positions have been generated.
  lessons?: string[];
  // Lightweight homepage metadata generated from the full course JSON.
  // Unavailable courses do not have either field yet.
  startFen?: string;
  lineIds?: string[];
}

export interface Course {
  id: string;
  trackId: string;
  title: string;
  description: string;
  // Ordered subset shown as guided Learn levels. Any remaining lines stay
  // available as additional positions in Course Practice.
  learnLineIds?: string[];
  // Ordered Line ids forming ONE seamless multi-scene lesson: distinct
  // starting positions (not reachable from one another by legal moves)
  // chained with no level-select screen and no per-scene "Level N
  // Complete!" stop. The first id must equal learnLineIds[0] — that's the
  // only line a learner can navigate to directly; the rest live only in
  // `lines` and are reached by the learn page swapping positions in place.
  // See src/routes/courses/[courseId]/[lineId]/learn/+page.svelte's
  // sequence-mode branch. Undefined for every other (single-scene) course.
  sequenceLineIds?: string[];
  // Shown instead of the generic "Level N Complete!" heading when a
  // sequence's last line finishes. Falls back to `${title} Complete!`.
  completionTitle?: string;
  lines: Line[];
}

export interface Line {
  id: string;
  name: string;
  techniqueSummary: string;
  // Explicit teaching overlays for positions whose copy refers to key
  // squares without spelling out algebraic coordinates.
  keySquares?: string[];
  // Optional lesson-specific takeaway shown after the final move. Most
  // lessons use the standard completion message, but concept introductions
  // can use this to name and explain the position the learner just reached.
  completionText?: string;
  // Why this line needs a different response than every other line in the
  // course — filled in by the line-planning stage, shown in the review
  // report for a human to sanity-check before generation.
  distinctnessNote: string;
  startFen: string;
  sideToMove: Side;
  expectedResult: LineResult;
  mainLine: MainLineStep[];
  planCheckpoints: PlanCheckpoint[];
  variants: Variant[];
}

export interface PlanCheckpoint {
  id: string;
  label: string;
  order: number;
}

export interface MainLineStep {
  ply: number;
  mover: Side;
  moveSan: string;
  moveUci: string;
  fenBefore: string;
  fenAfter: string;
  coachText?: string;
  // Optional plain-language action shown after the explanation. When absent,
  // coachText retains the legacy closing "Play <SAN>." instruction.
  coachPrompt?: string;
  checkpointId?: string;
  // Complete Syzygy-derived set of learner moves that preserve this line's
  // target result. Learn follows moveUci as its teaching line, but uses this
  // list to acknowledge other objectively correct moves instead of marking
  // them wrong.
  acceptedMoves?: string[];
  // Oracle-derived candidate moves at `fenBefore`, other than the one played.
  // `category` is the tablebase result (win/draw/loss/cursed-win/blessed-loss)
  // for the position reached after playing this alternative, from the
  // perspective of whoever is to move there. Populated only for steps a
  // generator script actually queried; never hand-invented. Lets coach text
  // name a specific tempting alternative by SAN while still being
  // fact-checked (see scripts/courses/facts.mjs / verify.mjs).
  alternatives?: AlternativeMove[];
}

export interface AlternativeMove {
  san: string;
  uci: string;
  category: 'win' | 'draw' | 'loss' | 'cursed-win' | 'blessed-loss';
  checkmate?: boolean;
}

export interface Variant {
  id: string;
  fen: string;
  sideToMove: Side;
  expectedResult: LineResult;
  transform: string;
}
