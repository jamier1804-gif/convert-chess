<script lang="ts">
  import { onDestroy } from 'svelte';
  import { celebrationQueue, dismissCelebration, type CelebrationEvent } from '$lib/utils/xpSync';
  import { triggerWinConfetti } from '$lib/confetti';

  // Head of the queue = the celebration currently on screen.
  $: current = ($celebrationQueue[0] ?? null) as CelebrationEvent | null;

  let shown: CelebrationEvent | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const VISIBLE_MS = 4000;

  // When a new celebration reaches the head, play it: confetti + auto-dismiss.
  $: if (current && current !== shown) {
    shown = current;
    if (timer) clearTimeout(timer);
    // Defer so the pop-in transition is visible before confetti bursts.
    setTimeout(() => triggerWinConfetti(), 120);
    timer = setTimeout(() => close(), VISIBLE_MS);
  }

  function close() {
    if (timer) { clearTimeout(timer); timer = null; }
    dismissCelebration();
  }

  onDestroy(() => { if (timer) clearTimeout(timer); });
</script>

{#if current}
  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
  <div class="cel-backdrop" on:click={close}>
    <div class="cel-card cel-{current.kind}" on:click|stopPropagation>
      {#if current.kind === 'levelup'}
        <div class="cel-burst" aria-hidden="true">
          {#each Array(8) as _, i}<span class="cel-ray" style="--i:{i}"></span>{/each}
        </div>
        <div class="cel-icon cel-icon-level">
          <span class="cel-level-num">{current.level}</span>
        </div>
        <div class="cel-kicker">Level Up!</div>
        <div class="cel-title">You reached Level {current.level}</div>
        <div class="cel-sub">Keep the streak going.</div>
      {:else}
        <div class="cel-burst" aria-hidden="true">
          {#each Array(8) as _, i}<span class="cel-ray" style="--i:{i}"></span>{/each}
        </div>
        <div class="cel-icon cel-icon-trophy">
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#1a1407" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 9H4.5a2.5 2.5 0 010-5H6"/><path d="M18 9h1.5a2.5 2.5 0 000-5H18"/>
            <path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
            <path d="M18 2H6v7a6 6 0 0012 0V2z"/>
          </svg>
        </div>
        <div class="cel-kicker">Objective Complete!</div>
        <div class="cel-title">{current.name}</div>
        <div class="cel-sub">{current.description}</div>
        <div class="cel-xp">+{current.xp.toLocaleString()} XP</div>
      {/if}
      <button class="cel-dismiss" type="button" on:click={close}>Nice!</button>
    </div>
  </div>
{/if}

<style>
  .cel-backdrop {
    position: fixed;
    inset: 0;
    z-index: 200;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.55);
    backdrop-filter: blur(2px);
    animation: cel-fade 0.2s ease-out;
  }
  .cel-card {
    position: relative;
    width: min(340px, calc(100vw - 40px));
    padding: 30px 26px 24px;
    border-radius: 20px;
    text-align: center;
    background: linear-gradient(180deg, #1c1c1a 0%, #121210 100%);
    border: 1px solid #2c2c28;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.03) inset;
    animation: cel-pop 0.42s cubic-bezier(0.18, 1.25, 0.4, 1);
    overflow: hidden;
  }
  .cel-levelup  { box-shadow: 0 24px 60px rgba(0,0,0,0.55), 0 0 40px rgba(96,165,250,0.25); }
  .cel-achievement { box-shadow: 0 24px 60px rgba(0,0,0,0.55), 0 0 40px rgba(245,197,66,0.22); }

  /* Radiating rays behind the icon */
  .cel-burst {
    position: absolute;
    top: 58px; left: 50%;
    width: 0; height: 0;
    pointer-events: none;
  }
  .cel-ray {
    position: absolute;
    left: -1.5px; top: -42px;
    width: 3px; height: 30px;
    border-radius: 3px;
    background: linear-gradient(#f5c542, transparent);
    opacity: 0.55;
    transform-origin: 50% 42px;
    transform: rotate(calc(var(--i) * 45deg)) scaleY(0);
    animation: cel-ray 0.6s ease-out forwards;
    animation-delay: 0.1s;
  }
  .cel-levelup .cel-ray { background: linear-gradient(#60a5fa, transparent); }

  .cel-icon {
    position: relative;
    width: 72px; height: 72px;
    margin: 4px auto 14px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    animation: cel-icon-pop 0.5s cubic-bezier(0.18, 1.4, 0.4, 1) 0.05s both;
  }
  .cel-icon-level {
    background: radial-gradient(circle at 30% 25%, #7db4ff, #3b82f6 70%);
    box-shadow: 0 6px 18px rgba(59, 130, 246, 0.5);
  }
  .cel-icon-trophy {
    background: radial-gradient(circle at 30% 25%, #ffe08a, #f5c542 70%);
    box-shadow: 0 6px 18px rgba(245, 197, 66, 0.5);
  }
  .cel-level-num { font-size: 1.9rem; font-weight: 800; color: #fff; line-height: 1; }

  .cel-kicker {
    font-size: 0.74rem; font-weight: 800; letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #f5c542;
    margin-bottom: 6px;
  }
  .cel-levelup .cel-kicker { color: #60a5fa; }
  .cel-title { font-size: 1.18rem; font-weight: 750; color: #fff; margin-bottom: 6px; line-height: 1.25; }
  .cel-sub { font-size: 0.86rem; color: #9a9a90; line-height: 1.4; }
  .cel-xp {
    display: inline-block;
    margin-top: 12px;
    font-size: 0.82rem; font-weight: 700;
    color: #f5c542;
    background: rgba(245, 197, 66, 0.12);
    border: 1px solid rgba(245, 197, 66, 0.3);
    padding: 4px 12px; border-radius: 999px;
  }
  .cel-dismiss {
    margin-top: 20px;
    width: 100%;
    padding: 11px;
    border: none; border-radius: 11px;
    background: #2a2a26;
    color: #fff; font-weight: 700; font-size: 0.92rem;
    cursor: pointer;
    transition: background 0.16s;
  }
  .cel-dismiss:hover { background: #353530; }

  @keyframes cel-fade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes cel-pop {
    0%   { opacity: 0; transform: scale(0.8) translateY(12px); }
    100% { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes cel-icon-pop {
    0%   { transform: scale(0); }
    70%  { transform: scale(1.12); }
    100% { transform: scale(1); }
  }
  @keyframes cel-ray {
    0%   { transform: rotate(calc(var(--i) * 45deg)) scaleY(0); opacity: 0; }
    60%  { opacity: 0.6; }
    100% { transform: rotate(calc(var(--i) * 45deg)) scaleY(1); opacity: 0.2; }
  }

  @media (prefers-reduced-motion: reduce) {
    .cel-card, .cel-icon, .cel-ray, .cel-backdrop { animation: none; }
    .cel-ray { transform: rotate(calc(var(--i) * 45deg)) scaleY(1); opacity: 0.2; }
  }
</style>
