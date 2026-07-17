import type { Course } from '$lib/types';
import { kingPawnCourse } from './king-pawn';
import { rookEndgamesCourse } from './rook-endgames';
import { queenVsPawnCourse } from './queen-pawn';
import { bishopEndgamesCourse } from './bishopEndgames';
import { smotheredMateCourse } from './smotheredMate';
import { backrankMateCourse } from './backrankMate';
import { arabianMateCourse } from './arabianMate';
import { greekGiftCourse } from './greekGift';
import { discoveredAttackCourse } from './discoveredAttack';
import { forksCourse } from './forks';
import { pinsCourse } from './pins';

const coursesDatabase: Record<string, Course> = {
  "king-pawn": kingPawnCourse,
  "rook-endgames": rookEndgamesCourse,
  "queen-vs-pawn": queenVsPawnCourse,
  "bishop-endgames": bishopEndgamesCourse,
  "smothered-mate": smotheredMateCourse,
  "backrank-mate": backrankMateCourse,
  "arabian-mate": arabianMateCourse,
  "greek-gift": greekGiftCourse,
  "discovered-attack": discoveredAttackCourse,
  "forks": forksCourse,
  "pins": pinsCourse,
};

export function getCourse(courseId: string): Course | null {
  return coursesDatabase[courseId] || null;
}
