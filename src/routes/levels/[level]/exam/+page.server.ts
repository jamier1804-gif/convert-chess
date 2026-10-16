import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { levelById, examPlan } from '$lib/levels';
import { findCatalogLesson } from '$lib/server/lessonCatalog';

export const load: PageServerLoad = ({ params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const level = levelById(Number(params.level));
  if (!level) throw error(404, 'Level not found');
  return {
    level: {
      id: level.id,
      label: level.label,
      name: level.name,
      examLive: level.examLive,
      plan: examPlan(level),
      skills: level.skills.map((skill) => ({
        id: skill.id,
        name: skill.name,
        lessons: skill.lessons.flatMap((ref) => {
          const found = findCatalogLesson(ref.courseId, ref.lessonId);
          return found ? [{ title: found.lesson.title, href: `/courses/${ref.courseId}/${ref.lessonId}/learn` }] : [];
        }),
      })),
    },
  };
};
