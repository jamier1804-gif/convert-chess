/**
 * Endgame levels: the main way into the site. Each level groups existing
 * lessons and the practice-position themes that test them.
 *
 * `ratingGuide` is a rough guide to who the level suits. It is never a
 * measured rating and must be shown labelled as a rough guide.
 */

/** Tags for the generated practice positions a level draws on. */
export type PositionTag = 'lucena' | 'philidor';

export interface LessonRef {
  courseId: string;
  lessonId: string;
}

export interface Level {
  id: number;
  name: string;
  ratingGuide: string;
  /** One-sentence summary for the level card. */
  summary: string;
  lessons: LessonRef[];
  /** Practice-position tags this level serves. */
  positionTags: PositionTag[];
  isFree: boolean;
  /** The level has real content; the others show as "coming soon". */
  available: boolean;
}

export const ROUGH_GUIDE_LABEL = 'Rough guide';

const lesson = (courseId: string, lessonId: string): LessonRef => ({ courseId, lessonId });

export const LEVELS: readonly Level[] = [
  {
    id: 1,
    name: 'Beginner',
    ratingGuide: 'under 800',
    summary: 'Basic mates and the rule of the square.',
    lessons: [
      lesson('basic-checkmates', 'queen-shrink-the-box'),
      lesson('basic-checkmates', 'rook-build-the-barrier'),
      lesson('basic-checkmates', 'two-rook-ladder'),
      lesson('basic-checkmates', 'queen-rook-ladder'),
      lesson('pawn-endgame-fundamentals', 'rule-of-the-square-box'),
    ],
    positionTags: [],
    isFree: true,
    available: false,
  },
  {
    id: 2,
    name: 'Novice',
    ratingGuide: '800–1100',
    summary: 'Opposition, pawn races and walking a pawn home.',
    lessons: [
      lesson('pawn-endgame-fundamentals', 'opposition-white-to-move'),
      lesson('pawn-endgame-fundamentals', 'promoting-passed-pawn-1'),
      lesson('pawn-endgame-fundamentals', 'pawn-race-1'),
    ],
    positionTags: [],
    isFree: true,
    available: false,
  },
  {
    id: 3,
    name: 'Improver',
    ratingGuide: '1100–1400',
    summary: 'Distant opposition, breakthroughs and the classic king-and-pawn draws.',
    lessons: [
      lesson('pawn-endgame-fundamentals', 'distant-opposition-1'),
      lesson('pawn-endgame-fundamentals', 'pawn-breakthroughs'),
      lesson('pawn-endgame-fundamentals', 'creating-passed-pawn-1'),
      lesson('advanced-pawn-endgames', 'pawn-draws-1'),
      lesson('advanced-pawn-endgames', 'rook-pawn-draws-1'),
      lesson('advanced-pawn-endgames', 'king-sixth-1'),
    ],
    positionTags: [],
    isFree: false,
    available: false,
  },
  {
    id: 4,
    name: 'Club',
    ratingGuide: '1400–1700',
    summary: 'King manoeuvres, outside passers and queen against pawn.',
    lessons: [
      lesson('advanced-pawn-endgames', 'outflank-round-1'),
      lesson('advanced-pawn-endgames', 'shoulder-check-1'),
      lesson('advanced-pawn-endgames', 'triangulation-tempo-1'),
      lesson('advanced-pawn-endgames', 'connected-pawns-1'),
      lesson('advanced-pawn-endgames', 'outside-passer-1'),
      lesson('advanced-pawn-endgames', 'reti-1'),
      lesson('queen-vs-pawn-endgames', 'queen-pawn-1'),
    ],
    positionTags: [],
    isFree: false,
    available: false,
  },
  {
    id: 5,
    name: 'Strong club',
    ratingGuide: '1700–2000',
    summary: 'The two rook endings everyone must know: win the Lucena, hold the Philidor.',
    lessons: [
      lesson('rook-endgames', 'rook-lucena-1'),
      lesson('rook-endgames', 'rook-philidor-1'),
    ],
    positionTags: ['lucena', 'philidor'],
    isFree: false,
    available: true,
  },
  {
    id: 6,
    name: 'Tournament',
    ratingGuide: '2000–2200',
    summary: 'Corresponding squares, queen against rook and bishop pawns, active rook defence.',
    lessons: [
      lesson('advanced-pawn-endgames', 'corresponding-squares-1'),
      lesson('queen-vs-pawn-endgames', 'queen-rook-pawn-1'),
      lesson('queen-vs-pawn-endgames', 'queen-bishop-pawn-1'),
      lesson('rook-endgames', 'rook-passive-1'),
      lesson('rook-endgames', 'rook-seventh-1'),
    ],
    positionTags: [],
    isFree: false,
    available: false,
  },
  {
    id: 7,
    name: 'Expert',
    ratingGuide: '2200–2400',
    summary: 'Minor-piece endings and harder rook endings.',
    lessons: [],
    positionTags: [],
    isFree: false,
    available: false,
  },
  {
    id: 8,
    name: 'Master path',
    ratingGuide: '2400+',
    summary: 'The endings strong players still get wrong.',
    lessons: [],
    positionTags: [],
    isFree: false,
    available: false,
  },
];

export function levelById(id: number): Level | null {
  return LEVELS.find((level) => level.id === id) ?? null;
}

/** "Rough guide: 1700–2000". Always label the guide; it is not a rating. */
export function ratingGuideText(level: Level): string {
  return `${ROUGH_GUIDE_LABEL}: ${level.ratingGuide}`;
}

export function levelForTag(tag: PositionTag): Level | null {
  return LEVELS.find((level) => level.positionTags.includes(tag)) ?? null;
}
