<script lang="ts">
  // A subtle ring + a few sparkle flecks on the destination square after a
  // move — green for correct, red for wrong. Replaces canvas-confetti for
  // this feedback: confetti physics scatters particles across the whole
  // board, which read as noisy/too-big for a per-move cue.
  export let dest: string;
  export let correct: boolean;
  // A sound move that isn't the one the lesson teaches: amber, so green
  // always means "that's the move" and red always means "mistake".
  export let neutral = false;
  // Which side sits at the bottom of the board; a flipped board mirrors both axes.
  export let orientation: 'white' | 'black' = 'white';

  $: file = orientation === 'white' ? dest.charCodeAt(0) - 97 : 7 - (dest.charCodeAt(0) - 97);
  $: rank = orientation === 'white' ? 8 - parseInt(dest[1]) : parseInt(dest[1]) - 1;
</script>

<div class="move-effect" class:incorrect={!correct && !neutral} class:neutral style="left: {file * 12.5}%; top: {rank * 12.5}%;">
  {#if !correct}<div class="flash"></div>{/if}
  <div class="ring"></div>
  {#each Array(5) as _, i}
    <div class="spark" style="--i: {i}"></div>
  {/each}
</div>

<style>
  .move-effect {
    position: absolute;
    z-index: 100;
    width: 12.5%;
    height: 12.5%;
    pointer-events: none;
  }
  .ring {
    position: absolute;
    inset: 18%;
    border: 3px solid #b6eb88;
    border-radius: 50%;
    box-shadow: 0 0 8px rgba(182, 235, 136, .8), inset 0 0 6px rgba(182, 235, 136, .5);
    box-sizing: border-box;
    animation: ring-expand 0.5s ease-out forwards;
  }
  /* A wrong move snaps straight back, so the cue has to land on an empty
     square: tint the whole square red as well as the ring. */
  .incorrect .ring {
    border-color: #ff4d5e;
    box-shadow: 0 0 10px rgba(255, 77, 94, .9), inset 0 0 8px rgba(255, 77, 94, .6);
  }
  .flash {
    position: absolute;
    inset: 0;
    background: radial-gradient(circle, rgba(255, 77, 94, .55), rgba(255, 77, 94, .25) 70%);
    animation: flash-fade 0.5s ease-out forwards;
  }
  .spark {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: #b6eb88;
    box-shadow: 0 0 6px #b6eb88;
    animation: spark-fly 0.5s ease-out forwards;
    animation-delay: calc(var(--i) * 15ms);
    transform: rotate(calc(var(--i) * 72deg)) translateX(0) scale(1);
  }
  .neutral .ring {
    border-color: #f5b83d;
    box-shadow: 0 0 10px rgba(245, 184, 61, .85), inset 0 0 6px rgba(245, 184, 61, .5);
  }
  .neutral .spark {
    background: #f5b83d;
    box-shadow: 0 0 6px #f5b83d;
  }
  .incorrect .spark {
    background: #ff4d5e;
    box-shadow: 0 0 6px #ff4d5e;
  }
  @keyframes flash-fade {
    from { opacity: 1; }
    to { opacity: 0; }
  }
  @keyframes ring-expand {
    from { transform: scale(0.7); opacity: 1; }
    to { transform: scale(1.3); opacity: 0; }
  }
  @keyframes spark-fly {
    from { transform: rotate(calc(var(--i) * 72deg)) translateX(0) scale(1); opacity: 1; }
    to { transform: rotate(calc(var(--i) * 72deg)) translateX(220%) scale(0); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .ring, .spark, .flash { animation: none; opacity: 0; }
  }
</style>
