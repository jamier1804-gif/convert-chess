<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Chess, type Square } from 'chess.js';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import Board from '$lib/components/Board.svelte';
  import { boardTheme, pieceSet } from '$lib/stores/progress';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  type Theme = 'fork' | 'pin' | 'skewer';
  type Puzzle = { id: string; fen: string; moves: string[]; rating: number; url: string };
  const themes: { id: Theme; name: string; explanation: string }[] = [
    { id: 'fork', name: 'Forks', explanation: 'A fork attacks two or more targets at once. Look for a move that creates two threats your opponent cannot easily answer.' },
    { id: 'pin', name: 'Pins', explanation: 'A pin makes a piece difficult or impossible to move because something valuable stands behind it.' },
    { id: 'skewer', name: 'Skewers', explanation: 'A skewer attacks a valuable piece and exposes another target behind it when the first piece moves.' },
  ];
  let pool: Record<Theme, Puzzle[]> = { fork: [], pin: [], skewer: [] };
  let selected: Theme = 'fork';
  let index = 0;
  let step = 1;
  let game = new Chess();
  let puzzle: Puzzle | null = null;
  let phase: 'loading' | 'intro' | 'playing' | 'replying' | 'promotion' | 'solved' | 'finished' | 'error' = 'loading';
  let note = '';
  let pending: { from: Square; to: Square } | null = null;
  let boardEl: HTMLDivElement;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const board = createTrainerEngine();
  $: topic = themes.find(t => t.id === selected)!;
  function sync(from?: string, to?: string) {
    board.loadFen(game.fen());
    board.syncBoard(from && to ? [from as never, to as never] : undefined);
    if (phase === 'playing') board.enableUserMoves(); else board.lockBoard();
  }
  function choose(theme: Theme) { clearTimeout(timer); selected = theme; index = 0; puzzle = null; note = ''; phase = 'intro'; }
  function startPuzzle() {
    clearTimeout(timer);
    puzzle = pool[selected][index] ?? null;
    if (!puzzle) { phase = 'finished'; return; }
    game = new Chess(puzzle.fen);
    const setup = puzzle.moves[0];
    const move = game.move({ from: setup.slice(0, 2), to: setup.slice(2, 4), promotion: setup[4] });
    board.setOrientation(game.turn() === 'w' ? 'white' : 'black');
    step = 1; phase = 'playing'; note = 'Find the best move.';
    sync(move.from, move.to);
  }
  function onMove(from: string, to: string) {
    if (phase !== 'playing') return;
    if (game.get(from as Square)?.type === 'p' && (to[1] === '1' || to[1] === '8')) { pending = { from: from as Square, to: to as Square }; phase = 'promotion'; sync(); return; }
    attempt(from, to);
  }
  function attempt(from: string, to: string, promotion = '') {
    if (!puzzle) return;
    pending = null;
    if (from + to + promotion !== puzzle.moves[step]) { note = 'Not quite. Try another move.'; phase = 'playing'; sync(); return; }
    const move = game.move({ from, to, promotion: promotion || undefined });
    step++;
    if (step >= puzzle.moves.length) { phase = 'solved'; note = 'Nice move! You found the line.'; sync(move.from, move.to); return; }
    phase = 'replying'; note = 'Opponent is responding…'; sync(move.from, move.to);
    timer = setTimeout(() => {
      if (!puzzle) return;
      const reply = puzzle.moves[step++];
      const answer = game.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] });
      if (step >= puzzle.moves.length) { phase = 'solved'; note = 'Nice work! You found the line.'; }
      else { phase = 'playing'; note = 'Find the next move.'; }
      sync(answer.from, answer.to);
    }, 450);
  }
  onMount(async () => {
    board.setPremoveEnabled(false); board.loadFen(game.fen()); board.mount(boardEl, onMove); board.lockBoard();
    try { const response = await fetch('/pools/tactics-starter.json'); if (!response.ok) throw Error(); pool = await response.json(); phase = 'intro'; }
    catch { phase = 'error'; }
  });
  onDestroy(() => { clearTimeout(timer); board.destroy(); });
</script>
<svelte:head><title>Tactics | ConvertChess</title></svelte:head>
<div class="page"><header><a href="/">← Learn</a><a href="/practice">Practice →</a></header>
  <main><div class="intro"><span>TACTICS STARTER</span><h1>Spot the opportunity.</h1><p>Learn the pattern, then find it on the board.</p></div>
    <nav aria-label="Tactics topics">{#each themes as theme}<button class:selected={selected === theme.id} aria-pressed={selected === theme.id} on:click={() => choose(theme.id)}>{theme.name}</button>{/each}</nav>
    <div class="stage"><div class="board-column"><div class="board-wrap" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}><Board bind:el={boardEl}/></div></div>
      <aside><span class="label">{topic.name.toUpperCase()}</span><h2>{phase === 'intro' ? `Learn ${topic.name.toLowerCase()}` : phase === 'finished' ? 'Set complete!' : 'Find the move'}</h2><p>{topic.explanation}</p>
        {#if phase === 'loading'}<p>Loading positions…</p>{:else if phase === 'error'}<p>Positions couldn't be loaded. Please refresh.</p>{:else if phase === 'intro'}<p>Eight practice positions. Follow the line to solve each one.</p><button class="primary" on:click={startPuzzle}>Start {topic.name.toLowerCase()} →</button>{:else if phase === 'finished'}<p>You've completed this set. Pick another pattern or try it again.</p><button class="primary" on:click={() => { index = 0; phase = 'intro'; }}>Try again</button>{:else}<div class="feedback" aria-live="polite"><strong>Position {index + 1} of {pool[selected].length}</strong><p>{note}</p></div>{#if phase === 'promotion' && pending}<div class="promotions">{#each [{id:'q',name:'Queen'}, {id:'r',name:'Rook'}, {id:'b',name:'Bishop'}, {id:'n',name:'Knight'}] as piece}<button on:click={() => pending && attempt(pending.from, pending.to, piece.id)}>{piece.name}</button>{/each}</div>{/if}{#if phase === 'solved'}<button class="primary" on:click={() => { index++; startPuzzle(); }}>Next position →</button>{/if}{#if puzzle}<a class="source" href={puzzle.url} target="_blank" rel="noreferrer">View source game ↗</a>{/if}{/if}
      </aside></div><p class="credit">Puzzles from the <a href="https://database.lichess.org/">Lichess puzzle database</a> (CC0). One published solution is accepted.</p>
  </main></div>
<style>
  :global(body){background:#102018;color:#f2f8f0}.page{min-height:100vh;padding:20px clamp(16px,4vw,48px) 50px}header{display:flex;justify-content:space-between;max-width:1200px;margin:auto}a{color:#b6eb88;text-decoration:none;font-weight:800}main{max-width:1150px;margin:28px auto}.intro span,.label{color:#f1ca6a;font-weight:900;font-size:11px;letter-spacing:.12em}.intro h1{font-size:clamp(28px,4vw,40px);margin:7px 0}.intro p,aside p,.credit{color:#becfbf;line-height:1.5}.intro p{margin:0}nav{display:flex;gap:8px;margin:20px 0;flex-wrap:wrap}button{font:inherit;font-weight:850;cursor:pointer;border-radius:11px;padding:10px 16px;border:1px solid #526c51;color:#e5f1df;background:#263f2e}nav button.selected{background:#f4cf75;color:#26311b;border-color:#f4cf75}.stage{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr);background:#223b2b;border:1px solid #42604a;border-radius:18px;overflow:hidden}.board-column{padding:22px;display:grid;place-items:center}.board-wrap{width:min(100%,580px);aspect-ratio:1}aside{padding:26px;border-left:1px solid #42604a}h2{margin:8px 0;font-size:25px}.primary{display:block;width:100%;margin-top:24px;background:#b6eb88;color:#15341d;border:0;box-shadow:0 4px 0 #719d54}.feedback{margin-top:22px;padding:16px;border-radius:12px;background:#1a3022}.feedback p{margin:6px 0 0}.promotions{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}.source{display:inline-block;margin-top:18px;font-size:12px}.credit{font-size:12px}@media(max-width:760px){.stage{grid-template-columns:1fr}.board-column{padding:12px}aside{border-left:0;border-top:1px solid #42604a;padding:20px}}
</style>
