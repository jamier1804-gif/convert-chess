<script lang="ts">
  // A subtle ring + a few sparkle flecks on the destination square after a
  // move — green for correct, red for wrong. Replaces canvas-confetti for
  // this feedback: confetti physics scatters particles across the whole
  // board, which read as noisy/too-big for a per-move cue.
  export let dest: string;
  export let correct: boolean;
  // Which side sits at the bottom of the board; a flipped board mirrors both axes.
  export let orientation: 'white' | 'black' = 'white';

  $: file = orientation === 'white' ? dest.charCodeAt(0) - 97 : 7 - (dest.charCodeAt(0) - 97);
  $: rank = orientation === 'white' ? 8 - parseInt(dest[1]) : parseInt(dest[1]) - 1;
</script>

<div class="move-effect" class:incorrect={!correct} style="left: {file * 12.5}%; top: {rank * 12.5}%;">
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
    border: 3px solid #44cc44;
    border-radius: 50%;
    box-sizing: border-box;
    animation: ring-expand 0.5s ease-out forwards;
  }
  .incorrect .ring {
    border-color: #ef4444;
  }
  .spark {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: #44cc44;
    animation: spark-fly 0.5s ease-out forwards;
    animation-delay: calc(var(--i) * 15ms);
    transform: rotate(calc(var(--i) * 72deg)) translateX(0) scale(1);
  }
  .incorrect .spark {
    background: #ef4444;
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
    .ring, .spark { animation: none; opacity: 0; }
  }
</style>
