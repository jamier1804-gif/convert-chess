<script lang="ts">
  import { toastQueue, dismissToast } from '$lib/stores/toast';

  const VISIBLE_MS = 3800;
  const timers = new Map<number, ReturnType<typeof setTimeout>>();

  $: for (const t of $toastQueue) {
    // Idempotent per id — schedule exactly once when a toast first appears.
    if (!timers.has(t.id)) {
      timers.set(t.id, setTimeout(() => dismissToast(t.id), VISIBLE_MS));
    }
  }
</script>

<div class="toast-stack" aria-live="polite">
  {#each $toastQueue as t (t.id)}
    <div
      class="toast"
      role="button"
      tabindex="0"
      aria-label="Dismiss notification"
      on:click={() => dismissToast(t.id)}
      on:keydown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          dismissToast(t.id);
        }
      }}
    >
      <div class="toast-badge toast-badge-{t.kind}">
        {#if t.kind === 'streak'}
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#1a0f00" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2c1 3-2 4-2 7a3 3 0 0 0 6 0c1.5 1.5 2 3.5 2 5a6 6 0 1 1-12 0c0-4 2-6 3-8 1 1 1.5 2 1.5 3.5C11 8 11 4 12 2z"/>
          </svg>
        {:else}
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#04220f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 17 9 11 13 15 21 6"/>
            <polyline points="14 6 21 6 21 13"/>
          </svg>
        {/if}
      </div>
      <span class="toast-text">{t.text}</span>
    </div>
  {/each}
</div>

<style>
  .toast-stack {
    position: fixed;
    top: 76px;
    right: 16px;
    z-index: 180;
    display: flex;
    flex-direction: column;
    gap: 8px;
    pointer-events: none;
  }
  .toast {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 10px 16px 10px 10px;
    border-radius: 12px;
    background: linear-gradient(180deg, #1c1c1a 0%, #121210 100%);
    border: 1px solid #2c2c28;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
    cursor: pointer;
    animation: toast-in 0.32s cubic-bezier(0.18, 1.25, 0.4, 1);
    max-width: min(320px, calc(100vw - 32px));
  }
  .toast-text { font-size: 0.86rem; font-weight: 650; color: #fff; line-height: 1.3; }
  .toast:focus-visible { outline: 2px solid #44cc44; outline-offset: 2px; }

  /* Same badge-with-glow language as CelebrationOverlay's trophy icon —
     a radial-gradient circle in the site's own accent colors, not a
     platform emoji that renders differently (and off-brand) per device. */
  .toast-badge {
    flex-shrink: 0;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .toast-badge-streak {
    background: radial-gradient(circle at 30% 25%, #ffb84d, #f5a623 70%);
    box-shadow: 0 0 12px rgba(245, 166, 35, 0.55);
  }
  .toast-badge-rank-up {
    background: radial-gradient(circle at 30% 25%, #7be396, #44cc44 70%);
    box-shadow: 0 0 12px rgba(68, 204, 68, 0.55);
  }

  @keyframes toast-in {
    from { opacity: 0; transform: translateX(24px); }
    to   { opacity: 1; transform: translateX(0); }
  }

  @media (prefers-reduced-motion: reduce) {
    .toast { animation: none; }
  }
</style>
