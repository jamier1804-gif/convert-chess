<script lang="ts">
  import EmojiText from '$lib/components/EmojiText.svelte';
  // Renders when the global paywall store has a payload (i.e. an endpoint
  // returned 429 quota_exceeded). Copy and CTA depend on whether the user
  // is on Free (offer Premium) or already Premium (soft-cap hit — rare).

  import { paywall, dismissPaywall } from '$lib/stores/paywall';
  import { goto } from '$app/navigation';
  import { track } from '$lib/analytics';
  import { countStep } from '$lib/funnelCount';
  import { GUARANTEE_DAYS, pricingVariant, priceSummary } from '$lib/experiments/pricing';
  import { COURSE_COUNTS } from '$lib/lessonCounts';
  import { PREMIUM_BENEFITS, approximateRemainingTime, practiceModeName } from '$lib/paywallCopy';

  const displayedPrice = priceSummary(pricingVariant());

  // Reactive readout of the store. Null = hide.
  let payload = $state($paywall);
  let lastPayload: typeof payload = null;
  paywall.subscribe(v => {
    payload = v;
    if (v && v !== lastPayload) {
      track('paywall_viewed', { endpoint: v.endpoint, tier: v.tier, used: v.used, limit: v.limit });
    }
    lastPayload = v;
  });

  // Friendly endpoint labels for the body copy. Kept here (not in the store)
  // so the server stays UI-agnostic.
  const ENDPOINT_LABEL: Record<string, string> = {
    arcade_run: 'arcade runs',
    practice_run: 'practice sessions',
    level_exam: 'free rating tests',
    mastery_test: 'free Mastery Tests',
    premium_lesson: 'interactive lesson',
    game_review: 'free game review',
  };

  // When the server says used=0 limit=0, we're gating a Premium-only feature,
  // not exhausting a quota. Different copy reads better.
  let featureLocked = $derived(!!payload && payload.used === 0 && payload.limit === 0);
  // Only Arcade games get the Arcade copy ("try another free mode"); other
  // practice (Lucena) uses the general wording.
  let practiceMode = $derived(payload?.endpoint.startsWith('arcade_run:') ? practiceModeName(payload.endpoint) : null);
  // A refusal means the allowance is spent, whatever count came back (a guest
  // stopped by the per-connection limit can have used none on this device).
  let usedShown = $derived(payload ? Math.max(payload.used, payload.limit) : 0);
  let resetRemaining = $derived(payload ? approximateRemainingTime(payload.reset_at) : null);

  // A Premium-only feature, not a spent allowance: the modal pitches Premium
  // as one celebratory card with a hero, benefit rows and a single button.
  let pitch = $derived(!!payload && payload.tier === 'free' && featureLocked);
  const PITCH_ROWS: { emoji: string; bold?: string; text: string }[] = [
    { emoji: '⭐', bold: '7 days of completely free', text: ' access' },
    { emoji: '🎯', text: 'Unlimited game reviews, every move graded' },
    { emoji: '🔥', text: 'Replay every mistake from your own games, and every skill tracked week by week' },
    { emoji: '📖', text: `All ${COURSE_COUNTS.total} courses: endgames, tactics, openings and strategy` },
  ];
  // The founder's own line, until there is a real player quote to put here.
  const TESTIMONIAL = { quote: 'I built ConvertChess because I kept understanding a position and still not being able to play it.', name: 'Jamie, founder' } as { quote: string; name: string } | null;
  let pitchCopy = $derived.by(() => {
    switch (payload?.endpoint) {
      case 'premium_lesson_done':
        return { emoji: '🎉', title: 'Great job on your first examples!', sub: `Want the rest of this lesson and all ${COURSE_COUNTS.total} courses?` };
      case 'game_review':
        return { emoji: '🔍', title: 'That was today\'s free game review', sub: `Want unlimited reviews, and all ${COURSE_COUNTS.total} courses?` };
      case 'arcade_ladder':
        return { emoji: '🔥', title: 'Ready for harder levels?', sub: 'Levels 1600 to 2000+ are Premium.' };
      case 'premium_lesson':
      case 'premium_course':
      case 'mastery_test':
        return { emoji: '🔒', title: 'This one is Premium', sub: `Want all ${COURSE_COUNTS.total} courses, games and Mastery Tests?` };
      default: {
        const label = payload ? endpointLabel(payload.endpoint) : '';
        return { emoji: '🔒', title: `${label.charAt(0).toUpperCase()}${label.slice(1)} is Premium`, sub: 'Unlock everything with a free week.' };
      }
    }
  });

  function endpointLabel(ep: string): string {
    if (ep === 'practice_run:lucena') return 'free Lucena practice sessions';
    const mode = practiceModeName(ep);
    if (mode) return `${mode} runs`;
    return ENDPOINT_LABEL[ep] ?? ep;
  }

  function periodLabel(kind: string): string {
    switch (kind) {
      case 'lifetime': return 'your free trial of';
      case 'daily':    return "today's";
      case 'weekly':   return "this week's";
      case 'monthly':  return "this month's";
      default:         return 'your';
    }
  }

  function viewPremiumPlans() {
    track('paywall_upgrade_clicked', { endpoint: payload?.endpoint ?? null });
    const href = payload?.endpoint === 'premium_lesson' || payload?.endpoint === 'premium_lesson_done' ? '/pricing?from=lesson_preview'
      : payload?.endpoint === 'arcade_ladder' ? '/pricing?from=arcade_ladder' : '/pricing';
    dismissPaywall();
    goto(href);
  }

  function closePaywall() {
    countStep('paywall_dismissed');
    track('paywall_dismissed', { endpoint: payload?.endpoint ?? null });
    dismissPaywall();
  }

  function exploreFreeModes() {
    dismissPaywall();
    goto('/');
  }

  // The lesson list is the homepage; free lessons are marked there.
  function exploreFreeLessons() {
    track('paywall_free_alternative_clicked', { endpoint: payload?.endpoint ?? null, to: 'lessons' });
    dismissPaywall();
    goto('/');
  }

</script>

{#if payload}
  <div class="pw-backdrop" role="dialog" aria-modal="true" aria-label="Upgrade required">
    <div class="pw-modal" class:pw-pitch-modal={pitch}>
      <button class="pw-close" aria-label="Close" onclick={closePaywall}>×</button>

      {#if pitch}
        <div class="pw-hero"><EmojiText text={pitchCopy.emoji} /></div>
        <h2 class="pw-pitch-title">{pitchCopy.title}</h2>
        <p class="pw-pitch-sub">{pitchCopy.sub}</p>
        <ul class="pw-rows">
          {#each PITCH_ROWS as row}
            <li><span class="pw-row-icon"><EmojiText text={row.emoji} /></span><span>{#if row.bold}<b>{row.bold}</b>{/if}{row.text}</span></li>
          {/each}
        </ul>
        {#if TESTIMONIAL}
          <p class="pw-quote">“{TESTIMONIAL.quote}” <span>— {TESTIMONIAL.name}</span></p>
        {/if}
        <button class="pw-continue" onclick={viewPremiumPlans}>Try 7 days free →</button>
        <p class="pw-fineprint">Then {displayedPrice}. Card required, and a {GUARANTEE_DAYS}-day money-back guarantee after that.</p>
        <button class="pw-secondary" onclick={exploreFreeLessons}>Back to the free courses</button>
      {:else if payload.tier === 'free'}
        {#if practiceMode && !featureLocked}
          <h2 class="pw-title">You’ve used today’s {payload.limit} free {practiceMode} runs. The chess grind needs a timeout. <EmojiText text="💀" /></h2>
          <p class="pw-description">Your runs reset at midnight UTC. Play a free course now, or go Premium for unlimited play.</p>
        {:else}
          <h2 class="pw-title">You've used {periodLabel(payload.limit_kind)} {endpointLabel(payload.endpoint)}.</h2>
          <p class="pw-sub">
            {usedShown} of {payload.limit} used.
            {#if resetRemaining}
              Resets in approximately {resetRemaining}.
            {/if}
          </p>
        {/if}

        <div class="pw-cta-block">
          <h3 class="pw-cta-title">Premium includes</h3>
          <ul class="pw-features">
            {#each PREMIUM_BENEFITS as benefit, index}
              <li class:pw-feature-primary={index === 0}>{benefit}</li>
            {/each}
          </ul>
          <button class="pw-cta" onclick={viewPremiumPlans}>Try 7 days free →</button>
          <p class="pw-fineprint">Then {displayedPrice}.</p>
          <p class="pw-disclosure">Card required. Charges start after 7 days unless cancelled, and there’s a {GUARANTEE_DAYS}-day money-back guarantee after that.</p>
        </div>

        {#if practiceMode && !featureLocked && payload.limit_kind === 'daily'}
          <button class="pw-secondary" onclick={exploreFreeModes}>Try another free mode →</button>
          <p class="pw-reset">
            Your {practiceMode} runs reset at midnight UTC{resetRemaining ? ` (in approximately ${resetRemaining})` : ''}.
          </p>
        {:else}
          <p class="pw-alt-title">Or keep going for free</p>
          <div class="pw-alt">
            <button class="pw-secondary" onclick={exploreFreeLessons}>Back to the free courses</button>
          </div>
        {/if}
      {:else}
        <h2 class="pw-title">You've hit {periodLabel(payload.limit_kind)} limit for {endpointLabel(payload.endpoint)}.</h2>
        <p class="pw-sub">
          {usedShown} of {payload.limit} used this {payload.limit_kind === 'daily' ? 'day' : 'month'}.
          {#if resetRemaining}
            Resets in approximately {resetRemaining}.
          {/if}
        </p>
        <p class="pw-explanation">
          Premium has very generous limits — if you've hit one, something might be wrong on our side.
          Email <a href="mailto:support@convertchess.com">support@convertchess.com</a> and we'll get you sorted.
        </p>
        <button class="pw-secondary" onclick={closePaywall}>Close</button>
      {/if}
    </div>
  </div>
{/if}

<style>
  .pw-backdrop {
    position: fixed; inset: 0;
    background: rgba(19, 31, 25, 0.82);
    backdrop-filter: blur(16px) saturate(120%);
    -webkit-backdrop-filter: blur(16px) saturate(120%);
    z-index: 9999;
    display: flex; justify-content: center;
    /* A tall modal on a short phone scrolls instead of clipping its top
       and bottom; the auto margin keeps a short one centred. */
    overflow-y: auto; overscroll-behavior: contain;
    padding: 20px;
    animation: pw-fade 0.18s ease-out;
  }
  @keyframes pw-fade {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  .pw-modal {
    position: relative;
    margin: auto;
    background: #1e3124;
    border: 1px solid #263e2f;
    border-radius: 16px;
    padding: 32px 28px 24px;
    max-width: 460px;
    width: 100%;
    color: #e8e8e6;
    box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
  }
  .pw-pitch-modal { max-width: 500px; padding: 30px 28px 22px; text-align: center; border-radius: 22px; }
  .pw-hero { display: grid; place-items: center; margin: 0 auto 10px; font-size: 3.4rem; line-height: 1; }
  .pw-hero :global(.emoji) { width: 1em; height: 1em; }
  .pw-pitch-title { margin: 0 0 8px; color: #fff; font-size: 1.9rem; font-weight: 850; letter-spacing: -.03em; line-height: 1.12; }
  .pw-pitch-sub { max-width: 32ch; margin: 0 auto 20px; color: #9a9a93; font-size: 1rem; line-height: 1.45; }
  .pw-rows { margin: 0 0 18px; padding: 0; list-style: none; text-align: left; }
  .pw-rows li { display: flex; align-items: center; gap: 14px; padding: 13px 4px; border-bottom: 1px solid #2b4234; color: #e8e8e6; font-size: 1rem; }
  .pw-rows li:last-child { border-bottom: 0; }
  .pw-rows b { color: #fff; font-weight: 800; }
  .pw-row-icon { flex: none; display: grid; width: 26px; place-items: center; font-size: 1.3rem; }
  .pw-row-icon :global(.emoji) { width: 1em; height: 1em; }
  .pw-quote { margin: 0 0 18px; color: #b5b5ae; font-size: .95rem; line-height: 1.45; text-align: left; }
  .pw-quote span { color: #8a8a83; }
  .pw-continue { display: block; width: 100%; padding: 16px; border: 0; border-radius: 12px; background: #b6eb88; color: #1e3124; font: inherit; font-size: 1.08rem; font-weight: 900; cursor: pointer; box-shadow: 0 5px 0 #2b7a45; transition: background 120ms, transform 120ms; }
  .pw-continue:hover { background: #b6eb88; transform: translateY(-1px); }
  .pw-continue:focus-visible { outline: 2px solid #b6eb88; outline-offset: 3px; }
  .pw-pitch-modal .pw-fineprint { margin: 14px 0 6px; color: #7d7d76; line-height: 1.45; }
  .pw-close {
    position: absolute; top: 12px; right: 14px;
    background: none; border: none; color: #618367;
    font-size: 1.8rem; line-height: 1; cursor: pointer;
    padding: 4px 10px;
  }
  .pw-close:hover { color: #e8e8e6; }
  .pw-close:focus-visible,
  .pw-cta:focus-visible,
  .pw-secondary:focus-visible { outline: 2px solid #b6eb88; outline-offset: 2px; }
  .pw-title {
    font-size: 1.35rem; font-weight: 750; margin: 0 0 8px;
    color: #f0f0ec; line-height: 1.3;
  }
  .pw-description {
    font-size: 0.94rem; line-height: 1.5; color: #b5b5ae;
    margin: 0 0 18px;
  }
  .pw-sub {
    font-size: 0.92rem; color: #9a9a93; margin: 0 0 20px;
  }
  .pw-cta-block {
    background: #263e2f;
    border: 1px solid #2a3d15;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 12px;
  }
  .pw-cta-title {
    font-size: 1.1rem; font-weight: 700; margin: 0 0 12px;
    color: #c8d8a0;
  }
  .pw-features {
    list-style: none; padding: 0; margin: 0 0 18px;
    font-size: 0.95rem; line-height: 1.7; color: #d0d0c8;
  }
  .pw-features li {
    padding-left: 22px; position: relative;
  }
  .pw-features li::before {
    content: '✓'; position: absolute; left: 0; color: #6a8d3d; font-weight: 700;
  }
  .pw-features li.pw-feature-primary { color: #f0f5e8; font-weight: 800; }
  .pw-features li.pw-feature-primary::before { color: #b6eb88; }
  .pw-cta {
    display: block; width: 100%;
    background: #b6eb88; color: #16241c;
    border: none; border-radius: 8px;
    padding: 14px;
    font-size: 1rem; font-weight: 800; letter-spacing: 0.4px;
    cursor: pointer;
    transition: background 120ms;
  }
  .pw-cta:hover { background: #b6eb88; }
  .pw-fineprint {
    margin: 10px 0 0; font-size: 0.78rem; color: #6a7d4d; text-align: center;
  }
  .pw-disclosure {
    margin: 6px 0 0; font-size: 0.74rem; line-height: 1.4; color: #83906f; text-align: center;
  }
  .pw-secondary {
    display: block; width: 100%;
    background: none; border: 1px solid #263e2f;
    color: #8a8a83; padding: 11px;
    border-radius: 8px; font-size: 0.92rem;
    cursor: pointer;
    margin-top: 6px;
  }
  .pw-secondary:hover { background: #22382a; color: #c8c8c0; }
  .pw-alt-title { margin: 14px 0 0; color: #6e8e73; font-size: 0.78rem; text-align: center; }
  .pw-alt { display: flex; gap: 8px; }
  .pw-alt .pw-secondary { flex: 1; width: auto; }
  .pw-reset {
    margin: 12px 0 0; color: #6e8e73; font-size: 0.78rem; line-height: 1.4; text-align: center;
  }
  .pw-explanation {
    font-size: 0.9rem; color: #b0b0a8; line-height: 1.55;
    margin: 0 0 18px;
  }
  .pw-explanation a { color: #c8d8a0; }

  @media (max-width: 520px) {
    .pw-backdrop { padding: 14px; }
    .pw-modal, .pw-pitch-modal { padding: 24px 18px 18px; border-radius: 14px; }
    .pw-pitch-title { font-size: 1.6rem; }
    .pw-title { padding-right: 22px; font-size: 1.23rem; }
    .pw-description { font-size: 0.9rem; margin-bottom: 15px; }
    .pw-cta-block { padding: 17px 16px; }
    .pw-cta-title { font-size: 1.02rem; }
    .pw-features { font-size: 0.9rem; line-height: 1.55; margin-bottom: 15px; }
    .pw-features li + li { margin-top: 5px; }
    .pw-cta { padding: 13px 10px; }
  }
</style>
