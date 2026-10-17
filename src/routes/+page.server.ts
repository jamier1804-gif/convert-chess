import type { PageServerLoad } from './$types';
import { LEVELS } from '$lib/levels';
import { findCatalogLesson, lessonCatalog } from '$lib/server/lessonCatalog';
import { freeLessonsInOrder } from '$lib/courses/entitlements';

export interface HomeLevel {
  id: number;
  label: string;
  name: string;
  tagline: string;
  examLive: boolean;
  skills: { id: string; name: string; href: string | null }[];
}

export interface HomeSample { title: string; caption: string; href: string; fen: string; orientation: 'white' | 'black' }

// Lessons shown as real boards in the training preview.
const SAMPLES: { courseId: string; lessonId: string; caption: string }[] = [
  { courseId: 'pawn-endgame-fundamentals', lessonId: 'opposition-white-to-move', caption: 'Learn it: guided, move by move.' },
  { courseId: 'rook-endgames', lessonId: 'rook-lucena-1', caption: 'Apply it: convert against a defender that never errs.' },
  { courseId: 'rook-endgames', lessonId: 'rook-philidor-1', caption: 'Master it: hold the draw in a level challenge.' },
];

export const load: PageServerLoad = ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  const levels: HomeLevel[] = LEVELS.map((level) => ({
    id: level.id,
    label: level.label,
    name: level.name,
    tagline: level.tagline,
    examLive: level.examLive,
    skills: level.skills.map((skill) => {
      const first = skill.lessons[0];
      const found = first ? findCatalogLesson(first.courseId, first.lessonId) : null;
      return { id: skill.id, name: skill.name, href: found ? `/courses/${first.courseId}/${first.lessonId}/learn` : null };
    }),
  }));
  const samples: HomeSample[] = SAMPLES.flatMap((sample) => {
    const found = findCatalogLesson(sample.courseId, sample.lessonId);
    const fen = found?.lesson.startFen;
    return found && fen ? [{
      title: found.lesson.title, caption: sample.caption, fen,
      href: `/courses/${sample.courseId}/${sample.lessonId}/learn`,
      orientation: fen.split(' ')[1] === 'b' ? 'black' as const : 'white' as const,
    }] : [];
  });
  return { levels, samples, freeLessonHref: freeLessonsInOrder(lessonCatalog())[0]?.href ?? '/journey' };
};
