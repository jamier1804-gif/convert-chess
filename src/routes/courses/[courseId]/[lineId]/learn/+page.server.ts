import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { findCatalogCourse, findCatalogLesson } from '$lib/server/lessonCatalog';
import { lessonMetaDescription, lessonSeoTitle } from '$lib/seo/lessonSeo';
import { publicLessonGuide } from '$lib/content/publicLessonGuides';
import { LUCENA_COURSE_ID, LUCENA_LESSON_SLUG, lucenaPracticeEnabled } from '$lib/server/lucenaPractice';
import { lessonExampleCount } from '$lib/server/protectedLessonContent';
import { skillForLesson } from '$lib/levels';
import { convertItCount, holdTheDrawCount, puzzleCount, safeOrBlunderCount } from '$lib/server/courseArcade';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
  // This response contains only the intentionally public catalogue. The
  // protected move tree is fetched separately after server authorization.
  setHeaders({ 'cache-control': 'public, max-age=0, s-maxage=3600' });

  const catalogCourse = findCatalogCourse(params.courseId);
  if (!catalogCourse) throw error(404, 'Course not found');

  const found = findCatalogLesson(params.courseId, params.lineId);
  if (!found) throw redirect(307, `/courses/${encodeURIComponent(catalogCourse.course.id)}`);

  // Example count of every lesson in this lesson's course (journey skill),
  // so the Learn card can count the whole course, like the course card.
  const skillLessons = skillForLesson(params.courseId, params.lineId)?.skill.lessons ?? [];
  const courseExampleCounts: Record<string, number> = {};
  const skillExamples: Array<{ courseId: string; lessonId: string; title: string; examples: number }> = [];
  for (const ref of skillLessons) {
    const examples = Math.max(1, await lessonExampleCount(ref.courseId, ref.lessonId));
    courseExampleCounts[`${ref.courseId}.${ref.lessonId}`] = examples;
    const catalog = findCatalogLesson(ref.courseId, ref.lessonId);
    skillExamples.push({
      courseId: ref.courseId,
      lessonId: ref.lessonId,
      title: catalog?.lesson.title ?? ref.lessonId,
      examples,
    });
  }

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
    courseExampleCounts,
    skillExamples,
    // Convert It positions of this course's own (0: no tile).
    convertItCount: skillLessons.length > 0 ? convertItCount(skillForLesson(params.courseId, params.lineId)!.skill.id) : 0,
    safeOrBlunderCount: skillLessons.length > 0 ? safeOrBlunderCount(skillForLesson(params.courseId, params.lineId)!.skill.id) : 0,
    holdTheDrawCount: skillLessons.length > 0 ? holdTheDrawCount(skillForLesson(params.courseId, params.lineId)!.skill.id) : 0,
    puzzleCount: skillLessons.length > 0 ? puzzleCount(skillForLesson(params.courseId, params.lineId)!.skill.id) : 0,
    lessonIndex: found.lessonIndex,
    previousLesson: found.course.levels?.[found.lessonIndex - 1] ?? null,
    nextLesson: found.nextLesson,
    trackTitle: found.track.title,
    trackDescription: found.track.description,
    isFree: found.isFree,
    seoTitle: lessonSeoTitle(found.lesson),
    metaDescription: lessonMetaDescription(found.lesson),
    guide: publicLessonGuide(params.courseId, params.lineId),
    lucenaPracticeEnabled:
      params.courseId === LUCENA_COURSE_ID &&
      params.lineId === LUCENA_LESSON_SLUG &&
      lucenaPracticeEnabled(),
  };
};
