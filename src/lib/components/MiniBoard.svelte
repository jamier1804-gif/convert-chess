<script lang="ts">
  // Lightweight static chessboard renderer. No chessground dependency — just
  // a CSS grid of squares with absolutely-positioned piece SVGs. Designed for
  // the diagnosis "worst moments" list where we render ≥8 boards per page
  // and never need interactivity. Cheap to mount, cheap to scroll past.
  //
  // Props:
  //   fen          — FEN string. We only parse the piece-placement field.
  //   orientation  — 'white' (default) or 'black'. Flips the rank order.
  //   size         — pixel size of the board side (default 80).

  import { boardTheme, type BoardTheme } from '$lib/stores/progress';

  export let fen: string;
  export let orientation: 'white' | 'black' = 'white';
  export let size: number = 80;
  export let highlights: string[] = [];

  const THEME_COLORS: Record<BoardTheme, { light: string; dark: string }> = {
    green: { light: '#eeeed2', dark: '#769656' },
    brown: { light: '#f0d9b5', dark: '#b58863' },
    blue: { light: '#dee3e6', dark: '#8ca2ad' },
    pink: { light: '#fbd7e3', dark: '#d5689c' },
  };
  $: colors = THEME_COLORS[$boardTheme] ?? THEME_COLORS.green;

  // Map FEN piece letter → asset filename suffix used in /pieces/cburnett.
  // FEN uses uppercase for white, lowercase for black.
  const PIECE_FILE: Record<string, string> = {
    P: 'wP', N: 'wN', B: 'wB', R: 'wR', Q: 'wQ', K: 'wK',
    p: 'bP', n: 'bN', b: 'bB', r: 'bR', q: 'bQ', k: 'bK',
  };

  interface Cell { piece: string | null; light: boolean; square: string; }

  // Parse FEN once per fen change. We render 64 cells in display order, where
  // index 0 is the top-left from the chosen orientation's POV.
  $: cells = buildCells(fen, orientation);

  function buildCells(fenStr: string, orient: 'white' | 'black'): Cell[] {
    const placement = (fenStr ?? '').split(/\s+/)[0] ?? '';
    // Build a board[rank][file] in absolute terms (rank 7 = top of FEN = rank "8").
    // FEN ranks come top-down (8→1), files left-to-right (a→h).
    const board: (string | null)[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
    const rows = placement.split('/');
    for (let r = 0; r < 8 && r < rows.length; r++) {
      let f = 0;
      for (const ch of rows[r]) {
        if (/\d/.test(ch)) { f += Number(ch); continue; }
        if (f < 8) board[r][f] = ch;
        f++;
      }
    }
    // Now flatten into the orientation we want. White-on-bottom = rank 8 at top,
    // rank 1 at bottom. We already have that as board[0..7]. For black-on-bottom,
    // reverse both ranks AND files (so the a-file ends up on the right too).
    const out: Cell[] = [];
    for (let displayRow = 0; displayRow < 8; displayRow++) {
      for (let displayCol = 0; displayCol < 8; displayCol++) {
        const r = orient === 'white' ? displayRow : 7 - displayRow;
        const f = orient === 'white' ? displayCol : 7 - displayCol;
        const piece = board[r][f];
        // Light squares: a1 is dark. (file + rank) even → dark; odd → light.
        // We need file/rank in absolute terms (rank 0 = top in our `r`, so rank index = 7 - r).
        const rankIdx = 7 - r;
        const light = (rankIdx + f) % 2 === 1;
        out.push({ piece, light, square: `${'abcdefgh'[f]}${8 - r}` });
      }
    }
    return out;
  }
</script>

<div
  class="mini-board"
  style="width: {size}px; height: {size}px; background: {colors.dark};"
>
  {#each cells as cell, i (i)}
    <div class="sq" class:highlighted={highlights.includes(cell.square)} style="background: {cell.light ? colors.light : colors.dark};">
      {#if cell.piece}
        <img
          class="pc"
          src="/pieces/cburnett/{PIECE_FILE[cell.piece]}.svg"
          alt=""
          loading="lazy"
          decoding="async"
        />
      {/if}
    </div>
  {/each}
</div>

<style>
  .mini-board {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    grid-template-rows: repeat(8, 1fr);
    border-radius: 4px;
    overflow: hidden;
    flex-shrink: 0;
  }
  .sq {
    position: relative;
  }
  .sq.highlighted::before { content: ''; position: absolute; inset: 0; background: rgba(255, 222, 76, .58); }
  .pc {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    pointer-events: none;
  }
</style>
