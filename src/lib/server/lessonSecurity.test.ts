import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { AuthedUser } from './auth';
import {
  authorizeLessonRequest,
  mayReadLesson,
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

describe('lesson response caching', () => {
  it('allows shared caching only for intentionally free lesson payloads', () => {
    expect(PUBLIC_LESSON_HEADERS['cache-control']).toContain('public');
    expect(PRIVATE_LESSON_HEADERS['cache-control']).toContain('no-store');
    expect(PRIVATE_LESSON_HEADERS.vary).toBe('Authorization');
  });
});

describe('protected lesson payload boundaries', () => {
  it('returns only the requested lesson rather than its whole paid course', async () => {
    const requested = 'distant-opposition-1';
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
