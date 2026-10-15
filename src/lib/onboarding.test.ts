import { describe, expect, it } from 'vitest';
import { parseOnboardingDraft, recommendedStart } from './onboarding';

describe('onboarding draft', () => {
  it('rejects stale or malformed drafts', () => {
    expect(parseOnboardingDraft('{')).toMatchObject({ version: 1, step: 1, ratingBand: null });
    expect(parseOnboardingDraft(JSON.stringify({ version: 2, step: 4 }))).toMatchObject({ version: 1, step: 1 });
  });

  it('normalises unknown to an exclusive focus', () => {
    expect(parseOnboardingDraft(JSON.stringify({ version: 1, focuses: ['rook', 'unknown'], step: 9 })).focuses).toEqual(['unknown']);
  });

  it('uses a deterministic first recommendation', () => {
    expect(recommendedStart(['converting', 'rook']).href).toBe('/convert-it');
    expect(recommendedStart([]).mode).toBe('safe-or-blunder');
  });
});
