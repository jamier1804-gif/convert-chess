import { describe, expect, it } from 'vitest';
import { builderStorageCourseId, isBuilderDraftId, validateBuilderDraft } from './builder';

const id = '550e8400-e29b-41d4-a716-446655440000';
const draft = {
  version: 1 as const,
  id,
  courseId: 'pawn-endgame-fundamentals',
  courseTitle: 'Pawn Endgame Fundamentals',
  lessonTitle: 'Rule of the Square',
  lessonSummary: '',
  expectedResult: 'win' as const,
  startFen: '8/8/8/4k3/8/8/4P3/4K3 w - - 0 1',
  steps: [{
    ply: 1,
    mover: 'white' as const,
    moveSan: 'Kf2',
    moveUci: 'e1f2',
    fenBefore: 'before',
    fenAfter: 'after',
    coachText: 'Bring the king closer.',
    coachPrompt: '',
  }],
  completionText: '',
  createdAt: '2026-10-02T00:00:00.000Z',
  updatedAt: '2026-10-02T00:00:00.000Z',
};

describe('course builder drafts', () => {
  it('accepts the public draft format', () => {
    expect(validateBuilderDraft(draft)).toBe(true);
  });

  it('rejects malformed ids and non-contiguous plies', () => {
    expect(isBuilderDraftId('guessable-draft')).toBe(false);
    expect(validateBuilderDraft({ ...draft, steps: [{ ...draft.steps[0], ply: 2 }] })).toBe(false);
  });

  it('namespaces drafts away from published course overrides', () => {
    expect(builderStorageCourseId(id)).toBe(`builder-${id}`);
  });
});
