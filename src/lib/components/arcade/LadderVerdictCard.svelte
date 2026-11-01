<script lang="ts">
  // The ladder's line on a result screen: the level cleared (and the next
  // one unlocked), or how close the run came. Clearing the last free level
  // is where Premium is offered.
  import { onMount } from 'svelte';
  import { isPremium } from '$lib/stores/tier';
  import { showFeaturePaywall } from '$lib/stores/paywall';
  import { celebratePersonalBest } from '$lib/confetti';
  import { track } from '$lib/analytics';
  import { ladderHref, ladderLabel, requiresPremium, type LadderVerdict } from '$lib/arcade/ladder';

  export let verdict: LadderVerdict;

  $: nextLocked = !!verdict.next && requiresPremium(verdict.next) && !$isPremium;

  onMount(() => {
    track(verdict.cleared ? 'ladder_level_cleared' : 'ladder_level_missed', { mode: verdict.mode, level: verdict.level, first: verdict.firstClear });
    if (verdict.firstClear) celebratePersonalBest();
  });

  function unlock() {
    track('ladder_premium_clicked', { mode: verdict.mode, level: verdict.next, from: 'result' });
    showFeaturePaywall('arcade_ladder');
  }
</script>

<div class="verdict" class:cleared={verdict.cleared}>
  {#if verdict.cleared}
    <span class="eyebrow">Level {ladderLabel(verdict.level)}</span>
    <strong class="headline">{verdict.firstClear ? 'Cleared!' : 'Cleared again'}</strong>
    {#if verdict.next && nextLocked}
      <p>Levels {ladderLabel(verdict.next)} to 2000+ are Premium. Keep climbing with 7 days free.</p>
      <button type="button" class="go" on:click={unlock}>Unlock level {ladderLabel(verdict.next)} →</button>
    {:else if verdict.next}
      <p>Level {ladderLabel(verdict.next)} is open.</p>
      <a class="go" href={ladderHref(verdict.mode, verdict.next)} data-sveltekit-reload>Play level {ladderLabel(verdict.next)} →</a>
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
  .go { margin-top: 8px; padding: 10px 16px; border: 0; border-radius: 10px; background: #62db84; color: #07150a; font: inherit; font-size: .9rem; font-weight: 900; text-decoration: none; cursor: pointer; box-shadow: 0 3px 0 #2b7a45; }
  .go:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
</style>
