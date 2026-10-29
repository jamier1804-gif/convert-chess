<script lang="ts">
  export let el: HTMLDivElement | null = null;
  export let success = false;
  export let failed = false;

  // A dark corner-bracket box on the square under the mouse (mouse only: a
  // touch screen has no hover). It frames the on-screen square, so it needs
  // neither square names nor the board's orientation.
  let host: HTMLDivElement | null = null;
  let hover: { left: number; top: number; size: number } | null = null;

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
    box-shadow: 0 0 0 4px #44cc44;
    z-index: 1;
  }
  .board.failed :global(cg-container) {
    box-shadow: 0 0 0 4px #ef4444;
    z-index: 1;
  }

  /* Four corner brackets, inset a little from the square's edges. */
  .hover-box {
    --c: rgba(24, 20, 16, 0.62);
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
