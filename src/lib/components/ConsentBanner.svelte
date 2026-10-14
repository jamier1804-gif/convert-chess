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
      Optional analytics (our own, Google Analytics and Reddit ad measurement when configured) helps us understand how people find and use ConvertChess. We don't send email addresses or account IDs to these analytics tools, use session replay, or sell this data.
      If you are under 13, ask a parent or guardian to make this choice.
      <a href="/privacy">Privacy Policy</a>
    </p>
    <div class="consent-actions">
      <button type="button" class="consent-decline" on:click={() => choose('declined')}>No thanks</button>
      <button type="button" class="consent-accept" on:click={() => choose('accepted')}>Turn on</button>
    </div>
  </div>
{/if}

<style>
  .consent-banner {
    /* Above the full-screen game intro/result overlays (z-index 500), below
       the sign-in (1000) and paywall (9999) modals. */
    position: fixed; right: 16px; bottom: 16px; z-index: 600;
    width: min(360px, calc(100vw - 32px));
    display: flex; flex-direction: column; gap: 12px;
    padding: 14px 18px; border-radius: 14px;
    border: 1px solid #2a2a26; background: #141412;
    box-shadow: 0 8px 28px rgba(0, 0, 0, 0.45);
  }
  .consent-banner p {
    margin: 0; color: #b0b0a8; font-size: 0.84rem; line-height: 1.5;
  }
  .consent-banner p a { color: #8fc95f; }
  .consent-banner p a:hover { text-decoration: underline; }
  .consent-actions { display: flex; gap: 8px; justify-content: flex-end; }
  .consent-decline, .consent-accept {
    padding: 9px 14px; border-radius: 9px; font-size: 0.84rem; font-weight: 800;
    cursor: pointer; border: 1px solid transparent;
  }
  .consent-decline { background: none; border-color: #34312c; color: #b0b0a8; }
  .consent-decline:hover { border-color: #4a4640; color: #e6e3db; }
  .consent-accept { background: #44cc44; color: #071009; }
  .consent-accept:hover { background: #5ad95a; }

  @media (max-width: 560px) {
    .consent-banner { left: 16px; right: 16px; width: auto; text-align: center; }
    .consent-actions { justify-content: center; }
  }
</style>
