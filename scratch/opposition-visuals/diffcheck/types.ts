// Course data shape — matches the JSON scripts/courses/*.mjs generates into
// static/lesson-catalog.json and content/courses/*.json exactly. No hand-authored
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

// static/lesson-catalog.json: the full track registry the homepage reads.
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
  lines: Line[];
}

export interface Line {
  id: string;
  name: string;
  techniqueSummary: string;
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
  checkpointId?: string;
}

export interface Variant {
  id: string;
  fen: string;
  sideToMove: Side;
  expectedResult: LineResult;
  transform: string;
}
