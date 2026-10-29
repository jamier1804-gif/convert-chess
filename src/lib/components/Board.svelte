<script lang="ts">
  export let el: HTMLDivElement | null = null;
  export let success = false;
  export let failed = false;
</script>

<div
  class="board"
  bind:this={el}
  class:success={success}
  class:failed={failed}
>
</div>

<style>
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
</style>
