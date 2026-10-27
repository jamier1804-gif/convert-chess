import type { PageServerLoad } from './$types';
import { LEVELS } from '$lib/levels';
import { lessonExampleCount } from '$lib/server/protectedLessonContent';

// Lessons counted the way the course library counts them: every example is
// one lesson (a one-position lesson is one). Only the count leaves the server.
export const load: PageServerLoad = async () => {
  let total = 0;
  for (const level of LEVELS) {
    for (const skill of level.skills) {
      for (const ref of skill.lessons) total += Math.max(1, await lessonExampleCount(ref.courseId, ref.lessonId));
    }
  }
  return { lessonTotal: total };
};
