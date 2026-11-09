<script lang="ts">
  // One compact line for a run in progress: score, the combo, and where the
  // run stands against the player's best. Shared by the round-based modes.
  import { bestLine, streakRowLabel } from '$lib/arcadeFeel';

  export let score = 0;
  export let combo: number;
  /** The record when this run started (not the live one). */
  export let bestAtStart = 0;
  export let accent = '#b6eb88';
  /** Only the streak pill. The box is reserved before the streak starts, so the board does not move. */
  export let compact = false;

  $: line = bestLine(score, bestAtStart);
  $: rowLabel = streakRowLabel(combo);
</script>

<div class="run-hud" class:compact style="--accent: {accent}" aria-label={compact ? (rowLabel ?? 'Streak') : 'Run progress'}>
  {#if !compact}
    <div class="hud-top">
      <span class="hud-score"><b>{score}</b> pts <span class="hud-separator">·</span> <span class="hud-best {line.state}">{line.text}</span></span>
      {#key combo}
        <span class="hud-combo" class:on={combo >= 2} class:hot={combo >= 5} aria-live="polite">
          {#if rowLabel}{rowLabel}{:else}&nbsp;{/if}
        </span>
      {/key}
    </div>
  {:else}
    <span class="hud-combo reserve" class:on={combo >= 2} class:hot={combo >= 5} aria-live="polite">
      <span class:ghost={!rowLabel}>{rowLabel ?? '2 in a row'}</span>
    </span>
  {/if}
</div>

<style>
  .run-hud { display: flex; flex-direction: column; padding: 8px 0 2px; }
  .run-hud.compact { padding: 0; }
  .hud-combo.reserve { display: inline-flex; align-items: center; justify-content: center; min-width: 6.4em; min-height: 1.35em; }
  .hud-combo .ghost { visibility: hidden; }
  .hud-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 26px; }
  .hud-score { color: #9a978f; font-size: .8rem; font-weight: 700; font-variant-numeric: tabular-nums; }
  .hud-score b { color: #fff; font-size: 1.15rem; font-weight: 900; }
  .hud-separator { margin: 0 5px; color: #486d4f; }
  .hud-combo { padding: 3px 10px; border-radius: 999px; font-size: .74rem; font-weight: 900; letter-spacing: .02em; }
  .hud-combo.on { background: rgba(245, 197, 66, .14); color: #f5c542; box-shadow: inset 0 0 0 1px rgba(245, 197, 66, .4); animation: hud-bump .35s cubic-bezier(.2, .9, .3, 1.4); }
  .hud-combo.hot { background: rgba(245, 197, 66, .24); box-shadow: inset 0 0 0 1px rgba(245, 197, 66, .7), 0 0 14px rgba(245, 197, 66, .3); }
  .hud-best { color: #8f8b84; font-size: .76rem; font-weight: 650; }
  .hud-best.chasing { color: #a9a49b; }
  .hud-best.tied, .hud-best.beaten { color: #f5c542; font-weight: 850; }
  @keyframes hud-bump { 0% { transform: scale(.7); } 100% { transform: scale(1); } }
  @media (prefers-reduced-motion: reduce) { .hud-combo.on { animation: none; } }
</style>
