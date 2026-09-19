<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { currentUser } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import Navbar from '$lib/components/Navbar.svelte';
  import { onMount } from 'svelte';
  import { track } from '$lib/analytics';
  import { diagnosis } from '$lib/import/diagnosisStore';
  import { asEndgameCategory, CATEGORY_LABEL } from '$lib/endgame/categories';
  import { pricingVariant, PRICE_DISPLAY } from '$lib/experiments/pricing';
  import '$lib/styles/theme.css';

  // Rolled once per page load, not reactive — a visitor's price must not
  // change mid-session. See $lib/experiments/pricing.ts.
  const priceVariant = pricingVariant();
  const price = PRICE_DISPLAY[priceVariant];

  let billing      = $state<'monthly' | 'yearly'>('yearly');
  let loading      = $state(false);
  let errorMessage = $state('');
  let resumeStarted = $state(false);
  let diagnosedCategory = $derived(asEndgameCategory($diagnosis?.diagnosis.weakest));
  let diagnosedLabel = $derived(diagnosedCategory ? CATEGORY_LABEL[diagnosedCategory] : null);
  let diagnosedStat = $derived(
    diagnosedCategory
      ? $diagnosis?.diagnosis.categories.find((item) => item.category === diagnosedCategory) ?? null
      : null,
  );
  let diagnosedWeakness = $derived(
    diagnosedCategory
      ? $diagnosis?.diagnosis.weaknesses.find((item) => item.category === diagnosedCategory) ?? null
      : null,
  );
  let returnTo = $derived(
    page.url.searchParams.get('from') === 'plan' || diagnosedCategory ? '/plan' : '/profile',
  );

  async function startTrial(variant: 'monthly' | 'yearly', resumed = false) {
    errorMessage = '';
    track(resumed ? 'checkout_resumed_after_auth' : 'trial_cta_clicked', {
      variant,
      authenticated: !!$currentUser,
      return_to: returnTo,
      price_variant: priceVariant,
    });
    if (!$currentUser) {
      // Preserve the selected billing period and destination through OAuth or
      // magic-link sign-in. The reactive block below resumes automatically.
      const params = new URLSearchParams(page.url.searchParams);
      params.set('signin', '1');
      params.set('checkout', variant);
      if (returnTo === '/plan') params.set('from', 'plan');
      await goto(`/pricing?${params.toString()}`);
      return;
    }
    loading = true;
    try {
      const res = await authedFetch('/api/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variant, returnTo, priceVariant }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        errorMessage = body?.message ?? `Checkout failed (${res.status})`;
        loading = false;
        return;
      }
      const { url } = await res.json();
      track('checkout_created', { variant, price_variant: priceVariant, category: diagnosedCategory });
      window.location.href = url;
    } catch (e: any) {
      errorMessage = e?.message ?? 'Could not start checkout';
      loading = false;
    }
  }

  $effect(() => {
    const pending = page.url.searchParams.get('checkout');
    const user = $currentUser;
    if (!user || resumeStarted || (pending !== 'monthly' && pending !== 'yearly')) return;
    resumeStarted = true;
    billing = pending;
    void startTrial(pending, true);
  });

  const FEATURES = [
    'A 14-session repair plan prescribed from the endgames you actually lose',
    'Decision, conversion, defence and transfer-test sessions in a deliberate sequence',
    'Analysis of up to 100 recent losses and draws, with every endgame category accounted for',
    'Your real turning points saved as playable rematches, not reduced to a generic tip',
    'Unlimited practice across every training mode',
    'Cancel anytime — no charge in the first 7 days',
  ];

  // Side-by-side comparison rows. Keep in sync with the free run cap in
  // src/lib/server/quotas.ts (LIMITS.free.arcade_run and ANALYZE_GAME_LIMIT).
  // Only rows that actually differ between tiers — identical rows (both
  // tiers get all 5 modes, both get leaderboards) diluted the contrast and
  // made Premium look barely different from Free at a glance.
  const COMPARISON: Array<{ feature: string; free: string; premium: string }> = [
    { feature: 'Personal repair plan', free: 'First session', premium: 'All 14 sessions' },
    { feature: 'Losses & draws scanned for blunders', free: '24', premium: '100' },
    { feature: 'Loss explanations',    free: 'Weakest category only', premium: 'Every category' },
    { feature: 'Runs per mode / day',  free: '5',       premium: 'Unlimited' },
  ];

  onMount(() => track('pricing_viewed', {
    default_billing: billing,
    has_diagnosis: !!diagnosedCategory,
    category: diagnosedCategory,
    price_variant: priceVariant,
  }));

  function chooseBilling(value: 'monthly' | 'yearly') {
    billing = value;
    track('pricing_billing_changed', { variant: value });
  }
</script>

<svelte:head>
  <title>Pricing — ConvertChess</title>
  <meta name="description" content="A 14-session endgame repair plan prescribed from your real games, plus deeper analysis and unlimited practice. 7 days free." />
  <meta property="og:title" content="ConvertChess Pricing" />
  <meta property="og:description" content="A prescribed 14-session plan built from the endgames you actually lose." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<div class="page">
  <header class="header">
    <h1>Stop losing the same endgames.</h1>
    <p class="sub">A prescribed repair plan built from your real games, with the practice and progress to finish it. 7 days free.</p>

    <div class="toggle" role="tablist">
      <button
        role="tab"
        aria-selected={billing === 'monthly'}
        class="toggle-btn"
        class:active={billing === 'monthly'}
        onclick={() => chooseBilling('monthly')}
      >Monthly</button>
      <button
        role="tab"
        aria-selected={billing === 'yearly'}
        class="toggle-btn"
        class:active={billing === 'yearly'}
        onclick={() => chooseBilling('yearly')}
      >Yearly <span class="save-pill">save 19%</span></button>
    </div>
  </header>

  {#if diagnosedCategory && diagnosedLabel && diagnosedStat}
    <section class="personal-proof">
      <span class="proof-eyebrow">Built from your analysis</span>
      <div class="proof-main">
        <div>
          <h2>Your {diagnosedLabel.toLowerCase()} plan is ready.</h2>
          <p>
            You lost {diagnosedStat.lost} of {diagnosedStat.reached} recent {diagnosedLabel.toLowerCase()}.
            {#if diagnosedWeakness}
              That is {Math.abs(diagnosedWeakness.liftPct)} percentage points
              {diagnosedWeakness.liftPct >= 0 ? 'worse' : 'better'} than your own endgame average.
            {/if}
          </p>
        </div>
        <div class="proof-number"><strong>14</strong><span>prescribed sessions</span></div>
      </div>
    </section>
  {/if}

  <section class="card">
    <div class="card-head">
      <h2>Premium</h2>
      {#if billing === 'monthly'}
        <p class="price"><span class="amount">{price.monthly.amount}</span><span class="cadence">/month</span></p>
      {:else}
        <p class="price"><span class="amount">{price.yearly.amount}</span><span class="cadence">/year</span></p>
        <p class="effective">{price.yearly.effective}</p>
      {/if}
    </div>

    <ul class="features">
      {#each FEATURES as f}
        <li>{f}</li>
      {/each}
    </ul>

    {#if errorMessage}
      <p class="error">{errorMessage}</p>
    {/if}

    <button
      class="cta"
      disabled={loading}
      onclick={() => startTrial(billing)}
    >{loading ? 'Starting…' : diagnosedLabel ? `Unlock my plan — 7 days free` : 'Start free trial'}</button>

    <p class="fineprint">
      Card required for trial. You won't be charged until day 7 — cancel any time before then for free.
    </p>
  </section>

  <section class="journey">
    <h3>What the programme does</h3>
    <ol>
      <li><span>1</span><div><strong>Measure the leak</strong><p>Compare each ending type with your own overall results.</p></div></li>
      <li><span>2</span><div><strong>Repair the decisions</strong><p>Work through five-position sessions covering judgement, conversion and defence.</p></div></li>
      <li><span>3</span><div><strong>Replay your turning points</strong><p>Return to positions from your games immediately before the result slipped.</p></div></li>
      <li><span>4</span><div><strong>Measure again</strong><p>Re-analyse newer games after the cycle and see whether the weakness still leads.</p></div></li>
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
      Every explanation comes from a real chess engine looking at your actual position,
      not a canned tip. Premium goes deeper: more of your games scanned, and every
      category explained instead of just your worst one.
    </p>
    <p>
      A subscription is what keeps that analysis running and new modes coming — without
      ads and without selling your data. You pay a fair price, we keep building.
    </p>
    <p>
      The free tier gives you a real diagnosis and five runs per mode every day, so you
      can get a genuine feel for the training before committing.
    </p>
  </section>

  <section class="faq">
    <h3>Frequently asked</h3>
    <dl>
      <dt>What does the free tier get me?</dt>
      <dd>Your diagnosis, first prescribed repair session, real-game rematches, and five runs in every practice mode each day. Premium unlocks the remaining 13 sessions and removes the daily practice cap.</dd>

      <dt>What happens after the 7 days?</dt>
      <dd>You'll be charged {price.monthly.amount} (monthly) or {price.yearly.amount} (yearly) on day 8. Cancel anytime from your Profile page before then to avoid the charge.</dd>

      <dt>Can I cancel after I'm charged?</dt>
      <dd>Yes — you keep Premium access until the end of the period you've paid for, then drop back to Free.</dd>
    </dl>
  </section>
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

  .personal-proof {
    margin: 0 0 20px; padding: 20px 22px;
    background: linear-gradient(145deg, rgba(68,204,68,0.11), #141412 58%);
    border: 1px solid rgba(68,204,68,0.32); border-radius: 16px;
  }
  .proof-eyebrow { color: #44cc44; font-size: 0.75rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; }
  .proof-main { display: flex; align-items: center; justify-content: space-between; gap: 24px; margin-top: 8px; }
  .proof-main h2 { margin: 0 0 6px; color: #f0f0ec; font-size: 1.2rem; }
  .proof-main p { margin: 0; color: #aaa9a2; font-size: 0.9rem; line-height: 1.55; }
  .proof-number { flex: 0 0 88px; text-align: center; }
  .proof-number strong { display: block; color: #44cc44; font-size: 2rem; line-height: 1; }
  .proof-number span { display: block; margin-top: 5px; color: #787870; font-size: 0.7rem; line-height: 1.25; }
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

  .journey, .compare { margin: 0 0 40px; }
  .journey h3, .compare h3, .why h3, .faq h3 {
    font-size: 1.05rem; font-weight: 700; margin: 0 0 16px;
    color: #c8d8a0; letter-spacing: 0.4px;
  }
  .journey ol {
    display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
    list-style: none; padding: 0; margin: 0;
  }
  .journey li {
    display: flex; align-items: flex-start; gap: 12px; padding: 15px;
    background: #141412; border: 1px solid #2a2a26; border-radius: 12px;
  }
  .journey li > span {
    width: 26px; height: 26px; flex: 0 0 26px; display: grid; place-items: center;
    border-radius: 50%; background: #1c2a10; color: #44cc44; font-size: 0.76rem; font-weight: 900;
  }
  .journey strong { color: #e8e8e6; font-size: 0.9rem; }
  .journey p { margin: 4px 0 0; color: #8f8f88; font-size: 0.8rem; line-height: 1.45; }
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
    color: #8a8a83; font-weight: 700;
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
    .proof-main { align-items: flex-start; }
    .proof-number { flex-basis: 70px; }
    .journey ol { grid-template-columns: 1fr; }
    .cmp-cell { padding: 10px 8px; font-size: 0.8rem; }
  }
</style>
