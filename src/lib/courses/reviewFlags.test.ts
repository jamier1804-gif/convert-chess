import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getFlaggedLineIds, isLineUnderReview, type ReviewFlagsManifest } from './reviewFlags';
import type { Course } from './types';

const root = process.cwd();
const manifest = JSON.parse(
  readFileSync(resolve(root, 'static/course-review-flags.json'), 'utf8'),
) as ReviewFlagsManifest;

describe('reviewFlags', () => {
  it('every flagged lineId actually exists in its course JSON', () => {
    for (const [courseId, lines] of Object.entries(manifest.flagged)) {
      const course = JSON.parse(
        readFileSync(resolve(root, `static/courses/${courseId}.json`), 'utf8'),
      ) as Course;
      const realIds = new Set(course.lines.map((l) => l.id));
      for (const { lineId } of lines) {
        expect(realIds.has(lineId), `${courseId}#${lineId} not found in course JSON`).toBe(true);
      }
    }
  });

  it('flaggedLineCount matches the number of flagged entries', () => {
    const total = Object.values(manifest.flagged).reduce((sum, lines) => sum + lines.length, 0);
    expect(manifest.flaggedLineCount).toBe(total);
  });

  it('isLineUnderReview agrees with the manifest for a known flagged and known clean line', () => {
    expect(isLineUnderReview(manifest, 'short-side-defense', 'three-file-rule')).toBe(true);
    expect(isLineUnderReview(manifest, 'short-side-defense', 'two-sides-two-jobs')).toBe(false);
    expect(isLineUnderReview(manifest, 'basic-checkmates', 'anything')).toBe(false);
  });

  it('fails closed (treats every line as flagged) when the manifest failed to load', () => {
    expect(isLineUnderReview(null, 'basic-checkmates', 'anything')).toBe(true);
    expect(getFlaggedLineIds(null, 'basic-checkmates', ['a', 'b'])).toEqual(new Set(['a', 'b']));
  });

  it('getFlaggedLineIds returns exactly the manifest set for a flagged course', () => {
    // T003b flags a line if its startFen OR any of its variants is illegal
    // (T003 only checked startFen), so this count grew from 7 to 16 once
    // variant checking was added — see reports/T003-census-v2.csv.
    const ids = getFlaggedLineIds(manifest, 'triangulation', []);
    expect(ids.size).toBe(16);
    expect(ids.has('c4-pawn-king-b7-vs-king-c8-triangulation-11')).toBe(true);
  });
});
