// T003b step 2: proves validatePosition() against the T002 legality fixture
// corpus AS IT EXISTS ON THIS BRANCH (task/T003-position-guard never merged
// T004's fixture renames, so these still carry T002's original
// expected_rejection spellings — irrelevant here, since this test judges
// rejected-vs-passed only, per the task brief).
//
// No YAML dependency is added for this (none is present in package.json);
// the fixture format is flat enough that pulling out `id`/`fen`/`category`
// with targeted regexes is simpler than adding a new dependency for it.
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validatePosition } from './validatePosition';

interface Fixture {
  id: string;
  fen: string;
  category: string;
}

function readFixtures(dir: string): Fixture[] {
  const root = resolve(process.cwd(), dir);
  return readdirSync(root)
    .filter((f) => f.endsWith('.yaml'))
    .map((filename) => {
      const text = readFileSync(resolve(root, filename), 'utf8');
      const id = /^id:\s*(\S+)/m.exec(text)?.[1];
      const category = /^category:\s*(\S+)/m.exec(text)?.[1];
      const fen = /^fen:\s*"([^"]+)"/m.exec(text)?.[1];
      if (!id || !category || !fen) throw new Error(`${filename}: missing id/category/fen`);
      return { id, category, fen };
    });
}

const knownBad = readFixtures('verify/fixtures/known_bad/legality');
const knownGood = readFixtures('verify/fixtures/known_good/legality');

describe('validatePosition against the T002 legality fixture corpus', () => {
  it('found the expected fixture directories (not empty)', () => {
    expect(knownBad.length).toBeGreaterThan(0);
    expect(knownGood.length).toBeGreaterThan(0);
  });

  // The task brief says "all 16 known-bad fixtures" — the directory
  // actually contains 17 (KB-LEGAL-001..016 plus the legacy-incident
  // KB-LEGACY-001). Testing all 17 rather than silently dropping one;
  // flagged in reports/T003-position-guard.md.
  for (const fx of knownBad) {
    it(`${fx.id} (known_bad) is REJECTED`, () => {
      const result = validatePosition(fx.fen);
      expect(result.valid, `expected rejection, reasons=${result.reasons.join('|')}`).toBe(false);
      // "Documented coverage gap" is not an acceptable outcome (task brief) —
      // every known_bad fixture must produce at least one concrete reason.
      expect(result.reasons.length, `${fx.id} rejected with zero reasons`).toBeGreaterThan(0);
    });
  }

  for (const fx of knownGood) {
    it(`${fx.id} (known_good) PASSES`, () => {
      const result = validatePosition(fx.fen);
      expect(result.valid, `expected valid, got reasons=${result.reasons.join('|')}`).toBe(true);
    });
  }

  it('specifically catches KB-LEGAL-004, 009 and 010 (T002/T003 coverage gaps, now closed)', () => {
    for (const id of ['KB-LEGAL-004', 'KB-LEGAL-009', 'KB-LEGAL-010']) {
      const fx = knownBad.find((f) => f.id === id);
      expect(fx, `${id} not found in the fixture corpus`).toBeTruthy();
      const result = validatePosition(fx!.fen);
      expect(result.valid, `${id} must be rejected, reasons=${result.reasons.join('|')}`).toBe(false);
    }
  });
});
