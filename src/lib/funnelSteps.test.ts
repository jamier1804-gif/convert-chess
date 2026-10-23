import { describe, expect, it } from 'vitest';
import { isFunnelStep, normalizeCampaign } from './funnelSteps';

describe('anonymous funnel steps', () => {
  it('accepts only known steps', () => {
    expect(isFunnelStep('checkup_completed')).toBe(true);
    expect(isFunnelStep('anything_else')).toBe(false);
    expect(isFunnelStep(42)).toBe(false);
  });

  it('accepts the journey-path and rating-test-journey steps, and rejects near misses', () => {
    expect(isFunnelStep('rating_test_journey_clicked')).toBe(true);
    expect(isFunnelStep('journey_path_viewed')).toBe(true);
    expect(isFunnelStep('rating_test_journey_clickd')).toBe(false);
    expect(isFunnelStep('journey_path_view')).toBe(false);
    expect(isFunnelStep('')).toBe(false);
  });

  it('keeps campaign keys short and plain', () => {
    expect(normalizeCampaign('Safe_Or_Blunder_01')).toBe('safe_or_blunder_01');
    expect(normalizeCampaign('x'.repeat(41))).toBe('(none)');
    expect(normalizeCampaign('bad value!')).toBe('(none)');
    expect(normalizeCampaign(null)).toBe('(none)');
  });
});
