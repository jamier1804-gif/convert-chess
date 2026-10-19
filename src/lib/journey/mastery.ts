import { MASTERY_RULES } from './config';

/**
 * Skill mastery for the Endgame Journey: pure functions over the evidence
 * we have. Lesson completion moves a skill along but never masters it;
 * only server-graded positions (exam or practice) can. A skill with no
 * validated position pool can never show as mastered, because we have no
 * honest way to measure it yet.
 */

export type SkillState = 'not_started' | 'learning' | 'practising' | 'mastered' | 'needs_review';

/** One server-graded attempt at a validated position for a skill. */
export interface SkillEvidence {
  skillId: string;
  positionId: string;
  passed: boolean;
  /** ISO timestamp. */
  at: string;
  /** `rating`: an Endgame Rating Test. `exam`: a (retired) Final Challenge. `practice`: Mastery Test or placement. */
  source: 'rating' | 'exam' | 'practice';
}

export interface SkillProgressInput {
  lessonsTotal: number;
  lessonsDone: number;
  /** The player opened one of the skill's lessons but hasn't finished it. */
  lessonStarted?: boolean;
  /** False when the skill has no validated position pool to measure it with. */
  measurable: boolean;
  evidence: readonly SkillEvidence[];
}

export interface SkillStatus {
  state: SkillState;
  lessonsDone: number;
  lessonsTotal: number;
  /** Distinct validated positions solved. */
  distinctSolved: number;
  attempts: number;
  /** Accuracy over the recent window, or null with no attempts. */
  recentAccuracy: number | null;
  measurable: boolean;
}

export function skillStatus(input: SkillProgressInput, rules = MASTERY_RULES): SkillStatus {
  const attempts = [...input.evidence].sort((a, b) => a.at.localeCompare(b.at));
  const distinctSolved = new Set(attempts.filter((a) => a.passed).map((a) => a.positionId)).size;
  const recent = attempts.slice(-rules.recentWindow);
  const recentAccuracy = recent.length ? recent.filter((a) => a.passed).length / recent.length : null;

  let state: SkillState;
  if (input.measurable && distinctSolved >= rules.distinctPositionsToMaster) {
    state = (recentAccuracy ?? 0) >= rules.minRecentAccuracy ? 'mastered' : 'needs_review';
  } else if (attempts.length > 0 || (input.lessonsTotal > 0 && input.lessonsDone >= input.lessonsTotal)) {
    state = 'practising';
  } else if (input.lessonsDone > 0 || input.lessonStarted) {
    state = 'learning';
  } else {
    state = 'not_started';
  }

  return {
    state,
    lessonsDone: input.lessonsDone,
    lessonsTotal: input.lessonsTotal,
    distinctSolved,
    attempts: attempts.length,
    recentAccuracy,
    measurable: input.measurable,
  };
}

/** 0–1 progress through a skill, for its node's ring. */
export function skillProgressFraction(status: SkillStatus, rules = MASTERY_RULES): number {
  if (status.state === 'mastered') return 1;
  const lessonPart = status.lessonsTotal ? status.lessonsDone / status.lessonsTotal : 0;
  if (!status.measurable) return lessonPart;
  const positionPart = Math.min(1, status.distinctSolved / rules.distinctPositionsToMaster);
  // Lessons teach, positions prove: weight the proof more.
  return Math.min(0.95, lessonPart * 0.4 + positionPart * 0.6);
}

export const SKILL_STATE_LABEL: Record<SkillState, string> = {
  not_started: 'Not started',
  learning: 'Learning',
  practising: 'Ready for mastery',
  mastered: 'Mastered',
  needs_review: 'Needs review',
};
