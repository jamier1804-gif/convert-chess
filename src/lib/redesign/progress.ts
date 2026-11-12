// Learner progress as the app shell shows it (rail, progress page, tiles).
// The layout hydrates this once from local progress and the server's graded
// results; pages only read it.

import { writable } from 'svelte/store';
import { readExamplesInProgress, readLineProgress, readResumeHref } from '$lib/courses/progress';
import { masteryEvidenceMatches } from '$lib/journey/masterySets';
import type { HomeCourse, HomeLevel } from './types';

export type CourseStats = { learned: number; learnedLessons: number };

export const courseStats = writable<Record<string, CourseStats>>({});
export const masteredBy = writable<Record<string, number>>({});
export const resumeHref = writable<string | null>(null);

export const examplesIn = (course: HomeCourse) => course.lessons.reduce((n, l) => n + l.examples, 0);

/** Read local lesson progress for every course in the catalogue. */
export function hydrateLocalProgress(levels: HomeLevel[]): void {
  const partial = readExamplesInProgress();
  const next: Record<string, CourseStats> = {};
  for (const level of levels) {
    for (const course of level.courses) {
      let learned = 0;
      let learnedLessons = 0;
      for (const lesson of course.lessons) {
        const progress = readLineProgress(lesson.courseId, lesson.lessonId);
        if (progress.learnCompletedAt) { learned += lesson.examples; learnedLessons++; }
        else learned += Math.min(lesson.examples, partial[`${lesson.courseId}.${lesson.lessonId}`] ?? 0);
      }
      next[course.id] = { learned, learnedLessons };
    }
  }
  courseStats.set(next);
  resumeHref.set(resumeFrom(readResumeHref(), levels));
}

/**
 * Where "Continue your lesson" goes: the last lesson opened, unless it is finished; then the next unfinished lesson of
 * its course, or nowhere once the whole course is done (the card would promise a lesson that is not there).
 */
export function resumeFrom(href: string | null, levels: HomeLevel[], done = (courseId: string, lessonId: string) => !!readLineProgress(courseId, lessonId).learnCompletedAt): string | null {
  const m = href?.match(/^\/courses\/([^/]+)\/([^/?#]+)\/learn/);
  if (!href || !m) return href;
  const [, courseId, lessonId] = m;
  const course = levels.flatMap((l) => l.courses).find((c) => c.lessons.some((l) => l.courseId === courseId && l.lessonId === lessonId));
  if (!course || !done(courseId, lessonId)) return href;
  const next = course.lessons.find((l) => !done(l.courseId, l.lessonId));
  return next ? `/courses/${next.courseId}/${next.lessonId}/learn` : null;
}

/** Mastery Test positions passed, from the server's graded results. */
export async function hydrateMastery(levels: HomeLevel[]): Promise<void> {
  const res = await fetch('/api/journey/progress', { cache: 'no-store' }).catch(() => null);
  if (!res?.ok) return;
  const body = (await res.json()) as { evidence?: { skillId: string; positionId: string; passed: boolean }[] };
  const next: Record<string, number> = {};
  for (const level of levels) {
    for (const course of level.courses) {
      next[course.id] = new Set(
        (body.evidence ?? [])
          .filter((item) => item.passed && masteryEvidenceMatches(course.id, item))
          .map((item) => item.positionId),
      ).size;
    }
  }
  masteredBy.set(next);
}

/** Totals across every course. */
export function computeTotals(levels: HomeLevel[], stats: Record<string, CourseStats>) {
  const courses = levels.flatMap((l) => l.courses);
  return {
    learned: courses.reduce((n, c) => n + (stats[c.id]?.learned ?? 0), 0),
    total: courses.reduce((n, c) => n + examplesIn(c), 0),
    started: courses.filter((c) => (stats[c.id]?.learned ?? 0) > 0).length,
    lessonsDone: courses.reduce((n, c) => n + (stats[c.id]?.learnedLessons ?? 0), 0),
    courses: courses.length,
  };
}
