import { describe, expect, it, vi } from 'vitest';

vi.mock('$env/dynamic/private', () => ({ env: { LIFECYCLE_CRON_SECRET: 'test-secret' } }));

const {
  TRAINING_EMAIL_NOTICE_AT,
  isComeBackDue,
  isWelcomeDue,
  unsubscribeUrl,
  verifyUnsubscribeToken,
  weakestCategory,
} = await import('./trainingEmails');
const { welcomeEmail, comeBackEmail } = await import('./emailTemplates');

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
    expect(isComeBackDue({ createdAt: CREATED, lastActiveAt: null }, at(60))).toBe(false);
    expect(isComeBackDue({ createdAt: CREATED, lastActiveAt: null }, at(8 * 24))).toBe(false);
  });

  it('sends the one reminder on day 1 instead, unless they were on the site in the last 12 hours', () => {
    expect(isComeBackDue({ createdAt: CREATED, lastActiveAt: null }, at(24))).toBe(true);
    expect(isComeBackDue({ createdAt: CREATED, lastActiveAt: at(1).toISOString() }, at(30))).toBe(true);
    expect(isComeBackDue({ createdAt: CREATED, lastActiveAt: at(25).toISOString() }, at(30))).toBe(false);
    expect(isComeBackDue({ createdAt: CREATED, lastActiveAt: null }, at(10))).toBe(false); // too soon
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

describe('emails built from the rating test', () => {
  const unsub = 'https://x/unsub';
  const test = { rating: 1240, skillName: 'Passed Pawns', lessonHref: '/courses/pawn-endgame-fundamentals/promoting-passed-pawn-1/learn?result=e1' };
  const beginner = { rating: 640, skillName: 'The Ladder Mate', lessonHref: '/courses/basic-checkmates/two-rook-ladder/learn?result=e2' };

  it('welcome leads with their rating and gap, then Convert It at their level', () => {
    const email = welcomeEmail({ category: null, unsubscribeUrl: unsub, test });
    expect(email.subject).toBe('Your level: 1240');
    expect(email.text).toContain('Biggest gap: Passed Pawns');
    expect(email.html).toContain('/courses/pawn-endgame-fundamentals/promoting-passed-pawn-1/learn?result=e1&amp;utm_source=email'.replace('&amp;', '&'));
    expect(email.html).toContain('/convert-it?elo=1240&utm_source=email');
  });

  it('sends beginners to the lesson only', () => {
    for (const email of [welcomeEmail({ category: null, unsubscribeUrl: unsub, test: beginner }), comeBackEmail({ category: null, unsubscribeUrl: unsub, test: beginner })]) {
      expect(email.html).toContain('two-rook-ladder');
      expect(email.html).not.toContain('/convert-it');
    }
  });

  it('reminder offers three positions at their Convert It level', () => {
    const email = comeBackEmail({ category: null, unsubscribeUrl: unsub, test });
    expect(email.subject).toBe('Three positions at the 1200 level');
    expect(email.html).toContain('/convert-it?elo=1240&utm_source=email&utm_medium=email&utm_campaign=reminder');
  });

  it('always carries the unsubscribe link', () => {
    for (const email of [welcomeEmail({ category: null, unsubscribeUrl: unsub, test }), comeBackEmail({ category: null, unsubscribeUrl: unsub, test }), comeBackEmail({ category: null, unsubscribeUrl: unsub, test: beginner })]) {
      expect(email.text).toContain(unsub);
      expect(email.html).toContain(unsub);
    }
  });
});

describe('weekly coach-report email', () => {
  const NEW = '2026-11-13T09:00:00.000Z'; // after the notice mentioned it
  const REPORT = Date.parse('2026-11-14T12:00:00.000Z');
  const after = (days: number) => new Date(REPORT + days * 86_400_000);

  it('is due a week after the latest report, and only for accounts told about it', async () => {
    const { isWeeklyReportDue } = await import('./trainingEmails');
    expect(isWeeklyReportDue({ createdAt: NEW, lastReportAt: REPORT }, after(6.9))).toBe(false);
    expect(isWeeklyReportDue({ createdAt: NEW, lastReportAt: REPORT }, after(7.5))).toBe(true);
    expect(isWeeklyReportDue({ createdAt: NEW, lastReportAt: REPORT }, after(9.5))).toBe(false);
    expect(isWeeklyReportDue({ createdAt: '2026-11-01T00:00:00Z', lastReportAt: REPORT }, after(8))).toBe(false);
  });

  it('names last week\'s weak spot and links to the report, with an unsubscribe', async () => {
    const { weeklyReportEmail } = await import('./emailTemplates');
    const email = weeklyReportEmail({ weakSpot: { label: 'Time management', you: '33%' }, unsubscribeUrl: 'https://x/unsub' });
    expect(email.subject).toBe('Is your time management getting better?');
    expect(email.text).toContain('time management (33%)');
    expect(email.text).toContain('/review?utm_source=email');
    expect(email.html).toContain('https://x/unsub');
    expect(weeklyReportEmail({ weakSpot: null, unsubscribeUrl: 'u' }).subject).toBe('Your weekly coach report is ready');
  });
});
