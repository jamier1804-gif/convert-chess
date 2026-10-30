<script lang="ts">
  import { onMount } from 'svelte';
  import { getConsent, grantConsent } from '$lib/analytics/gtag';

  let isVisible = $state(false);

  onMount(() => {
    const consent = getConsent();
    isVisible = consent === null; // Show only if not yet set
  });

  function handleAccept() {
    grantConsent(true);
    isVisible = false;
  }

  function handleReject() {
    grantConsent(false);
    isVisible = false;
  }
</script>

{#if isVisible}
  <div class="consent-banner" role="region" aria-label="Cookie consent">
    <div class="consent-content">
      <div class="consent-text">
        <p>
          We use analytics and advertising cookies to improve your experience. You can change this at any time
          from the <a href="/privacy">privacy policy</a>.
        </p>
      </div>
      <div class="consent-actions">
        <button class="btn-reject" on:click={handleReject}>Reject</button>
        <button class="btn-accept" on:click={handleAccept}>Accept</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .consent-banner {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: 999;
    background: #0d0d0c;
    border-top: 1px solid #1e1e1c;
    padding: 16px 20px;
    box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.3);
  }

  .consent-content {
    max-width: 1200px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
  }

  .consent-text {
    flex: 1;
  }

  .consent-text p {
    margin: 0;
    color: #b0b0a8;
    font-size: 0.875rem;
    line-height: 1.5;
  }

  .consent-text a {
    color: #8fc95f;
    text-decoration: none;
  }

  .consent-text a:hover {
    text-decoration: underline;
  }

  .consent-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: flex-end;
  }

  button {
    border: none;
    border-radius: 6px;
    padding: 8px 16px;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }

  .btn-reject {
    background: #2a2a26;
    color: #e8e8e6;
    transition: background 0.2s;
  }

  .btn-reject:hover {
    background: #3a3a36;
  }

  .btn-accept {
    background: #43c76a;
    color: #050505;
    transition: background 0.2s;
  }

  .btn-accept:hover {
    background: #52d977;
  }

  @media (max-width: 640px) {
    .consent-banner {
      padding: 12px 16px;
    }

    .consent-content {
      flex-direction: column;
      align-items: stretch;
    }

    .consent-actions {
      justify-content: stretch;
    }

    button {
      flex: 1;
    }
  }
</style>
