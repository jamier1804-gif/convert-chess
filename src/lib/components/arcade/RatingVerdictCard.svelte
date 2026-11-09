<script lang="ts">
  // A run's line on its result screen: how it went, and what it did to the mode's rating.
  import { onMount } from 'svelte';
  import { track } from '$lib/analytics';
  import { ladderLabel, type LadderVerdict } from '$lib/arcade/ladder';
  import { MODE_LABEL } from '$lib/arcade/modeRating';

  export let verdict: LadderVerdict;

  $: r = verdict.rating;
  $: up = !!r && r.change > 0;
  $: down = !!r && r.change < 0;

  onMount(() => {
    track('mode_run_rated', { mode: verdict.mode, level: verdict.level });
  });
</script>

<div class="verdict" class:up class:down>
  <span class="eyebrow">Level {ladderLabel(verdict.level)} · {verdict.correct} of {verdict.rule.rounds}</span>
  {#if r}
    <strong class="headline">{r.after}</strong>
    <p class="change">
      <span class="delta" class:up class:down>{r.change > 0 ? '+' : ''}{r.change}</span>
      {MODE_LABEL[r.mode]} rating{#if r.provisional}, still settling in{/if}
    </p>
  {:else}
    <strong class="headline">{verdict.correct} of {verdict.rule.rounds}</strong>
  {/if}
  <p>{verdict.cleared ? 'Goal met.' : verdict.rule.goal + (verdict.rule.need - verdict.correct === 1 ? ': one short.' : '.')}</p>
</div>

<style>
  .verdict { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 100%; box-sizing: border-box; padding: 14px 16px; border: 1px solid #2b4234; border-radius: 14px; background: #1c2d22; text-align: center; }
  .eyebrow { color: #9a968e; font-size: .68rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  .up .eyebrow { color: #b6eb88; }
  .headline { color: #f5f3ee; font-size: 1.9rem; font-weight: 950; letter-spacing: -.02em; }
  p { margin: 0; color: #b7b2a9; font-size: .86rem; line-height: 1.45; }
  .change { display: flex; align-items: center; justify-content: center; gap: 8px; }
  .delta { padding: 2px 9px; border-radius: 8px; background: #26382c; color: #cfcac0; font-weight: 900; }
  .delta.up { background: #2f5a2c; color: #c9f3a0; }
  .delta.down { background: #5a2c2c; color: #f3b4a0; }
</style>
