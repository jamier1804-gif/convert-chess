import type { SkillScore } from '$lib/exam';

/**
 * Turn an exam's per-skill tally into guidance: what went well, what to
 * work on next, and one encouraging line. Weakest skills come first.
 */
export interface ExamFeedback {
  strong: SkillScore[];
  weak: SkillScore[];
  line: string;
}

const ratio = (entry: SkillScore) => (entry.total ? entry.passed / entry.total : 1);

export function examFeedback(skills: readonly SkillScore[], name: (skillId: string) => string): ExamFeedback {
  const strong = skills.filter((entry) => entry.total > 0 && entry.passed === entry.total);
  const weak = skills.filter((entry) => entry.passed < entry.total).sort((a, b) => ratio(a) - ratio(b));
  const list = (entries: SkillScore[]) => {
    const names = entries.map((entry) => name(entry.skillId));
    return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  };
  let line: string;
  if (!weak.length) line = 'Every skill held up. Clean technique.';
  else if (strong.length) line = `Your ${list(strong)} ${strong.length === 1 ? 'is' : 'are'} solid. Let’s work on ${list(weak.slice(0, 2))}.`;
  else line = `Let’s work on ${list(weak.slice(0, 2))} first.`;
  return { strong, weak, line };
}
