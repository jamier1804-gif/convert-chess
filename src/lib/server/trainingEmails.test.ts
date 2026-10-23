import { describe, expect, it, vi } from 'vitest';

vi.mock('$env/dynamic/private', () => ({ env: { LIFECYCLE_CRON_SECRET: 'test-secret' } }));

const {
  TRAINING_EMAIL_NOTICE_AT,
  isComeBackDue,
  isRetestDue,
  isWelcomeDue,
  unsubscribeUrl,
  verifyUnsubscribeToken,
  weakestCategory,
} = await import('./trainingEmails');
const { welcomeEmail, comeBackEmail, retestEmail } = await import('./emailTemplates');

const CREATED = '2026-10-20T12:00:00.000Z';
const at = (hours: number) => new Date(Date.parse(CREATED) + hours * 3_600_000);

describe('training email windows', () => {
  it('welcomes new accounts soon after sign-up, once the notice was live', () => {
    expect(isWelcomeDue(CREATED, at(1))).toBe(true);
    expect(isWelcomeDue(CREATED, at(80))).toBe(false);
    expect(isWelcomeDue('2026-10-13T12:00:00Z', at(1))).toBe(false); // before the notice
    expect(Date.parse(TRAINING_EMAIL_NOTICE_AT)).toBeLessThan(Date.parse(CREATED));
  });

  it('nudges only accounts that never came back, 3-7 days in', () => {
    expect(isComeBackDue({ createdAt: CREATED, lastActiveAt: null }, at(4 * 24))).toBe(true);
    expect(isComeBackDue({ createdAt: CREATED, lastActiveAt: at(2).toISOString() }, at(4 * 24))).toBe(true);
    expect(isComeBackDue({ createdAt: CREATED, lastActiveAt: at(30).toISOString() }, at(4 * 24))).toBe(false);
    expect(isComeBackDue({ createdAt: CREATED, lastActiveAt: null }, at(2 * 24))).toBe(false);
    expect(isComeBackDue({ createdAt: CREATED, lastActiveAt: null }, at(8 * 24))).toBe(false);
  });
});

describe('weakestCategory', () => {
  it('picks the lowest accuracy among types with a miss and 2+ answers', () => {
    expect(weakestCategory({ categoryStats: {
      pawn: { correct: 1, total: 2 }, rook: { correct: 0, total: 2 }, queen: { correct: 0, total: 1 },
    } })).toBe('rook');
  });

  it('is null without usable stats', () => {
    expect(weakestCategory(null)).toBeNull();
    expect(weakestCategory({ categoryStats: { pawn: { correct: 3, total: 3 } } })).toBeNull();
  });
});

describe('unsubscribe link', () => {
  it('verifies its own signature and rejects tampering', () => {
    const url = new URL(unsubscribeUrl('user-1')!);
    const token = url.searchParams.get('t')!;
    expect(url.pathname).toBe('/api/email/unsubscribe');
    expect(verifyUnsubscribeToken('user-1', token)).toBe(true);
    expect(verifyUnsubscribeToken('user-2', token)).toBe(false);
    expect(verifyUnsubscribeToken('user-1', 'nope')).toBe(false);
  });
});

describe('training email copy', () => {
  it('names the weak spot and always carries the unsubscribe link', () => {
    const welcome = welcomeEmail({ category: 'rook', unsubscribeUrl: 'https://x/unsub' });
    expect(welcome.subject).toBe('Your weak spot: rook endings');
    for (const email of [welcome, comeBackEmail({ category: null, unsubscribeUrl: 'https://x/unsub' })]) {
      expect(email.text).toContain('https://x/unsub');
      expect(email.html).toContain('https://x/unsub');
    }
  });
});

describe('retest reminder', () => {
  const CREATED = '2026-10-24T09:00:00.000Z'; // after the retest notice went live
  const TEST = '2026-10-24T12:00:00.000Z';
  const after = (days: number) => new Date(Date.parse(TEST) + days * 86_400_000);

  it('is due 7 to 9 days after the latest test, not before or long after', () => {
    expect(isRetestDue({ createdAt: CREATED, lastTestAt: TEST }, after(6.9))).toBe(false);
    expect(isRetestDue({ createdAt: CREATED, lastTestAt: TEST }, after(7.5))).toBe(true);
    expect(isRetestDue({ createdAt: CREATED, lastTestAt: TEST }, after(9.5))).toBe(false);
  });

  it('never emails accounts created before the notice mentioned retest reminders', () => {
    expect(isRetestDue({ createdAt: '2026-10-23T16:49:00Z', lastTestAt: TEST }, after(8))).toBe(false);
  });

  it('names the last rating and links to the test with an unsubscribe', () => {
    const email = retestEmail({ rating: 1440, unsubscribeUrl: 'https://x/unsub' });
    expect(email.text).toContain('about 1440');
    expect(email.text).toContain('/rating-test?utm_source=email');
    expect(email.html).toContain('https://x/unsub');
  });
});
