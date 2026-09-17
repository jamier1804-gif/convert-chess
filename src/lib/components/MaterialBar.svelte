<script lang="ts">
  // Chess.com-style captured-material strip for one player.
  // Given the current board (a chess.js `board()` 8x8 array) and which side
  // this bar belongs to, it shows the pieces THIS side has captured (i.e. the
  // opponent's missing pieces) plus a "+N" when this side is ahead on material.

  interface Cell { type: string; color: 'w' | 'b'; }
  export let board: (Cell | null)[][] = [];
  export let color: 'w' | 'b';

  const START: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  const ORDER = ['q', 'r', 'b', 'n', 'p']; // high→low, like chess.com
  const GLYPH: Record<string, string> = { p: 'P', n: 'N', b: 'B', r: 'R', q: 'Q' };

  function counts(c: 'w' | 'b'): Record<string, number> {
    const out: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
    for (const row of board) {
      for (const cell of row) {
        if (cell && cell.color === c && cell.type in out) out[cell.type]++;
      }
    }
    return out;
  }

  // Opponent's colour — the pieces this side has captured are the opponent's missing men.
  $: opp = (color === 'w' ? 'b' : 'w') as 'w' | 'b';
  $: oppCounts = counts(opp);
  $: captured = ORDER
    .map((t) => ({ type: t, n: Math.max(0, START[t] - (oppCounts[t] ?? 0)) }))
    .filter((x) => x.n > 0);

  // Net material advantage from this side's perspective (only shown if > 0).
  $: myVal = (() => { const c = counts(color); return ORDER.reduce((s, t) => s + c[t] * VALUE[t], 0); })();
  $: oppVal = ORDER.reduce((s, t) => s + oppCounts[t] * VALUE[t], 0);
  $: advantage = myVal - oppVal;
</script>

<div class="mat-bar">
  {#each captured as grp}
    <span class="mat-group">
      {#each Array(grp.n) as _, i}
        <img
          class="mat-piece"
          src="/pieces/cburnett/{opp}{GLYPH[grp.type]}.svg"
          alt=""
          style="margin-left: {i === 0 ? 0 : -9}px"
        />
      {/each}
    </span>
  {/each}
  {#if advantage > 0}
    <span class="mat-adv">+{advantage}</span>
  {/if}
</div>

<style>
  .mat-bar {
    display: flex;
    align-items: center;
    gap: 4px;
    min-height: 20px;
    flex-wrap: wrap;
  }
  .mat-group { display: inline-flex; align-items: center; }
  .mat-piece {
    width: 20px;
    height: 20px;
    display: block;
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.5));
  }
  .mat-adv {
    font-size: 0.82rem;
    font-weight: 800;
    color: #b6b2a8;
    margin-left: 4px;
    font-variant-numeric: tabular-nums;
  }
</style>
