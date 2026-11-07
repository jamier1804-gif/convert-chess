<script lang="ts">
  // Premium subscription block on the profile page. Reads tier state from
  // the global tier store and handles the "Manage subscription" portal
  // round-trip. Renders nothing when the user is not signed in — the
  // parent should gate it on `$currentUser` for the same reason, but the
  // self-check keeps the component honest if mounted by mistake.

  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { onMount } from 'svelte';
  import { currentUser } from '$lib/stores/auth';
  import { tierState, isPremium, isInTrial } from '$lib/stores/tier';
  import { authedFetch } from '$lib/authedFetch';
  import { GUARANTEE_DAYS, priceSummary, pricingVariant, PRICE_DISPLAY } from '$lib/experiments/pricing';
  import { CANCEL_REASONS, cancelReasonStep, type CancelReason } from '$lib/cancelReasons';
  import { countStep } from '$lib/funnelCount';

  const displayedPrice = PRICE_DISPLAY[pricingVariant()];

  let portalLoading = false;
  /** Before the billing portal (where cancelling happens): one optional question. */
  let askingWhy = false;
  /** A trialist's answer that a cancel wouldn't help yet: shown a reassurance before billing. */
  let reassuring: CancelReason | null = null;
  let portalError = '';
  let welcomeBanner = false;

  // Surface the welcome banner whenever the user lands back on the profile
  // immediately after a successful checkout (`?welcome=premium`).
  onMount(() => {
    welcomeBanner = page.url.searchParams.get('welcome') === 'premium';
  });

  function fmtDate(iso: string | null): string {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); }
    catch { return iso; }
  }

  function daysUntil(iso: string | null): number | null {
    if (!iso) return null;
    const ms = Date.parse(iso) - Date.now();
    if (Number.isNaN(ms) || ms <= 0) return 0;
    return Math.ceil(ms / 86_400_000);
  }

  function manage() {
    // Already cancelled: the button is "Keep Premium", straight to billing.
    if ($tierState.subscription_status === 'cancelled') { void openCustomerPortal(); return; }
    askingWhy = true;
    countStep('cancel_survey_shown');
  }

  // In the free week, cancelling early buys nothing: the trial runs to its end
  // either way and we email the day before. For these answers, say so first.
  const TRIAL_REASSURANCE: Partial<Record<CancelReason, string>> = {
    trying: 'No need to cancel yet. Keep trying it',
    no_time: 'No need to cancel now. Come back when you have time',
    too_hard: 'Most players find the first Mastery Test the hardest part. Try the next lesson in the course first',
  };

  function answer(reason: CancelReason) {
    countStep(cancelReasonStep(reason));
    if ($isInTrial && TRIAL_REASSURANCE[reason]) { reassuring = reason; return; }
    void openCustomerPortal();
  }

  function keepTrial() {
    countStep('cancel_survey_kept');
    askingWhy = false;
    reassuring = null;
  }

  async function openCustomerPortal() {
    portalError = '';
    portalLoading = true;
    try {
      const res = await authedFetch('/api/checkout/portal', { method: 'POST' });
      if (!res.ok) {
        const b = await res.json().catch(() => ({}));
        portalError = b?.message ?? `Could not open portal (${res.status})`;
        portalLoading = false;
        return;
      }
      const { url } = await res.json();
      window.location.href = url;
    } catch (e: any) {
      portalError = e?.message ?? 'Could not open portal';
      portalLoading = false;
    }
  }
</script>

{#if $currentUser}
  {#if $isPremium}
    <!-- Premium users get a compact one-line strip — they already know
         they're premium, no point in selling them on it. -->
    {#if welcomeBanner}
      <div class="sub-welcome">
        <strong>Welcome to Premium!</strong> Everything is unlocked.{#if $isInTrial && $tierState.trial_ends_at} Your free week runs to {fmtDate($tierState.trial_ends_at)}, and we'll email you the day before it ends.{/if}
      </div>
    {/if}
    <div class="sub-strip">
      <div class="sub-strip-status">
        <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2" width="14" height="14">
          <polygon points="12 2 15 8 22 9 17 14 18 21 12 17 6 21 7 14 2 9 9 8 12 2"/>
        </svg>
        <span class="sub-strip-label">Premium</span>
        {#if $tierState.subscription_status === 'cancelled' && ($tierState.subscription_ends_at || $tierState.trial_ends_at)}
          <!-- Cancelled: access runs to the end date and nothing renews, so
               say so (it used to read "Renews …") and offer to keep it. -->
          <span class="sub-strip-divider">·</span>
          <span class="sub-strip-meta">Ends {fmtDate(($tierState.subscription_ends_at || $tierState.trial_ends_at)!)} · you won’t be charged</span>
        {:else if $isInTrial && $tierState.trial_ends_at}
          <span class="sub-strip-divider">·</span>
          <span class="sub-strip-meta">Trial ends {fmtDate($tierState.trial_ends_at)} ({daysUntil($tierState.trial_ends_at)} days)</span>
        {:else if $tierState.subscription_renews_at}
          <span class="sub-strip-divider">·</span>
          <span class="sub-strip-meta">Renews {fmtDate($tierState.subscription_renews_at)}</span>
        {/if}
      </div>
      <button class="sub-strip-manage" disabled={portalLoading} on:click={manage}>
        {portalLoading ? 'Opening…' : $tierState.subscription_status === 'cancelled' ? 'Keep Premium' : 'Manage'}
      </button>
    </div>
    {#if askingWhy}
      <!-- Optional: one tap answers and carries on to billing; skipping is one tap too. -->
      <div class="why">
        {#if reassuring}
          <p class="why-q">{TRIAL_REASSURANCE[reassuring]}: you won't be charged until {fmtDate($tierState.trial_ends_at)}, and we'll email you the day before.</p>
          <div class="why-options">
            <button type="button" class="why-keep" on:click={keepTrial}>Keep my free week</button>
          </div>
          <button type="button" class="why-skip" disabled={portalLoading} on:click={openCustomerPortal}>{portalLoading ? 'Opening billing…' : 'Cancel anyway →'}</button>
        {:else}
        <p class="why-q">Thinking of cancelling? What's the main reason?</p>
        <div class="why-options">
          {#each CANCEL_REASONS as reason (reason.id)}
            <button type="button" disabled={portalLoading} on:click={() => answer(reason.id)}>{reason.label}</button>
          {/each}
        </div>
        <button type="button" class="why-skip" disabled={portalLoading} on:click={openCustomerPortal}>{portalLoading ? 'Opening billing…' : 'Just managing billing →'}</button>
        {/if}
      </div>
    {/if}
    {#if portalError}<p class="sub-error">{portalError}</p>{/if}
  {:else}
    <!-- Free users see the full upgrade pitch — this is the conversion card. -->
    <section class="section-block sub-section">
      <div class="section-head">
        <div class="section-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2" width="20" height="20">
            <polygon points="12 2 15 8 22 9 17 14 18 21 12 17 6 21 7 14 2 9 9 8 12 2"/>
          </svg>
          <h2>Premium</h2>
        </div>
      </div>
      <p class="sub-pitch">
        Unlock every course, game and Mastery Test: 7 days free, then {priceSummary(pricingVariant())}, with a {GUARANTEE_DAYS}-day money-back guarantee.
      </p>
      <button class="sub-btn-primary" on:click={() => goto('/pricing')}>
        Upgrade to Premium →
      </button>
      <p class="sub-fineprint">{displayedPrice.yearly.effective}.</p>
    </section>
  {/if}
{/if}

<style>
  /* These wrapper classes are shared with other sections on the profile
     page; duplicating the styles here lets the component render
     identically when mounted in isolation (Svelte CSS is per-component). */
  .section-block {
    background: #0d0d0c;
    border: 1px solid #1e1e1c;
    border-radius: 16px;
    padding: 22px;
  }
  .section-head {
    display: flex;
    align-items: baseline;
    gap: 16px;
    margin-bottom: 14px;
    flex-wrap: wrap;
  }
  .section-title {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 1.2rem;
    font-weight: 900;
    color: #fff;
    letter-spacing: -0.3px;
  }
  .section-title h2 { margin: 0; font-size: inherit; font-weight: inherit; }

  /* ── Subscription card (free users) ─────────────────────────────────────── */
  .sub-section { background: #0d100c; border-color: #1f261c; }
  .sub-pitch {
    color: #b0b0a8; font-size: 0.95rem; line-height: 1.6;
    margin: 8px 0 14px;
  }
  .sub-btn-primary {
    display: inline-block;
    background: linear-gradient(135deg, #44cc44, #5ad95a);
    color: #0a0a09; border: none; border-radius: 10px;
    padding: 13px 22px; font-size: 0.98rem; font-weight: 800;
    cursor: pointer; letter-spacing: 0.4px;
    transition: all 0.15s;
  }
  .sub-btn-primary:hover { transform: translateY(-1px); box-shadow: 0 6px 20px rgba(68, 204, 68, 0.35); }
  .sub-fineprint { color: #6a7d4d; font-size: 0.82rem; margin: 10px 0 0; }

  /* ── Premium strip (existing premium users) ─────────────────────────────── */
  .sub-welcome {
    background: #1c2a10; border: 1px solid #2a3d15;
    color: #c8d8a0; padding: 12px 16px; border-radius: 10px;
    margin: 0 0 12px; font-size: 0.92rem;
  }
  .sub-strip {
    display: flex; align-items: center; justify-content: space-between;
    gap: 16px;
    padding: 10px 16px;
    background: #0f120e; border: 1px solid #1f261c; border-radius: 10px;
  }
  .sub-strip-status {
    display: flex; align-items: center; gap: 8px;
    flex-wrap: wrap;
    min-width: 0;
  }
  .sub-strip-label {
    color: #c8d8a0; font-size: 0.92rem; font-weight: 700;
    letter-spacing: 0.2px;
  }
  .sub-strip-divider { color: #3a4a30; }
  .sub-strip-meta { color: #6a7d4d; font-size: 0.82rem; }
  .sub-strip-manage {
    background: none; border: 1px solid #2a3d15;
    color: #c8d8a0; padding: 6px 14px;
    border-radius: 8px; font-size: 0.82rem; font-weight: 600;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
    white-space: nowrap;
  }
  .sub-strip-manage:hover { background: #1a201a; border-color: #3a4d20; }
  .sub-strip-manage:disabled { opacity: 0.6; cursor: wait; }

  .why { margin-top: 10px; padding: 14px 16px; border: 1px solid #2a3d15; border-radius: 10px; background: #0f120e; }
  .why-q { margin: 0 0 10px; color: #e9e6df; font-size: .9rem; font-weight: 700; }
  .why-options { display: flex; flex-wrap: wrap; gap: 6px; }
  .why-options button { padding: 8px 11px; border: 1px solid #34322c; border-radius: 8px; background: #1b1a17; color: #e9e6df; font: inherit; font-size: .82rem; font-weight: 650; cursor: pointer; }
  .why-options button:hover { border-color: #62db84; }
  .why-skip { margin-top: 10px; padding: 0; border: 0; background: none; color: #9f9b93; font: inherit; font-size: .82rem; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  .why-options .why-keep { border-color: #62db84; background: #62db84; color: #07150a; font-weight: 900; }
  .why button:disabled { opacity: .6; cursor: wait; }

  .sub-error {
    background: #2a1818; border: 1px solid #5a3030;
    color: #f0c8c8; padding: 8px 12px; border-radius: 8px;
    margin: 8px 0 0; font-size: 0.88rem;
  }
</style>
