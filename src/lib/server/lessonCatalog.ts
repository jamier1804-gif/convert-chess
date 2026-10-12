import catalogJson from '../../../static/lesson-catalog.json';
import { freeLessonKeys, isFreeLesson } from '$lib/courses/entitlements';
import type { CourseLevelListing, CourseListing, Track, TracksFile } from '$lib/courses/types';

// This is the only lesson data intentionally shipped as a public asset.
// It contains catalogue copy and board previews, never playable move trees,
// coaching steps, accepted moves, refutations, or challenge answers.
const catalog = catalogJson as TracksFile;
const freeLessons = freeLessonKeys(catalog);

export interface CatalogLesson {
  track: Track;
  course: CourseListing;
  lesson: CourseLevelListing;
  lessonIndex: number;
  nextLesson: CourseLevelListing | null;
  isFree: boolean;
}

export function lessonCatalog(): TracksFile {
  return catalog;
}

export function findCatalogCourse(courseId: string): { track: Track; course: CourseListing } | null {
  for (const track of catalog.tracks) {
    const course = track.courses.find((candidate) => candidate.id === courseId);
    if (course) return { track, course };
  }
  return null;
}

export function findCatalogLesson(courseId: string, lessonId: string): CatalogLesson | null {
  const found = findCatalogCourse(courseId);
  if (!found?.course.available || !found.course.levels?.length) return null;

  const lessonIndex = found.course.levels.findIndex((candidate) => candidate.id === lessonId);
  if (lessonIndex < 0) return null;

  return {
    ...found,
    lesson: found.course.levels[lessonIndex],
    lessonIndex,
    nextLesson: found.course.levels[lessonIndex + 1] ?? null,
    isFree: isFreeLesson(freeLessons, courseId, lessonId),
  };
}
