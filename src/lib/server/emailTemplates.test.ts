import { describe, expect, it } from 'vitest';
import { trialEndingEmail, trialEndingCancelledEmail, abandonedCheckoutEmail, cancellationFeedbackEmail } from './emailTemplates';

describe('trialEndingEmail', () => {
  it('says "tomorrow" for one day left, not "in 1 days"', () => {
    const email = trialEndingEmail({ daysLeft: 1, category: 'rook' });
    expect(email.subject).toContain('tomorrow');
    expect(email.subject).not.toContain('1 days');
  });

  it('pluralises correctly for multiple days and links to live product surfaces', () => {
    const email = trialEndingEmail({ daysLeft: 3, category: 'rook' });
    expect(email.subject).toContain('in 3 days');
    expect(email.text).toContain('Continue your endgame training');
    expect(email.html).toContain('Continue training');
    expect(email.html).not.toContain('/plan');
  });
});

describe('abandonedCheckoutEmail', () => {
  it('names the category when known', () => {
    const email = abandonedCheckoutEmail({ category: 'pawn' });
    expect(email.subject).toContain('pawn');
  });

  it('falls back to generic copy without a category', () => {
    const email = abandonedCheckoutEmail({ category: null });
    expect(email.subject).not.toContain('null');
    expect(email.subject.toLowerCase()).toContain('endgame training');
  });

  it('never claims a charge happened', () => {
    const email = abandonedCheckoutEmail({ category: null });
    expect(email.text.toLowerCase()).toContain('nothing was charged');
  });
});

describe('cancellationFeedbackEmail', () => {
  it('uses the provided support address, not a hardcoded one', () => {
    const email = cancellationFeedbackEmail({ supportEmail: 'help@example.com' });
    expect(email.html).toContain('help@example.com');
    expect(email.text).toContain('help@example.com');
  });
});

describe('trialEndingCancelledEmail', () => {
  it('says there is no charge and invites them to keep Premium', () => {
    const email = trialEndingCancelledEmail({ daysLeft: 1 });
    expect(email.subject).toBe('Your Premium ends tomorrow');
    expect(email.text).toContain("won't be charged");
    expect(email.text).not.toContain('unless you cancel');
    expect(email.html).toContain('Keep Premium');
  });
});

describe('cancellation reasons and trial welcome', () => {
  it('offers every cancel reason as a one-tap link', async () => {
    const { CANCEL_REASONS } = await import('$lib/cancelReasons');
    const email = cancellationFeedbackEmail({ supportEmail: 'help@example.com' });
    for (const reason of CANCEL_REASONS) expect(email.html).toContain(`/api/feedback/cancel?r=${reason.id}`);
  });

  it('tells a new trialist when the free week ends and that cancelling before then is free', async () => {
    const { trialWelcomeEmail } = await import('./emailTemplates');
    const email = trialWelcomeEmail({ trialEndsAt: '2026-11-08T14:15:00Z' });
    expect(email.text).toContain('8 November');
    expect(email.text).toContain('without paying');
  });
});
