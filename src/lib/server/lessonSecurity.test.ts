import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { AuthedUser } from './auth';
import {
  authorizeLessonRequest,
  mayReadLesson,
  ratingExamUnlocksLesson,
  PRIVATE_LESSON_HEADERS,
  PUBLIC_LESSON_HEADERS,
} from './lessonEntitlements';
import { findCatalogLesson } from './lessonCatalog';
import { protectedLessonCourse } from './protectedLessonContent';

const request = new Request('https://convertchess.com/api/lessons/example/example');
const user: AuthedUser = { id: 'user-1', email: 'player@example.test' };

describe('Premium lesson authorization', () => {
  it('allows a public lesson to anonymous visitors without querying identity', async () => {
    const getUser = vi.fn();
    const getTier = vi.fn();

    const result = await authorizeLessonRequest(request, true, { getUser, getTier });

    expect(result.allowed).toBe(true);
    expect(getUser).not.toHaveBeenCalled();
    expect(getTier).not.toHaveBeenCalled();
  });

  it('denies a protected lesson to anonymous and Free-tier callers', async () => {
    const anonymous = await authorizeLessonRequest(request, false, {
      getUser: async () => null,
      getTier: async () => 'premium',
    });
    const free = await authorizeLessonRequest(request, false, {
      getUser: async () => user,
      getTier: async () => 'free',
    });

    expect(anonymous.allowed).toBe(false);
    expect(free.allowed).toBe(false);
    expect(mayReadLesson(false, free.actor)).toBe(false);
  });

  it('allows a protected lesson only after the server resolves Premium', async () => {
    const premium = await authorizeLessonRequest(request, false, {
      getUser: async () => user,
      getTier: async () => 'premium',
    });

    expect(premium).toEqual({ allowed: true, actor: { userId: user.id, tier: 'premium' } });
  });
});

describe("a free account's daily Premium lessons", () => {
  const key = { lessonKey: 'lucena:lucena-1', spend: true };
  const freeAccount = (opened: boolean, spend: { allowed: boolean; used: number; limit: number }) => {
    const spendLesson = vi.fn(async () => spend);
    return { deps: { getUser: async () => user, getTier: async () => 'free' as const, openedToday: async () => opened, spendLesson }, spendLesson };
  };

  it('asks a guest to sign in for them', async () => {
    const result = await authorizeLessonRequest(request, false, { getUser: async () => null, getTier: async () => 'free' }, key);
    expect(result).toMatchObject({ allowed: false, refusal: 'signin' });
  });

  it('opens a lesson on one of the day, and says how many are used', async () => {
    const { deps, spendLesson } = freeAccount(false, { allowed: true, used: 1, limit: 2 });
    expect(await authorizeLessonRequest(request, false, deps, key)).toMatchObject({ allowed: true, used: 1, limit: 2 });
    expect(spendLesson).toHaveBeenCalledWith(user.id, 'lucena:lucena-1');
  });

  it('opens a lesson already opened today without spending another', async () => {
    const { deps, spendLesson } = freeAccount(true, { allowed: false, used: 2, limit: 2 });
    expect(await authorizeLessonRequest(request, false, deps, key)).toMatchObject({ allowed: true });
    expect(spendLesson).not.toHaveBeenCalled();
  });

  it("refuses a new lesson once the day's are used", async () => {
    const { deps } = freeAccount(false, { allowed: false, used: 2, limit: 2 });
    expect(await authorizeLessonRequest(request, false, deps, key)).toMatchObject({ allowed: false, refusal: 'limit' });
  });

  it("never spends one on a lesson's extras (its challenge, its copy)", async () => {
    const { deps, spendLesson } = freeAccount(false, { allowed: true, used: 1, limit: 2 });
    expect(await authorizeLessonRequest(request, false, deps, { lessonKey: 'lucena:lucena-1' })).toMatchObject({ allowed: false });
    expect(spendLesson).not.toHaveBeenCalled();
  });
});

describe('personalized rating-result sample', () => {
  const exam = {
    id: '00000000-0000-0000-0000-000000000001', user_id: null, guest_token_hash: 'a'.repeat(64),
    level: 1200, kind: 'rating', positions: [{ id: 'p1', skillId: 'pawn-race' }],
    results: { '0': { passed: false, reason: 'move_cap', userMoves: 8 } }, lines: {}, score: 1250,
    passed: null, perfect: null, started_at: '2026-10-25T09:00:00.000Z', finished_at: '2026-10-25T09:05:00.000Z',
  } as Parameters<typeof ratingExamUnlocksLesson>[0];

  it('unlocks only the first lesson for a technique actually missed in the completed test', () => {
    expect(ratingExamUnlocksLesson(exam, 'pawn-endgame-fundamentals', 'pawn-race-1')).toBe(true);
    expect(ratingExamUnlocksLesson(exam, 'pawn-endgame-fundamentals', 'rule-of-the-square-box')).toBe(false);
    expect(ratingExamUnlocksLesson({ ...exam, finished_at: null }, 'pawn-endgame-fundamentals', 'pawn-race-1')).toBe(false);
    expect(ratingExamUnlocksLesson({ ...exam, results: { '0': { passed: true, reason: 'promoted', userMoves: 8 } } }, 'pawn-endgame-fundamentals', 'pawn-race-1')).toBe(false);
  });
});

describe('lesson response caching', () => {
  it('allows shared caching only for intentionally free lesson payloads', () => {
    expect(PUBLIC_LESSON_HEADERS['cache-control']).toContain('public');
    expect(PRIVATE_LESSON_HEADERS['cache-control']).toContain('no-store');
    expect(PRIVATE_LESSON_HEADERS.vary).toBe('Authorization');
  });
});

describe('protected lesson payload boundaries', () => {
  it('offers all of a lesson’s examples without exposing neighbouring lessons', async () => {
    const course = await protectedLessonCourse('rook-endgames', 'rook-lucena-1');
    expect(course?.lines).toHaveLength(8);
    expect(course?.lines.every((line) => line.id === 'rook-lucena-1' || line.sequenceId === 'rook-lucena-1')).toBe(true);
    // Only the two demo courses are free in full; the searched-for ones are Premium.
    expect(findCatalogLesson('pawn-endgame-fundamentals', 'rule-of-the-square-box')?.isFree).toBe(true);
    expect(findCatalogLesson('rook-endgames', 'rook-lucena-1')?.isFree).toBe(false);
    expect(findCatalogLesson('pawn-endgame-fundamentals', 'opposition-white-to-move')?.isFree).toBe(false);
    expect(findCatalogLesson('rook-endgames', 'rook-philidor-1')?.isFree).toBe(false);
  });

  it('returns only the requested lesson rather than its whole paid course', async () => {
    const requested = 'pawn-breakthroughs';
    const course = await protectedLessonCourse('pawn-endgame-fundamentals', requested);

    expect(course).not.toBeNull();
    expect(course?.learnLineIds).toEqual([requested]);
    expect(course?.lines.length).toBeGreaterThan(0);
    expect(course?.lines.every((line) => line.id === requested || line.sequenceId === requested)).toBe(true);
    expect(course?.lines.some((line) => line.id === 'opposition-white-to-move')).toBe(false);
    expect(findCatalogLesson('pawn-endgame-fundamentals', requested)?.isFree).toBe(false);
  });
});

describe('public lesson catalogue', () => {
  it('contains catalogue fields but no interactive instructions or answers', () => {
    const publicCatalog = JSON.parse(readFileSync('static/lesson-catalog.json', 'utf8'));
    const serialized = JSON.stringify(publicCatalog);
    const protectedKeys = [
      'mainLine', 'coachText', 'coachPrompt', 'acceptedMoves', 'refutations', 'betterMoves',
      'completionText', 'variants', 'planCheckpoints', 'failText', 'proposedMove',
    ];

    for (const key of protectedKeys) expect(serialized).not.toContain(`"${key}"`);
  });

  it('ships no course or challenge JSON directory under static', () => {
    expect(existsSync(resolve('static/courses'))).toBe(false);
    expect(existsSync(resolve('static/challenges'))).toBe(false);
    expect(readdirSync('content/courses').filter((name) => name.endsWith('.json')).length).toBeGreaterThan(0);
  });
});
