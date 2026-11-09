<script lang="ts">
  // A lesson's puzzles, one after another, with a side panel: what is asked, a
  // hint, and after each solve a sentence on why it works.
  import PuzzleBoard from './PuzzleBoard.svelte';
  import type { TacticsPuzzle } from '$lib/tactics/pick';

  interface Props {
    puzzles: TacticsPuzzle[];
    /** The line asked of the learner, shown while a puzzle is open. */
    ask: string;
    /** How many of the first puzzles start with the piece to move circled. */
    guided?: number;
    onsolved?: (id: string, firstTry: boolean) => void;
    onfinish?: (result: { solved: number; firstTry: number }) => void;
    /** How far through, 0 to 1, for the header the lesson page draws on phones. */
    progress?: number;
  }
  let { puzzles, ask, guided = 0, onsolved, onfinish, progress = $bindable(0) }: Props = $props();

  let index = $state(0);
  let solved = $state(0);
  let firstTry = $state(0);
  let done = $state(false);
  let misses = $state(0);
  let hint = $state<0 | 1 | 2>(0);
  let note = $state('');
  let turn = $state<'w' | 'b'>('w');

  $effect(() => { progress = solved / puzzles.length; });
  const puzzle = $derived(puzzles[index]);
  const last = $derived(index === puzzles.length - 1);

  function begin() {
    misses = 0;
    note = '';
    done = false;
    hint = index < guided ? 1 : 0;
  }
  begin();

  function wrong() {
    misses++;
    note = misses >= 2 ? 'Not that one. Here is where to look.' : 'Not quite. Try another move.';
    if (misses >= 2 && hint < 1) hint = 1;
  }

  function won() {
    const unaided = misses === 0 && hint === 0 && index >= guided;
    done = true;
    hint = 0;
    solved++;
    if (unaided) firstTry++;
    onsolved?.(puzzle.id, unaided);
  }

  function next() {
    if (last) { onfinish?.({ solved, firstTry }); return; }
    index++;
    begin();
  }
</script>

<div class="stage">
  <div class="board-col">
    <PuzzleBoard {puzzle} {hint} onsolved={won} onwrong={wrong} onturn={(t) => (turn = t)} />
  </div>

  <aside class="panel ui-card">
    <div class="count">
      <span class="ui-eyebrow">Puzzle {index + 1} of {puzzles.length}</span>
      <span class="ui-bar"><i style="width:{(solved / puzzles.length) * 100}%"></i></span>
    </div>

    {#if done}
      <div class="result" aria-live="polite">
        <strong>Solved</strong>
        <p>{puzzle.note}</p>
      </div>
      <button class="ui-btn" onclick={next}>{last ? 'Finish lesson' : 'Next puzzle'} →</button>
    {:else}
      <div class="ask" aria-live="polite">
        <strong>{turn === 'w' ? 'White' : 'Black'} to move</strong>
        <p>{note || ask}</p>
      </div>
      <button class="hint" onclick={() => (hint = hint === 0 ? 1 : 2)} disabled={hint >= 2}>
        {hint === 0 ? 'Show a hint' : hint === 1 ? 'Show the move' : 'Move shown'}
      </button>
    {/if}
  </aside>
</div>

<style>
  .stage { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 24px; align-items: start; }
  .board-col { display: grid; place-items: center; }
  .panel { display: grid; gap: 18px; padding: 22px; }
  .count { display: grid; gap: 8px; }
  .ask strong, .result strong { display: block; font-size: 17px; font-weight: 900; letter-spacing: -.02em; }
  .result strong { color: var(--accent); }
  .ask p, .result p { margin: 6px 0 0; color: var(--muted); font-size: 14px; line-height: 1.5; }
  .hint {
    padding: 11px 16px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: transparent;
    color: var(--text); font: inherit; font-size: 13px; font-weight: 800; cursor: pointer;
  }
  .hint:hover:not(:disabled) { background: var(--surface-2); }
  .hint:disabled { opacity: .5; cursor: default; }
  /* Phone layout is set by the lesson page, so every subject matches. */
</style>
