// Session-scoped flags let us count milestones for people who actually played
// Safe or Blunder. Only aggregate events are sent; no session ID is transmitted.
import { aggregateMetricsEnabled, track } from '$lib/analytics';

type Milestone = 'first_answer' | 'completed' | 'save_clicked' | 'signup' | 'pricing' | 'trial_clicked' | 'checkout_created';
const prefix = 'cc_sob_funnel_';

export function sobFunnelStep(step: Milestone): void {
  if (typeof window === 'undefined' || !aggregateMetricsEnabled()) return;
  try {
    if (step !== 'first_answer' && !sessionStorage.getItem(prefix + 'first_answer')) return;
    if (sessionStorage.getItem(prefix + step)) return;
    sessionStorage.setItem(prefix + step, '1');
    track(`sob_funnel_${step}`);
  } catch { /* Metrics must never interrupt play. */ }
}
