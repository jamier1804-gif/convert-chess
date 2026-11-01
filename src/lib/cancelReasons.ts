// Why a Premium subscriber cancelled: the same short list on the site (before
// the billing portal opens) and in the cancellation email (one tap each).
// Answers are anonymous daily counts, like the funnel: no account is stored
// with them (see /api/feedback/cancel and $lib/funnelSteps.ts).

export const CANCEL_REASONS = [
  { id: 'too_hard', label: 'It was too hard' },
  { id: 'no_time', label: 'I don’t have time right now' },
  { id: 'price', label: 'It costs too much' },
  { id: 'trying', label: 'I was only trying it out' },
  { id: 'missing', label: 'It’s missing something I wanted' },
] as const;

export type CancelReason = (typeof CANCEL_REASONS)[number]['id'];

export const isCancelReason = (value: unknown): value is CancelReason =>
  CANCEL_REASONS.some((reason) => reason.id === value);

/** The funnel step a reason is counted under. */
export const cancelReasonStep = (reason: CancelReason) => `cancel_reason_${reason}` as const;
