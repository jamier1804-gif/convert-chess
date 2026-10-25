<script lang="ts">
  import { onMount } from 'svelte';
  import { getAnalyticsConsent, setAnalyticsConsent } from '$lib/consent';

  let visible = false;

  onMount(() => {
    visible = getAnalyticsConsent() === null;
  });

  // Desktop: the banner floats at the bottom, so reserve its height at the
  // end of the page; otherwise it sits on top of the last section (pricing
  // benefits, CTAs). Phones dock it in the flow above the page instead.
  function reserveSpace(node: HTMLElement) {
    const update = () => {
      const floating = getComputedStyle(node).position === 'fixed';
      document.body.style.paddingBottom = floating ? `${node.offsetHeight + 24}px` : '';
    };
    const observer = new ResizeObserver(update);
    observer.observe(node);
    window.addEventListener('resize', update);
    update();
    return {
      destroy() {
        observer.disconnect();
        window.removeEventListener('resize', update);
        document.body.style.paddingBottom = '';
      },
    };
  }

  function choose(state: 'accepted' | 'declined') {
    setAnalyticsConsent(state);
    visible = false;
  }
</script>

{#if visible}
  <!-- Slim bar: the old card covered about half a phone screen, including the
       lesson board. Full details live in the privacy policy. -->
  <div class="consent-banner" role="region" aria-label="Analytics consent" use:reserveSpace>
    <p>
      Optional analytics, including Google and Reddit ad measurement, help us improve ConvertChess.
      Under 13? Ask a parent. <a href="/privacy">Privacy</a>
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
    position: fixed; left: 50%; bottom: 12px; z-index: 600; transform: translateX(-50%);
    width: min(640px, calc(100vw - 24px));
    display: flex; align-items: center; gap: 12px;
    padding: 8px 10px 8px 14px; border-radius: 12px;
    border: 1px solid #2a2a26; background: rgba(20, 20, 18, 0.97);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
  }
  .consent-banner p {
    flex: 1; margin: 0; color: #b0b0a8; font-size: 0.74rem; line-height: 1.35;
  }
  .consent-banner p a { color: #8fc95f; }
  .consent-banner p a:hover { text-decoration: underline; }
  .consent-actions { display: flex; gap: 6px; flex-shrink: 0; }
  .consent-decline, .consent-accept {
    padding: 7px 11px; border-radius: 8px; font-size: 0.76rem; font-weight: 800;
    cursor: pointer; border: 1px solid transparent; white-space: nowrap;
  }
  .consent-decline { background: none; border-color: #34312c; color: #b0b0a8; }
  .consent-decline:hover { border-color: #4a4640; color: #e6e3db; }
  .consent-accept { background: #44cc44; color: #071009; }
  .consent-accept:hover { background: #5ad95a; }

  /* Phones: side-by-side squeezed the text into a four-line column floating
     over the page. Docked and stacked, it's shorter and the buttons are
     full-width tap targets. */
  @media (max-width: 560px) {
    .consent-banner {
      position: relative; left: auto; bottom: auto; transform: none; width: 100%;
      flex-direction: column; align-items: stretch; gap: 8px;
      padding: calc(10px + env(safe-area-inset-top)) 16px 10px;
      border-radius: 0; border-width: 0 0 1px;
      box-shadow: none;
    }
    .consent-actions { display: grid; grid-template-columns: 1fr 1fr; }
    .consent-decline, .consent-accept { padding: 8px 11px; }
  }
</style>
