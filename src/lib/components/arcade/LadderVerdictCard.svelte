<script lang="ts">
  // The ladder's line on a result screen: the level cleared (and the next
  // one unlocked), or how close the run came. The result screen's button
  // does the going on (or the Premium offer, past the free levels).
  import { onMount } from 'svelte';
  import { isPremium } from '$lib/stores/tier';
  import { celebratePersonalBest } from '$lib/confetti';
  import { track } from '$lib/analytics';
  import { ladderLabel, requiresPremium, type LadderVerdict } from '$lib/arcade/ladder';

  export let verdict: LadderVerdict;

  $: nextLocked = !!verdict.next && requiresPremium(verdict.next) && !$isPremium;

  onMount(() => {
    track(verdict.cleared ? 'ladder_level_cleared' : 'ladder_level_missed', { mode: verdict.mode, level: verdict.level, first: verdict.firstClear });
    if (verdict.firstClear) celebratePersonalBest();
  });
</script>

<div class="verdict" class:cleared={verdict.cleared} class:first={verdict.firstClear}>
  {#if verdict.cleared}
    <span class="eyebrow">Level {ladderLabel(verdict.level)}</span>
    <strong class="headline">{verdict.firstClear ? 'Cleared!' : 'Cleared again'}</strong>
    {#if verdict.next && nextLocked}
      <p>Levels {ladderLabel(verdict.next)} to 2000+ are Premium. Keep climbing with 7 days free.</p>
    {:else if verdict.next}
      <p>Level {ladderLabel(verdict.next)} is open.</p>
    {:else}
      <p>That's the top of the ladder. Nothing left to unlock here.</p>
    {/if}
  {:else}
    <span class="eyebrow">Level {ladderLabel(verdict.level)}</span>
    <strong class="headline">{verdict.correct} of {verdict.rule.rounds}</strong>
    <p>{verdict.rule.goal} to clear it{verdict.rule.need - verdict.correct === 1 ? ': one short' : ''}.</p>
  {/if}
</div>

<style>
  .verdict { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 100%; box-sizing: border-box; padding: 14px 16px; border: 1px solid #34322c; border-radius: 14px; background: #1a1916; text-align: center; }
  .verdict.cleared { border-color: rgba(98, 219, 132, .5); background: linear-gradient(160deg, rgba(98, 219, 132, .14), rgba(98, 219, 132, .04)); }
  .eyebrow { color: #9a968e; font-size: .68rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  .cleared .eyebrow { color: #7fe39c; }
  .headline { color: #f5f3ee; font-size: 1.5rem; font-weight: 950; letter-spacing: -.02em; }
  p { margin: 0; color: #b7b2a9; font-size: .86rem; line-height: 1.45; }
  /* A first clear lands with a glow and the headline popping in. */
  .verdict.first { animation: cleared-glow 1.4s ease-out .25s backwards; }
  .verdict.first .headline { animation: cleared-pop .5s cubic-bezier(.2, .9, .3, 1.3) .2s backwards; }
  @keyframes cleared-glow { from { box-shadow: 0 0 0 0 rgba(98, 219, 132, .55); } to { box-shadow: 0 0 0 14px rgba(98, 219, 132, 0); } }
  @keyframes cleared-pop { from { opacity: 0; transform: scale(.7); } }
  @media (prefers-reduced-motion: reduce) { .verdict.first, .verdict.first .headline { animation: none; } }
</style>
