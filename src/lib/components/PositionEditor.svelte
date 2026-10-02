<script lang="ts">
  import { createEventDispatcher } from 'svelte';

  export let fen = '8/8/8/4k3/8/8/4P3/4K3 w - - 0 1';

  const dispatch = createEventDispatcher<{ change: { fen: string } }>();
  const glyphs: Record<string, string> = {
    K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
    k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
  };
  const palette = ['K', 'Q', 'R', 'B', 'N', 'P', 'k', 'q', 'r', 'b', 'n', 'p'];
  let selected = 'K';
  let side: 'w' | 'b' = 'w';
  let squares: string[] = Array(64).fill('');
  let fenInput = fen;
  let fenMessage = '';

  function decode(value: string): boolean {
    const [placement, active = 'w'] = value.trim().split(/\s+/);
    const ranks = placement?.split('/');
    if (!ranks || ranks.length !== 8 || !['w', 'b'].includes(active)) return false;
    const next: string[] = [];
    for (const rank of ranks) {
      for (const char of rank) {
        if (/^[1-8]$/.test(char)) next.push(...Array(Number(char)).fill(''));
        else if (glyphs[char]) next.push(char);
        else return false;
      }
    }
    if (next.length !== 64) return false;
    squares = next;
    side = active as 'w' | 'b';
    return true;
  }

  function encode(): string {
    const ranks: string[] = [];
    for (let rank = 0; rank < 8; rank++) {
      let row = '';
      let empty = 0;
      for (let file = 0; file < 8; file++) {
        const piece = squares[rank * 8 + file];
        if (!piece) empty += 1;
        else {
          if (empty) row += empty;
          row += piece;
          empty = 0;
        }
      }
      if (empty) row += empty;
      ranks.push(row);
    }
    return `${ranks.join('/')} ${side} - - 0 1`;
  }

  function publish() {
    fen = encode();
    fenInput = fen;
    fenMessage = '';
    dispatch('change', { fen });
  }

  function place(index: number) {
    squares[index] = selected === 'erase' ? '' : selected;
    squares = squares;
    publish();
  }

  function applyFen() {
    if (!decode(fenInput)) {
      fenMessage = 'That FEN could not be read.';
      return;
    }
    publish();
  }

  function clearBoard() {
    squares = Array(64).fill('');
    publish();
  }

  decode(fen);
</script>

<div class="position-editor">
  <div class="palette" aria-label="Piece palette">
    {#each palette as piece}
      <button type="button" class:selected={selected === piece} on:click={() => selected = piece} aria-label={`Place ${piece}`}>{glyphs[piece]}</button>
    {/each}
    <button type="button" class:selected={selected === 'erase'} class="eraser" on:click={() => selected = 'erase'}>Erase</button>
  </div>

  <div class="board" aria-label="Position editor">
    {#each squares as piece, index}
      <button
        type="button"
        class:light={(Math.floor(index / 8) + index % 8) % 2 === 0}
        class:dark={(Math.floor(index / 8) + index % 8) % 2 !== 0}
        aria-label={`Square ${String.fromCharCode(97 + index % 8)}${8 - Math.floor(index / 8)}${piece ? `, ${piece}` : ''}`}
        on:click={() => place(index)}
      >{piece ? glyphs[piece] : ''}</button>
    {/each}
  </div>

  <div class="editor-controls">
    <label>Side to move
      <select bind:value={side} on:change={publish}>
        <option value="w">White</option>
        <option value="b">Black</option>
      </select>
    </label>
    <button type="button" class="quiet" on:click={clearBoard}>Clear board</button>
  </div>

  <label class="fen-label">FEN
    <div class="fen-row">
      <input bind:value={fenInput} spellcheck="false" />
      <button type="button" class="quiet" on:click={applyFen}>Load</button>
    </div>
  </label>
  {#if fenMessage}<p class="error">{fenMessage}</p>{/if}
</div>

<style>
  .position-editor { display: grid; gap: 14px; }
  .palette { display: flex; flex-wrap: wrap; gap: 6px; }
  .palette button { width: 42px; height: 42px; padding: 0; font-size: 1.75rem; background: #201f1c; color: #f5f3ed; border: 1px solid #3a3832; border-radius: 8px; cursor: pointer; }
  .palette button.selected { border-color: #44cc44; box-shadow: 0 0 0 2px rgba(68,204,68,.22); }
  .palette .eraser { width: auto; padding: 0 12px; font-size: .78rem; font-weight: 800; }
  .board { width: min(100%, 520px); aspect-ratio: 1; display: grid; grid-template-columns: repeat(8, 1fr); overflow: hidden; border-radius: 8px; border: 2px solid #35332d; }
  .board button { border: 0; border-radius: 0; padding: 0; font-size: clamp(1.7rem, 6vw, 3.4rem); line-height: 1; cursor: pointer; display: grid; place-items: center; text-shadow: 0 1px 2px rgba(0,0,0,.35); }
  .board button.light { background: #e9d7b1; }
  .board button.dark { background: #9c704c; }
  .editor-controls { display: flex; align-items: end; gap: 12px; flex-wrap: wrap; }
  label { display: grid; gap: 6px; color: #c8c4bb; font-size: .8rem; font-weight: 800; }
  select, input { background: #11110f; color: #f2f0ea; border: 1px solid #3a3832; border-radius: 8px; padding: 10px 12px; font: inherit; }
  .quiet { background: #24231f; color: #ddd8ce; border: 1px solid #3a3832; border-radius: 8px; padding: 10px 13px; font-weight: 800; cursor: pointer; }
  .fen-label { width: 100%; }
  .fen-row { display: flex; gap: 8px; }
  .fen-row input { min-width: 0; flex: 1; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .75rem; }
  .error { color: #f87171; margin: 0; font-size: .82rem; }
</style>
