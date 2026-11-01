import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { skillById } from '$lib/levels';
import { findCatalogLesson } from '$lib/server/lessonCatalog';

export const load: PageServerLoad = ({ params, setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  const found = skillById(params.skillId);
  if (!found) throw error(404, 'Skill not found');
  return {
    skill: { id: found.skill.id, name: found.skill.name, practisable: !!found.skill.examTheme },
    level: { id: found.level.id, label: found.level.label, name: found.level.name },
    lessons: found.skill.lessons.flatMap((ref) => {
      const lesson = findCatalogLesson(ref.courseId, ref.lessonId);
      return lesson ? [{ courseId: ref.courseId, lessonId: ref.lessonId, title: lesson.lesson.title, href: `/courses/${ref.courseId}/${ref.lessonId}/learn` }] : [];
    }),
  };
};
