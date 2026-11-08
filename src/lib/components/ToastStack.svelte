<script lang="ts">
  import Icon from '$lib/components/Icon.svelte';
  import EmojiText from '$lib/components/EmojiText.svelte';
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
          <Icon name="flame" size={18} />
        {:else}
          <span class="rank-emoji" aria-hidden="true"><EmojiText text="📈" /></span>
        {/if}
      </div>
      <span class="toast-text"><EmojiText text={t.text} /></span>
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
    background: linear-gradient(180deg, #253c2e 0%, #1c2e23 100%);
    border: 1px solid #284132;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
    cursor: pointer;
    animation: toast-in 0.32s cubic-bezier(0.18, 1.25, 0.4, 1);
    max-width: min(320px, calc(100vw - 32px));
  }
  .rank-emoji { font: 18px/1 'Cartoon Emoji', sans-serif; }
  .toast-text { font-size: 0.86rem; font-weight: 650; color: #fff; line-height: 1.3; }
  .toast:focus-visible { outline: 2px solid #b6eb88; outline-offset: 2px; }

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
    background: radial-gradient(circle at 30% 25%, #b6eb88, #b6eb88 70%);
    box-shadow: 0 0 12px rgba(182, 235, 136, 0.55);
  }

  @keyframes toast-in {
    from { opacity: 0; transform: translateX(24px); }
    to   { opacity: 1; transform: translateX(0); }
  }

  @media (prefers-reduced-motion: reduce) {
    .toast { animation: none; }
  }
</style>
