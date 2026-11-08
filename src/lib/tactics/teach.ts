// Taught lessons: the scripted, engine-checked part of a Tactics lesson that
// comes before the practice puzzles. The data is built by
// scripts/build-teach.mjs from scripts/tactics/lessons/<course>.mjs; nothing
// here is written by hand.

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

interface TeachFile { course: string; lessons: Record<string, TeachLesson> }

// One file per course, built by scripts/build-teach.mjs.
const built = import.meta.glob<{ default: TeachFile }>('./teach/*.json', { eager: true });
export const TEACH_FILES: Record<string, TeachFile> = Object.fromEntries(
  Object.values(built).map((m) => [m.default.course, m.default]),
);

/** The taught part of a lesson, if it has one. */
export const teachLesson = (courseId: string, lessonId: string): TeachLesson | null =>
  TEACH_FILES[courseId]?.lessons[lessonId] ?? null;
