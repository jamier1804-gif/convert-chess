// The four subjects the product teaches. The shell, the home tiles, the path
// pages and the colour system all read from this one list.
//
// `live` subjects have real courses behind them; the rest show "coming soon"
// placeholders until their content is built. Flip `live` when a subject ships.

export type SubjectId = 'tactics' | 'openings' | 'strategy' | 'endgames';

export interface Subject {
  id: SubjectId;
  name: string;
  /** Short line under the name on tiles. */
  tagline: string;
  /** One sentence for the subject page header. */
  blurb: string;
  /** Piece sprite used as the subject's icon (cburnett set). */
  piece: 'wN' | 'wP' | 'wB' | 'wK';
  live: boolean;
}

export const SUBJECTS: Subject[] = [
  { id: 'tactics', name: 'Tactics', tagline: 'Win material', blurb: 'Spot forks, pins and tricks, and win material from your opponent.', piece: 'wN', live: false },
  { id: 'openings', name: 'Openings', tagline: 'Start well', blurb: 'Get your pieces out, keep your king safe and know what you are playing for.', piece: 'wP', live: false },
  { id: 'strategy', name: 'Strategy', tagline: 'Plan ahead', blurb: 'Improve your pieces, understand pawn structure and always have a plan.', piece: 'wB', live: false },
  { id: 'endgames', name: 'Endgames', tagline: 'Win & hold endings', blurb: 'Convert winning positions and save the ones that look lost.', piece: 'wK', live: true },
];

export const isSubjectId = (value: unknown): value is SubjectId => SUBJECTS.some((s) => s.id === value);

/**
 * Subjects with rating-test content, which are the ones that can be given a
 * level. `live` is about courses; this is about being measurable, and a
 * subject only joins once its test positions and their dealer exist
 * (see startRatingTest). Until the list has more than endgames, rating
 * queries need no subject filter: ratingSubjects.test.ts fails the moment
 * one is added, as a reminder to add it.
 */
export const RATED_SUBJECTS: readonly SubjectId[] = ['endgames'];
export const DEFAULT_RATED_SUBJECT: SubjectId = 'endgames';
export const isRatedSubject = (id: SubjectId): boolean => RATED_SUBJECTS.includes(id);

export const subjectById = (id: string): Subject | undefined => SUBJECTS.find((s) => s.id === id);

/** A placeholder course card for a subject with no content yet. Never links anywhere. */
export interface PlaceholderCourse {
  id: string;
  subject: SubjectId;
  title: string;
  description: string;
  fen: string;
}

// Titles and positions are stand-ins for layout only; replace with real courses.
export const PLACEHOLDER_COURSES: PlaceholderCourse[] = [
  { id: 'ph-tactics-1', subject: 'tactics', title: 'Course title', description: 'One sentence on the skill this course teaches.', fen: '6k1/5ppp/8/3q4/4N3/8/5PPP/6K1 w - - 0 1' },
  { id: 'ph-tactics-2', subject: 'tactics', title: 'Course title', description: 'One sentence on the skill this course teaches.', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4' },
  { id: 'ph-openings-1', subject: 'openings', title: 'Course title', description: 'One sentence on the skill this course teaches.', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2' },
  { id: 'ph-openings-2', subject: 'openings', title: 'Course title', description: 'One sentence on the skill this course teaches.', fen: 'rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 1 2' },
  { id: 'ph-strategy-1', subject: 'strategy', title: 'Course title', description: 'One sentence on the skill this course teaches.', fen: 'r1bq1rk1/ppp2ppp/2n1pn2/3p4/3P4/2N1PN2/PPP2PPP/R1BQ1RK1 w - - 0 1' },
  { id: 'ph-strategy-2', subject: 'strategy', title: 'Course title', description: 'One sentence on the skill this course teaches.', fen: 'r4rk1/pp3ppp/2p1bn2/q7/3P4/2N1B3/PP2QPPP/R4RK1 w - - 0 1' },
];
