// The first-run setup at /welcome. Four answers, kept on this device until
// there is an account to put them on; they only decide what the learner is
// shown first.

import { SUBJECTS, isSubjectId, type SubjectId } from './subjects';
import { lessonHref } from '$lib/journey/journey';
import { skillById } from '$lib/levels';

export const WELCOME_KEY = 'cc-welcome-v1';

export interface WelcomeAnswers {
  goal: string;
  level: string;
  subjects: SubjectId[];
  /** Minutes a day. */
  pace: string;
  at: number;
}

/** The saved answers, or null if the setup was never finished or the value is not ours. */
export function readWelcome(storage: Pick<Storage, 'getItem'> | null = typeof localStorage === 'undefined' ? null : localStorage): WelcomeAnswers | null {
  try {
    const raw = JSON.parse(storage?.getItem(WELCOME_KEY) ?? 'null');
    if (!raw || typeof raw !== 'object' || typeof raw.goal !== 'string' || typeof raw.level !== 'string' || typeof raw.pace !== 'string') return null;
    const subjects = Array.isArray(raw.subjects) ? raw.subjects.filter(isSubjectId) : [];
    return { goal: raw.goal, level: raw.level, pace: raw.pace, subjects, at: Number(raw.at) || 0 };
  } catch {
    return null;
  }
}

export function saveWelcome(answers: WelcomeAnswers, storage: Pick<Storage, 'setItem'> | null = typeof localStorage === 'undefined' ? null : localStorage): void {
  try { storage?.setItem(WELCOME_KEY, JSON.stringify(answers)); } catch { /* optional browser storage */ }
}

/** Where "start my first lesson" goes: the first free lesson there is, which is endgames today. */
export const FIRST_LESSON_SKILL = 'square';
export function firstLessonHref(): string {
  const ref = skillById(FIRST_LESSON_SKILL)?.skill.lessons[0];
  return ref ? lessonHref(ref.courseId, ref.lessonId) : '/';
}

/** Which of the chosen subjects have courses to start now, and which are still on the way. */
export function splitBySubjectReadiness(picked: readonly SubjectId[]): { ready: SubjectId[]; waiting: SubjectId[] } {
  const live = new Set(SUBJECTS.filter((s) => s.live).map((s) => s.id));
  return { ready: picked.filter((s) => live.has(s)), waiting: picked.filter((s) => !live.has(s)) };
}

/** Where a new learner starts: the first subject they picked that has courses, else the endgame lesson. */
export function startSubject(picked: readonly SubjectId[]): SubjectId {
  return splitBySubjectReadiness(picked).ready[0] ?? 'endgames';
}

export function startHref(picked: readonly SubjectId[]): string {
  const subject = startSubject(picked);
  return subject === 'endgames' ? firstLessonHref() : `/learn/${subject}`;
}
