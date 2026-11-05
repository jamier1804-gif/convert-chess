import { beforeEach, describe, expect, it, vi } from 'vitest';

const { track, enabled } = vi.hoisted(() => ({ track: vi.fn(), enabled: vi.fn(() => true) }));
vi.mock('$lib/analytics', () => ({ track, aggregateMetricsEnabled: enabled }));
import { sobFunnelStep } from './sobFunnel';

describe('Safe or Blunder funnel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    enabled.mockReturnValue(true);
    const data = new Map<string, string>();
    vi.stubGlobal('window', {});
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => data.set(key, value),
    });
  });

  it('counts each milestone once only after a player answers', () => {
    sobFunnelStep('pricing');
    expect(track).not.toHaveBeenCalled();
    sobFunnelStep('first_answer');
    sobFunnelStep('first_answer');
    sobFunnelStep('completed');
    sobFunnelStep('completed');
    expect(track.mock.calls).toEqual([['sob_funnel_first_answer'], ['sob_funnel_completed']]);
  });

  it('respects analytics opt-out', () => {
    enabled.mockReturnValue(false);
    sobFunnelStep('first_answer');
    enabled.mockReturnValue(true);
    sobFunnelStep('completed');
    expect(track).not.toHaveBeenCalled();
  });
});
