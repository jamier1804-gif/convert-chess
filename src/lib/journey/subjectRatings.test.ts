import { describe, expect, it } from 'vitest';
import { RATED_SUBJECTS } from '$lib/redesign/subjects';
import { subjectRatings, testsBySubject } from './subjectRatings';

const NOW = '2026-11-09T10:00:00.000Z';
const row = (score: number | null, over: Record<string, unknown> = {}) => ({ kind: 'rating', score, finished_at: NOW, ...over });

describe('subject ratings', () => {
  it('treats a test with no subject as an endgame test, so old rows keep counting', () => {
    expect(testsBySubject([row(1200)]).get('endgames')).toEqual([{ at: NOW, rating: 1200 }]);
  });

  it('keeps each subject\'s tests apart', () => {
    const grouped = testsBySubject([row(1200), row(1500, { subject: 'tactics' })]);
    expect(grouped.get('endgames')).toHaveLength(1);
    expect(grouped.get('tactics')).toEqual([{ at: NOW, rating: 1500 }]);
  });

  it('ignores unfinished tests, other session kinds and rows with no score', () => {
    const grouped = testsBySubject([row(1200, { finished_at: null }), row(1300, { kind: 'exam' }), row(null)]);
    expect(grouped.size).toBe(0);
  });

  it('reports every subject, and marks only the ratable ones as ratable', () => {
    const all = subjectRatings([row(1400)]);
    expect(all.map((s) => s.subject)).toEqual(['tactics', 'openings', 'strategy', 'endgames']);
    expect(all.find((s) => s.subject === 'endgames')).toMatchObject({ ratable: true, rating: 1400, tests: 1, lastAt: NOW });
    expect(all.find((s) => s.subject === 'tactics')).toMatchObject({ ratable: false, rating: null, tests: 0, lastAt: null });
  });

  it('averages one subject\'s recent tests without mixing in another\'s', () => {
    const all = subjectRatings([row(1200), row(1400), row(1900, { subject: 'tactics' })]);
    expect(all.find((s) => s.subject === 'endgames')?.rating).toBe(1300);
    expect(all.find((s) => s.subject === 'tactics')?.rating).toBe(1900);
  });

  // Tripwire. Until a second subject is ratable, estimate and rating queries
  // read every rating test without filtering by subject. The day this list
  // grows, journeyEvidenceFor and the rating-limit counts must filter by
  // subject (and the migration must be applied), or a tactics test would
  // move the endgame estimate. Update this test when that is done.
  it('is still endgames only; see the note before adding a rated subject', () => {
    expect(RATED_SUBJECTS).toEqual(['endgames']);
  });
});
