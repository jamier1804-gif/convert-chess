<script lang="ts">
  import { onMount } from 'svelte';
  import { getAnalyticsConsent, setAnalyticsConsent } from '$lib/consent';

  let visible = false;

  onMount(() => {
    visible = getAnalyticsConsent() === null;
  });

  function choose(state: 'accepted' | 'declined') {
    setAnalyticsConsent(state);
    visible = false;
  }
</script>

{#if visible}
  <div class="consent-banner" role="region" aria-label="Analytics consent">
    <p>
      We use first-party analytics to see what's working — no ads, no third-party trackers, never sold.
      <a href="/privacy">Privacy Policy</a>
    </p>
    <div class="consent-actions">
      <button type="button" class="consent-decline" on:click={() => choose('declined')}>No thanks</button>
      <button type="button" class="consent-accept" on:click={() => choose('accepted')}>Accept</button>
    </div>
  </div>
{/if}

<style>
  .consent-banner {
    position: fixed; left: 16px; right: 16px; bottom: 16px; z-index: 60;
    max-width: 640px; margin: 0 auto;
    display: flex; flex-wrap: wrap; align-items: center; gap: 14px;
    padding: 14px 18px; border-radius: 14px;
    border: 1px solid #2a2a26; background: #141412;
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45);
  }
  .consent-banner p {
    flex: 1 1 260px; margin: 0; color: #b0b0a8; font-size: 0.84rem; line-height: 1.5;
  }
  .consent-banner p a { color: #8fc95f; }
  .consent-banner p a:hover { text-decoration: underline; }
  .consent-actions { display: flex; gap: 8px; flex-shrink: 0; }
  .consent-decline, .consent-accept {
    padding: 9px 14px; border-radius: 9px; font-size: 0.84rem; font-weight: 800;
    cursor: pointer; border: 1px solid transparent;
  }
  .consent-decline { background: none; border-color: #34312c; color: #b0b0a8; }
  .consent-decline:hover { border-color: #4a4640; color: #e6e3db; }
  .consent-accept { background: #44cc44; color: #071009; }
  .consent-accept:hover { background: #5ad95a; }

  @media (max-width: 560px) {
    .consent-banner { flex-direction: column; align-items: stretch; text-align: center; }
    .consent-actions { justify-content: center; }
  }
</style>
