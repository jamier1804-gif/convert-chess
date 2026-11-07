// Arcade games played on one course's own positions. A course link adds
// `?course=<skill id>` to the game's URL; the game then deals only
// positions of that course's theme, and the run stays out of the Arcade's
// level ladder (those clears are about the level, not one course).

import { LEVELS, skillById } from '$lib/levels';

/** A course needs at least this many positions of its theme to get a tile. */
export const MIN_COURSE_POSITIONS = 8;

/** The position theme a course (skill) is played on, or null for an unknown id. */
export function courseTheme(skillId: string | null | undefined): string | null {
  return (skillId && skillById(skillId)?.skill.examTheme) || null;
}

/** The course's skill id from a game's URL, if the link names a real course. */
export function courseFromSearch(search: URLSearchParams): string | null {
  const id = search.get('course');
  return id && courseTheme(id) ? id : null;
}

/**
 * The position themes of the courses a player has finished (every lesson of
 * the course learned). Review runs deal only these, so nobody is tested on
 * a course they haven't learned.
 */
export function learnedThemes(isLearned: (courseId: string, lessonId: string) => boolean): Set<string> {
  const themes = new Set<string>();
  for (const level of LEVELS) {
    for (const skill of level.skills) {
      if (skill.examTheme && skill.lessons.length > 0 && skill.lessons.every((ref) => isLearned(ref.courseId, ref.lessonId))) {
        themes.add(skill.examTheme);
      }
    }
  }
  return themes;
}
