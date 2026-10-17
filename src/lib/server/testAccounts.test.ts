import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  env: {} as Record<string, string | undefined>,
}));

vi.mock('$env/dynamic/private', () => ({ env: state.env }));

const { isTestAccountEmail } = await import('./testAccounts');

beforeEach(() => {
  state.env.TEST_ACCOUNT_EMAILS = ' bot@example.com, SECOND@example.com ';
});

describe('test account allowlist', () => {
  it('normalizes configured and submitted emails', () => {
    expect(isTestAccountEmail('BOT@example.com')).toBe(true);
    expect(isTestAccountEmail(' second@example.com ')).toBe(true);
  });

  it('rejects emails outside the allowlist', () => {
    expect(isTestAccountEmail('customer@example.com')).toBe(false);
  });

  it('fails closed when the allowlist is unset', () => {
    state.env.TEST_ACCOUNT_EMAILS = undefined;
    expect(isTestAccountEmail('bot@example.com')).toBe(false);
  });
});
