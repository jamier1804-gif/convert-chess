import { LEVELS, type Level, type LevelId, type LevelSkill } from '$lib/levels';
import { MASTERY_SETS, masteryEvidenceMatches } from './masterySets';
import { skillStatus, type SkillEvidence, type SkillStatus } from './mastery';

/**
 * The Endgame Journey as data: every level becomes a chapter of skill
 * nodes, and one recommended next action is picked.
 *
 * Access and achievement are separate. Nothing here locks content (Premium
 * access is decided elsewhere). A chapter counts as cleared when every
 * skill in it is mastered (lessons plus Mastery Test), or when its retired
 * Final Challenge was passed; skipped chapters are simply "not tested".
 * Measuring a player across chapters is the Endgame Rating Test's job.
 */

export interface ExamRecord {
  passed: boolean;
  perfect: boolean;
  best: number;
  attempts: number;
}

export interface JourneyInputs {
  /** Completed lessons, as `${courseId}.${lessonId}`. */
  completedLessons: ReadonlySet<string>;
  /** The lesson the player last opened, e.g. /courses/x/y/learn. */
  resumeHref: string | null;
  evidence: readonly SkillEvidence[];
  exams: ReadonlyMap<number, ExamRecord>;
  /** The chapter the player chose to focus on, if any. */
  focusLevel: LevelId | null;
  /**
   * Whether this player may open a lesson (`${courseId}.${lessonId}`) under
   * their current plan. Only steers recommendations; it never hides content.
   */
  canOpenLesson?: (key: string) => boolean;
}

export interface JourneyLesson {
  courseId: string;
  lessonId: string;
  href: string;
  done: boolean;
}

export interface JourneySkill {
  id: string;
  name: string;
  glyph: LevelSkill['glyph'];
  levelId: LevelId;
  status: SkillStatus;
  lessons: JourneyLesson[];
  /** Where tapping "start" goes: the first unfinished lesson, else the first lesson. */
  href: string;
  /** Every lesson in the skill needs a plan this player doesn't have. */
  premiumOnly: boolean;
}

export interface JourneyChapter {
  level: Level;
  skills: JourneySkill[];
  hasContent: boolean;
  exam: ExamRecord | null;
  cleared: boolean;
}

export type NextAction =
  | { kind: 'resume'; levelId: LevelId; skillId: string; href: string }
  | { kind: 'lesson'; levelId: LevelId; skillId: string; href: string }
  | { kind: 'review'; levelId: LevelId; skillId: string; href: string }
  | { kind: 'prove'; levelId: LevelId; skillId: string; href: string }
  | { kind: 'rating'; levelId: LevelId; href: string }
  | { kind: 'graduated' };

export interface Journey {
  chapters: JourneyChapter[];
  /** The chapter the journey is centred on. */
  focusLevel: LevelId;
  next: NextAction;
  graduated: boolean;
}

export const lessonHref = (courseId: string, lessonId: string) => `/courses/${courseId}/${lessonId}/learn`;
export const RATING_TEST_HREF = '/rating-test';
export const lessonKey = (courseId: string, lessonId: string) => `${courseId}.${lessonId}`;
// The Mastery Test is reached from inside the lesson (its "Mastery Test"
// card), so the journey always sends players to the lesson, never straight
// to the test.
const skillLessonHref = (skill: JourneySkill) => skill.lessons[0]?.href ?? skill.href;

/** `/courses/c/l/learn` -> `c.l`, or null for anything else. */
export function lessonKeyFromHref(href: string | null): string | null {
  const match = href?.match(/^\/courses\/([^/]+)\/([^/]+)\/learn(\?example=\d+)?$/);
  return match ? lessonKey(match[1], match[2]) : null;
}

function buildSkill(level: Level, skill: LevelSkill, inputs: JourneyInputs, startedKey: string | null): JourneySkill {
  const lessons = skill.lessons.map((ref) => ({
    courseId: ref.courseId,
    lessonId: ref.lessonId,
    href: lessonHref(ref.courseId, ref.lessonId),
    done: inputs.completedLessons.has(lessonKey(ref.courseId, ref.lessonId)),
  }));
  const status = skillStatus({
    lessonsTotal: lessons.length,
    lessonsDone: lessons.filter((lesson) => lesson.done).length,
    lessonStarted: lessons.some((lesson) => !lesson.done && lessonKey(lesson.courseId, lesson.lessonId) === startedKey),
    measurable: !!skill.examTheme,
    evidence: inputs.evidence.filter((item) => masteryEvidenceMatches(skill.id, item)),
    masterySet: MASTERY_SETS[skill.id],
  });
  const canOpen = (lesson: JourneyLesson) => inputs.canOpenLesson?.(lessonKey(lesson.courseId, lesson.lessonId)) ?? true;
  const open = lessons.find((lesson) => !lesson.done && canOpen(lesson)) ?? lessons.find((lesson) => !lesson.done) ?? lessons[0];
  return {
    id: skill.id, name: skill.name, glyph: skill.glyph, levelId: level.id, status, lessons,
    href: open?.href ?? RATING_TEST_HREF,
    premiumOnly: lessons.length > 0 && !lessons.some(canOpen),
  };
}

/**
 * The chapter to centre on: the chosen focus if it isn't cleared yet,
 * otherwise the nearest uncleared chapter above it, then below it.
 * Returns null when every chapter with content is cleared.
 */
function pickFocus(chapters: JourneyChapter[], preferred: LevelId): JourneyChapter | null {
  const open = chapters.filter((chapter) => chapter.hasContent && !chapter.cleared);
  return open.find((chapter) => chapter.level.id >= preferred)
    ?? [...open].reverse().find((chapter) => chapter.level.id < preferred)
    ?? null;
}

/** Default focus with no explicit choice: just above the highest cleared chapter. */
function defaultFocus(chapters: JourneyChapter[]): LevelId {
  const highestCleared = [...chapters].reverse().find((chapter) => chapter.cleared);
  const above = highestCleared ? chapters.find((chapter) => chapter.level.id > highestCleared.level.id && chapter.hasContent) : null;
  return (above ?? highestCleared ?? chapters[0]).level.id;
}

function nextInChapter(chapter: JourneyChapter): NextAction | null {
  const levelId = chapter.level.id;
  const review = chapter.skills.find((skill) => skill.status.state === 'needs_review');
  if (review) return { kind: 'review', levelId, skillId: review.id, href: skillLessonHref(review) };
  // Free players are pointed at lessons they can open; Premium-only skills stay on the path but aren't pushed.
  const unlearned = chapter.skills.find((skill) => !skill.premiumOnly && (skill.status.state === 'not_started' || skill.status.state === 'learning'));
  if (unlearned) return { kind: 'lesson', levelId, skillId: unlearned.id, href: unlearned.href };
  // Learned but not yet mastered: finish its Mastery Test (inside the lesson).
  // Never-tried skills come first, then ones part-way through.
  const unproven = chapter.skills.filter((skill) => !skill.premiumOnly && skill.status.measurable && skill.status.state === 'practising');
  const prove = unproven.find((skill) => skill.status.attempts === 0) ?? unproven[0];
  if (prove) return { kind: 'prove', levelId, skillId: prove.id, href: skillLessonHref(prove) };
  return null;
}

export function buildJourney(inputs: JourneyInputs, levels: readonly Level[] = LEVELS): Journey {
  const startedKey = lessonKeyFromHref(inputs.resumeHref);
  const chapters: JourneyChapter[] = levels.map((level) => {
    const exam = inputs.exams.get(level.id) ?? null;
    return {
      level,
      skills: level.skills.map((skill) => buildSkill(level, skill, inputs, startedKey)),
      hasContent: level.skills.length > 0,
      exam,
      cleared: false,
    };
  });
  for (const chapter of chapters) {
    const measurable = chapter.skills.filter((skill) => skill.status.measurable);
    const allMastered = measurable.length > 0 && measurable.every((skill) => skill.status.state === 'mastered' || skill.status.state === 'needs_review');
    chapter.cleared = !!chapter.exam?.passed || allMastered;
  }

  const preferred = inputs.focusLevel ?? defaultFocus(chapters);
  const focus = pickFocus(chapters, preferred);
  if (!focus) {
    return { chapters, focusLevel: preferred, next: { kind: 'graduated' }, graduated: true };
  }

  // Resume an unfinished lesson only when it belongs to the learner's
  // current focus chapter. A lesson they sampled far above their level must
  // not replace the curriculum's actual next recommendation.
  if (startedKey) {
    const skill = focus.skills.find((candidate) =>
      candidate.lessons.some((lesson) => !lesson.done && lessonKey(lesson.courseId, lesson.lessonId) === startedKey));
    if (skill) {
      return { chapters, focusLevel: focus.level.id, next: { kind: 'resume', levelId: focus.level.id, skillId: skill.id, href: inputs.resumeHref! }, graduated: false };
    }
  }

  // Walk from the focus chapter upward until something needs doing.
  const ordered = [focus, ...chapters.filter((chapter) => chapter.level.id > focus.level.id)];
  for (const chapter of ordered) {
    const next = nextInChapter(chapter);
    if (next) return { chapters, focusLevel: chapter.level.id, next, graduated: false };
  }
  // Nothing left to learn or prove that this player can open (the rest needs
  // Premium): measure where they stand instead.
  return { chapters, focusLevel: focus.level.id, next: { kind: 'rating', levelId: focus.level.id, href: RATING_TEST_HREF }, graduated: false };
}

/** Lowest-to-highest summary counts for headers and the profile. */
export function journeyTotals(journey: Journey) {
  const skills = journey.chapters.flatMap((chapter) => chapter.skills);
  return {
    skills: skills.length,
    mastered: skills.filter((skill) => skill.status.state === 'mastered').length,
    needsReview: skills.filter((skill) => skill.status.state === 'needs_review').length,
    lessonsDone: skills.reduce((sum, skill) => sum + skill.status.lessonsDone, 0),
    lessons: skills.reduce((sum, skill) => sum + skill.status.lessonsTotal, 0),
    cleared: journey.chapters.filter((chapter) => chapter.cleared).length,
    chaptersWithContent: journey.chapters.filter((chapter) => chapter.hasContent).length,
  };
}
