<script lang="ts">
  // Renders when the global paywall store has a payload (i.e. an endpoint
  // returned 429 quota_exceeded). Copy and CTA depend on whether the user
  // is on Free (offer trial) or already Premium (soft-cap hit — rare).

  import { paywall, dismissPaywall } from '$lib/stores/paywall';
  import { goto } from '$app/navigation';
  import { track } from '$lib/analytics';
  import { pricingVariant, priceSummary } from '$lib/experiments/pricing';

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
  };

  // Per-mode display names for the `arcade_run:<mode>` endpoint key.
  const MODE_LABEL: Record<string, string> = {
    'safe-or-blunder': 'Safe or Blunder',
    countdown:         'Endgame Puzzle Rush',
    'mate-rush':       'Mate Rush',
    'convert-it':      'Convert It',
    'hold-the-draw':   'Hold the Draw',
  };

  // When the server says used=0 limit=0, we're gating a Premium-only feature,
  // not exhausting a quota. Different copy reads better.
  let featureLocked = $derived(!!payload && payload.used === 0 && payload.limit === 0);

  function endpointLabel(ep: string): string {
    if (ep.startsWith('arcade_run:')) {
      const mode = ep.slice('arcade_run:'.length);
      return `${MODE_LABEL[mode] ?? mode} runs`;
    }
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

  function resetLabel(iso: string | null): string {
    if (!iso) return '';
    const t = new Date(iso).getTime();
    const ms = t - Date.now();
    if (ms <= 0) return 'shortly';
    const hours = Math.ceil(ms / 3_600_000);
    if (hours < 24) return `in ~${hours}h`;
    const days = Math.ceil(hours / 24);
    return days === 1 ? 'tomorrow' : `in ${days} days`;
  }

  function startTrial() {
    track('paywall_upgrade_clicked', { endpoint: payload?.endpoint ?? null });
    dismissPaywall();
    goto('/pricing');
  }
</script>

{#if payload}
  <div class="pw-backdrop" role="dialog" aria-modal="true" aria-label="Upgrade required">
    <div class="pw-modal">
      <button class="pw-close" aria-label="Close" onclick={dismissPaywall}>×</button>

      {#if payload.tier === 'free'}
        {#if featureLocked}
          <h2 class="pw-title">{endpointLabel(payload.endpoint).charAt(0).toUpperCase() + endpointLabel(payload.endpoint).slice(1)} is a Premium feature.</h2>
          <p class="pw-sub">Upgrade for unlimited runs on every mode.</p>
        {:else}
          <h2 class="pw-title">You've used {periodLabel(payload.limit_kind)} {endpointLabel(payload.endpoint)}.</h2>
          <p class="pw-sub">
            {payload.used} of {payload.limit} used.
            {#if payload.reset_at}
              Resets {resetLabel(payload.reset_at)}.
            {/if}
          </p>
        {/if}

        <div class="pw-cta-block">
          <h3 class="pw-cta-title">Try Premium free for 7 days</h3>
          <ul class="pw-features">
            <li>The complete endgame learning path as courses are released</li>
            <li>Unguided course tests and technique-level recommendations</li>
            <li>Unlimited pressure training against active defence</li>
          </ul>
          <button class="pw-cta" onclick={startTrial}>Start free trial</button>
          <p class="pw-fineprint">{displayedPrice} after the trial.</p>
        </div>

        <button class="pw-secondary" onclick={dismissPaywall}>Maybe later</button>
      {:else}
        <h2 class="pw-title">You've hit {periodLabel(payload.limit_kind)} limit for {endpointLabel(payload.endpoint)}.</h2>
        <p class="pw-sub">
          {payload.used} of {payload.limit} used this {payload.limit_kind === 'daily' ? 'day' : 'month'}.
          {#if payload.reset_at}
            Resets {resetLabel(payload.reset_at)}.
          {/if}
        </p>
        <p class="pw-explanation">
          Premium has very generous limits — if you've hit one, something might be wrong on our side.
          Email <a href="mailto:support@convertchess.com">support@convertchess.com</a> and we'll get you sorted.
        </p>
        <button class="pw-secondary" onclick={dismissPaywall}>Close</button>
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
    display: flex; align-items: center; justify-content: center;
    padding: 20px;
    animation: pw-fade 0.18s ease-out;
  }
  @keyframes pw-fade {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  .pw-modal {
    position: relative;
    background: #141412;
    border: 1px solid #2a2a26;
    border-radius: 16px;
    padding: 32px 28px 24px;
    max-width: 460px;
    width: 100%;
    color: #e8e8e6;
    box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
  }
  .pw-close {
    position: absolute; top: 12px; right: 14px;
    background: none; border: none; color: #6a6a66;
    font-size: 1.8rem; line-height: 1; cursor: pointer;
    padding: 4px 10px;
  }
  .pw-close:hover { color: #e8e8e6; }
  .pw-title {
    font-size: 1.35rem; font-weight: 700; margin: 0 0 8px;
    color: #f0f0ec; line-height: 1.3;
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
  .pw-secondary {
    display: block; width: 100%;
    background: none; border: 1px solid #2a2a26;
    color: #8a8a83; padding: 11px;
    border-radius: 8px; font-size: 0.92rem;
    cursor: pointer;
    margin-top: 6px;
  }
  .pw-secondary:hover { background: #1a1a18; color: #c8c8c0; }
  .pw-explanation {
    font-size: 0.9rem; color: #b0b0a8; line-height: 1.55;
    margin: 0 0 18px;
  }
  .pw-explanation a { color: #c8d8a0; }
</style>
