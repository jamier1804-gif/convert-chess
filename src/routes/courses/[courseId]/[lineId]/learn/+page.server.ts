import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { findCatalogCourse, findCatalogLesson } from '$lib/server/lessonCatalog';
import { lessonMetaDescription, lessonSeoTitle } from '$lib/seo/lessonSeo';
import { publicLessonGuide } from '$lib/content/publicLessonGuides';
import { levelsEnabled } from '$lib/server/flags';
import { approvedCount } from '$lib/server/practicePositions';
import { PRACTICE_SESSION_SIZE, themeForLesson } from '$lib/practice/themes';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
  // This response contains only the intentionally public catalogue. The
  // protected move tree is fetched separately after server authorization.
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });

  const catalogCourse = findCatalogCourse(params.courseId);
  if (!catalogCourse) throw error(404, 'Course not found');

  const found = findCatalogLesson(params.courseId, params.lineId);
  if (!found) throw redirect(307, `/#${encodeURIComponent(catalogCourse.track.id)}`);

  // A lesson with a practice theme links to its play-out once enough
  // positions have been approved by a reviewer.
  const theme = levelsEnabled() ? themeForLesson(params.courseId, params.lineId) : null;
  const practise = theme && (await approvedCount(theme.id)) >= PRACTICE_SESSION_SIZE
    ? { theme: theme.id, name: theme.name, goal: theme.goal }
    : null;

  // Only intentionally public catalogue fields are serialized into HTML.
  // Playable moves and coaching copy arrive later from the entitlement-
  // checked /api/lessons endpoint.
  return {
    course: {
      id: found.course.id,
      trackId: found.track.id,
      title: found.course.title,
      description: found.course.description,
      levels: found.course.levels ?? [],
    },
    lesson: found.lesson,
    lessonIndex: found.lessonIndex,
    previousLesson: found.course.levels?.[found.lessonIndex - 1] ?? null,
    nextLesson: found.nextLesson,
    trackTitle: found.track.title,
    trackDescription: found.track.description,
    isFree: found.isFree,
    seoTitle: lessonSeoTitle(found.lesson),
    metaDescription: lessonMetaDescription(found.lesson),
    guide: publicLessonGuide(params.courseId, params.lineId),
    practise,
  };
};
