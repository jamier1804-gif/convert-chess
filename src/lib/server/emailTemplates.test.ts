import { describe, expect, it } from 'vitest';
import { trialEndingEmail, abandonedCheckoutEmail, cancellationFeedbackEmail } from './emailTemplates';

describe('trialEndingEmail', () => {
  it('says "tomorrow" for one day left, not "in 1 days"', () => {
    const email = trialEndingEmail({ daysLeft: 1, category: 'rook' });
    expect(email.subject).toContain('tomorrow');
    expect(email.subject).not.toContain('1 days');
  });

  it('pluralises correctly for multiple days and names the category', () => {
    const email = trialEndingEmail({ daysLeft: 3, category: 'rook' });
    expect(email.subject).toContain('in 3 days');
    expect(email.text).toContain('rook');
    expect(email.html).toContain('/plan');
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
    expect(email.subject.toLowerCase()).toContain('repair plan');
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
