import { describe, expect, it } from 'vitest';
import { mayPrompt, PROMPT_GAP_MS, PROMPTS_PER_VISIT } from './signupPrompt';

describe('sign-up prompt pacing', () => {
  it('asks the first time', () => {
    expect(mayPrompt(1_000_000, null, 0)).toBe(true);
  });

  it('waits a few minutes between asks, unless the moment is big enough', () => {
    const last = 1_000_000;
    expect(mayPrompt(last + PROMPT_GAP_MS - 1, last, 1)).toBe(false);
    expect(mayPrompt(last + PROMPT_GAP_MS, last, 1)).toBe(true);
    expect(mayPrompt(last + 1000, last, 1, true)).toBe(true);
  });

  it('stops for the rest of the visit once the visitor has closed one', () => {
    expect(mayPrompt(9_999_999, 1, 1, true, true)).toBe(false);
  });

  it('stops after a few asks in one visit, even for a big moment', () => {
    expect(mayPrompt(9_999_999, 1, PROMPTS_PER_VISIT, true)).toBe(false);
  });
});
