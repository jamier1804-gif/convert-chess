// Pure email-copy builders for the lifecycle sends (see lifecycleEmails.ts
// for when each one fires). Kept side-effect-free and separate from send
// orchestration so the copy itself is unit-testable.
//
// Same voice as the rest of the product: direct, evidence-based, no false
// urgency. See feedback_coach_human_voice — the coach never oversells
// itself, and these emails shouldn't either.

import { SITE_URL } from '$lib/siteUrl';

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

function wrap(preheader: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#0a0a09;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <span style="display:none;font-size:1px;color:#0a0a09;">${preheader}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a09;padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" style="max-width:480px;background:#141412;border:1px solid #2a2a26;border-radius:16px;padding:28px 24px;">
          <tr><td style="color:#c8d8a0;font-weight:800;font-size:0.8rem;letter-spacing:0.5px;text-transform:uppercase;padding-bottom:16px;">ConvertChess</td></tr>
          ${bodyHtml}
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

function button(label: string, href: string): string {
  return `<a href="${href}" style="display:inline-block;background:#44cc44;color:#0a0a09;font-weight:800;text-decoration:none;padding:12px 20px;border-radius:10px;font-size:0.95rem;">${label}</a>`;
}

export function trialEndingEmail(input: { daysLeft: number; category: string }): EmailContent {
  const trainingUrl = `${SITE_URL}/`;
  const dayWord = input.daysLeft === 1 ? 'tomorrow' : `in ${input.daysLeft} days`;
  return {
    subject: `Your trial ends ${dayWord}`,
    text: `Your ConvertChess Premium trial ends ${dayWord}. You'll be charged unless you cancel first.\n\nContinue your endgame training: ${trainingUrl}\nManage or cancel: ${SITE_URL}/account`,
    html: wrap(
      `Your trial ends ${dayWord}.`,
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">Your trial ends ${dayWord}</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">
         You'll be charged when it ends unless you cancel first. If you're still working through a course or improving a personal best, this is a good time to pick it back up.
       </td></tr>
       <tr><td style="padding-bottom:12px;">${button('Continue training', trainingUrl)}</td></tr>
       <tr><td style="color:#77746d;font-size:0.82rem;">Manage or cancel anytime from your <a href="${SITE_URL}/account" style="color:#8a8a83;">account</a>.</td></tr>`,
    ),
  };
}

export function abandonedCheckoutEmail(input: { category: string | null }): EmailContent {
  const pricingUrl = `${SITE_URL}/pricing`;
  const subjectFocus = input.category ? `${input.category} endgame training` : 'endgame training';
  return {
    subject: `Still want ${subjectFocus}?`,
    text: `You started checking out for ConvertChess Premium but didn't finish. Nothing was charged — pick up where you left off: ${pricingUrl}`,
    html: wrap(
      `You started checking out but didn't finish.`,
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">Still want ${subjectFocus}?</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">
         You started checking out for Premium but didn't finish. Nothing was charged — pick up where you left off whenever you're ready.
       </td></tr>
       <tr><td>${button('Resume checkout', pricingUrl)}</td></tr>`,
    ),
  };
}

export function cancellationFeedbackEmail(input: { supportEmail: string }): EmailContent {
  const feedbackMailto = `mailto:${input.supportEmail}?subject=Why%20I%20cancelled`;
  return {
    subject: 'One question before you go',
    text: `Your ConvertChess subscription is cancelled — you keep Premium until your current period ends.\n\nIf you have a minute, I'd genuinely like to know why you cancelled: reply to this email or write to ${input.supportEmail}. It goes straight to the person building this.`,
    html: wrap(
      'One question before you go.',
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">One question before you go</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">
         Your subscription is cancelled — you'll keep Premium until your current period ends, then drop back to Free.
       </td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">
         If you have a minute, I'd genuinely like to know why. Just reply to this email — it goes straight to the person building this, not a support queue.
       </td></tr>
       <tr><td>${button('Reply with feedback', feedbackMailto)}</td></tr>
       <tr><td style="color:#77746d;font-size:0.78rem;padding-top:16px;">${input.supportEmail}</td></tr>`,
    ),
  };
}

export function reviewsDueEmail(input: { dueCount: number; unsubscribeUrl: string }): EmailContent {
  const reviewUrl = `${SITE_URL}/review`;
  const lessons = input.dueCount === 1 ? '1 lesson is' : `${input.dueCount} lessons are`;
  const minutes = Math.max(1, Math.round(input.dueCount * 0.75));
  return {
    subject: `${lessons} due for review`,
    text: `${lessons} due for review on ConvertChess — about ${minutes} min.\n\nA quick review now is what keeps an endgame technique in your games, not just in the lesson.\n\nStart your review: ${reviewUrl}\n\nYou're getting this because you turned on review reminders. Turn them off: ${input.unsubscribeUrl}`,
    html: wrap(
      `${lessons} due for review — about ${minutes} min.`,
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">${lessons} due for review</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">
         About ${minutes} min. A quick review now is what keeps an endgame technique in your games, not just in the lesson.
       </td></tr>
       <tr><td style="padding-bottom:16px;">${button('Start review', reviewUrl)}</td></tr>
       <tr><td style="color:#77746d;font-size:0.78rem;line-height:1.5;">
         You're getting this because you turned on review reminders. <a href="${input.unsubscribeUrl}" style="color:#8a8a83;">Turn them off</a>.
       </td></tr>`,
    ),
  };
}
