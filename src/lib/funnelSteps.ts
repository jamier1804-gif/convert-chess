// Anonymous funnel step counts: daily totals per step and ad campaign.
//
// Consented analytics only sees the ~6% of visitors who turn analytics on,
// which is too few to judge the ad funnel. These counts cover everyone but
// carry nothing about the visitor: no cookie, no device storage, no id —
// just "this step happened once, from this utm_campaign". The server adds
// them to a daily counter (see /api/metrics/step).

export const FUNNEL_STEPS = [
  'landing',
  'checkup_started',
  'checkup_completed',
  'first_play',
  'premium_offer_clicked',
  'save_free_clicked',
  'guest_continue',
  'guest_limit_hit',
  'lesson_started',
  'lesson_completed',
  'pricing_viewed',
  'trial_cta_clicked',
  'rating_test_viewed',
  'rating_test_started',
  'rating_test_finished',
  'rating_test_save_clicked',
  'result_card_shown',
  'result_card_lesson_clicked',
  'result_card_closed',
  'lesson_end_scan_clicked',
] as const;

export type FunnelStep = (typeof FUNNEL_STEPS)[number];

const STEP_SET = new Set<string>(FUNNEL_STEPS);
const CAMPAIGN_RE = /^[a-z0-9_]{1,40}$/;

export function isFunnelStep(value: unknown): value is FunnelStep {
  return typeof value === 'string' && STEP_SET.has(value);
}

/** utm_campaign as a counter key; anything unexpected becomes '(none)'. */
export function normalizeCampaign(value: unknown): string {
  if (typeof value !== 'string') return '(none)';
  const v = value.trim().toLowerCase();
  return CAMPAIGN_RE.test(v) ? v : '(none)';
}
