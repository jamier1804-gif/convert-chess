import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { levelById, examPlan, LEVELS } from '$lib/levels';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import { hasProtectedLessonChallenge } from '$lib/server/protectedLessonContent';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const level = levelById(Number(params.level));
  if (!level) throw error(404, 'Level not found');
  const next = LEVELS.find((candidate) => candidate.id > level.id && candidate.skills.length > 0) ?? null;
  return {
    level: {
      id: level.id,
      label: level.label,
      name: level.name,
      challengeName: level.challengeName ?? `The ${level.label} Challenge`,
      examPitch: level.examPitch,
      examLive: level.examLive,
      plan: examPlan(level),
      skills: await Promise.all(level.skills.map(async (skill) => ({
        id: skill.id,
        name: skill.name,
        glyph: skill.glyph,
        lessons: (await Promise.all(skill.lessons.map(async (ref) => {
          const found = findCatalogLesson(ref.courseId, ref.lessonId);
          if (!found) return null;
          const drills = await hasProtectedLessonChallenge(ref.courseId, ref.lessonId);
          return {
            title: found.lesson.title,
            href: `/courses/${ref.courseId}/${ref.lessonId}/learn`,
            practiceHref: drills ? `/courses/${ref.courseId}/${ref.lessonId}/practice` : null,
          };
        }))).filter((lesson): lesson is NonNullable<typeof lesson> => lesson !== null),
      }))),
    },
    next: next ? { id: next.id, label: next.label, name: next.name } : null,
  };
};
