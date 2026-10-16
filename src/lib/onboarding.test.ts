import { describe, expect, it } from 'vitest';
import { EMPTY_ONBOARDING_DRAFT, parseOnboardingDraft } from './onboarding';

describe('onboarding draft', () => {
  it('rejects stale or malformed drafts', () => {
    expect(parseOnboardingDraft(null)).toEqual(EMPTY_ONBOARDING_DRAFT);
    expect(parseOnboardingDraft('{nope')).toEqual(EMPTY_ONBOARDING_DRAFT);
    expect(parseOnboardingDraft(JSON.stringify({ version: 1, platform: 'lichess', username: 'x' }))).toEqual(EMPTY_ONBOARDING_DRAFT);
  });

  it('keeps a valid scan account and drops an unknown platform', () => {
    expect(parseOnboardingDraft(JSON.stringify({ version: 2, platform: 'chesscom', username: 'magnus' })))
      .toEqual({ version: 2, platform: 'chesscom', username: 'magnus' });
    expect(parseOnboardingDraft(JSON.stringify({ version: 2, platform: 'icc', username: 'x' })).platform).toBeNull();
  });
});
