import { describe, expect, it, vi } from 'vitest';
import { FREE_SKILLS_BY_SUBJECT, isFreeSkill } from '$lib/courses/entitlements';
import { PUZZLE_SUBJECTS, tacticsCourse } from './registry';
import { COURSE_COUNTS, PUZZLE_COUNTS } from '$lib/lessonCounts';

const authorize = vi.fn();
vi.mock('$lib/server/lessonEntitlements', () => ({
  authorizeLessonRequest: (...args: unknown[]) => authorize(...args),
  PRIVATE_LESSON_HEADERS: { 'cache-control': 'private, no-store' },
  PUBLIC_LESSON_HEADERS: { 'cache-control': 'public, max-age=60' },
}));
const { GET } = await import('../../routes/api/learn/taught/[courseId]/[lessonId]/+server');

const call = (courseId: string, lessonId: string) =>
  (GET as unknown as (event: unknown) => Promise<Response>)({ request: new Request('http://x'), params: { courseId, lessonId }, setHeaders: () => {} });

describe('which Tactics, Openings and Strategy courses are free', () => {
  for (const subject of ['tactics', 'openings', 'strategy'] as const) {
    it(`${subject}: every free course exists, one at least is free, and some stay Premium`, () => {
      const courses = PUZZLE_SUBJECTS[subject].courses.map((c) => c.id);
      const free = FREE_SKILLS_BY_SUBJECT[subject];
      expect(free.length).toBeGreaterThan(0);
      for (const id of free) expect(courses, id).toContain(id);
      expect(courses.filter((id) => !isFreeSkill(id)).length, 'Premium is not empty').toBeGreaterThan(0);
    });
  }
  it('the pricing numbers count them', () => {
    expect(PUZZLE_COUNTS.courses).toBe(13);
    expect(PUZZLE_COUNTS.free).toBe(4);
    expect(COURSE_COUNTS.free).toBeGreaterThanOrEqual(PUZZLE_COUNTS.free);
  });
});

describe('GET /api/learn/taught', () => {
  it('sends a free course to anyone', async () => {
    authorize.mockResolvedValue({ allowed: true, actor: { userId: null, tier: 'free' } });
    const response = await call('forks', 'knight-forks');
    expect(response.status).toBe(200);
    expect((await response.json()).lesson.scenes.length).toBeGreaterThan(0);
    expect(authorize).toHaveBeenLastCalledWith(expect.anything(), true);
  });

  it('asks for Premium on every other course, and sends no lesson without it', async () => {
    authorize.mockResolvedValue({ allowed: false, actor: { userId: null, tier: 'free' } });
    expect(tacticsCourse('pins-skewers')).toBeTruthy();
    await expect(call('pins-skewers', 'pin-to-king')).rejects.toMatchObject({ status: 403 });
    expect(authorize).toHaveBeenLastCalledWith(expect.anything(), false);
  });

  it('sends a Premium lesson to a Premium account', async () => {
    authorize.mockResolvedValue({ allowed: true, actor: { userId: 'u', tier: 'premium' } });
    const response = await call('pins-skewers', 'pin-to-king');
    expect((await response.json()).lesson.scenes.length).toBeGreaterThan(0);
  });

  it('answers 404 for a course or lesson that does not exist', async () => {
    await expect(call('nope', 'nope')).rejects.toMatchObject({ status: 404 });
    await expect(call('forks', 'nope')).rejects.toMatchObject({ status: 404 });
  });
});
