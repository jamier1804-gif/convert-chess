import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Course } from './types';

const courseDir = resolve(process.cwd(), 'static/courses');
const courses: Course[] = readdirSync(courseDir)
  .filter((filename) => filename.endsWith('.json'))
  .sort()
  .map((filename) => JSON.parse(readFileSync(resolve(courseDir, filename), 'utf8')) as Course);

const BANNED_FILLER = [
  /helping you (?:keep|stretch|take|control|cover)/i,
  /The method here is:/,
  /which steps the king from \w\d to \w\d\.$/,
  /advances the pawn from \w\d to \w\d, helping/i,
  /shifts the rook from \w\d to \w\d, helping/i,
];

describe('course coach text', () => {
  it('introduces every lesson with the position, the goal, and a position-specific plan', () => {
    for (const course of courses) {
      for (const line of course.lines) {
        const opening = line.mainLine.find((step) => step.mover === 'white');
        expect(opening, `${course.id}/${line.id} has no White move`).toBeDefined();
        const copy = opening?.coachText ?? '';
        expect(copy.length, `${course.id}/${line.id} opening coach text is too short to explain anything`).toBeGreaterThan(120);
        expect(copy, `${course.id}/${line.id} does not state the target result`).toMatch(/win|draw|held|hold/i);
        for (const pattern of BANNED_FILLER) {
          expect(copy, `${course.id}/${line.id} still uses banned filler phrasing (${pattern})`).not.toMatch(pattern);
        }
      }
    }
  });

  it('explains what changed and why the move matters for every later player move', () => {
    for (const course of courses) {
      for (const line of course.lines) {
        let seenWhite = false;
        for (let index = 0; index < line.mainLine.length; index++) {
          const step = line.mainLine[index];
          if (step.mover !== 'white') continue;
          if (!seenWhite) { seenWhite = true; continue; }
          const copy = step.coachText ?? '';
          expect(copy.length, `${course.id}/${line.id} ply ${step.ply} coach text is too short to explain anything`).toBeGreaterThan(60);
          for (const pattern of BANNED_FILLER) {
            expect(copy, `${course.id}/${line.id} ply ${step.ply} still uses banned filler phrasing (${pattern})`).not.toMatch(pattern);
          }
        }
      }
    }
  });

  it('orders the basic checkmate lessons from shortest to longest', () => {
    const course = courses.find((candidate) => candidate.id === 'basic-checkmates');
    expect(course).toBeDefined();
    const moveCounts = course?.lines.map((line) => line.mainLine.filter((step) => step.mover === 'white').length) ?? [];
    expect(moveCounts).toEqual([...moveCounts].sort((a, b) => a - b));
  });
});

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
