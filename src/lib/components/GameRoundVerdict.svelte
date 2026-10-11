<script lang="ts">
  // The end of a round from the player's own game, replayed from the moment
  // it went wrong: did they keep it this time, and what did they play in the
  // real game next to what they played now.
  import { onMount } from 'svelte';
  import { triggerWinConfetti } from '$lib/confetti';
  import type { GamePosition } from '$lib/myGames/types';

  export let position: GamePosition;
  export let won: boolean;
  /** The player's first move this time, the one that replaced the game's slip. */
  export let firstSan: string | null = null;
  /** True when this result came from "Retry" after a slip: practice only. */
  export let practice = false;

  $: gameSan = position.meta.playedSan ?? null;
  $: what = position.kind === 'hold' ? 'draw' : 'win';

  onMount(() => {
    if (won && !practice) triggerWinConfetti();
  });
</script>

<div class="verdict" class:won class:lost={!won}>
  {#if won && !practice}
    <span class="verdict-eyebrow">Won it back</span>
    <p class="verdict-line">You kept the {what} you let slip in the game. That one’s done.</p>
  {:else if won}
    <span class="verdict-eyebrow">Kept it on the retry</span>
    <p class="verdict-line">Practice only. It comes back in a later run for a clean try.</p>
  {:else}
    <span class="verdict-eyebrow">Slipped again</span>
    <p class="verdict-line">The {what} got away again. It comes back tomorrow.</p>
  {/if}

  {#if gameSan}
    <div class="verdict-moves">
      <span><em>In your game</em><strong class="bad">{gameSan}</strong></span>
      {#if firstSan}
        <span><em>This time</em><strong class:good={won} class:bad={!won && firstSan === gameSan}>{firstSan}</strong></span>
      {/if}
      {#if !won && position.meta.bestSan && position.meta.bestSan !== gameSan}
        <span><em>Kept it</em><strong class="good">{position.meta.bestSan}</strong></span>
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
</style>
