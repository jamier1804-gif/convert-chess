import type { PageServerLoad } from './$types';
import { LEVELS, ratingGuideText } from '$lib/levels';
import { findCatalogLesson } from '$lib/server/lessonCatalog';

export interface LevelCard {
  id: number;
  name: string;
  ratingGuide: string;
  summary: string;
  isFree: boolean;
  available: boolean;
  lessons: { title: string; href: string }[];
}

export const load: PageServerLoad = ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  const levels: LevelCard[] = LEVELS.map((level) => ({
    id: level.id,
    name: level.name,
    ratingGuide: ratingGuideText(level),
    summary: level.summary,
    isFree: level.isFree,
    available: level.available,
    lessons: level.lessons.flatMap((ref) => {
      const found = findCatalogLesson(ref.courseId, ref.lessonId);
      return found ? [{ title: found.lesson.title, href: `/courses/${ref.courseId}/${ref.lessonId}/learn` }] : [];
    }),
  }));
  return { levels };
};
