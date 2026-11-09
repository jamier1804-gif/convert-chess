<script lang="ts">
  // The line on a mode's start screen: the mode's rating, and which band of positions the run will be dealt from. There is
  // no ladder to climb: the rating moves with every run and the level follows it.
  import { onMount } from 'svelte';
  import { isPremium } from '$lib/stores/tier';
  import { latestEstimate } from '$lib/journey/estimateStore';
  import { FREE_LADDER_TOP, ladderLabel, type LadderLevel } from '$lib/arcade/ladder';
  import { MODE_LABEL, isRatedMode, ratingOf, readRatings, runsOf, seedRating } from '$lib/arcade/modeRating';

  /** The mode being played. */
  export let mode: string;
  /** The level this run is dealt from. */
  export let level: LadderLevel;

  let rating = 0;
  let runs = 0;
  onMount(() => {
    const ratings = readRatings();
    const seed = seedRating(latestEstimate());
    rating = isRatedMode(mode) ? ratingOf(ratings, mode, seed) : seed;
    runs = isRatedMode(mode) ? runsOf(ratings, mode) : 0;
  });

  $: capped = !$isPremium && rating > FREE_LADDER_TOP + 100 && level >= FREE_LADDER_TOP;
</script>

{#if rating}
  <div class="strip">
    <div class="rating"><span class="label">{isRatedMode(mode) ? MODE_LABEL[mode] : 'Your'} rating</span><strong>{rating}</strong>{#if runs === 0}<small>starting rating</small>{/if}</div>
    <p>This run uses level {ladderLabel(level)} positions, the ones nearest your rating.{#if capped} Harder positions are Premium.{/if}</p>
  </div>
{/if}

<style>
  .strip { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 100%; }
  .rating { display: flex; align-items: baseline; gap: 10px; }
  .label { color: #9a968e; font-size: .68rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  strong { color: #b6eb88; font-size: 1.7rem; font-weight: 950; letter-spacing: -.02em; }
  small { color: #9a968e; font-size: .7rem; font-weight: 800; }
  p { margin: 0; color: #b7b2a9; font-size: .8rem; line-height: 1.4; text-align: center; }
</style>
