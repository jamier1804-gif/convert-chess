import type { PageServerLoad } from './$types';
import { LEVELS } from '$lib/levels';
import { findCatalogLesson } from '$lib/server/lessonCatalog';

export type LessonInfo = Record<string, { title: string; isFree: boolean }>;

// The journey page itself is the same for everyone; each player's progress
// is loaded in the browser (lesson progress is local + synced, exams and
// skill evidence come from /api/journey/progress).
export const load: PageServerLoad = ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  const lessonInfo: LessonInfo = {};
  for (const level of LEVELS) {
    for (const skill of level.skills) {
      for (const ref of skill.lessons) {
        const found = findCatalogLesson(ref.courseId, ref.lessonId);
        if (found) lessonInfo[`${ref.courseId}.${ref.lessonId}`] = { title: found.lesson.title, isFree: found.isFree };
      }
    }
  }
  return { lessonInfo };
};
