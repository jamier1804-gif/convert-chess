import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { TracksFile } from '$lib/courses/types';
import { lessonMetaDescription, lessonSeoTitle } from './lessonSeo';
import { publicLessonGuide, publicLessonGuideKeys } from '$lib/content/publicLessonGuides';

const catalog = JSON.parse(readFileSync('static/lesson-catalog.json', 'utf8')) as TracksFile;
const lessons = catalog.tracks.flatMap((track) =>
  track.courses.flatMap((course) => course.available ? (course.levels ?? []) : []),
);

describe('lesson SEO metadata', () => {
  it('gives all 28 public lesson URLs unique, keyword-relevant titles and descriptions', () => {
    const titles = lessons.map(lessonSeoTitle);
    const descriptions = lessons.map(lessonMetaDescription);

    expect(lessons).toHaveLength(28);
    expect(new Set(titles).size).toBe(lessons.length);
    expect(new Set(descriptions).size).toBe(lessons.length);
    for (const title of titles) {
      expect(title).toContain('Chess Lesson');
      expect(title.length).toBeLessThanOrEqual(60);
    }
    for (const description of descriptions) {
      expect(description.length).toBeGreaterThan(50);
      expect(description.length).toBeLessThanOrEqual(160);
    }
  });

  it('has a substantial, intentionally public guide for every live lesson', () => {
    const expectedKeys = catalog.tracks.flatMap((track) =>
      track.courses.flatMap((course) => course.available
        ? (course.levels ?? []).map((lesson) => `${course.id}/${lesson.id}`)
        : []),
    );

    expect(publicLessonGuideKeys().sort()).toEqual(expectedKeys.sort());
    for (const key of expectedKeys) {
      const [courseId, lessonId] = key.split('/');
      const guide = publicLessonGuide(courseId, lessonId);
      expect(guide?.overview.length, key).toBeGreaterThan(180);
      expect(guide?.keyIdeas, key).toHaveLength(3);
      expect(new Set(guide?.keyIdeas).size, key).toBe(3);
    }
  });
});
