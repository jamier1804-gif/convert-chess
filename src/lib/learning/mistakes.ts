import { get } from 'svelte/store';
import { currentUser } from '$lib/stores/auth';
import { progressPersistenceEnabled } from '$lib/progressPersistence';

export interface LessonMistake { courseId: string; lessonId: string; example: number; title: string; at: string }
const key = () => {
  const user = get(currentUser);
  return progressPersistenceEnabled() && user?.id ? `cc-lesson-mistakes:${user.id}` : null;
};
export function readMistakes(): LessonMistake[] {
  const k = key();
  if (!k) return [];
  try {
    const items = JSON.parse(localStorage.getItem(k) || '[]');
    return Array.isArray(items) ? items.filter((item) => typeof item?.courseId === 'string' && typeof item?.lessonId === 'string' && Number.isInteger(item?.example) && typeof item?.title === 'string').slice(0, 30) : [];
  } catch { return []; }
}
export function recordMistake(item: Omit<LessonMistake, 'at'>): void {
  const k = key();
  if (!k) return;
  const rest = readMistakes().filter((m) => m.courseId !== item.courseId || m.lessonId !== item.lessonId || m.example !== item.example);
  try { localStorage.setItem(k, JSON.stringify([{ ...item, at: new Date().toISOString() }, ...rest].slice(0, 30))); } catch { /* storage unavailable */ }
}
export function removeMistake(item: LessonMistake): void {
  const k = key();
  if (!k) return;
  try { localStorage.setItem(k, JSON.stringify(readMistakes().filter((m) => m.courseId !== item.courseId || m.lessonId !== item.lessonId || m.example !== item.example))); } catch { /* storage unavailable */ }
}
export function mistakeHref(item: LessonMistake): string {
  return `/courses/${encodeURIComponent(item.courseId)}/${encodeURIComponent(item.lessonId)}/learn?example=${item.example}`;
}
