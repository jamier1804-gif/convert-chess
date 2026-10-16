import type { PageServerLoad } from './$types';
import { LEVELS } from '$lib/levels';
import { findCatalogLesson } from '$lib/server/lessonCatalog';
import { hasProtectedLessonChallenge } from '$lib/server/protectedLessonContent';

export interface PracticeSkill {
  id: string;
  name: string;
  /** Has validated positions for a graded "Prove it" session. */
  practisable: boolean;
  /** Lesson challenges for this skill: drills on the lesson's positions. */
  drills: { title: string; href: string; isFree: boolean }[];
}

export interface PracticeLevel { id: number; label: string; name: string; skills: PracticeSkill[] }

export const load: PageServerLoad = async ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  const levels: PracticeLevel[] = await Promise.all(LEVELS.filter((level) => level.skills.length).map(async (level) => ({
    id: level.id,
    label: level.label,
    name: level.name,
    skills: await Promise.all(level.skills.map(async (skill) => ({
      id: skill.id,
      name: skill.name,
      practisable: !!skill.examTheme,
      drills: (await Promise.all(skill.lessons.map(async (ref) => {
        const found = findCatalogLesson(ref.courseId, ref.lessonId);
        if (!found || !(await hasProtectedLessonChallenge(ref.courseId, ref.lessonId))) return null;
        return { title: found.lesson.title, href: `/courses/${ref.courseId}/${ref.lessonId}/practice`, isFree: found.isFree };
      }))).filter((drill): drill is NonNullable<typeof drill> => drill !== null),
    }))),
  })));
  return { levels };
};
