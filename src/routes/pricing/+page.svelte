<script lang="ts">
  import EmojiText from '$lib/components/EmojiText.svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { shouldResumeCheckout } from '$lib/checkoutResume';
  import { authedFetch } from '$lib/authedFetch';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import Icon, { type IconName } from '$lib/components/Icon.svelte';
  import { onMount } from 'svelte';
  import { track } from '$lib/analytics';
  import { sobFunnelStep } from '$lib/sobFunnel';
  import { track as trackGa } from '$lib/analytics/gtag';
  import { countStep } from '$lib/funnelCount';
  import { GUARANTEE_DAYS, pricingVariant, PRICE_DISPLAY } from '$lib/experiments/pricing';
  import { FREE_DAILY_PLAYS, FREE_RATING_TESTS_PER_DAY, FREE_RUNS_COPY } from '$lib/limits';
  import { addAttribution, attributionFromSearch, mergeAttribution } from '$lib/attribution';
  import { LESSON_EXAMPLE_TOTAL } from '$lib/lessonCounts';
  import { ENTRY } from '$lib/entryUrl';
  import '$lib/styles/theme.css';
  import type { CommunityStats } from '$lib/journey/community';

  let { data }: { data: { community: CommunityStats | null } } = $props();

  // Rolled once per page load, not reactive — a visitor's price must not
  // change mid-session. See $lib/experiments/pricing.ts.

  const priceVariant = pricingVariant();
  const price = PRICE_DISPLAY[priceVariant];

  let loading      = $state(false);
  let errorMessage = $state('');
  let resumeStarted = $state(false);
  let returnTo = $derived('/profile');
  let funnelSource = $derived(page.url.searchParams.get('from'));
  let diagnosedSkill = $derived(page.url.searchParams.get('skill'));
  let fromDiagnosis = $derived(funnelSource === 'mastery_next_gap' || funnelSource === 'lesson_end');
  let pathTarget = $derived(funnelSource === 'result_path' ? Number(page.url.searchParams.get('target')) || 0 : 0);

  // Premium members see their plan, not a trial button — a second checkout
  // would start a second subscription (the server refuses it too).
  let hasPremium = $derived(!!$currentUser && $isPremium);
  // Signed-in but the tier fetch hasn't resolved yet: hasPremium reads false
  // in that window, which flashed the trial CTA at Premium members.
  let tierLoading = $derived(!!$currentUser && !$tierState.loaded);

  // Both plans use their configured Lemon Squeezy trial. Keep the funnel
  // event name stable so the counts stay comparable over time.
  type Plan = 'monthly' | 'yearly';
  let plan = $state<Plan>('yearly');
  async function startCheckout(variant: Plan = plan, resumed = false) {
    errorMessage = '';
    if (!resumed) { countStep('trial_cta_clicked'); sobFunnelStep('trial_clicked'); }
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
      addAttribution(params, mergeAttribution(attributionFromSearch(ENTRY.search), attributionFromSearch(page.url.search)));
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
          attribution: mergeAttribution(attributionFromSearch(ENTRY.search), attributionFromSearch(page.url.search)),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        console.error('[pricing] checkout creation failed', res.status, body);
        errorMessage = res.status === 401
          ? 'Your session expired — please sign in again and try once more.'
          : body?.message ?? `Checkout failed (${res.status})`;
        loading = false;
        return;
      }
      let url: string;
      try {
        ({ url } = await res.json());
      } catch (e) {
        console.error('[pricing] checkout response was not valid JSON', e);
        errorMessage = 'Checkout started oddly — please try again.';
        loading = false;
        return;
      }
      if (typeof url !== 'string' || !url) {
        console.error('[pricing] checkout response had no url', url);
        errorMessage = 'Checkout did not return a payment link — please try again.';
        loading = false;
        return;
      }
      countStep('checkout_created');
      sobFunnelStep('checkout_created');
      track('checkout_created', { variant, price_variant: priceVariant });
      const price = PRICE_DISPLAY[priceVariant][variant].value;
      trackGa('begin_checkout', {
        currency: 'GBP',
        value: price,
        items: [{ item_id: `premium_${variant}`, item_name: 'ConvertChess Premium', price }],
        transport_type: 'beacon',
      });
      try { sessionStorage.setItem('cc_checkout_pending', variant); } catch { /* optional */ }
      window.location.href = url;
    } catch (e: any) {
      console.error('[pricing] checkout request threw', e);
      errorMessage = e?.message ?? 'Could not start checkout';
      loading = false;
    }
  }

  $effect(() => {
    const pending = page.url.searchParams.get('checkout');
    const user = $currentUser;
    if (!user || resumeStarted) return;
    // Wait for the tier store to load for THIS user before deciding —
    // $currentUser can resolve before loadUserTier(uid) does, and acting on
    // stale (guest or previous-account) tier data sent already-Premium
    // members into a checkout the server correctly 409s.
    const decision = shouldResumeCheckout({ pending, userId: user.id, tier: $tierState });
    if (decision === 'wait') return;
    resumeStarted = true;
    if (decision === 'skip') {
      if (pending === 'monthly' || pending === 'yearly') {
        const params = new URLSearchParams(page.url.searchParams);
        params.delete('checkout');
        void goto(`/pricing${params.size ? `?${params.toString()}` : ''}`, { replaceState: true, noScroll: true, keepFocus: true });
      }
      return;
    }
    plan = decision;
    void startCheckout(decision, true);
  });

  // What Premium unlocks, one card each. Neon line icons, not emoji, so it
  // looks the same on every device.
  const PERKS: { icon: IconName; title: string; text: string }[] = $derived([
    { icon: 'book', title: `All ${LESSON_EXAMPLE_TOTAL} lessons`, text: 'Basic mates to 2000+.' },
    { icon: 'target', title: 'Unlimited Mastery Tests', text: 'On fresh positions every time.' },
    { icon: 'bolt', title: 'Unlimited rating tests', text: 'Watch your Elo climb.' },
    { icon: 'trophy', title: 'Unlimited Arcade', text: 'Every game, no daily cap.' },
    { icon: 'flame', title: 'New courses every week', text: 'Included at no extra cost.' },
  ]);

  // Just signed up (?from=signup): the free-plan link carries on to where
  // they were going.
  let nextHref = $derived.by(() => {
    const next = page.url.searchParams.get('next');
    return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
  });

  // Side-by-side comparison rows. Keep in sync with the free daily plays in
  // src/lib/limits.ts, the free lessons in
  // src/lib/courses/entitlements.ts.
  const COMPARISON: Array<{ feature: string; free: string; premium: string }> = $derived([
    { feature: 'Lessons', free: 'First two examples of every lesson, plus selected full lessons', premium: `All ${LESSON_EXAMPLE_TOTAL} lessons` },
    { feature: 'Rating tests', free: `Your first free, then ${FREE_RATING_TESTS_PER_DAY} a day with a free account`, premium: 'Unlimited' },
    { feature: 'Mastery Tests and Arcade games', free: `5 Safe or Blunder runs; ${FREE_DAILY_PLAYS} daily plays in each other mode`, premium: 'Unlimited' },
  ]);

  onMount(() => {
    sobFunnelStep('pricing');
    countStep('pricing_viewed');
    track('pricing_viewed', {
      default_billing: 'yearly',
      price_variant: priceVariant,
      source: funnelSource,
    });
  });

</script>

<svelte:head>
  <title>Pricing — ConvertChess</title>
  <meta name="description" content={`The endgame trainer for people who hate studying endgames. Real technique, then prove it against Maia, a human-like chess AI that never resigns. From ${price.monthly.amount} a month.`} />
  <meta property="og:title" content="ConvertChess Pricing" />
  <meta property="og:description" content="Endgames you’ll actually want to study. Real technique, then prove it against Maia, a human-like chess AI that never resigns." />
</svelte:head>

<Navbar showStreakAndProfile={true} sticky />

<div class="page">
  <section class="hero cc-rise">
    <div class="hero-copy">
      {#if fromDiagnosis}
        <span class="kicker">{diagnosedSkill ? `Next up: ${diagnosedSkill}` : 'Keep fixing the gaps your test found'}</span>
      {:else if pathTarget > 0}
        <span class="kicker">Your path to {pathTarget} endgame Elo</span>
      {:else if funnelSource === 'lesson_preview'}
        <span class="kicker">Finish {diagnosedSkill ?? 'the lesson'}, and every other one</span>
      {/if}
      <h1>Stop donating draws. <span class="accent">Start collecting wins. <EmojiText text="💀" /></span></h1>
      <p class="lead">Short, funny lessons, mastery tests and Arcade challenges. Learn the endgame, then prove you can play it.</p>

      <div class="plans" role="radiogroup" aria-label="Billing">
        <button type="button" class="plan" class:chosen={plan === 'yearly'} role="radio" aria-checked={plan === 'yearly'} onclick={() => (plan = 'yearly')}>
          <span class="plan-name">Yearly <em>{price.yearly.saving}</em></span>
          <strong>{price.yearly.amount}<small>/year</small></strong>
          <span class="plan-note">{price.yearly.effective}</span>
        </button>
        <button type="button" class="plan" class:chosen={plan === 'monthly'} role="radio" aria-checked={plan === 'monthly'} onclick={() => (plan = 'monthly')}>
          <span class="plan-name">Monthly</span>
          <strong>{price.monthly.amount}<small>/month</small></strong>
          <span class="plan-note">Cancel any time</span>
        </button>
      </div>

      {#if tierLoading}
        <!-- Tier not resolved yet: say nothing rather than guess wrong. -->
      {:else if hasPremium}
        <p class="have-premium">You already have Premium. Everything is unlocked.</p>
        <a class="cta" href="/account">Manage your plan</a>
      {:else}
        {#if errorMessage}<p class="error">{errorMessage}</p>{/if}
        <button class="cta" disabled={loading} onclick={() => startCheckout()}>{loading ? 'Starting…' : 'Try 7 days free →'}</button>
        <p class="card-note">Card required. After 7 days, {plan === 'yearly' ? `${price.yearly.amount} per year` : `${price.monthly.amount} per month`}, charged automatically unless you cancel. Cancel any time. {GUARANTEE_DAYS}-day money-back guarantee.</p>
        <p class="free-alt">
          {#if $currentUser}
            <a href={nextHref} onclick={() => track('pricing_free_plan_clicked', { authenticated: true, source: funnelSource })}>Continue on the free plan</a>
          {:else}
            <a href="/onboarding?source=pricing&intent=free" onclick={() => track('pricing_free_plan_clicked', { authenticated: false, source: funnelSource })}>Create a free account</a>
          {/if}
        </p>
      {/if}
    </div>

    <aside class="trial" aria-label="How the free trial works">
      <h2>Your first 7 days are free</h2>
      <ol class="steps">
        <li><span class="step-dot"><Icon name="bolt" size={16} /></span><div><strong>Today</strong><small>Enter your card and unlock Premium free for 7 days.</small></div></li>
        <li><span class="step-dot"><Icon name="badge" size={16} /></span><div><strong>After 7 days</strong><small>{plan === 'yearly' ? `${price.yearly.amount} per year` : `${price.monthly.amount} per month`}, charged automatically unless you cancel.</small></div></li>
        <li><span class="step-dot"><Icon name="check" size={16} /></span><div><strong>Any time</strong><small>Cancel from your account. No charge if you cancel before the trial ends.</small></div></li>
      </ol>
    </aside>
  </section>

  <section class="founder cc-rise" style="--i: 2" aria-label="Who makes ConvertChess">
    <p class="founder-quote">“I built ConvertChess because endgames were where my games went to die. I’d outplay someone for forty moves, reach a winning ending, and then shuffle my king around until it was a draw. So I made the thing I wanted: learn the technique, then win it against an opponent that never resigns.”</p>
    <p class="founder-name">Jamie, founder · <a href="/about">Why I built it</a> · <a href="mailto:support@convertchess.com">support@convertchess.com</a></p>
  </section>

  {#if data.community}
    <section class="proof" aria-label="How other players did">
      <div class="proof-stat"><strong>{data.community.tests.toLocaleString('en-GB')}</strong><span>players have taken the Endgame Rating Test</span></div>
      <div class="proof-stat"><strong>{data.community.average}</strong><span>average endgame Elo. Think you can beat it?</span></div>

    </section>
  {/if}

  <section class="perks cc-rise" style="--i: 3" aria-label="What Premium unlocks">
    {#each PERKS as perk}
      <div class="perk">
        <span class="perk-icon"><Icon name={perk.icon} size={22} /></span>
        <strong>{perk.title}</strong>
        <span>{perk.text}</span>
      </div>
    {/each}
  </section>

  <section class="compare cc-rise" style="--i: 4" aria-labelledby="compare-title">
    <h3 id="compare-title">Free or Premium</h3>
    <div class="compare-grid">
      <span class="col-head"></span><span class="col-head">Free</span><span class="col-head prem">Premium</span>
      {#each COMPARISON as row}
        <span class="row-label">{row.feature}</span>
        <span class="row-free">{row.free}</span>
        <span class="row-prem"><Icon name="check" size={14} tone="green" glow={false} />{row.premium}</span>
      {/each}
    </div>
  </section>

  <section class="faq cc-rise" style="--i: 5" aria-labelledby="faq-title">
    <h3 id="faq-title">Questions</h3>
    <div class="faq-grid">
      <div><strong>What do I get for free?</strong><p>Selected full lessons and a preview of every lesson, 5 Safe or Blunder runs and {FREE_DAILY_PLAYS} plays in each other Arcade game and Mastery Test per day, and a rating test: your first needs no account, then {FREE_RATING_TESTS_PER_DAY} a day with a free account.</p></div>
      <div><strong>How do I cancel?</strong><p>From Account settings, any time. Cancel before the 7-day trial ends to avoid being charged. After payment, Premium lasts until the end of your paid period.</p></div>
      <div><strong>What if it’s not for me?</strong><p>Email <a href="mailto:support@convertchess.com">support@convertchess.com</a> within {GUARANTEE_DAYS} days of subscribing and we’ll refund you in full.</p></div>
    </div>
  </section>
  <Footer flush />
</div>

<style>
  .page {
    max-width: 1060px; margin: 0 auto; padding: 48px 24px 80px;
    color: #e8e8e6;
  }
  .hero { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(280px, .85fr); gap: 64px; align-items: center; margin: 16px 0 56px; }
  .kicker { display: block; margin-bottom: 14px; color: #62db84; font-size: .74rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  .hero h1 { margin: 0; color: #fff; font-size: clamp(2.3rem, 5vw, 3.5rem); font-weight: 950; line-height: 1.04; letter-spacing: -.035em; }
  .hero h1 .accent { color: #62db84; text-shadow: 0 0 28px rgba(98, 219, 132, .35); }
  .lead { max-width: 520px; margin: 18px 0 0; color: #a9a8a1; font-size: 1.08rem; line-height: 1.6; }
  .plans { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; max-width: 440px; margin: 26px 0 16px; }
  .plan { display: grid; gap: 4px; padding: 14px 16px; border: 1px solid #2a2c27; border-radius: 14px; background: #10110e; color: #d9d8d2; font: inherit; text-align: left; cursor: pointer; transition: border-color 120ms, background 120ms; }
  .plan:hover { border-color: #3d5a3d; }
  .plan.chosen { border-color: #62db84; background: rgba(98, 219, 132, .07); box-shadow: inset 0 0 0 1px #62db84; }
  .plan-name { display: flex; align-items: center; gap: 8px; color: #a9a8a1; font-size: .82rem; font-weight: 800; }
  .plan-name em { padding: 2px 7px; border-radius: 999px; background: #62db84; color: #07140a; font-size: .66rem; font-style: normal; font-weight: 900; }
  .plan strong { color: #fff; font-size: 1.6rem; font-weight: 950; letter-spacing: -.02em; }
  .plan strong small { margin-left: 2px; color: #8a8a83; font-size: .85rem; font-weight: 700; }
  .plan-note { color: #8a8a83; font-size: .76rem; line-height: 1.35; }
  .card-note { max-width: 440px; margin: 10px 0 0; color: #8a8a83; font-size: .86rem; text-align: center; }
  .faq-grid a { color: #8ce88f; }
  .cta { display: block; box-sizing: border-box; width: 100%; max-width: 440px; padding: 17px; border: 0; border-radius: 14px; background: #44cc44; color: #07140a; font: inherit; font-size: 1.08rem; font-weight: 900; text-align: center; text-decoration: none; cursor: pointer; box-shadow: 0 5px 0 #2b7a45; transition: background 120ms, transform 120ms; }
  .cta:hover:not(:disabled) { background: #5ad95a; transform: translateY(-1px); }
  .cta:disabled { opacity: .7; cursor: wait; }
  .free-alt { max-width: 440px; margin: 12px 0 0; font-size: .86rem; text-align: center; }
  .free-alt a { color: #c8d8a0; font-weight: 700; }
  .have-premium { margin: 0 0 14px; color: #b9c9a7; font-size: .95rem; }
  .error { max-width: 440px; margin: 0 0 14px; padding: 10px 14px; border: 1px solid #5a3030; border-radius: 8px; background: #2a1818; color: #f0c8c8; font-size: .92rem; }

  .founder { margin: 0 0 40px; padding: 22px 24px; border-left: 3px solid #62db84; border-radius: 0 14px 14px 0; background: #10110e; }
  .founder-quote { margin: 0; color: #d9d8d2; font-size: 1.02rem; line-height: 1.6; }
  .founder-name { margin: 12px 0 0; color: #8a8a83; font-size: .86rem; }
  .founder-name a { color: #8ce88f; text-decoration: none; }
  .founder-name a:hover { text-decoration: underline; text-underline-offset: 3px; }
  .proof { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 14px 36px; margin: 0 0 40px; padding: 18px 24px; border: 1px solid rgba(98, 219, 132, .3); border-radius: 16px; background: rgba(98, 219, 132, .05); }
  .proof-stat { display: flex; align-items: center; gap: 12px; }
  .proof-stat strong { color: #fff; font-size: 1.9rem; font-weight: 950; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
  .proof-stat span { max-width: 190px; color: #a9a8a1; font-size: .86rem; line-height: 1.35; }
  .trial h2 { margin: 0 0 22px; color: #f1f0ec; font-size: 1.1rem; font-weight: 850; }
  .steps { position: relative; display: grid; gap: 24px; margin: 0; padding: 0; list-style: none; }
  .steps::before { content: ''; position: absolute; top: 18px; bottom: 18px; left: 17px; width: 2px; background: linear-gradient(#2c4a30, #1e211c); }
  .steps li { position: relative; z-index: 1; display: grid; grid-template-columns: 36px minmax(0, 1fr); gap: 14px; align-items: start; }
  .step-dot { display: grid; width: 36px; height: 36px; place-items: center; border-radius: 50%; background: #0d0f0c; box-shadow: inset 0 0 0 1px #2a2c27; }
  .steps li div { display: grid; gap: 3px; padding-top: 2px; }
  .steps strong { color: #f1f0ec; font-size: .98rem; }
  .steps small { color: #8f8f88; font-size: .88rem; line-height: 1.4; }

  .perks { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; margin: 0 0 64px; }
  .perk { display: flex; flex-direction: column; gap: 6px; padding: 18px 16px; border: 1px solid #1e1f1b; border-radius: 16px; background: #10100e; }
  .perk-icon { display: grid; width: 42px; height: 42px; margin-bottom: 6px; place-items: center; border-radius: 12px; background: #0a0b09; box-shadow: inset 0 0 0 1px #24251f; }
  .perk strong { color: #f1f0ec; font-size: .95rem; line-height: 1.25; }
  .perk span:last-child { color: #8f8f88; font-size: .84rem; line-height: 1.45; }

  .compare, .faq { margin: 0 0 56px; }
  .compare h3, .faq h3 { margin: 0 0 18px; color: #f1f0ec; font-size: 1.3rem; font-weight: 900; letter-spacing: -.01em; }
  .compare-grid { display: grid; grid-template-columns: 1.3fr 1fr 1fr; }
  .compare-grid > span { padding: 14px 4px; border-bottom: 1px solid #1d1e1a; font-size: .95rem; }
  .col-head { color: #7d7d76; font-size: .76rem !important; font-weight: 850; letter-spacing: .08em; text-transform: uppercase; }
  .col-head.prem { color: #62db84; }
  .row-label { color: #e8e7e2; font-weight: 700; }
  .row-free { color: #9a9a93; }
  .row-prem { display: flex; align-items: center; gap: 8px; color: #8ce88f; font-weight: 800; }
  .faq-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 26px 40px; }
  .faq-grid strong { display: block; margin-bottom: 6px; color: #ecebe6; font-size: 1rem; }
  .faq-grid p { margin: 0; color: #9e9e97; font-size: .93rem; line-height: 1.6; }

  @media (max-width: 860px) {
    .page { max-width: 720px; }
    .hero { grid-template-columns: 1fr; gap: 40px; }
    .perks { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .perk:last-child:nth-child(odd) { grid-column: 1 / -1; }
    .cta, .free-alt, .error, .plans, .card-note { max-width: none; }
  }
  @media (max-width: 560px) {
    .page { padding: 28px 16px 60px; }
    .faq-grid { grid-template-columns: 1fr; }
    .compare-grid { grid-template-columns: 1.2fr 1fr 1fr; }
    .compare-grid > span { padding: 12px 2px; font-size: .84rem; }
  }
</style>
