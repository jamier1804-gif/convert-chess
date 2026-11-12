import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { withoutTaught, type TeachLesson } from './teach';
import { PUZZLE_SUBJECTS } from './registry';

const teachDir = resolve('src/lib/tactics/teach');
const courses = (['tactics', 'openings', 'strategy'] as const).flatMap((s) => PUZZLE_SUBJECTS[s].courses);

describe("the practice never repeats the lesson's own examples", () => {
  for (const file of readdirSync(teachDir)) {
    const { course: courseId, lessons } = JSON.parse(readFileSync(resolve(teachDir, file), 'utf8')) as { course: string; lessons: Record<string, TeachLesson> };
    const course = courses.find((c) => c.id === courseId);
    for (const [lessonId, taught] of Object.entries(lessons)) {
      const meta = course?.lessons.find((l) => l.id === lessonId);
      if (!meta?.pool) continue;
      it(`${courseId}/${lessonId}: no taught position, and still a full set`, () => {
        const pool = JSON.parse(readFileSync(resolve('static/pools/tactics', `${meta.pool}.json`), 'utf8')).puzzles as Array<{ fen: string; moves: string[] }>;
        const left = withoutTaught(pool, taught);
        const taughtFens = new Set(taught.scenes.flatMap((s) => s.steps.flatMap((st) => [st.fen, st.fenAfter])).map((f) => f.split(' ').slice(0, 2).join(' ')));
        for (const p of left) expect(taughtFens.has(p.fen.split(' ').slice(0, 2).join(' '))).toBe(false);
        expect(left.length).toBeGreaterThanOrEqual(meta.count);
      });
    }
  }
});
