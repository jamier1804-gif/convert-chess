// Pure email-copy builders for the lifecycle sends (see lifecycleEmails.ts
// for when each one fires). Kept side-effect-free and separate from send
// orchestration so the copy itself is unit-testable.
//
// Same voice as the rest of the product: direct, evidence-based, no false
// urgency. See feedback_coach_human_voice — the coach never oversells
// itself, and these emails shouldn't either.

import { SITE_URL } from '$lib/siteUrl';
import { FREE_RUNS_COPY } from '$lib/limits';
import { CATEGORY_LABEL, type EndgameCategory } from '$lib/endgame/categories';
import { nextStepForCategory } from '$lib/arcade/sobOnboarding';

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

/** For a trial that was cancelled: it simply ends, so invite them to keep it instead. */
export function trialEndingCancelledEmail(input: { daysLeft: number }): EmailContent {
  const accountUrl = `${SITE_URL}/account`;
  const dayWord = input.daysLeft === 1 ? 'tomorrow' : `in ${input.daysLeft} days`;
  const body = `Your ConvertChess Premium trial ends ${dayWord}. You cancelled it, so you won't be charged, and you'll keep your progress and your rating on a free account. If Premium has been helping, you can keep it with one click from your account: every lesson up to 2000+, unlimited rating tests, Mastery Tests and Arcade games.`;
  return {
    subject: `Your Premium ends ${dayWord}`,
    text: `${body}

Keep Premium: ${accountUrl}`,
    html: wrap(
      `Your Premium ends ${dayWord}.`,
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">Your Premium ends ${dayWord}</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">${body}</td></tr>
       <tr><td style="padding-bottom:12px;">${button('Keep Premium', accountUrl)}</td></tr>`,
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

// ── Training emails (free accounts; see trainingEmails.ts) ──────────────

function unsubscribeFooter(url: string): string {
  return `<tr><td style="color:#77746d;font-size:0.78rem;line-height:1.5;padding-top:8px;">
         You're getting this because you created a ConvertChess account. <a href="${url}" style="color:#8a8a83;">Unsubscribe</a>.
       </td></tr>`;
}

export function welcomeEmail(input: { category: EndgameCategory | null; unsubscribeUrl: string }): EmailContent {
  const lesson = nextStepForCategory(input.category ?? 'pawn');
  const lessonUrl = `${SITE_URL}${lesson.href}`;
  const weak = input.category ? CATEGORY_LABEL[input.category].toLowerCase() : null;
  const intro = weak
    ? `Your check-up says ${weak} are your weak spot. The quickest fix is the free ${lesson.title} lesson. It takes about five minutes.`
    : `A good first step is the free ${lesson.title} lesson. It takes about five minutes.`;
  const allowance = `Your free account includes the first two lessons in every Elo tier and ${FREE_RUNS_COPY}, and your stats are saved on any device.`;
  return {
    subject: weak ? `Your weak spot: ${weak}` : 'Welcome to ConvertChess',
    text: `Thanks for signing up to ConvertChess.

${intro}

Start the lesson: ${lessonUrl}

${allowance}

You're getting this because you created a ConvertChess account. Unsubscribe: ${input.unsubscribeUrl}`,
    html: wrap(
      intro,
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">Thanks for signing up</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">${intro}</td></tr>
       <tr><td style="padding-bottom:20px;">${button(`Start ${lesson.title}`, lessonUrl)}</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.9rem;line-height:1.6;padding-bottom:16px;">${allowance}</td></tr>
       ${unsubscribeFooter(input.unsubscribeUrl)}`,
    ),
  };
}

export function comeBackEmail(input: { category: EndgameCategory | null; unsubscribeUrl: string }): EmailContent {
  const lesson = nextStepForCategory(input.category ?? 'pawn');
  const lessonUrl = `${SITE_URL}${lesson.href}`;
  const playUrl = `${SITE_URL}/safe-or-blunder`;
  const body = `Endgames are won with technique you've practised, not just seen once. Five minutes today is enough: try the free ${lesson.title} lesson, or play a round of Safe or Blunder. Your ${FREE_RUNS_COPY} are there whenever you want them.`;
  return {
    subject: 'Five minutes of endgame practice?',
    text: `${body}

Start the lesson: ${lessonUrl}
Play Safe or Blunder: ${playUrl}

You're getting this because you created a ConvertChess account. This is the only reminder we'll send. Unsubscribe: ${input.unsubscribeUrl}`,
    html: wrap(
      'Five minutes today is enough.',
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">Five minutes of endgame practice?</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">${body}</td></tr>
       <tr><td style="padding-bottom:12px;">${button(`Start ${lesson.title}`, lessonUrl)}</td></tr>
       <tr><td style="padding-bottom:16px;"><a href="${playUrl}" style="color:#c8d8a0;font-size:0.9rem;">Or play Safe or Blunder →</a></td></tr>
       ${unsubscribeFooter(input.unsubscribeUrl)}`,
    ),
  };
}

export function retestEmail(input: { rating: number | null; unsubscribeUrl: string }): EmailContent {
  const retestUrl = `${SITE_URL}/rating-test?utm_source=email&utm_medium=email&utm_campaign=retest_reminder`;
  const last = input.rating !== null ? `Last week your endgame Elo came out at about ${input.rating}.` : 'It has been a week since your endgame rating test.';
  const body = `${last} Take the test again and see whether your practice has moved it. Ten positions, about five to ten minutes, and your rating averages your recent tests, so one off day won't sink it.`;
  return {
    subject: 'Has your endgame Elo moved?',
    text: `${body}

Retest now: ${retestUrl}

You're getting this because you created a ConvertChess account and took a rating test. Unsubscribe: ${input.unsubscribeUrl}`,
    html: wrap(
      'Ten positions, five to ten minutes.',
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">Has your endgame Elo moved?</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">${body}</td></tr>
       <tr><td style="padding-bottom:20px;">${button('Retest now', retestUrl)}</td></tr>
       ${unsubscribeFooter(input.unsubscribeUrl)}`,
    ),
  };
}
