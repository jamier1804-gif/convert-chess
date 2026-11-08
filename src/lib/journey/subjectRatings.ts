import { SUBJECTS, DEFAULT_RATED_SUBJECT, RATED_SUBJECTS, isSubjectId, type SubjectId } from '$lib/redesign/subjects';
import { combinedTestRating, type RatingTestResult } from './estimate';

/**
 * A level per subject, from the finished rating tests behind it. Each
 * subject's level is the same 30 day average the endgame rating has always
 * used (combinedTestRating); this only decides which tests belong to which
 * subject.
 */
export interface SubjectRating {
  subject: SubjectId;
  /** True when the subject has a rating test to take. */
  ratable: boolean;
  /** Null until a test has been finished for it. */
  rating: number | null;
  tests: number;
  lastAt: string | null;
}

export interface RatingRow { kind: string; score: number | null; finished_at: string | null; subject?: string | null }

/** Finished rating tests grouped by subject. A row with no subject is an endgame test. */
export function testsBySubject(rows: readonly RatingRow[]): Map<SubjectId, RatingTestResult[]> {
  const grouped = new Map<SubjectId, RatingTestResult[]>();
  for (const row of rows) {
    if (row.kind !== 'rating' || !row.finished_at || row.score == null) continue;
    const subject = isSubjectId(row.subject) ? row.subject : DEFAULT_RATED_SUBJECT;
    grouped.set(subject, [...(grouped.get(subject) ?? []), { at: row.finished_at, rating: row.score }]);
  }
  return grouped;
}

/** Every subject, rated or not, in the order the product shows them. */
export function subjectRatings(rows: readonly RatingRow[]): SubjectRating[] {
  const grouped = testsBySubject(rows);
  return SUBJECTS.map(({ id }) => {
    const tests = grouped.get(id) ?? [];
    const combined = combinedTestRating(tests);
    return {
      subject: id,
      ratable: RATED_SUBJECTS.includes(id),
      rating: combined?.rating ?? null,
      tests: tests.length,
      lastAt: tests.reduce<string | null>((latest, t) => (!latest || t.at > latest ? t.at : latest), null),
    };
  });
}
