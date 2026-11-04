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
import { ratingLabel } from '$lib/journey/rating';
import { startLevel } from '$lib/endgame/convertIt';
import { CANCEL_REASONS } from '$lib/cancelReasons';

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

/** One-tap answer links for the cancellation email (see /api/feedback/cancel). */
export function cancelReasonUrl(reason: string): string {
  return `${SITE_URL}/api/feedback/cancel?r=${encodeURIComponent(reason)}`;
}

export function cancellationFeedbackEmail(input: { supportEmail: string }): EmailContent {
  const reasons = CANCEL_REASONS.map((reason) => ({ ...reason, url: cancelReasonUrl(reason.id) }));
  const reasonLink = (reason: (typeof reasons)[number]) =>
    `<tr><td style="padding-bottom:8px;"><a href="${reason.url}" style="display:block;padding:11px 14px;border:1px solid #34322c;border-radius:10px;background:#1b1a17;color:#e9e6df;font-size:0.92rem;font-weight:700;text-decoration:none;">${reason.label}</a></td></tr>`;
  return {
    subject: 'One question before you go',
    text: `Your ConvertChess subscription is cancelled. You keep Premium until your current period ends, and you won't be charged.\n\nWhy did you cancel? One tap is enough:\n${reasons.map((reason) => `- ${reason.label}: ${reason.url}`).join('\n')}\n\nAnything else, just reply. It goes straight to me (${input.supportEmail}).`,
    html: wrap(
      'One question before you go.',
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">One question before you go</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:18px;">
         Your subscription is cancelled. You keep Premium until your current period ends, and you won't be charged.
       </td></tr>
       <tr><td style="color:#e9e6df;font-size:0.95rem;font-weight:700;padding-bottom:10px;">Why did you cancel? One tap is enough.</td></tr>
       ${reasons.map(reasonLink).join('')}
       <tr><td style="color:#77746d;font-size:0.85rem;line-height:1.5;padding-top:10px;">Anything else, just reply or write to ${input.supportEmail}. It goes straight to me, not a support queue.</td></tr>`,
    ),
  };
}

/** Sent the moment a free trial starts: what the week includes, and when it ends. */
export function trialWelcomeEmail(input: { trialEndsAt: string | null }): EmailContent {
  const ends = input.trialEndsAt
    ? new Date(input.trialEndsAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
    : null;
  const lessonsUrl = `${SITE_URL}/?utm_source=email&utm_medium=email&utm_campaign=trial_welcome`;
  const arcadeUrl = `${SITE_URL}/arcade?utm_source=email&utm_medium=email&utm_campaign=trial_welcome`;
  const endLine = ends
    ? `Your free week runs until ${ends}. We'll email you the day before, and you can cancel any time before then without paying.`
    : `We'll email you the day before your free week ends, and you can cancel any time before then without paying.`;
  return {
    subject: 'Your Premium week has started',
    text: `Your Premium week has started. Everything is unlocked.\n\nThree things worth doing this week:\n1. Finish one course: every lesson in it is open now. ${lessonsUrl}\n2. Pass its Mastery Test: unlimited attempts, so a miss is just practice.\n3. Climb the Arcade past level 1400: the higher levels are Premium. ${arcadeUrl}\n\n${endLine}`,
    html: wrap(
      'Everything is unlocked. Here is how to get the most from your week.',
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">Your Premium week has started</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:16px;">Everything is unlocked. Three things worth doing this week:</td></tr>
       <tr><td style="color:#e9e6df;font-size:0.95rem;line-height:1.6;padding-bottom:8px;"><strong>1. Finish one course.</strong> <span style="color:#aaa79f;">Every lesson in it is open now.</span></td></tr>
       <tr><td style="color:#e9e6df;font-size:0.95rem;line-height:1.6;padding-bottom:8px;"><strong>2. Pass its Mastery Test.</strong> <span style="color:#aaa79f;">Attempts are unlimited, so a miss is just practice.</span></td></tr>
       <tr><td style="color:#e9e6df;font-size:0.95rem;line-height:1.6;padding-bottom:20px;"><strong>3. Climb the Arcade past level 1400.</strong> <span style="color:#aaa79f;">The higher levels are Premium.</span></td></tr>
       <tr><td style="padding-bottom:10px;">${button('Continue learning', lessonsUrl)}</td></tr>
       <tr><td style="padding-bottom:18px;"><a href="${arcadeUrl}" style="color:#c8d8a0;font-size:0.9rem;font-weight:700;">Or play the Arcade →</a></td></tr>
       <tr><td style="color:#77746d;font-size:0.82rem;line-height:1.5;">${endLine}</td></tr>`,
    ),
  };
}

// ── Training emails (free accounts; see trainingEmails.ts) ──────────────

function unsubscribeFooter(url: string): string {
  return `<tr><td style="color:#77746d;font-size:0.78rem;line-height:1.5;padding-top:8px;">
         You're getting this because you created a ConvertChess account. <a href="${url}" style="color:#8a8a83;">Unsubscribe</a>.
       </td></tr>`;
}

/** What a player's latest finished rating test says (see summarizeRatingTest). */
export interface EmailTest {
  rating: number;
  /** The recommended skill's name and its lesson's site-relative link. */
  skillName: string | null;
  lessonHref: string | null;
}

/** Site link tagged so a return from an email shows up in the funnel. */
function emailLink(href: string, campaign: string): string {
  return `${SITE_URL}${href}${href.includes('?') ? '&' : '?'}utm_source=email&utm_medium=email&utm_campaign=${campaign}`;
}

// Below 1000 the player missed basic mates: the lesson is the next step,
// not Convert It (the same split as the rating test's result screen).
const isBeginner = (test: EmailTest) => test.rating < 1000;

function welcomeFromTest(test: EmailTest, unsubscribeUrl: string): EmailContent {
  const rating = ratingLabel(test.rating);
  const lessonUrl = test.lessonHref && test.skillName ? emailLink(test.lessonHref, 'welcome') : null;
  const convertUrl = emailLink(`/convert-it?elo=${test.rating}`, 'welcome');
  const intro = isBeginner(test) && lessonUrl
    ? `Your rating test put you at ${rating}, and that's your starting line. First step: ${test.skillName}. The lesson takes about five minutes, move by move.`
    : lessonUrl
      ? `Your rating test put you at ${rating}. Biggest gap: ${test.skillName}, and its lesson takes about five minutes. Then put it to work in Convert It: three won positions at your level, against Maia, a human-like AI.`
      : `Your rating test put you at ${rating}. Put it to work in Convert It: three won positions at your level, against Maia, a human-like AI.`;
  const primary = lessonUrl ? { label: 'Start the lesson', url: lessonUrl } : { label: 'Play Convert It at your level', url: convertUrl };
  const secondary = lessonUrl && !isBeginner(test) ? { label: 'Or play Convert It at your level →', url: convertUrl } : null;
  return {
    subject: `Your endgame Elo: ${rating}`,
    text: `Welcome to ConvertChess, the endgame trainer for people who hate studying endgames.

${intro}

${primary.label}: ${primary.url}${secondary ? `\n${secondary.label.replace(' →', '')}: ${secondary.url}` : ''}

You're getting this because you created a ConvertChess account. Unsubscribe: ${unsubscribeUrl}`,
    html: wrap(
      intro,
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">Your endgame Elo: ${rating}</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">${intro}</td></tr>
       <tr><td style="padding-bottom:${secondary ? 12 : 20}px;">${button(primary.label, primary.url)}</td></tr>
       ${secondary ? `<tr><td style="padding-bottom:16px;"><a href="${secondary.url}" style="color:#c8d8a0;font-size:0.9rem;">${secondary.label}</a></td></tr>` : ''}
       ${unsubscribeFooter(unsubscribeUrl)}`,
    ),
  };
}

export function welcomeEmail(input: { category: EndgameCategory | null; unsubscribeUrl: string; test?: EmailTest | null }): EmailContent {
  if (input.test) return welcomeFromTest(input.test, input.unsubscribeUrl);
  const lesson = nextStepForCategory(input.category ?? 'pawn');
  const lessonUrl = `${SITE_URL}${lesson.href}`;
  const weak = input.category ? CATEGORY_LABEL[input.category].toLowerCase() : null;
  const intro = weak
    ? `Your check-up says ${weak} are your weak spot. The quickest fix is the free first example of ${lesson.title}. It takes about five minutes.`
    : `A good first step is the free first example of ${lesson.title}. It takes about five minutes.`;
  const allowance = `Your free account includes the first two examples of every lesson and ${FREE_RUNS_COPY}, and your stats are saved on any device.`;
  return {
    subject: weak ? `Your weak spot: ${weak}` : 'Welcome to ConvertChess',
    text: `Welcome to ConvertChess, the endgame trainer for people who hate studying endgames.

${intro}

Start the lesson: ${lessonUrl}

${allowance}

You're getting this because you created a ConvertChess account. Unsubscribe: ${input.unsubscribeUrl}`,
    html: wrap(
      intro,
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">Welcome. Endgames, minus the boring bit.</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">${intro}</td></tr>
       <tr><td style="padding-bottom:20px;">${button(`Start ${lesson.title}`, lessonUrl)}</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.9rem;line-height:1.6;padding-bottom:16px;">${allowance}</td></tr>
       ${unsubscribeFooter(input.unsubscribeUrl)}`,
    ),
  };
}

function reminderFromTest(test: EmailTest, unsubscribeUrl: string): EmailContent {
  const rating = ratingLabel(test.rating);
  const lessonUrl = test.lessonHref && test.skillName ? emailLink(test.lessonHref, 'reminder') : null;
  const beginner = isBeginner(test) && lessonUrl;
  const level = startLevel(test.rating);
  const subject = beginner ? `Your next step: ${test.skillName}` : `Three positions at the ${level} level`;
  const body = beginner
    ? `Your rating test put you at ${rating}. The quickest way up is ${test.skillName}: one short lesson, move by move, about five minutes.`
    : `Your rating test put you at ${rating}, so Convert It starts you at the ${level} level: three won positions against Maia, a human-like AI. Convert one and the next gets harder. About five minutes.`;
  const primary = beginner
    ? { label: 'Start the lesson', url: lessonUrl! }
    : { label: 'Play your three positions', url: emailLink(`/convert-it?elo=${test.rating}`, 'reminder') };
  const secondary = !beginner && lessonUrl ? { label: 'Or start with the lesson on your biggest gap →', url: lessonUrl } : null;
  return {
    subject,
    text: `${body}

${primary.label}: ${primary.url}${secondary ? `\n${secondary.label.replace(' →', '')}: ${secondary.url}` : ''}

You're getting this because you created a ConvertChess account. Unsubscribe: ${unsubscribeUrl}`,
    html: wrap(
      body,
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">${subject}</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">${body}</td></tr>
       <tr><td style="padding-bottom:${secondary ? 12 : 20}px;">${button(primary.label, primary.url)}</td></tr>
       ${secondary ? `<tr><td style="padding-bottom:16px;"><a href="${secondary.url}" style="color:#c8d8a0;font-size:0.9rem;">${secondary.label}</a></td></tr>` : ''}
       ${unsubscribeFooter(unsubscribeUrl)}`,
    ),
  };
}

export function comeBackEmail(input: { category: EndgameCategory | null; unsubscribeUrl: string; test?: EmailTest | null }): EmailContent {
  if (input.test) return reminderFromTest(input.test, input.unsubscribeUrl);
  const lesson = nextStepForCategory(input.category ?? 'pawn');
  const lessonUrl = `${SITE_URL}${lesson.href}`;
  const playUrl = `${SITE_URL}/safe-or-blunder`;
  const body = `We know, endgames are the vegetables of chess. But they're won with technique you've practised, not just seen once, and five minutes today is enough: try the free ${lesson.title} lesson, or play a round of Safe or Blunder. Your ${FREE_RUNS_COPY} are there whenever you want them.`;
  return {
    subject: 'Your endgames called. They miss you.',
    text: `${body}

Start the lesson: ${lessonUrl}
Play Safe or Blunder: ${playUrl}

You're getting this because you created a ConvertChess account. Unsubscribe: ${input.unsubscribeUrl}`,
    html: wrap(
      'Five minutes today is enough.',
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">Your endgames called. They miss you.</td></tr>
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
    subject: 'Your endgame Elo wants a rematch.',
    text: `${body}

Retest now: ${retestUrl}

You're getting this because you created a ConvertChess account and took a rating test. Unsubscribe: ${input.unsubscribeUrl}`,
    html: wrap(
      'Ten positions, five to ten minutes.',
      `<tr><td style="color:#e9e6df;font-size:1.1rem;font-weight:700;padding-bottom:10px;">Your endgame Elo wants a rematch.</td></tr>
       <tr><td style="color:#aaa79f;font-size:0.95rem;line-height:1.6;padding-bottom:20px;">${body}</td></tr>
       <tr><td style="padding-bottom:20px;">${button('Retest now', retestUrl)}</td></tr>
       ${unsubscribeFooter(input.unsubscribeUrl)}`,
    ),
  };
}
