// The puzzle subjects (Tactics, Openings) and where to find a course or lesson
// in any of them. Course ids are unique across subjects, so a progress key of
// "<course>/<lesson>" never clashes.
import { PLANNED_TACTICS_COURSES, TACTICS_COURSES, lessonKey, type PuzzleSubject, type TacticsCourse } from './catalog';
import { OPENINGS_COURSES, PLANNED_OPENINGS_COURSES } from './openings';
import { PLANNED_STRATEGY_COURSES, STRATEGY_COURSES } from './strategy';

export { lessonKey };

export const PUZZLE_SUBJECTS: Record<PuzzleSubject, { courses: TacticsCourse[]; planned: { id: string; title: string }[] }> = {
  tactics: { courses: TACTICS_COURSES, planned: PLANNED_TACTICS_COURSES },
  openings: { courses: OPENINGS_COURSES, planned: PLANNED_OPENINGS_COURSES },
  strategy: { courses: STRATEGY_COURSES, planned: PLANNED_STRATEGY_COURSES },
};

export const isPuzzleSubject = (id: string): id is PuzzleSubject => id in PUZZLE_SUBJECTS;
export const ALL_PUZZLE_COURSES: TacticsCourse[] = Object.values(PUZZLE_SUBJECTS).flatMap((s) => s.courses);

export const tacticsCourse = (id: string) => ALL_PUZZLE_COURSES.find((c) => c.id === id);
export const tacticsLesson = (courseId: string, lessonId: string) => {
  const course = tacticsCourse(courseId);
  const lesson = course?.lessons.find((l) => l.id === lessonId);
  return course && lesson ? { course, lesson } : null;
};

/** Where a lesson lives. */
export const lessonHref = (course: TacticsCourse, lessonId: string) => `/learn/${course.subject}/${course.id}/${lessonId}`;
