import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  isLineAvailableInPractice,
  isLineUnderReview,
  isStartFenBlockedForPractice,
  isVariantBlocked,
  type ReviewFlagsManifest,
} from './reviewFlags';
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

  it('every blockedVariantIndices entry is a real index into that line\'s variants', () => {
    for (const [courseId, lines] of Object.entries(manifest.flagged)) {
      const course = JSON.parse(
        readFileSync(resolve(root, `static/courses/${courseId}.json`), 'utf8'),
      ) as Course;
      for (const flagged of lines) {
        const line = course.lines.find((l) => l.id === flagged.lineId)!;
        for (const idx of flagged.blockedVariantIndices) {
          expect(idx, `${courseId}#${flagged.lineId} variant index out of range`).toBeLessThan(line.variants.length);
        }
      }
    }
  });

  it('flaggedLineCount matches the number of flagged entries', () => {
    const total = Object.values(manifest.flagged).reduce((sum, lines) => sum + lines.length, 0);
    expect(manifest.flaggedLineCount).toBe(total);
  });

  it('isLineUnderReview (Learn) only reflects startFen/mainLine, never a variant-only problem', () => {
    // bishop-vs-pawns#holds-black-a2-pawn-white-bishop-on-b4-draw-fo-8: startFen itself is illegal.
    expect(isLineUnderReview(manifest, 'bishop-vs-pawns', 'holds-black-a2-pawn-white-bishop-on-b4-draw-fo-8')).toBe(
      true,
    );
    expect(isLineUnderReview(manifest, 'short-side-defense', 'choosing-your-side')).toBe(false);
    expect(isLineUnderReview(manifest, 'basic-checkmates', 'anything')).toBe(false);

    // Find a line flagged ONLY via a variant (learnBlocked: false) and
    // confirm Learn does NOT hide it.
    let foundVariantOnlyCase = false;
    for (const [courseId, lines] of Object.entries(manifest.flagged)) {
      for (const l of lines) {
        if (!l.learnBlocked && l.blockedVariantIndices.length > 0) {
          foundVariantOnlyCase = true;
          expect(isLineUnderReview(manifest, courseId, l.lineId), `${courseId}#${l.lineId}`).toBe(false);
        }
      }
    }
    expect(foundVariantOnlyCase, 'expected at least one variant-only flagged line in the fixture data').toBe(true);
  });

  it('fails closed when the manifest failed to load', () => {
    expect(isLineUnderReview(null, 'basic-checkmates', 'anything')).toBe(true);
    expect(isStartFenBlockedForPractice(null, 'basic-checkmates', 'anything')).toBe(true);
    expect(isVariantBlocked(null, 'basic-checkmates', 'anything', 0)).toBe(true);
    expect(isLineAvailableInPractice(null, 'basic-checkmates', 'anything')).toBe(false);
  });

  it('isLineAvailableInPractice is false only when every position for a line is blocked', () => {
    // A line with a bad startFen but at least one good variant stays
    // available; only fully-exhausted lines (practiceBlocked) are not.
    for (const [courseId, lines] of Object.entries(manifest.flagged)) {
      for (const l of lines) {
        expect(
          isLineAvailableInPractice(manifest, courseId, l.lineId),
          `${courseId}#${l.lineId}`,
        ).toBe(!l.practiceBlocked);
      }
    }
    // An untouched line (not in the manifest at all) is available.
    expect(isLineAvailableInPractice(manifest, 'basic-checkmates', 'anything-not-flagged')).toBe(true);
  });

  it('isVariantBlocked/isStartFenBlockedForPractice agree with the manifest for a known case', () => {
    // holds-black-a2-pawn-white-bishop-on-b4-draw-fo-8: startFen blocked, its first variant also blocked.
    expect(
      isStartFenBlockedForPractice(manifest, 'bishop-vs-pawns', 'holds-black-a2-pawn-white-bishop-on-b4-draw-fo-8'),
    ).toBe(true);
    expect(
      isVariantBlocked(manifest, 'bishop-vs-pawns', 'holds-black-a2-pawn-white-bishop-on-b4-draw-fo-8', 0),
    ).toBe(true);
  });
});
