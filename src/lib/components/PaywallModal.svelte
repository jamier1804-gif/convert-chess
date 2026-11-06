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
  import { PREMIUM_BENEFITS, approximateRemainingTime, practiceModeName } from '$lib/paywallCopy';
  import Icon from '$lib/components/Icon.svelte';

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
    const href = payload?.endpoint === 'premium_lesson' ? '/pricing?from=lesson_preview'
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

  function playArcadeInstead() {
    track('paywall_free_alternative_clicked', { endpoint: payload?.endpoint ?? null, to: 'arcade' });
    exploreFreeModes();
  }
</script>

{#if payload}
  <div class="pw-backdrop" role="dialog" aria-modal="true" aria-label="Upgrade required">
    <div class="pw-modal" class:pw-lesson-modal={payload.endpoint === 'premium_lesson' && featureLocked}>
      <button class="pw-close" aria-label="Close" onclick={closePaywall}>×</button>

      {#if payload.tier === 'free'}
        {#if practiceMode && !featureLocked}
          <h2 class="pw-title">You’ve used today’s {payload.limit} free {practiceMode} runs. The chess grind needs a timeout. <EmojiText text="💀" /></h2>
          <p class="pw-description">Your runs reset at midnight UTC. Play another free mode now, or go Premium for unlimited Arcade runs.</p>
        {:else if featureLocked && payload.endpoint === 'premium_lesson'}
          <div class="pw-complete-mark"><Icon name="badge" size={28} tone="inherit" /></div>
          <span class="pw-eyebrow">Example complete</span>
          <h2 class="pw-title pw-lesson-title">Two examples down. Your endgame arc has begun. <EmojiText text="🧠" /></h2>
          <p class="pw-sub pw-lesson-sub">Keep learning with the rest of this lesson and every course on ConvertChess.</p>
        {:else if featureLocked && payload.endpoint === 'arcade_ladder'}
          <h2 class="pw-title">The free levels have been handled. Bigger challenges await. <EmojiText text="🔥" /></h2>
          <p class="pw-sub">Levels 1600 to 2000+ are included with Premium.</p>
        {:else if featureLocked && (payload.endpoint === 'premium_course' || payload.endpoint === 'mastery_test')}
          <h2 class="pw-title">{payload.endpoint === 'mastery_test' ? 'This Mastery Test' : 'This course’s games'} {payload.endpoint === 'mastery_test' ? 'is' : 'are'} part of Premium. <EmojiText text="🔥" /></h2>
          <p class="pw-sub">Premium unlocks every lesson, game and Mastery Test on this course. The free courses stay free.</p>
        {:else if featureLocked}
          <h2 class="pw-title">{endpointLabel(payload.endpoint).charAt(0).toUpperCase() + endpointLabel(payload.endpoint).slice(1)} is a Premium feature.</h2>
          <p class="pw-sub">Upgrade for unlimited runs on every mode.</p>
        {:else}
          <h2 class="pw-title">You've used {periodLabel(payload.limit_kind)} {endpointLabel(payload.endpoint)}.</h2>
          <p class="pw-sub">
            {usedShown} of {payload.limit} used.
            {#if resetRemaining}
              Resets in approximately {resetRemaining}.
            {/if}
          </p>
        {/if}

        <div class="pw-cta-block" class:pw-lesson-offer={payload.endpoint === 'premium_lesson' && featureLocked}>
          <h3 class="pw-cta-title">Premium includes</h3>
          <ul class="pw-features">
            {#each PREMIUM_BENEFITS as benefit, index}
              <li class:pw-feature-primary={index === 0}>{benefit}</li>
            {/each}
          </ul>
          <button class="pw-cta" onclick={viewPremiumPlans}>Try 7 days free →</button>
          <p class="pw-fineprint">Then {displayedPrice}, depending on your plan.</p>
          <p class="pw-disclosure">Card required. Charges start after 7 days unless cancelled. {GUARANTEE_DAYS}-day money-back guarantee.</p>
        </div>

        {#if practiceMode && !featureLocked && payload.limit_kind === 'daily'}
          <button class="pw-secondary" onclick={exploreFreeModes}>Try another free mode →</button>
          <p class="pw-reset">
            You can still try other Arcade games for free — each has its own daily allowance.
            Your {practiceMode} runs reset at midnight UTC{resetRemaining ? ` (in approximately ${resetRemaining})` : ''}.
          </p>
        {:else}
          <p class="pw-alt-title">Or keep going for free</p>
          <div class="pw-alt">
            <button class="pw-secondary" onclick={exploreFreeLessons}>More free lessons</button>
            <button class="pw-secondary" onclick={playArcadeInstead}>Play the Arcade</button>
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
    background: rgba(8, 8, 6, 0.82);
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
    background: #141412;
    border: 1px solid #2a2a26;
    border-radius: 16px;
    padding: 32px 28px 24px;
    max-width: 460px;
    width: 100%;
    color: #e8e8e6;
    box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
  }
  .pw-lesson-modal { max-width: 500px; padding: 38px 36px 28px; text-align: center; }
  .pw-complete-mark {
    display: grid; width: 58px; height: 58px; place-items: center; margin: 0 auto 14px;
    border: 1px solid rgba(98,219,132,.48); border-radius: 18px;
    background: radial-gradient(circle at 50% 35%,rgba(98,219,132,.3),rgba(21,55,28,.7));
    color: #75ef98; box-shadow: 0 0 28px rgba(98,219,132,.2),inset 0 0 18px rgba(98,219,132,.1);
  }
  .pw-eyebrow { display:block;margin-bottom:8px;color:#75e895;font-size:.7rem;font-weight:900;letter-spacing:.14em;text-transform:uppercase; }
  .pw-lesson-title { margin-bottom:10px;font-size:1.65rem;letter-spacing:-.025em; }
  .pw-lesson-sub { max-width:39ch;margin:0 auto 24px;line-height:1.55; }
  .pw-close {
    position: absolute; top: 12px; right: 14px;
    background: none; border: none; color: #6a6a66;
    font-size: 1.8rem; line-height: 1; cursor: pointer;
    padding: 4px 10px;
  }
  .pw-close:hover { color: #e8e8e6; }
  .pw-close:focus-visible,
  .pw-cta:focus-visible,
  .pw-secondary:focus-visible { outline: 2px solid #7ee29a; outline-offset: 2px; }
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
    background: #1c2a10;
    border: 1px solid #2a3d15;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 12px;
  }
  .pw-lesson-offer { margin-bottom:10px;text-align:left;background:#171914;border-color:#30352b; }
  .pw-lesson-offer .pw-cta-title { color:#f0f0ec; }
  .pw-lesson-offer .pw-cta { margin-top:4px;text-align:center; }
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
  .pw-features li.pw-feature-primary::before { color: #7fbd48; }
  .pw-cta {
    display: block; width: 100%;
    background: #44cc44; color: #0a0a09;
    border: none; border-radius: 8px;
    padding: 14px;
    font-size: 1rem; font-weight: 800; letter-spacing: 0.4px;
    cursor: pointer;
    transition: background 120ms;
  }
  .pw-cta:hover { background: #5ad95a; }
  .pw-fineprint {
    margin: 10px 0 0; font-size: 0.78rem; color: #6a7d4d; text-align: center;
  }
  .pw-disclosure {
    margin: 6px 0 0; font-size: 0.74rem; line-height: 1.4; color: #83906f; text-align: center;
  }
  .pw-secondary {
    display: block; width: 100%;
    background: none; border: 1px solid #2a2a26;
    color: #8a8a83; padding: 11px;
    border-radius: 8px; font-size: 0.92rem;
    cursor: pointer;
    margin-top: 6px;
  }
  .pw-secondary:hover { background: #1a1a18; color: #c8c8c0; }
  .pw-alt-title { margin: 14px 0 0; color: #77776f; font-size: 0.78rem; text-align: center; }
  .pw-alt { display: flex; gap: 8px; }
  .pw-alt .pw-secondary { flex: 1; width: auto; }
  .pw-reset {
    margin: 12px 0 0; color: #77776f; font-size: 0.78rem; line-height: 1.4; text-align: center;
  }
  .pw-explanation {
    font-size: 0.9rem; color: #b0b0a8; line-height: 1.55;
    margin: 0 0 18px;
  }
  .pw-explanation a { color: #c8d8a0; }

  @media (max-width: 520px) {
    .pw-backdrop { padding: 14px; }
    .pw-modal, .pw-lesson-modal { padding: 27px 20px 20px; border-radius: 14px; }
    .pw-title { padding-right: 22px; font-size: 1.23rem; }
    .pw-description { font-size: 0.9rem; margin-bottom: 15px; }
    .pw-cta-block { padding: 17px 16px; }
    .pw-cta-title { font-size: 1.02rem; }
    .pw-features { font-size: 0.9rem; line-height: 1.55; margin-bottom: 15px; }
    .pw-features li + li { margin-top: 5px; }
    .pw-cta { padding: 13px 10px; }
  }
</style>
