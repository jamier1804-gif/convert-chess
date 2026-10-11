<script lang="ts">
  // The end of a rematch: a position from the player's own game, replayed
  // from the moment it went wrong. Winning it back is the payoff of the whole
  // focus page, so it gets the big number; losing it says what happened in
  // the game and when it comes back.
  import { onMount } from 'svelte';
  import { triggerWinConfetti } from '$lib/confetti';
  import { formatPoints, pointsAtStake } from '$lib/pack/build';
  import { REMATCH_RETRY_HOURS, type PackDrill } from '$lib/pack/types';

  export let drill: PackDrill;
  export let won: boolean;
  /** The player's first move this time, the one that replaced the game's slip. */
  export let firstSan: string | null = null;
  /** True when this result came from "Retry" after a slip: practice only. */
  export let practice = false;

  $: points = pointsAtStake(drill);
  $: gameSan = drill.meta.playedSan ?? null;
  $: comesBack = REMATCH_RETRY_HOURS <= 24 ? 'tomorrow' : `in ${Math.round(REMATCH_RETRY_HOURS / 24)} days`;

  onMount(() => {
    if (won && !practice) triggerWinConfetti();
  });
</script>

<div class="verdict" class:won class:lost={!won}>
  {#if won && !practice}
    <span class="verdict-eyebrow">Won back</span>
    <div class="verdict-points">+{formatPoints(points)}</div>
    <p class="verdict-line">{points === 1 ? 'point' : 'points'} back on the board</p>
  {:else if won}
    <span class="verdict-eyebrow">Held on the retry</span>
    <p class="verdict-line">Practice only. Play the rematch clean to win the points back.</p>
  {:else}
    <span class="verdict-eyebrow">Not this time</span>
    <p class="verdict-line">
      {drill.kind === 'hold' ? 'The draw slipped again.' : 'The win slipped again.'}
      It comes back {comesBack}.
    </p>
  {/if}

  {#if gameSan}
    <div class="verdict-moves">
      <span><em>In your game</em><strong class="bad">{gameSan}</strong></span>
      {#if firstSan}
        <span><em>This time</em><strong class:good={won} class:bad={!won && firstSan === gameSan}>{firstSan}</strong></span>
      {/if}
      {#if !won && drill.meta.bestSan && drill.meta.bestSan !== gameSan}
        <span><em>Kept it</em><strong class="good">{drill.meta.bestSan}</strong></span>
      {/if}
    </div>
  {/if}
</div>

<style>
  .verdict {
    margin: 4px 0 6px; padding: 18px 16px 16px; border-radius: 14px; text-align: center;
    border: 1px solid #2a2928; background: #151412;
  }
  .verdict.won {
    border-color: rgba(101, 245, 140, 0.35);
    background: radial-gradient(circle at 50% 0%, rgba(68, 204, 68, 0.18), transparent 70%), #121511;
  }
  .verdict-eyebrow {
    display: block; color: #8f8c85; font-size: 0.68rem; font-weight: 900;
    letter-spacing: 0.16em; text-transform: uppercase;
  }
  .won .verdict-eyebrow { color: #65f58c; }
  .verdict-points {
    margin-top: 4px; color: #72f495; font-size: 3.4rem; font-weight: 900; line-height: 1;
    text-shadow: 0 0 24px rgba(68, 204, 68, 0.45);
    animation: verdict-pop 0.5s cubic-bezier(0.2, 1.6, 0.4, 1);
  }
  .verdict-line { margin: 8px 0 0; color: #c9c5bc; font-size: 0.9rem; line-height: 1.45; }
  .verdict-moves { display: flex; justify-content: center; gap: 10px; margin-top: 14px; flex-wrap: wrap; }
  .verdict-moves span {
    display: flex; flex-direction: column; gap: 3px; min-width: 76px; padding: 8px 10px;
    border-radius: 10px; background: #1c1b18; border: 1px solid #2a2928;
  }
  .verdict-moves em { color: #8f8c85; font-size: 0.68rem; font-style: normal; font-weight: 700; }
  .verdict-moves strong { color: #f2f0ec; font-size: 1.05rem; }
  .verdict-moves .bad { color: #f87171; }
  .verdict-moves .good { color: #72f495; }
  @keyframes verdict-pop { from { transform: scale(0.4); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .verdict-points { animation: none; } }
</style>
