// Anonymous funnel step counts: daily totals per step and ad campaign.
//
// These counts carry nothing about the visitor: no cookie, no device storage,
// no id — just "this step happened once, from this utm_campaign". The server
// adds them to a daily counter (see /api/metrics/step).

export const FUNNEL_STEPS = [
  'landing',
  // The first-run setup at /welcome (see routes/welcome).
  'welcome_started',
  'welcome_completed',
  'checkup_started',
  'checkup_completed',
  'first_play',
  'premium_offer_clicked',
  'save_free_clicked',
  'guest_continue',
  'guest_limit_hit',
  'lesson_started',
  'lesson_completed',
  // How deep into a multi-example lesson a visitor got before leaving.
  'lesson_example_1',
  'lesson_example_2',
  'lesson_example_3',
  'lesson_example_4',
  'lesson_example_5',
  'lesson_example_6',
  'lesson_example_7',
  'lesson_example_8',
  'lesson_example_9',
  'lesson_example_10',
  'pricing_viewed',
  'trial_cta_clicked',
  'rating_test_viewed',
  'rating_test_started',
  'rating_test_finished',
  'rating_test_save_clicked',
  'result_card_shown',
  'result_card_shared',
  'result_card_review_clicked',
  'result_card_lesson_clicked',
  'result_courses_clicked',
  'result_card_closed',
  'result_card_retry_clicked',
  'result_card_abandoned',
  'result_card_dwell_lt3',
  'result_card_dwell_3_10',
  'result_card_dwell_10_30',
  'result_card_dwell_30_plus',
  'result_card_post_close_engaged',
  'result_correction_solved',
  'result_correction_missed',
  'rating_result_lesson_started',
  'rating_result_lesson_completed',
  'rating_result_mastery_started',
  'rating_result_mastery_completed',
  'scan_page_viewed',
  'homepage_scan_clicked',
  'nav_signin_clicked',
  'auth_modal_shown',
  'auth_modal_dismissed',
  'auth_google_clicked',
  'auth_email_submitted',
  'auth_completed',
  'auth_error',
  'checkout_created',
  'paywall_dismissed',
  'scan_completed',
  'scan_premium_clicked',
  'scan_signup_clicked',
  'result_card_remind_clicked',
  'result_path_offer_clicked',
  'result_path_locked_clicked',
  'result_path_lesson_clicked',
  'lesson_end_premium_clicked',
  'lesson_preview_started',
  'lesson_preview_completed',
  'lesson_preview_paywall_clicked',
  'report_viewed',
  'report_premium_clicked',
  'report_signup_clicked',
  // The coach report: username in, graded games, the report, and what people do with it.
  'review_submitted',
  'review_lookup_failed',
  'review_grading_started',
  'review_early_read',
  'review_early_shown',
  'review_finished',
  'review_stopped',
  'review_practice_clicked',
  'review_course_clicked',
  'review_signup_shown',
  'review_signup_clicked',
  'review_shared',
  'trainer_opened',
  'trainer_finished',
  'daily_plan_finished',
  'daily_plan_clicked',
  'openings_opened',
  'openings_train_clicked',
  'trainer_locked_clicked',
  // How far into a practice set (the weekly plan and the other trainers) a player got, and how each position went.
  'trainer_position_1',
  'trainer_position_2',
  'trainer_position_3',
  'trainer_position_4',
  'trainer_position_5',
  'trainer_position_6',
  'trainer_position_7',
  'trainer_position_8',
  'trainer_position_9',
  'trainer_position_10',
  'trainer_position_solved',
  'trainer_position_helped',
  'trainer_wrong_move',
  // The report's weekly plan card scrolled into view: whether people even reach it.
  'report_plan_seen',
  // One game under review (the Chess.com-style board).
  'game_review_opened',
  'game_review_started',
  // Why a subscriber cancelled (see $lib/cancelReasons.ts).
  'cancel_survey_shown',
  'cancel_survey_kept',
  'cancel_reason_too_hard',
  'cancel_reason_no_time',
  'cancel_reason_price',
  'cancel_reason_trying',
  'cancel_reason_missing',
] as const;

export type FunnelStep = (typeof FUNNEL_STEPS)[number];

const STEP_SET = new Set<string>(FUNNEL_STEPS);
const CAMPAIGN_RE = /^[a-z0-9_]{1,40}$/;

/** The step for reaching position `n` of a practice set, clamped to the steps that exist. */
export function trainerPositionStep(n: number): FunnelStep {
  const clamped = Math.min(Math.max(Math.trunc(n), 1), 10);
  return `trainer_position_${clamped}` as FunnelStep;
}

/** The coach funnel in order, for the admin dashboard: home to report to practice to money. */
export const COACH_FUNNEL: Array<{ step: FunnelStep; label: string }> = [
  { step: 'landing', label: 'Landed on the site' },
  { step: 'review_submitted', label: 'Entered a username' },
  { step: 'review_grading_started', label: 'Grading started' },
  { step: 'review_finished', label: 'Report finished' },
  { step: 'report_plan_seen', label: 'Scrolled to the weekly plan' },
  { step: 'daily_plan_clicked', label: "Started this week's practice" },
  { step: 'trainer_opened', label: 'Opened any practice' },
  { step: 'trainer_position_1', label: 'Reached position 1' },
  { step: 'trainer_position_3', label: 'Reached position 3' },
  { step: 'trainer_position_8', label: 'Reached position 8' },
  { step: 'trainer_finished', label: 'Finished a practice set' },
  { step: 'review_signup_clicked', label: 'Clicked to save the report' },
  { step: 'auth_completed', label: 'Signed up or in' },
  { step: 'pricing_viewed', label: 'Saw pricing' },
  { step: 'checkout_created', label: 'Started checkout' },
];

/** The step for reaching example `n` of a lesson, clamped to the steps that exist. */
export function lessonExampleStep(n: number): FunnelStep {
  const clamped = Math.min(Math.max(Math.trunc(n), 1), 10);
  return `lesson_example_${clamped}` as FunnelStep;
}

export function isFunnelStep(value: unknown): value is FunnelStep {
  return typeof value === 'string' && STEP_SET.has(value);
}

/** utm_campaign as a counter key; anything unexpected becomes '(none)'. */
export function normalizeCampaign(value: unknown): string {
  if (typeof value !== 'string') return '(none)';
  const v = value.trim().toLowerCase();
  return CAMPAIGN_RE.test(v) ? v : '(none)';
}
