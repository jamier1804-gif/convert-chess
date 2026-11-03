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

export type Side = "white" | "black";
// From the learner's side. 'loss' is the result of an experiment scene's
// final position (the learner deliberately tests a move that throws the
// result away) or of a losing-side demonstration.
export type LineResult = "win" | "draw" | "loss";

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
  // Planned lesson titles for an unavailable course. These let the homepage
  // show the approved syllabus before any positions have been generated.
  lessons?: string[];
  // Lightweight homepage metadata generated from the full course JSON.
  // Unavailable courses do not have either field yet.
  startFen?: string;
  lineIds?: string[];
  // One lightweight card summary per guided Learn level. This keeps the
  // homepage fast while allowing every level to be presented independently.
  levels?: CourseLevelListing[];
  // Levels on the roadmap that are not built yet; shown as shells on the homepage.
  plannedLessons?: string[];
}

export interface CourseLevelListing {
  id: string;
  title: string;
  description: string;
  startFen: string;
  // Number of playable examples in this lesson. A one-example lesson is
  // completely free; longer lessons let free players try example one.
  examples: number;
}

export interface Course {
  id: string;
  trackId: string;
  title: string;
  description: string;
  // Ordered subset shown as guided Learn levels. Any remaining lines stay
  // available as additional positions in Course Practice.
  learnLineIds?: string[];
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
  /** Original neutral copy, selected when the learner chooses Classic. */
  classicCompletionText?: string;
  /** Humorous alternate completion copy, selected when the learner chooses Funny. */
  funnyCompletionText?: string;
  // Why this line needs a different response than every other line in the
  // course — filled in by the line-planning stage, shown in the review
  // report for a human to sanity-check before generation.
  distinctnessNote: string;
  startFen: string;
  // The LEARNER's side, not necessarily the side to move in startFen — e.g.
  // opposition-black-to-move's learner is White even though Black moves first.
  sideToMove: Side;
  expectedResult: LineResult;
  mainLine: MainLineStep[];
  planCheckpoints: PlanCheckpoint[];
  variants: Variant[];
  // Chains several Lines into one compact Learn-page entry (e.g. several
  // pasted-PGN examples under one custom level): only set by
  // src/routes/courses/[courseId]/add-level — no generated course uses
  // these. When set, reaching the end of this Line's mainLine shows a
  // lightweight "Continue" instead of the full completion screen, as long
  // as sequenceIndex < sequenceCount; the Learn page finds the next member
  // via another Line in the same Course sharing this sequenceId with
  // sequenceIndex + 1. Only the first member (sequenceIndex === 1) should
  // ever appear in a Course's learnLineIds.
  sequenceId?: string;
  sequenceIndex?: number;
  sequenceCount?: number;
  // 'experiment' scenes have the learner test a move that fails on purpose.
  sceneRole?: "lesson" | "experiment";
  // Scenes Course Practice draws from, instead of each row's first scene.
  practiceEligible?: boolean;
  // Set by the build when every claim in the scene passed the tablebase gate.
  verified?: "tablebase";
  // Scripted opponent replies that knowingly throw away the defender's
  // result, keyed by ply and SAN. Only the build gate and tests read this;
  // the Learn page always just plays the scripted move.
  opponentMistakes?: Record<number, string>;
}

export type VisualColor = "green" | "blue" | "red" | "yellow";

export interface StepVisuals {
  arrows?: { from: string; to: string; color: VisualColor }[];
  squares?: { square: string; color: VisualColor }[];
  // One short line under the explanation saying what the colours mean.
  note?: string;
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
  /** Original neutral coaching copy, selected when the learner chooses Classic. */
  classicCoachText?: string;
  /** Humorous alternate coaching copy, selected when the learner chooses Funny. */
  funnyCoachText?: string;
  // Optional plain-language action shown after the explanation. When absent,
  // coachText retains the legacy closing "Play <SAN>." instruction.
  coachPrompt?: string;
  checkpointId?: string;
  // Complete Syzygy-derived set of learner moves that preserve this line's
  // target result. Learn follows moveUci as its teaching line, but uses this
  // list to acknowledge other objectively correct moves instead of marking
  // them wrong.
  acceptedMoves?: string[];
  // Legal learner moves the lesson calls instructively wrong, keyed by full UCI
  // (including promotion piece). Each one plays out on the board, shows its
  // explanation, then returns to this same decision.
  // A string is the explanation alone; with `reply`, the opponent's
  // punishing move is played before the explanation is shown.
  refutations?: Record<string, string | { text: string; reply: string }>;
  // Only on experiment-style steps: legal moves that are better than the
  // scene's test move (they keep a result the test move throws away), keyed
  // by full UCI. Never played; the learner is told so and returns to this
  // same decision.
  betterMoves?: Record<string, string>;
  // Authored hint stages, shown one per tap before the move arrow.
  hints?: string[];
  // Authored board overlay shown with this step's explanation. Colours:
  // green = the move, blue = support or control, red = threat or target,
  // yellow = a square to watch.
  visuals?: StepVisuals;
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
  category: "win" | "draw" | "loss" | "cursed-win" | "blessed-loss";
  checkmate?: boolean;
}

export interface Variant {
  id: string;
  fen: string;
  // The LEARNER's side, not necessarily the side to move in fen — see Line.sideToMove.
  sideToMove: Side;
  expectedResult: LineResult;
  transform: string;
}
