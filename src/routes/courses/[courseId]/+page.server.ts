import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { findCatalogCourse } from '$lib/server/lessonCatalog';
import { freeLessonKeys, isFreeLesson } from '$lib/courses/entitlements';
import { lessonCatalog } from '$lib/server/lessonCatalog';

function metaDescription(description: string): string {
  const suffix = ' Learn with interactive ConvertChess endgame lessons.';
  const available = 160 - suffix.length;
  const base = description.length <= available
    ? description
    : `${description.slice(0, available - 1).replace(/\s+\S*$/, '').replace(/[,:;.!?\s]+$/, '')}…`;
  return `${base}${suffix}`;
}

export const load: PageServerLoad = ({ params, setHeaders }) => {
  const found = findCatalogCourse(params.courseId);
  if (!found) throw error(404, 'Course not found');

  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });
  const freeLessons = freeLessonKeys(lessonCatalog());
  const lessons = (found.course.levels ?? []).map((lesson) => ({
    ...lesson,
    isFree: isFreeLesson(freeLessons, found.course.id, lesson.id),
  }));

  return {
    track: { id: found.track.id, title: found.track.title, description: found.track.description },
    course: found.course,
    lessons,
    seoTitle: `${found.course.title} Chess Course | ConvertChess`,
    metaDescription: metaDescription(found.course.description),
  };
};
