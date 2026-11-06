import type { PageServerLoad } from './$types';
import { LEVELS } from '$lib/levels';
import { isFreeSkill } from '$lib/courses/entitlements';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import { lessonExampleCount } from '$lib/server/protectedLessonContent';
import { MASTERY_SETS } from '$lib/journey/masterySets';

export interface HomeLesson { courseId: string; lessonId: string; examples: number; isFree: boolean }
export interface HomeCourse {
  id: string;
  title: string;
  description: string;
  startFen: string;
  /** Free in full; every other course is Premium in full. */
  free: boolean;
  /** Positions in the course's Mastery Test (the same total the lesson page shows). */
  masteryTotal: number;
  lessons: HomeLesson[];
}
export interface HomeLevel { id: number; label: string; name: string; courses: HomeCourse[] }
export type HomePageData = { levels: HomeLevel[] };

// The 1000 Elo "Essential Mates" chapter is not part of the catalogue.
const HIDDEN_LEVEL = 1000;

// Home is the course catalogue: every skill is its own course (Queen
// Checkmate, The Lucena Position, …), grouped by Elo level. Player progress
// is hydrated in the browser; this cacheable payload is only stable listings.
export const load: PageServerLoad = async ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  const levels: HomeLevel[] = [];
  for (const level of LEVELS) {
    if (level.id === HIDDEN_LEVEL) continue;
    const courses: HomeCourse[] = [];
    for (const skill of level.skills) {
      const lessons: HomeLesson[] = [];
      let first: ReturnType<typeof findCatalogLesson> = null;
      for (const ref of skill.lessons) {
        const found = findCatalogLesson(ref.courseId, ref.lessonId);
        if (!found) continue;
        first ??= found;
        lessons.push({
          courseId: ref.courseId,
          lessonId: ref.lessonId,
          examples: Math.max(1, await lessonExampleCount(ref.courseId, ref.lessonId)),
          isFree: found.isFree,
        });
      }
      if (!first) continue;
      courses.push({
        id: skill.id,
        title: skill.name,
        description: first.lesson.description,
        startFen: first.lesson.startFen ?? '8/8/8/8/8/8/8/8 w - - 0 1',
        free: isFreeSkill(skill.id),
        masteryTotal: MASTERY_SETS[skill.id]?.length || 3,
        lessons,
      });
    }
    if (courses.length) levels.push({ id: level.id, label: level.label, name: level.name, courses });
  }
  return { levels } satisfies HomePageData;
};
