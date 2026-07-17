import type { Course } from '$lib/types';

import { kingPawnCourse } from './drills/king-pawn';
import { rookEndgamesCourse } from './drills/rook-endgames';
import { queenVsPawnCourse } from './drills/queen-pawn';
import { bishopEndgamesCourse } from './drills/bishopEndgames';
import { smotheredMateCourse } from './drills/smotheredMate';
import { backrankMateCourse } from './drills/backrankMate';
import { arabianMateCourse } from './drills/arabianMate';
import { greekGiftCourse } from './drills/greekGift';
import { discoveredAttackCourse } from './drills/discoveredAttack';
import { forksCourse } from './drills/forks';
import { pinsCourse } from './drills/pins';

function totalDrills(course: Course): number {
  return (course.levels ?? [])
    .filter(lvl => !lvl.id.endsWith('-practice'))
    .reduce((sum, lvl) => sum + (lvl.drills?.length ?? 0), 0);
}

// Progress is stored here until we have a real persistence layer
const progressMap: Record<string, number> = {};

const isNewMap: Record<string, boolean> = {
  'king-pawn': true,
  'smothered-mate': true,
};

const categoryMap: Record<string, string> = {
  // Checkmates
  'backrank-mate':  'Checkmates',
  'smothered-mate': 'Checkmates',
  'arabian-mate':   'Checkmates',

  // Tactics
  'forks':             'Tactics',
  'pins':              'Tactics',
  'discovered-attack': 'Tactics',
  'greek-gift':        'Tactics',

  // Endgames
  'king-pawn':       'Endgames',
  'bishop-endgames': 'Endgames',
  'rook-endgames':   'Endgames',
  'queen-vs-pawn':   'Endgames',
};

const allCourses: Course[] = [
  // Checkmates
  backrankMateCourse,
  smotheredMateCourse,
  arabianMateCourse,

  // Tactics
  forksCourse,
  pinsCourse,
  discoveredAttackCourse,
  greekGiftCourse,

  // Endgames
  kingPawnCourse,
  queenVsPawnCourse,
  bishopEndgamesCourse,
  rookEndgamesCourse,
];

// Courses available to free-tier users. Everything else is gated behind
// the Premium paywall. Keep in sync with the pricing-page comparison row
// ("Curriculum: King/Pawn & Queen endgames").
export const FREE_COURSE_IDS: ReadonlySet<string> = new Set([
  'king-pawn',
  'queen-vs-pawn',
]);

// Convenience predicate used by CourseCard + route gates.
export function isCourseLocked(courseId: string, isPremium: boolean): boolean {
  if (isPremium) return false;
  return !FREE_COURSE_IDS.has(courseId);
}

export const courses = allCourses.map(c => ({
  ...c,
  totalLines: totalDrills(c),
  progress: progressMap[c.id] ?? 0,
  isNew: isNewMap[c.id] ?? false,
  category: categoryMap[c.id] ?? 'Checkmates',
}));

export const encodeFenForChessboardImage = (fen: string) =>
  encodeURIComponent(fen).replaceAll('%2F', '/');

export const getBoardImage = (fen: string) =>
  `https://chessboardimage.com/${encodeFenForChessboardImage(fen)}.png`;
