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
    <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
    <div class="toast" on:click={() => dismissToast(t.id)}>
      <span class="toast-icon">{t.icon}</span>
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
    gap: 9px;
    padding: 11px 16px;
    border-radius: 12px;
    background: linear-gradient(180deg, #1c1c1a 0%, #121210 100%);
    border: 1px solid #2c2c28;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
    cursor: pointer;
    animation: toast-in 0.32s cubic-bezier(0.18, 1.25, 0.4, 1);
    max-width: min(320px, calc(100vw - 32px));
  }
  .toast-icon { font-size: 1.1rem; line-height: 1; flex-shrink: 0; }
  .toast-text { font-size: 0.86rem; font-weight: 650; color: #fff; line-height: 1.3; }

  @keyframes toast-in {
    from { opacity: 0; transform: translateX(24px); }
    to   { opacity: 1; transform: translateX(0); }
  }

  @media (prefers-reduced-motion: reduce) {
    .toast { animation: none; }
  }
</style>
