import type { PageServerLoad } from './$types';
import { LEVELS } from '$lib/levels';
import { findCatalogLesson } from '$lib/server/lessonCatalog';

export interface LadderLevel {
  id: number;
  label: string;
  name: string;
  challengeName: string;
  summary: string;
  examLive: boolean;
  skills: { id: string; name: string; examined: boolean; lessons: { title: string; href: string }[] }[];
}

export const load: PageServerLoad = ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  const levels: LadderLevel[] = LEVELS.map((level) => ({
    id: level.id,
    label: level.label,
    name: level.name,
    challengeName: level.challengeName ?? `The ${level.label} Challenge`,
    summary: level.summary,
    examLive: level.examLive,
    skills: level.skills.map((skill) => ({
      id: skill.id,
      name: skill.name,
      examined: !!skill.examTheme,
      lessons: skill.lessons.flatMap((ref) => {
        const found = findCatalogLesson(ref.courseId, ref.lessonId);
        return found ? [{ title: found.lesson.title, href: `/courses/${ref.courseId}/${ref.lessonId}/learn` }] : [];
      }),
    })),
  }));
  return { levels };
};
