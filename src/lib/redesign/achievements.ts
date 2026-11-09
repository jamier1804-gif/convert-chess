// Milestone badges. Nothing is stored: every badge is worked out from progress the
// app already keeps (streak, finished courses, practice ratings), so they can never
// drift from the real numbers and need no migration. They reward chess done, not
// time spent on the page.

export interface AchievementInput {
  streak: number;
  /** Courses finished, whatever the subject. */
  coursesCompleted: number;
  lessonsDone: number;
  /** Best rating in any practice mode that has settled (past its first runs, when ratings still swing). A practice rating is not a chess rating. */
  settledBestRating: number;
  /** Runs played across all practice modes. */
  runs: number;
  /** Practice modes that have at least one run. */
  modesPlayed: number;
}

export interface Achievement {
  id: string;
  title: string;
  /** What earns it, said as the goal. */
  how: string;
  /** 0 to 1 towards earning it. */
  progress: number;
  earned: boolean;
}

interface Rule { id: string; title: string; how: string; value: (i: AchievementInput) => number; target: number }

const RULES: Rule[] = [
  { id: 'first-lesson', title: 'First steps', how: 'Finish a lesson', value: (i) => i.lessonsDone, target: 1 },
  { id: 'lessons-10', title: 'Getting serious', how: 'Finish 10 lessons', value: (i) => i.lessonsDone, target: 10 },
  { id: 'first-course', title: 'Course complete', how: 'Finish a whole course', value: (i) => i.coursesCompleted, target: 1 },
  { id: 'courses-3', title: 'Well rounded', how: 'Finish 3 courses', value: (i) => i.coursesCompleted, target: 3 },
  { id: 'streak-7', title: 'A full week', how: 'Reach a 7 day streak', value: (i) => i.streak, target: 7 },
  { id: 'streak-30', title: 'Habit formed', how: 'Reach a 30 day streak', value: (i) => i.streak, target: 30 },
  { id: 'first-run', title: 'Into practice', how: 'Play a practice run', value: (i) => i.runs, target: 1 },
  { id: 'all-modes', title: 'All-rounder', how: 'Play 3 different practice modes', value: (i) => i.modesPlayed, target: 3 },
  { id: 'rating-1200', title: 'Climbing', how: 'Reach a 1200 rating in a practice mode you have played 10 times', value: (i) => i.settledBestRating, target: 1200 },
  { id: 'rating-1500', title: 'Sharp', how: 'Reach a 1500 rating in a practice mode you have played 10 times', value: (i) => i.settledBestRating, target: 1500 },
];

export function achievements(input: AchievementInput): Achievement[] {
  return RULES.map((r) => {
    const progress = Math.max(0, Math.min(1, r.value(input) / r.target));
    return { id: r.id, title: r.title, how: r.how, progress, earned: progress >= 1 };
  });
}
