import { describe, expect, it } from 'vitest';
import { trialEndingEmail, abandonedCheckoutEmail, cancellationFeedbackEmail, reviewsDueEmail } from './emailTemplates';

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

describe('reviewsDueEmail', () => {
  it('names the count, links to /review, and always carries the opt-out', () => {
    const unsubscribeUrl = 'https://convertchess.com/api/reviews/reminders/unsubscribe?u=x&t=y';
    const one = reviewsDueEmail({ dueCount: 1, unsubscribeUrl });
    expect(one.subject).toBe('1 lesson is due for review');
    const many = reviewsDueEmail({ dueCount: 4, unsubscribeUrl });
    expect(many.subject).toBe('4 lessons are due for review');
    for (const part of [many.html, many.text]) {
      expect(part).toContain('/review');
      expect(part).toContain(unsubscribeUrl);
    }
  });
});
