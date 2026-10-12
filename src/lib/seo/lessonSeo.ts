import type { CourseLevelListing } from '$lib/courses/types';

const META_MAX_LENGTH = 160;

function truncateAtWord(text: string, maxLength: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  const shortened = normalized.slice(0, maxLength - 1);
  const lastSpace = shortened.lastIndexOf(' ');
  return `${shortened.slice(0, lastSpace > 80 ? lastSpace : shortened.length).replace(/[,:;.!?\s]+$/, '')}…`;
}

export function lessonSeoTitle(lesson: CourseLevelListing): string {
  return `${lesson.title} Chess Lesson | ConvertChess`;
}

export function lessonMetaDescription(lesson: CourseLevelListing): string {
  return truncateAtWord(lesson.description, META_MAX_LENGTH);
}
