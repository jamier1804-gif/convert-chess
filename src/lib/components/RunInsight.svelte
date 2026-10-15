<script lang="ts">
  import { onMount } from 'svelte';
  import { isPremium } from '$lib/stores/tier';
  import { currentUser } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  export let mode: string;
  export let insightTitle: string;
  export let insightBody: string;
  export let offerBody: string;
  export let category: string | null = null;
  export let attempts = 0;
  export let evidenceSufficient = false;
  onMount(() => {
    track('run_insight_viewed', { mode, insight_type: evidenceSufficient ? 'weak_spot' : 'run_summary', category, attempts });
    if (!$isPremium) track('premium_offer_viewed', { source: 'run_result', mode, category, evidence_sufficient: evidenceSufficient });
  });
</script>

<section class="insight">
  <span>{evidenceSufficient ? 'Weak spot' : 'This run'}</span>
  <strong>{insightTitle}</strong>
  <p>{insightBody}</p>
</section>
{#if !$isPremium}
  <section class="offer">
    <span>Recommended next step</span>
    <p>{offerBody}</p>
    <a href={`/pricing?from=run_result&mode=${encodeURIComponent(mode)}`} on:click={() => track('premium_offer_clicked', { source: 'run_result', mode, category, authenticated: !!$currentUser })}>Try Premium free for 7 days →</a>
    <small>No payment today. Cancel anytime before the trial ends.</small>
  </section>
{/if}

<style>.insight,.offer{width:100%;box-sizing:border-box;text-align:left;border-radius:12px;padding:14px 16px}.insight{margin-top:15px;background:#191815;border:1px solid #302e29}.offer{margin-top:10px;background:#101b12;border:1px solid #315a39}.insight span,.offer span{display:block;color:#72f495;font-size:.65rem;font-weight:900;letter-spacing:.1em;text-transform:uppercase}.insight strong{display:block;margin-top:5px;color:#f2f0ec}.insight p,.offer p{margin:5px 0 0;color:#aaa69e;font-size:.84rem;line-height:1.45}.offer a{display:inline-block;margin-top:11px;color:#72f495;font-weight:850;text-decoration:none}.offer small{display:block;margin-top:5px;color:#77746d;font-size:.7rem}</style>
