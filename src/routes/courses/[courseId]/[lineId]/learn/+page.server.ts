import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { findCatalogCourse, findCatalogLesson } from '$lib/server/lessonCatalog';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });

  const catalogCourse = findCatalogCourse(params.courseId);
  if (!catalogCourse) throw error(404, 'Course not found');

  const found = findCatalogLesson(params.courseId, params.lineId);
  if (!found) throw redirect(307, `/#${encodeURIComponent(catalogCourse.track.id)}`);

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
    nextLesson: found.nextLesson,
  };
};
