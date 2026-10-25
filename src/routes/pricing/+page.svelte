<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import { authedFetch } from '$lib/authedFetch';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { onMount } from 'svelte';
  import { track, anonymousId } from '$lib/analytics';
  import { countStep } from '$lib/funnelCount';
  import { trackRedditEvent } from '$lib/redditPixel';
  import { getAnalyticsConsent } from '$lib/consent';
  import { pricingVariant, PRICE_DISPLAY, yearlySavingsPercent } from '$lib/experiments/pricing';
  import { FREE_DAILY_PLAYS, FREE_RATING_TESTS_PER_DAY, FREE_RUNS_COPY } from '$lib/limits';
  import '$lib/styles/theme.css';

  // Rolled once per page load, not reactive — a visitor's price must not
  // change mid-session. See $lib/experiments/pricing.ts.
  const priceVariant = pricingVariant();
  const price = PRICE_DISPLAY[priceVariant];
  const yearlySavings = yearlySavingsPercent(priceVariant);

  let billing      = $state<'monthly' | 'yearly'>('yearly');
  let loading      = $state(false);
  let errorMessage = $state('');
  let resumeStarted = $state(false);
  let returnTo = $derived('/profile');
  let funnelSource = $derived(page.url.searchParams.get('from'));
  let diagnosedSkill = $derived(page.url.searchParams.get('skill'));
  let fromDiagnosis = $derived(funnelSource === 'mastery_next_gap' || funnelSource === 'lesson_end');
  // Premium members see their plan, not a trial button — a second checkout
  // would start a second subscription (the server refuses it too).
  let hasPremium = $derived(!!$currentUser && $isPremium);

  async function startTrial(variant: 'monthly' | 'yearly', resumed = false) {
    errorMessage = '';
    if (!resumed) countStep('trial_cta_clicked');
    track(resumed ? 'checkout_resumed_after_auth' : 'trial_cta_clicked', {
      variant,
      authenticated: !!$currentUser,
      return_to: returnTo,
      source: funnelSource,
      price_variant: priceVariant,
    });
    if (!$currentUser) {
      // Preserve the selected billing period and destination through OAuth or
      // magic-link sign-in. The reactive block below resumes automatically.
      const params = new URLSearchParams(page.url.searchParams);
      params.set('signin', '1');
      params.set('checkout', variant);
      await goto(`/pricing?${params.toString()}`);
      // ?signin=1 alone doesn't open the modal for someone who earlier chose
      // "Skip for now" (guest mode) — the button would silently do nothing.
      showSignInModal('premium-trial');
      return;
    }
    loading = true;
    try {
      const res = await authedFetch('/api/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          variant,
          returnTo,
          priceVariant,
          analyticsConsent: getAnalyticsConsent() === 'accepted',
          anonymousId: getAnalyticsConsent() === 'accepted' ? anonymousId() : undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        errorMessage = body?.message ?? `Checkout failed (${res.status})`;
        loading = false;
        return;
      }
      const { url } = await res.json();
      track('checkout_created', { variant, price_variant: priceVariant });
      window.location.href = url;
    } catch (e: any) {
      errorMessage = e?.message ?? 'Could not start checkout';
      loading = false;
    }
  }

  $effect(() => {
    const pending = page.url.searchParams.get('checkout');
    const user = $currentUser;
    if (!user || hasPremium || resumeStarted || (pending !== 'monthly' && pending !== 'yearly')) return;
    resumeStarted = true;
    billing = pending;
    void startTrial(pending, true);
  });

  const FEATURES = [
    'Every lesson, up to 2000+, including new ones as they come out',
    'Unlimited Endgame Rating Tests and Mastery Tests',
    'Unlimited runs in all five Arcade games',
    'Scan your own Lichess or Chess.com games for missed wins',
    'Endgames you let slip in your own games, rescanned every 3 days, as rounds to win back',
    'Cancel anytime — no charge in the first 7 days',
  ];

  // Side-by-side comparison rows. Keep in sync with the free daily plays in
  // src/lib/limits.ts, the free lessons in
  // src/lib/courses/entitlements.ts, the Premium-only scan in /api/my-games and
  // AUTO_RESCAN_DAYS in src/lib/myGames/types.ts.
  const COMPARISON: Array<{ feature: string; free: string; premium: string }> = [
    { feature: 'Lessons', free: 'First 2 in every Elo tier', premium: 'Every lesson' },
    { feature: 'Rating tests', free: `${FREE_RATING_TESTS_PER_DAY} a day`, premium: 'Unlimited' },
    { feature: 'Mastery Tests and Arcade games', free: `${FREE_DAILY_PLAYS} plays a day of each`, premium: 'Unlimited' },
    { feature: 'Endgames from your own games', free: '1 sample position', premium: 'All of them · rescanned every 3 days' },
    { feature: 'Progress synced across devices', free: '✓', premium: '✓' },
  ];

  onMount(() => {
    countStep('pricing_viewed');
    track('pricing_viewed', {
      default_billing: billing,
      price_variant: priceVariant,
      source: funnelSource,
    });
    trackRedditEvent('ViewContent');
  });

  function chooseBilling(value: 'monthly' | 'yearly') {
    billing = value;
    track('pricing_billing_changed', { variant: value });
  }
</script>

<svelte:head>
  <title>Pricing — ConvertChess</title>
  <meta name="description" content="Learn practical chess endgames, prove them against an engine that fights back, and replay the endgames you let slip in your own games. 7 days free." />
  <meta property="og:title" content="ConvertChess Pricing" />
  <meta property="og:description" content="Learn the endgames that decide games, then replay the ones you let slip." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<div class="page">
  <header class="header">
    {#if fromDiagnosis}
      <span class="diagnosis-kicker">Your training plan</span>
      <h1>Keep fixing the gaps your test found.</h1>
      <p class="sub">{diagnosedSkill ? `Your next focus is ${diagnosedSkill}. ` : ''}Premium unlocks every diagnosed lesson, fresh Mastery Test positions and training from your own games.</p>
    {:else}
      <h1>Master the endgames that decide your games.</h1>
      <p class="sub">Learn each technique, prove it against an engine that fights back, and replay the endgames you let slip in your own games. 7 days free.</p>
    {/if}

    {#if !hasPremium}
    <div class="toggle" role="tablist">
      <button
        role="tab"
        aria-selected={billing === 'monthly'}
        class="toggle-btn"
        class:active={billing === 'monthly'}
        onclick={() => chooseBilling('monthly')}
      >Monthly <span class="toggle-price">{price.monthly.amount}</span></button>
      <button
        role="tab"
        aria-selected={billing === 'yearly'}
        class="toggle-btn"
        class:active={billing === 'yearly'}
        onclick={() => chooseBilling('yearly')}
      >Yearly <span class="toggle-price">{price.yearly.amount}</span> <span class="save-pill">save {yearlySavings}%</span></button>
    </div>
    {/if}
  </header>

  <section class="card">
    <div class="card-head">
      <h2>Premium</h2>
      {#if billing === 'monthly'}
        <p class="price"><span class="amount">{price.monthly.amount}</span><span class="cadence">/month</span></p>
        <p class="effective">or {price.yearly.amount}/year — save {yearlySavings}%</p>
      {:else}
        <p class="price"><span class="amount">{price.yearly.amount}</span><span class="cadence">/year</span></p>
        <p class="effective">{price.yearly.effective} · or {price.monthly.amount} billed monthly</p>
      {/if}
    </div>

    <ul class="features">
      {#each FEATURES as f}
        <li>{f}</li>
      {/each}
    </ul>

    <p class="library-note">
      Your membership grows with the library. New courses and lessons are added over time and are included with Premium at no extra cost.
    </p>

    {#if hasPremium}
      <p class="have-premium">You already have Premium — everything above is unlocked.</p>
      <a class="cta" href="/account">Manage your plan</a>
    {:else}
    {#if errorMessage}
      <p class="error">{errorMessage}</p>
    {/if}

    <button
      class="cta"
      disabled={loading}
      onclick={() => startTrial(billing)}
    >{loading ? 'Starting…' : fromDiagnosis ? 'Continue my training — 7 days free' : 'Start 7-day free trial'}</button>

    <p class="fineprint">
      You won't be charged until day 8 — cancel any time before then for free. The trial asks for a card.
    </p>
    <p class="free-alt">
      Not ready to add a card? <a href={$currentUser ? '/' : '/onboarding?source=pricing&intent=free'} onclick={() => track('pricing_free_plan_clicked', { authenticated: !!$currentUser })}>{$currentUser ? 'Continue on the free plan' : 'Create a free account'}</a>:
      {FREE_RUNS_COPY} and the first 2 lessons in every Elo tier. No card, no time limit.
    </p>
    {/if}
  </section>

  <section class="premium-preview" id="personal-training" aria-labelledby="premium-preview-title">
    <div class="preview-copy">
      <span class="preview-kicker">What Premium changes</span>
      <h3 id="premium-preview-title">Your own missed endgames become training rounds.</h3>
      <p>
        ConvertChess reads your public games, finds the moment a winning or
        drawable endgame slipped, and gives you the position back against an
        engine that fights back.
      </p>
      <p class="preview-note">No chess-site password needed. Nothing is posted to your account.</p>
    </div>
    <ol class="preview-steps">
      <li><span>1</span><div><strong>Connect a public profile</strong><small>Lichess or Chess.com username</small></div></li>
      <li><span>2</span><div><strong>We find the turning point</strong><small>The position where the result changed</small></div></li>
      <li><span>3</span><div><strong>Play it again</strong><small>Convert the win or hold the draw</small></div></li>
    </ol>
  </section>

  <section class="compare">
    <h3>Free vs Premium</h3>
    <div class="cmp-table">
      <div class="cmp-row cmp-head">
        <div class="cmp-cell cmp-cell-feature">Feature</div>
        <div class="cmp-cell">Free</div>
        <div class="cmp-cell cmp-cell-prem">Premium</div>
      </div>
      {#each COMPARISON as row}
        <div class="cmp-row">
          <div class="cmp-cell cmp-cell-feature">{row.feature}</div>
          <div class="cmp-cell">{row.free}</div>
          <div class="cmp-cell cmp-cell-prem">{row.premium}</div>
        </div>
      {/each}
    </div>
  </section>

  <section class="why">
    <h3>Why we charge for Premium</h3>
    <p>
      Knowing an endgame rule is not the same as being able to play it. Premium
      unlocks every lesson, the endgames you let slip in your own games
      (rescanned every three days), and unlimited practice against an engine
      that fights back.
    </p>
    <p>
      Free accounts get the first two lessons in every Elo tier and {FREE_RUNS_COPY},
      plus one sample position from your own games.
    </p>
  </section>

  <section class="faq">
    <h3>Frequently asked</h3>
    <dl>
      <dt>What does the free tier get me?</dt>
      <dd>The first two lessons in every Elo tier, {FREE_DAILY_PLAYS} plays a day of every Arcade game and Mastery Test, and {FREE_RATING_TESTS_PER_DAY} rating test a day. You also get one sample position from your own games, synced progress and your stats.</dd>

      <dt>How do my own games get in?</dt>
      <dd>Connect your Lichess or Chess.com username on your profile. We read your public games, find the endgames where you were winning or holding a draw and let it go, and each one becomes the last round of a Convert It or Hold the Draw run. Your games are rescanned every three days, so it's always your latest mistakes. Free accounts get one sample position; Premium uses every one and keeps rescanning.</dd>

      <dt>What happens after the 7 days?</dt>
      <dd>You'll be charged {price.monthly.amount} (monthly) or {price.yearly.amount} (yearly) on day 8. Cancel anytime from Account settings before then to avoid the charge.</dd>

      <dt>Can I cancel after I'm charged?</dt>
      <dd>Yes — you keep Premium access until the end of the period you've paid for, then drop back to Free.</dd>
    </dl>
  </section>
  <Footer />
</div>

<style>
  .page {
    max-width: 720px; margin: 0 auto; padding: 40px 24px 80px;
    color: #e8e8e6;
  }
  .header { text-align: center; margin-bottom: 32px; }
  .header h1 {
    font-size: 2rem; font-weight: 800; letter-spacing: -0.02em;
    margin: 0 0 10px;
  }
  .sub { color: #9a9a93; margin: 0 0 24px; font-size: 1rem; }
  .diagnosis-kicker { display: block; margin-bottom: 8px; color: #62db84; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }

  .toggle {
    display: inline-flex; background: #141412;
    border: 1px solid #2a2a26; border-radius: 999px; padding: 4px;
  }
  .toggle-btn {
    background: none; border: none; color: #8a8a83;
    padding: 8px 18px; border-radius: 999px;
    font-size: 0.92rem; font-weight: 600; cursor: pointer;
    display: inline-flex; align-items: center; gap: 8px;
    transition: all 120ms;
  }
  .toggle-btn.active { background: #1c2a10; color: #c8d8a0; }
  .toggle-price { font-weight: 800; color: inherit; }
  .free-alt {
    text-align: center; color: #9a9a93;
    font-size: 0.88rem; margin: 10px 0 0;
  }
  .free-alt a { color: #c8d8a0; font-weight: 700; }
  .save-pill {
    background: #44cc44; color: #0a0a09;
    font-size: 0.7rem; font-weight: 800; padding: 2px 7px;
    border-radius: 999px; letter-spacing: 0.4px;
  }
  .card {
    background: #141412; border: 1px solid #2a2a26;
    border-radius: 16px; padding: 32px 28px;
    margin-bottom: 32px;
  }
  .card-head { text-align: center; margin-bottom: 24px; }
  .card-head h2 {
    font-size: 1.3rem; font-weight: 700; color: #c8d8a0;
    letter-spacing: 0.5px; margin: 0 0 12px;
  }
  .price { margin: 0; }
  .price .amount {
    font-size: 3.2rem; font-weight: 800; color: #f0f0ec;
    letter-spacing: -0.02em;
  }
  .price .cadence {
    font-size: 1rem; color: #9a9a93; margin-left: 4px;
  }
  .effective { color: #6a7d4d; font-size: 0.88rem; margin: 4px 0 0; }
  .features {
    list-style: none; padding: 0; margin: 0 0 28px;
    font-size: 0.98rem; line-height: 1.7; color: #d0d0c8;
  }
  .features li {
    padding: 4px 0 4px 26px; position: relative;
  }
  .features li::before {
    content: '✓'; position: absolute; left: 0; color: #6a8d3d; font-weight: 800;
  }
  .library-note {
    margin: -8px 0 24px; padding: 12px 14px;
    border: 1px solid #2f4322; border-radius: 10px;
    background: #182014; color: #b9c9a7;
    font-size: 0.88rem; line-height: 1.5;
  }
  .have-premium {
    margin: 0 0 16px; color: #b9c9a7; font-size: 0.95rem; text-align: center;
  }
  a.cta { box-sizing: border-box; text-align: center; text-decoration: none; }
  .error {
    background: #2a1818; border: 1px solid #5a3030;
    color: #f0c8c8; padding: 10px 14px; border-radius: 8px;
    margin: 0 0 16px; font-size: 0.92rem;
  }
  .cta {
    display: block; width: 100%;
    background: #44cc44; color: #0a0a09;
    border: none; border-radius: 10px;
    padding: 16px;
    font-size: 1.02rem; font-weight: 800; letter-spacing: 0.4px;
    cursor: pointer;
    transition: background 120ms;
  }
  .cta:hover:not(:disabled) { background: #5ad95a; }
  .cta:disabled { opacity: 0.7; cursor: wait; }
  .fineprint {
    text-align: center; color: #6a7d4d;
    font-size: 0.82rem; margin: 14px 0 0;
  }

  .premium-preview {
    display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 24px;
    padding: 26px; margin: 0 0 32px;
    border: 1px solid #2a2a26; border-radius: 16px;
    background: #10100e;
  }
  .preview-kicker {
    display: block; margin-bottom: 8px; color: #79b64c;
    font-size: 0.72rem; font-weight: 800; letter-spacing: 0.11em;
    text-transform: uppercase;
  }
  .premium-preview h3 {
    margin: 0 0 10px; color: #f0f0ec; font-size: 1.22rem;
    line-height: 1.25;
  }
  .preview-copy > p {
    margin: 0; color: #aaa9a2; font-size: 0.9rem; line-height: 1.58;
  }
  .preview-copy .preview-note {
    margin-top: 12px; color: #77776f; font-size: 0.78rem;
  }
  .preview-steps {
    list-style: none; margin: 0; padding: 0; display: grid; gap: 10px;
  }
  .preview-steps li {
    display: flex; align-items: center; gap: 10px; padding: 10px;
    border: 1px solid #282824; border-radius: 10px; background: #171714;
  }
  .preview-steps li > span {
    display: grid; place-items: center; flex: 0 0 28px; height: 28px;
    border-radius: 50%; background: #213019; color: #8dcc5c;
    font-size: 0.78rem; font-weight: 800;
  }
  .preview-steps div { display: grid; gap: 2px; }
  .preview-steps strong { color: #e8e8e3; font-size: 0.82rem; }
  .preview-steps small { color: #85857e; font-size: 0.72rem; line-height: 1.35; }

  .compare { margin: 0 0 40px; }
  .compare h3, .why h3, .faq h3 {
    font-size: 1.05rem; font-weight: 700; margin: 0 0 16px;
    color: #c8d8a0; letter-spacing: 0.4px;
  }
  .cmp-table {
    background: #141412; border: 1px solid #2a2a26;
    border-radius: 12px; overflow: hidden;
  }
  .cmp-row {
    display: grid; grid-template-columns: 1.6fr 1fr 1fr;
    border-bottom: 1px solid #1f1f1c;
  }
  .cmp-row:last-child { border-bottom: none; }
  .cmp-row.cmp-head {
    background: #1a1a17;
    font-size: 0.78rem; letter-spacing: 0.5px; text-transform: uppercase;
    color: #c5c5bd; font-weight: 700;
  }
  .cmp-cell {
    padding: 12px 14px;
    font-size: 0.95rem;
    color: #d0d0c8;
    border-left: 1px solid #1f1f1c;
  }
  .cmp-cell:first-child { border-left: none; }
  .cmp-cell-feature { color: #e8e8e6; font-weight: 600; }
  .cmp-cell-prem {
    color: #44cc44;
    font-weight: 700;
    text-shadow: 0 0 12px rgba(68, 204, 68, 0.35);
  }
  .cmp-row.cmp-head .cmp-cell { color: #8a8a83; }
  .cmp-row.cmp-head .cmp-cell-prem {
    color: #44cc44;
    text-shadow: 0 0 10px rgba(68, 204, 68, 0.4);
  }

  .why { margin: 0 0 40px; padding: 0 4px; }
  .why p {
    color: #b0b0a8; font-size: 0.95rem; line-height: 1.65;
    margin: 0 0 14px;
  }

  .faq { padding: 0 8px; }
  .faq h3 {
    font-size: 1.05rem; font-weight: 700; margin: 0 0 16px;
    color: #c8d8a0; letter-spacing: 0.4px;
  }
  .faq dt {
    font-weight: 700; color: #e8e8e6; margin: 18px 0 6px;
    font-size: 0.98rem;
  }
  .faq dd {
    margin: 0; color: #b0b0a8; font-size: 0.94rem; line-height: 1.6;
  }
  @media (max-width: 560px) {
    .page { padding: 28px 16px 60px; }
    .premium-preview { grid-template-columns: 1fr; padding: 20px; gap: 18px; }
    .cmp-cell { padding: 10px 8px; font-size: 0.8rem; }
  }
</style>
