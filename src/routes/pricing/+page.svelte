<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { authedFetch } from '$lib/authedFetch';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import Icon, { type IconName } from '$lib/components/Icon.svelte';
  import { onMount } from 'svelte';
  import { track } from '$lib/analytics';
  import { track as trackGa } from '$lib/analytics/gtag';
  import { countStep } from '$lib/funnelCount';
  import { pricingVariant, PRICE_DISPLAY } from '$lib/experiments/pricing';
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

  // Yearly is the only plan on sale; `variant` stays in the events and the
  // ?checkout= resume param so existing analytics keep their shape.
  async function startTrial(variant: 'yearly' = 'yearly', resumed = false) {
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
      track('checkout_created', { variant, price_variant: priceVariant });
      const price = variant === 'yearly' ? 29 : 29; // Same price both ways for now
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
    // An old ?checkout=monthly link resumes as yearly: monthly isn't sold.
    if (!user || hasPremium || resumeStarted || (pending !== 'monthly' && pending !== 'yearly')) return;
    resumeStarted = true;
    void startTrial('yearly', true);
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
  const perMonth = `£${(Number(price.yearly.amount.replace(/[^0-9.]/g, '')) / 12).toFixed(2)}`;

  // The trial timeline's real dates. Filled in the browser so they're the
  // visitor's own dates (the server's could be a day off). The reminder is
  // real: lifecycleEmails.ts emails about a day before the trial ends.
  let reminderDate = $state('Day 6');
  let endDate = $state('Day 7');
  onMount(() => {
    const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
    reminderDate = day(6);
    endDate = day(7);
  });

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
    { feature: 'Lessons', free: 'A free preview of every course', premium: `All ${LESSON_EXAMPLE_TOTAL} lessons` },
    { feature: 'Rating tests', free: `Your first free, then ${FREE_RATING_TESTS_PER_DAY} a day with a free account`, premium: 'Unlimited' },
    { feature: 'Mastery Tests and Arcade games', free: `${FREE_DAILY_PLAYS} plays a day of each`, premium: 'Unlimited' },
  ]);

  onMount(() => {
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
  <meta name="description" content="Learn practical chess endgames, and prove them against Maia, a human-like chess AI that fights back. 7 days free." />
  <meta property="og:title" content="ConvertChess Pricing" />
  <meta property="og:description" content="Learn the endgames that decide games, and prove them against Maia, a human-like chess AI that fights back." />
</svelte:head>

<Navbar showStreakAndProfile={true} sticky />

<div class="page">
  <section class="hero">
    <div class="hero-copy">
      {#if fromDiagnosis}
        <span class="kicker">{diagnosedSkill ? `Next up: ${diagnosedSkill}` : 'Keep fixing the gaps your test found'}</span>
      {:else if pathTarget > 0}
        <span class="kicker">Your path to {pathTarget} endgame Elo</span>
      {:else if funnelSource === 'lesson_preview'}
        <span class="kicker">Finish {diagnosedSkill ?? 'the lesson'}, and every other one</span>
      {/if}
      <h1>Stop throwing away <span class="accent">won endgames.</span></h1>
      <p class="lead">Every lesson, unlimited tests, and an endgame Elo that shows it’s working.</p>

      <p class="price-line"><strong>7 days free</strong>, then {price.yearly.amount}/year <span>(about {perMonth} a month)</span></p>
      <p class="card-note">No payment today. Card required to start the trial; cancel before it ends to avoid a charge.</p>

      {#if tierLoading}
        <!-- Tier not resolved yet: say nothing rather than guess wrong. -->
      {:else if hasPremium}
        <p class="have-premium">You already have Premium. Everything is unlocked.</p>
        <a class="cta" href="/account">Manage your plan</a>
      {:else}
        {#if errorMessage}<p class="error">{errorMessage}</p>{/if}
        <button class="cta" disabled={loading} onclick={() => startTrial()}>{loading ? 'Starting…' : 'Start my free week'}</button>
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
      <h2>How your free week works</h2>
      <ol class="steps">
        <li><span class="step-dot"><Icon name="bolt" size={16} /></span><div><strong>Today</strong><small>Everything unlocks straight away</small></div></li>
        <li><span class="step-dot"><Icon name="book" size={16} /></span><div><strong>{reminderDate}</strong><small>We email you a reminder</small></div></li>
        <li><span class="step-dot"><Icon name="check" size={16} /></span><div><strong>{endDate}</strong><small>Your yearly plan starts, unless you cancel</small></div></li>
      </ol>
    </aside>
  </section>

  <section class="founder" aria-label="Who makes ConvertChess">
    <p class="founder-quote">“I built ConvertChess because endgames were where my games went to die. I’d outplay someone for forty moves, reach a winning ending, and then shuffle my king around until it was a draw. So I made the thing I wanted: learn the technique, then win it against an opponent that fights back.”</p>
    <p class="founder-name">Jamie, founder · <a href="/about">Why I built it</a> · <a href="mailto:support@convertchess.com">support@convertchess.com</a></p>
  </section>

  {#if data.community}
    <section class="proof" aria-label="How other players did">
      <div class="proof-stat"><strong>{data.community.tests.toLocaleString('en-GB')}</strong><span>players have taken the Endgame Rating Test</span></div>
      <div class="proof-stat"><strong>{data.community.average}</strong><span>average endgame Elo. Think you can beat it?</span></div>
      {#if !hasPremium && !tierLoading}<a class="proof-link" href="/rating-test" onclick={() => track('pricing_proof_test_clicked', { authenticated: !!$currentUser })}>Take the free test →</a>{/if}
    </section>
  {/if}

  <section class="perks" aria-label="What Premium unlocks">
    {#each PERKS as perk}
      <div class="perk">
        <span class="perk-icon"><Icon name={perk.icon} size={22} /></span>
        <strong>{perk.title}</strong>
        <span>{perk.text}</span>
      </div>
    {/each}
  </section>

  <section class="compare" aria-labelledby="compare-title">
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

  <section class="faq" aria-labelledby="faq-title">
    <h3 id="faq-title">Questions</h3>
    <div class="faq-grid">
      <div><strong>What do I get for free?</strong><p>A free preview of every course, {FREE_DAILY_PLAYS} plays a day of each Arcade game and Mastery Test, and a rating test: your first needs no account, then {FREE_RATING_TESTS_PER_DAY} a day with a free account.</p></div>
      <div><strong>How do I cancel?</strong><p>From Account settings, any time. Cancel during the free week and you pay nothing; after that, Premium lasts until the end of the year you’ve paid for.</p></div>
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
  .price-line { margin: 26px 0 16px; color: #d9d8d2; font-size: 1.1rem; }
  .price-line strong { color: #8ce88f; font-weight: 900; }
  .price-line span { color: #8a8a83; }
  .card-note { margin: -8px 0 16px; color: #8a8a83; font-size: .86rem; }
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
  .proof-link { color: #8ce88f; font-size: .9rem; font-weight: 800; text-decoration: none; }
  .proof-link:hover { text-decoration: underline; text-underline-offset: 3px; }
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
    .cta, .free-alt, .error { max-width: none; }
  }
  @media (max-width: 560px) {
    .page { padding: 28px 16px 60px; }
    .faq-grid { grid-template-columns: 1fr; }
    .compare-grid { grid-template-columns: 1.2fr 1fr 1fr; }
    .compare-grid > span { padding: 12px 2px; font-size: .84rem; }
  }
</style>
