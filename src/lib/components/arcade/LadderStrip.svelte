<script lang="ts">
  // One mode's ladder: 1000 → 2000+, each level cleared, open, locked, or
  // Premium. Picking an open level plays it; a Premium level opens the offer.
  import { createEventDispatcher, onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { isPremium } from '$lib/stores/tier';
  import { showFeaturePaywall } from '$lib/stores/paywall';
  import { latestEstimate } from '$lib/journey/estimateStore';
  import { track } from '$lib/analytics';
  import Icon from '$lib/components/Icon.svelte';
  import {
    LADDER_LEVELS, currentLevel, isCleared, isUnlocked, ladderHref, ladderLabel, placementLevel, readLadder, requiresPremium,
    type LadderLevel, type LadderMode, type LadderProgress,
  } from '$lib/arcade/ladder';

  export let mode: LadderMode;
  /** The level being shown as selected; defaults to the player's current one. */
  export let selected: LadderLevel | null = null;
  /** On a mode's own start screen: pick in place instead of navigating. */
  export let inPlace = false;

  const dispatch = createEventDispatcher<{ pick: LadderLevel }>();
  let progress: LadderProgress = {};
  let placement: LadderLevel = LADDER_LEVELS[0];
  onMount(() => {
    progress = readLadder();
    placement = placementLevel(latestEstimate());
  });

  $: current = currentLevel(progress, mode, placement);
  $: shown = selected ?? current;

  function pick(level: LadderLevel) {
    if (!isUnlocked(progress, mode, level, placement)) return;
    if (requiresPremium(level) && !$isPremium) {
      track('ladder_premium_clicked', { mode, level });
      showFeaturePaywall('arcade_ladder');
      return;
    }
    if (inPlace) dispatch('pick', level);
    else void goto(ladderHref(mode, level));
  }
</script>

<ol class="ladder" aria-label="Levels">
  {#each LADDER_LEVELS as level}
    {@const cleared = isCleared(progress, mode, level)}
    {@const open = isUnlocked(progress, mode, level, placement)}
    {@const premium = requiresPremium(level) && !$isPremium}
    <li>
      <button
        type="button"
        class="rung"
        class:cleared
        class:open
        class:selected={level === shown}
        disabled={!open}
        on:click={() => pick(level)}
        aria-label={`Level ${ladderLabel(level)}: ${cleared ? 'cleared' : !open ? 'locked' : premium ? 'Premium' : 'open'}`}
        aria-pressed={level === shown}
      >
        <span class="mark" aria-hidden="true">{#if cleared}✓{:else if !open}<Icon name="lock" size={12} />{:else if premium}★{/if}</span>
        <span class="num">{ladderLabel(level)}</span>
      </button>
    </li>
  {/each}
</ol>

<style>
  .ladder { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 5px; width: 100%; margin: 0; padding: 0; list-style: none; }
  .rung { display: flex; width: 100%; min-height: 46px; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 5px 2px; border: 1px solid #273f30; border-radius: 9px; background: #1e3225; color: #638569; font: inherit; cursor: default; }
  .rung.open { border-color: #324d39; background: #253c2e; color: #d8d5ce; cursor: pointer; }
  .rung.open:hover { border-color: var(--accent, #b6eb88); }
  .rung.cleared { border-color: rgba(182, 235, 136, .45); background: rgba(182, 235, 136, .1); color: #b6eb88; }
  .rung.selected { border-color: var(--accent, #b6eb88); box-shadow: 0 0 0 1px var(--accent, #b6eb88) inset; color: #fff; }
  .rung:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 2px; }
  .mark { min-height: 1em; font-size: .7rem; line-height: 1; }
  .num { font-size: .78rem; font-weight: 900; font-variant-numeric: tabular-nums; }
  @media (max-width: 380px) { .num { font-size: .7rem; } }
</style>
