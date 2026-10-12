import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEARN_MOVES_PER_STAGE, lessonStageBreakMoves } from './lessonStages';
import { displayCoachText } from './coachCopy';
import type { Course } from './types';

const courseDir = resolve(process.cwd(), 'content/courses');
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
  it('keeps every long lesson in manageable Learn stages', () => {
    for (const course of courses) {
      for (const line of course.lines) {
        const learnerMoves = line.mainLine.filter((step) => step.mover === 'white').length;
        const boundaries = [0, ...lessonStageBreakMoves(learnerMoves), learnerMoves];
        const stageLengths = boundaries.slice(1).map((end, index) => end - boundaries[index]);
        expect(Math.max(...stageLengths), `${course.id}/${line.id}`).toBeLessThanOrEqual(LEARN_MOVES_PER_STAGE);
      }
    }
  });

  it('introduces every lesson with a concise, position-specific plan', () => {
    for (const course of courses) {
      for (const line of course.lines) {
        const opening = line.mainLine.find((step) => step.mover === 'white');
        expect(opening, `${course.id}/${line.id} has no White move`).toBeDefined();
        const copy = opening?.coachText ?? '';
        const wordCount = copy.trim().split(/\s+/).length;
        // Phones page long explanations (coachPages), so the caps allow the full
        // reasoning for a move while still stopping walls of text.
        expect(wordCount, `${course.id}/${line.id} opening coach text is too dense`).toBeLessThanOrEqual(120);
        expect(copy, `${course.id}/${line.id} restates the visible board position`).not.toMatch(/^White has\b.*;\s*Black has\b/i);
        expectMoveInstruction(course.id, line.id, opening?.ply ?? 0, copy, opening?.coachPrompt, opening?.moveSan ?? '');
        for (const pattern of BANNED_FILLER) {
          expect(copy, `${course.id}/${line.id} still uses banned filler phrasing (${pattern})`).not.toMatch(pattern);
        }
      }
    }
  });

  it('keeps every later player move scannable and puts the instruction last', () => {
    for (const course of courses) {
      for (const line of course.lines) {
        let seenWhite = false;
        for (let index = 0; index < line.mainLine.length; index++) {
          const step = line.mainLine[index];
          if (step.mover !== 'white') continue;
          if (!seenWhite) { seenWhite = true; continue; }
          const copy = step.coachText ?? '';
          const wordCount = copy.trim().split(/\s+/).length;
          expect(wordCount, `${course.id}/${line.id} ply ${step.ply} coach text is too dense`).toBeLessThanOrEqual(100);
          expectMoveInstruction(course.id, line.id, step.ply, copy, step.coachPrompt, step.moveSan);
          for (const pattern of BANNED_FILLER) {
            expect(copy, `${course.id}/${line.id} ply ${step.ply} still uses banned filler phrasing (${pattern})`).not.toMatch(pattern);
          }
        }
      }
    }
  });

  it('makes every basic checkmate lesson a complete technique, not a mate-in-one drill', () => {
    const course = courses.find((candidate) => candidate.id === 'basic-checkmates');
    expect(course).toBeDefined();
    const moveCounts = course?.lines.map((line) => line.mainLine.filter((step) => step.mover === 'white').length) ?? [];
    expect(Math.min(...moveCounts)).toBeGreaterThanOrEqual(5);
    expect(course?.lines.map((line) => line.id)).toEqual([
      'queen-rook-ladder',
      'two-rook-ladder',
      'queen-shrink-the-box',
      'rook-build-the-barrier',
    ]);
  });

  it('teaches the named phases of the basic mating methods', () => {
    const course = courses.find((candidate) => candidate.id === 'basic-checkmates');
    const copy = course?.lines
      .flatMap((line) => [line.techniqueSummary, ...line.mainLine.map((step) => step.coachText ?? '')])
      .join(' ') ?? '';

    expect(copy).toMatch(/knight[’']s move/i);
    expect(copy).toMatch(/shrink the box/i);
    expect(copy).toMatch(/freeze the queen/i);
    expect(copy).toMatch(/stalemate/i);
    expect(copy).toMatch(/opposition/i);
    expect(copy).toMatch(/rook wall/i);
    expect(copy).toMatch(/board edge/i);
    expect(copy).toMatch(/waiting (?:rook )?move/i);
    expect(copy).toMatch(/ladder/i);
  });
});

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function expectMoveInstruction(
  courseId: string,
  lineId: string,
  ply: number,
  copy: string,
  coachPrompt: string | undefined,
  moveSan: string,
) {
  if (coachPrompt !== undefined) {
    expect(coachPrompt.trim(), `${courseId}/${lineId} ply ${ply} has an empty coach prompt`).not.toBe('');
    expect(coachPrompt.trim().split(/\s+/).length, `${courseId}/${lineId} ply ${ply} coach prompt is too dense`).toBeLessThanOrEqual(15);
    expect(coachPrompt.trim(), `${courseId}/${lineId} ply ${ply} coach prompt is not a complete sentence`).toMatch(/[.?!]$/);
    return;
  }
  expect(displayCoachText(copy, moveSan), `${courseId}/${lineId} ply ${ply} does not display the move instruction`).toMatch(
    new RegExp(`Play ${escapeRegex(moveSan)}\\.$`),
  );
}
