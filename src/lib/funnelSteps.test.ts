import { describe, expect, it } from 'vitest';
import { isFunnelStep, normalizeCampaign } from './funnelSteps';

describe('anonymous funnel steps', () => {
  it('accepts only known steps', () => {
    expect(isFunnelStep('checkup_completed')).toBe(true);
    expect(isFunnelStep('rating_test_save_clicked')).toBe(true);
    expect(isFunnelStep('result_card_review_clicked')).toBe(true);
    expect(isFunnelStep('auth_completed')).toBe(true);
    expect(isFunnelStep('auth_error')).toBe(true);
    expect(isFunnelStep('checkout_created')).toBe(true);
    expect(isFunnelStep('paywall_dismissed')).toBe(true);
    expect(isFunnelStep('review_finished')).toBe(true);
    expect(isFunnelStep('trainer_locked_clicked')).toBe(true);
    expect(isFunnelStep('anything_else')).toBe(false);
    expect(isFunnelStep(42)).toBe(false);
  });

  it('keeps campaign keys short and plain', () => {
    expect(normalizeCampaign('Safe_Or_Blunder_01')).toBe('safe_or_blunder_01');
    expect(normalizeCampaign('x'.repeat(41))).toBe('(none)');
    expect(normalizeCampaign('bad value!')).toBe('(none)');
    expect(normalizeCampaign(null)).toBe('(none)');
  });
});
