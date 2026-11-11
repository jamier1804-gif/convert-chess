<script lang="ts">
  import { onMount } from 'svelte';
  export let el: HTMLDivElement | null = null;
  export let success = false;
  export let failed = false;

  // A dark corner-bracket box on the square under the mouse (mouse only: a
  // touch screen has no hover). It frames the on-screen square, so it needs
  // neither square names nor the board's orientation.
  let host: HTMLDivElement | null = null;
  let hover: { left: number; top: number; size: number } | null = null;

  // Tapping a piece lifts it, so it is clear which one is picked up. Chessground marks the chosen *square*, not the piece, and
  // draws both with the same transform, so the piece on the selected square is the one to lift.
  let lifted: HTMLElement | null = null;
  let frame = 0;
  function syncLift() {
    frame = 0;
    const board = el?.querySelector('cg-board');
    const square = board?.querySelector<HTMLElement>('square.selected');
    let next: HTMLElement | null = null;
    if (board && square) {
      const at = square.style.transform;
      next = [...board.querySelectorAll<HTMLElement>('piece')].find((piece) => piece.style.transform === at && !piece.classList.contains('ghost')) ?? null;
    }
    if (next !== lifted) {
      lifted?.classList.remove('cc-lift');
      lifted?.style.removeProperty('--lx');
      lifted?.style.removeProperty('--ly');
      next?.classList.add('cc-lift');
      lifted = next;
    }
    if (!lifted) return;
    // `scale` is applied before Chessground's `transform: translate(x, y)`, so it would also stretch the piece's distance from the
    // corner. Hand the piece's own x and y to the CSS so it can cancel that out and scale in place.
    const at = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(lifted.style.transform);
    if (!at) return;
    if (lifted.style.getPropertyValue('--lx') !== `${at[1]}px`) lifted.style.setProperty('--lx', `${at[1]}px`);
    if (lifted.style.getPropertyValue('--ly') !== `${at[2]}px`) lifted.style.setProperty('--ly', `${at[2]}px`);
  }
  onMount(() => {
    if (!el) return;
    const watch = new MutationObserver(() => { if (!frame) frame = requestAnimationFrame(syncLift); });
    watch.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] });
    return () => { watch.disconnect(); if (frame) cancelAnimationFrame(frame); };
  });

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || !host || !el) { hover = null; return; }
    const board = el.querySelector('cg-board');
    if (!board) { hover = null; return; }
    const rect = board.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) { hover = null; return; }
    const size = rect.width / 8;
    const origin = host.getBoundingClientRect();
    hover = {
      left: rect.left - origin.left + Math.floor(x / size) * size,
      top: rect.top - origin.top + Math.floor(y / size) * size,
      size,
    };
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions (the hover box is decoration only) -->
<div class="board-host" bind:this={host} on:pointermove={onPointerMove} on:pointerleave={() => (hover = null)}>
  <div
    class="board"
    bind:this={el}
    class:success={success}
    class:failed={failed}
  >
  </div>
  {#if hover}
    <div class="hover-box" style:left={`${hover.left}px`} style:top={`${hover.top}px`} style:width={`${hover.size}px`} style:height={`${hover.size}px`} aria-hidden="true"></div>
  {/if}
</div>

<style>
  .board-host {
    position: relative;
    width: 100%;
    height: 100%;
  }

  .board {
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    /* Keep Android Chrome's tap feedback from washing the entire interactive
       board blue. This is explicit here as well as on the page shell because
       the Chessground subtree owns the pointer handlers. */
    -webkit-tap-highlight-color: transparent;
  }

  .board :global(cg-board) {
    -webkit-tap-highlight-color: transparent;
  }

  /* Apply ring effects to chessground's `cg-container` (not `.board`).
     Chessground floors cg-container's size to a multiple of 8 device pixels
     so squares render crisp — that means `.board` (which fills the parent)
     is a few pixels larger than the visible chessboard. Painting the ring on
     `.board` leaves a gap on the bottom/right edges. */
  .board :global(cg-container) {
    border-radius: 4px;
    transition: box-shadow 0.2s ease-in-out;
  }
  .board.success :global(cg-container) {
    box-shadow: 0 0 0 4px #b6eb88;
    z-index: 1;
  }
  .board.failed :global(cg-container) {
    box-shadow: 0 0 0 4px #ef4444;
    z-index: 1;
  }

  /* The picked-up piece: bigger, raised and with a shadow, like it is held above the board. `scale` and `translate` are their own
     properties, so they stack with the transform Chessground uses to place the piece. */
  .board :global(piece.cc-lift) {
    --lift: 1.08;
    scale: var(--lift);
    translate: calc(var(--lx, 0px) * (1 - var(--lift))) calc(var(--ly, 0px) * (1 - var(--lift)) - 3%);
    z-index: 7 !important;
    filter: drop-shadow(0 3px 2px rgba(0, 0, 0, .32));
    transition: scale .12s ease-out, translate .12s ease-out, filter .12s ease-out;
  }
  @media (prefers-reduced-motion: reduce) { .board :global(piece.cc-lift) { transition: none; } }

  /* Four corner brackets, inset a little from the square's edges. */
  .hover-box {
    --c: rgba(30, 49, 36, 0.62);
    --arm: 26%;
    --w: 3px;
    position: absolute;
    z-index: 3;
    pointer-events: none;
    background:
      linear-gradient(var(--c), var(--c)) left 9% top 9% / var(--arm) var(--w),
      linear-gradient(var(--c), var(--c)) left 9% top 9% / var(--w) var(--arm),
      linear-gradient(var(--c), var(--c)) right 9% top 9% / var(--arm) var(--w),
      linear-gradient(var(--c), var(--c)) right 9% top 9% / var(--w) var(--arm),
      linear-gradient(var(--c), var(--c)) left 9% bottom 9% / var(--arm) var(--w),
      linear-gradient(var(--c), var(--c)) left 9% bottom 9% / var(--w) var(--arm),
      linear-gradient(var(--c), var(--c)) right 9% bottom 9% / var(--arm) var(--w),
      linear-gradient(var(--c), var(--c)) right 9% bottom 9% / var(--w) var(--arm);
    background-repeat: no-repeat;
  }
</style>
