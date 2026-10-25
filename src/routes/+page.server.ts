import type { PageServerLoad } from './$types';
import { LEVELS } from '$lib/levels';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import { lessonExampleCount } from '$lib/server/protectedLessonContent';

export type LessonInfo = Record<string, { title: string; isFree: boolean; fen: string; orientation: 'white' | 'black'; examples: number }>;

// Home is the Journey catalog. Player-specific progress is hydrated in the
// browser; this cacheable payload only contains stable lesson previews.
export const load: PageServerLoad = async ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  const lessonInfo: LessonInfo = {};
  for (const level of LEVELS) {
    for (const skill of level.skills) {
      for (const ref of skill.lessons) {
        const found = findCatalogLesson(ref.courseId, ref.lessonId);
        if (!found) continue;
        const fen = found.lesson.startFen ?? '8/8/8/8/8/8/8/8 w - - 0 1';
        lessonInfo[`${ref.courseId}.${ref.lessonId}`] = {
          title: found.lesson.title,
          isFree: found.isFree,
          fen,
          orientation: fen.split(' ')[1] === 'b' ? 'black' : 'white',
          // Multi-example lessons show progress, and Premium ones a free preview.
          examples: await lessonExampleCount(ref.courseId, ref.lessonId),
        };
      }
    }
  }
  return { lessonInfo };
};
