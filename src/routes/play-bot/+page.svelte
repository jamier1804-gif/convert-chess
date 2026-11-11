<script lang="ts">
  import '$lib/styles/board-size.css';
  import { onMount, onDestroy } from 'svelte';
  import { Chess, type Square, type PieceSymbol } from 'chess.js';
  import Board from '$lib/components/Board.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { fetchHumanProbabilities } from '$lib/engine/humanMove';
  import { pickHumanMove } from '$lib/engine/humanPick';
  import { thinkTimeMs } from '$lib/engine/humanThink';
  import { boardTheme, pieceSet } from '$lib/stores/progress';
  import { latestEstimate } from '$lib/journey/estimateStore';
  import { progressPersistenceEnabled } from '$lib/progressPersistence';
  import { goto } from '$app/navigation';
  import { maiaName, newMaiaGameId, saveMaiaGame, PLAYER_NAME } from '$lib/review/maiaGames';
  import type { Termination } from '$lib/review/types';
  import { readPlayerRating, recordMaiaGame, seedRating, type RatingChange } from '$lib/arcade/modeRating';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  const board = createTrainerEngine();
  let boardEl: HTMLDivElement;
  let game = new Chess();
  let player: 'white' | 'black' = 'white';
  let elo = 1500;
  let activeElo = 1500;
  let phase: 'setup' | 'playing' | 'thinking' | 'promotion' | 'unavailable' | 'finished' = 'setup';
  let pending: { from: Square; to: Square } | null = null;
  let message = '';
  let history: string[] = [];
  let requestId = 0;
  /** How the game ended, for the review. */
  let termination: Termination = 'other';
  /** What this game did to the player's rating against Maia; null until it ends. */
  let ratingChange: RatingChange | null = null;
  let rated = false;

  /** Score a finished game once: 1 win, 0.5 draw, 0 loss, against the level Maia was set to. Very short games do not count. */
  function rateGame(result: 0 | 0.5 | 1) {
    if (rated || game.history().length < 4) return;
    rated = true;
    ratingChange = recordMaiaGame(activeElo, result, seedRating(readPlayerRating() ?? latestEstimate()));
  }

  function sync(from?: string, to?: string) {
    board.loadFen(game.fen());
    board.syncBoard(from && to ? [from as never, to as never] : undefined);
    if (phase === 'playing') board.enableUserMoves();
    else board.lockBoard();
    history = game.history();
  }

  function terminal(): boolean {
    if (!game.isGameOver()) return false;
    phase = 'finished';
    if (game.isCheckmate()) {
      termination = 'checkmate';
      message = game.turn() === player[0] ? 'Maia wins by checkmate.' : 'You win by checkmate!';
      game.setHeader('Result', game.turn() === 'w' ? '0-1' : '1-0');
    }
    else if (game.isStalemate()) { termination = 'stalemate'; message = 'Draw by stalemate.'; }
    else if (game.isThreefoldRepetition()) { termination = 'repetition'; message = 'Draw by repetition.'; }
    else if (game.isInsufficientMaterial()) { termination = 'insufficient'; message = 'Draw by insufficient material.'; }
    else { termination = 'other'; message = 'The game is a draw.'; }
    if (!game.isCheckmate()) game.setHeader('Result', '1/2-1/2');
    rateGame(game.isCheckmate() ? (game.turn() === player[0] ? 0 : 1) : 0.5);
    return true;
  }

  function start() {
    requestId++;
    ratingChange = null; rated = false;
    activeElo = Math.max(600, Math.min(2600, Math.round(Number(elo) || 1500)));
    elo = activeElo;
    if (progressPersistenceEnabled()) {
      try { localStorage.setItem('cc-maia-opponent-elo', String(activeElo)); } catch { /* storage unavailable */ }
    }
    game = new Chess();
    pending = null;
    message = '';
    board.setOrientation(player);
    phase = player === 'white' ? 'playing' : 'thinking';
    sync();
    if (player === 'black') void reply();
  }

  function onMove(from: string, to: string) {
    if (phase !== 'playing') return;
    const piece = game.get(from as Square);
    if (piece?.type === 'p' && (to[1] === '1' || to[1] === '8')) {
      pending = { from: from as Square, to: to as Square };
      phase = 'promotion';
      sync();
      return;
    }
    play(from as Square, to as Square);
  }

  function play(from: Square, to: Square, promotion?: PieceSymbol) {
    try {
      const move = game.move({ from, to, promotion });
      pending = null;
      phase = 'thinking';
      terminal();
      sync(move.from, move.to);
      if (phase === 'thinking') void reply();
    } catch {
      phase = 'playing';
      sync();
    }
  }

  async function reply() {
    const id = ++requestId;
    const fen = game.fen();
    const legal = game.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion ?? ''));
    if (!legal.length) { terminal(); sync(); return; }
    const started = performance.now();
    const probabilities = await fetchHumanProbabilities(fen, legal, 8000, activeElo);
    if (id !== requestId || phase !== 'thinking') return;
    if (!probabilities || ![...probabilities.values()].some(p => p > 0)) {
      phase = 'unavailable';
      message = 'Maia is unavailable right now. Your game is still here; try again.';
      sync();
      return;
    }
    // The whole distribution, not only the likeliest moves: a player of her level makes the mistakes that level makes.
    const uci = pickHumanMove(legal, probabilities, Math.random, 0);
    if (!uci) { phase = 'unavailable'; message = 'Maia could not choose a move. Please try again.'; sync(); return; }
    // Take about as long as a person would, not the instant the model answers.
    const chosen = game.moves({ verbose: true }).find((m) => m.from + m.to + (m.promotion ?? '') === uci);
    const think = thinkTimeMs({ probabilities, ply: game.history().length, forcing: !!chosen && (!!chosen.captured || chosen.san.includes('+')) });
    const remaining = think - (performance.now() - started);
    if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
    if (id !== requestId || phase !== 'thinking') return;
    const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    phase = 'playing';
    message = '';
    terminal();
    sync(move.from, move.to);
  }

  function resign() {
    requestId++;
    phase = 'finished';
    termination = 'resignation';
    message = 'You resigned. Maia wins.';
    rateGame(0);
    game.setHeader('Result', player === 'white' ? '0-1' : '1-0');
    sync();
  }

  /** A game needs a few moves before a review has anything to say. */
  const reviewable = () => game.history().length >= 4;

  /** Open the finished game in Game review, which grades it exactly like a game from Lichess or Chess.com. */
  function openReview() {
    if (!reviewable()) return;
    const result = (game.getHeaders().Result ?? '1/2-1/2') as '1-0' | '0-1' | '1/2-1/2';
    const id = newMaiaGameId();
    const human = player === 'white';
    game.setHeader('Event', 'Friendly game against Maia');
    game.setHeader('Site', 'convertchess.com');
    game.setHeader('Date', new Date().toISOString().slice(0, 10).replace(/-/g, '.'));
    game.setHeader('White', human ? PLAYER_NAME : maiaName(activeElo));
    game.setHeader('Black', human ? maiaName(activeElo) : PLAYER_NAME);
    saveMaiaGame({ id, pgn: game.pgn(), color: player, elo: activeElo, result, termination, playedAt: new Date().toISOString() }, progressPersistenceEnabled());
    void goto(`/games?maia=${encodeURIComponent(id)}`);
  }

  function downloadGame() {
    const blob = new Blob([game.pgn()], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'convertchess-maia-game.pgn';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  onMount(() => {
    try {
      const saved = progressPersistenceEnabled() ? Number(localStorage.getItem('cc-maia-opponent-elo')) : 0;
      const estimate = latestEstimate();
      const preferred = saved >= 600 && saved <= 2600 ? saved : estimate ?? 1500;
      elo = Math.max(600, Math.min(2600, Math.round(preferred)));
    } catch { /* keep the default */ }
    board.setPremoveEnabled(false);
    board.loadFen(game.fen());
    board.mount(boardEl, onMove);
    board.lockBoard();
  });
  onDestroy(() => { requestId++; board.destroy(); });
</script>

<svelte:head><title>Play Maia | ConvertChess</title><meta name="description" content="Play a full chess game against Maia, a human-like chess AI." /></svelte:head>

<div class="bot-page">
  <header><a class="brand" href="/"><img src="/logo-knight.png" alt="" />convert<span>chess</span></a><a class="back" href="/practice">× &nbsp;Exit</a></header>
  <main>
    <div class="game-layout">
      <div class="board-column"><div class="board-wrap" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}><Board bind:el={boardEl} /></div></div>
      <aside>
        <div class="stage-label"><span>PLAY MAIA</span><span>FRIENDLY GAME</span></div><div class="opponent"><div class="avatar"><img src="/maia-avatar.svg" alt="" /></div><div><small>YOUR OPPONENT</small><h2>Maia <span class="elo-badge">{phase === 'setup' ? elo : activeElo} Elo</span></h2><p>A human-like chess opponent.</p></div></div>
        {#if phase === 'setup'}
          <div class="panel"><h3>Choose your side</h3><div class="choices"><button class:selected={player === 'white'} aria-pressed={player === 'white'} on:click={() => player = 'white'}>♔ White</button><button class:selected={player === 'black'} aria-pressed={player === 'black'} on:click={() => player = 'black'}>♚ Black</button></div><label class="rating-label" for="maia-elo">Maia's playing level <strong>{elo} Elo</strong></label><input id="maia-elo" class="rating-slider" type="range" min="600" max="2600" step="100" bind:value={elo} /><div class="rating-range"><span>600</span><span>2600</span></div><p class="rating-hint">Choose the level Maia should imitate. This isn't a certified playing strength.</p><button class="primary" on:click={start}>Start game →</button></div>
        {:else if phase === 'promotion'}
          <div class="panel"><h3>Choose a promotion</h3><div class="choices promotions">{#each [{p:'q',n:'Queen'}, {p:'r',n:'Rook'}, {p:'b',n:'Bishop'}, {p:'n',n:'Knight'}] as choice}<button on:click={() => pending && play(pending.from, pending.to, choice.p as PieceSymbol)}>{choice.n}</button>{/each}</div></div>
        {:else}
          <div class="panel" aria-live="polite"><small>GAME STATUS</small><h3>{phase === 'thinking' ? 'Maia is thinking…' : phase === 'playing' ? 'Your move' : phase === 'finished' ? 'Game over' : 'Taking a break'}</h3><p>{message || (phase === 'playing' ? `You are playing ${player}.` : '')}</p>
            {#if phase === 'unavailable'}<button class="primary" on:click={() => { phase = 'thinking'; message = ''; void reply(); }}>Try again</button>{/if}
            {#if phase === 'finished' && ratingChange}<p class="rating-change"><strong>{ratingChange.after}</strong> Maia rating <span class:up={ratingChange.change > 0} class:down={ratingChange.change < 0}>{ratingChange.change > 0 ? '+' : ''}{ratingChange.change}</span>{#if ratingChange.provisional}<small> · still settling in</small>{/if}</p>{/if}
            {#if phase === 'finished'}<button class="primary" on:click={() => { phase = 'setup'; sync(); }}>New game</button>{#if history.length}<button class="secondary" on:click={downloadGame}>Download game (PGN)</button>{/if}{:else}<button class="secondary" on:click={resign}>Resign</button>{/if}
          </div>
        {/if}
        {#if phase === 'finished' && history.length}
          <div class="moves"><small>GAME REVIEW</small>
            {#if reviewable()}
              <p>Grade every move, see where the game turned, and learn from your mistakes, the same review you get for a game from Lichess or Chess.com.</p>
              <button class="primary" on:click={openReview}>Review this game →</button>
            {:else}<p>Play a few more moves and there will be something to review.</p>{/if}
          </div>
        {/if}
        {#if history.length}<div class="moves"><small>MOVES</small><p>{history.map((move, i) => `${i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ''}${move}`).join(' ')}</p></div>{/if}
      </aside>
    </div>
  </main>
</div>

<style>
  :global(body) { margin: 0; background: #102018; color: #f2f8f0; }
  .bot-page { min-height: 100vh; padding: 18px clamp(18px, 3vw, 50px) 35px; }
  header { display: flex; justify-content: space-between; align-items: center; max-width: 1500px; margin: auto; }
  a { color: #c7ddc8; text-decoration: none; font-weight: 800; }
  .back { padding: 11px 18px; border-radius: 12px; background: #20392b; border: 1px solid #355443; }.back:hover { color: #b6eb88; }
  .brand { display: flex; align-items: center; color: white; font-size: 22px; letter-spacing: -.05em; }.brand span { color: #b6eb88; }.brand img { width: 46px; height: 46px; object-fit: contain; }
  main { width: fit-content; max-width: 100%; margin: 32px auto 0; }
  .game-layout { display: grid; grid-template-columns: auto 400px; align-items: stretch; border: 1px solid #395c44; border-radius: 20px; background: #203a2b; overflow: hidden; box-shadow: 0 7px 0 #172d21; }
  .board-column { padding: 26px; display: flex; align-items: center; justify-content: center; min-width: 0; }
  .board-wrap { width: var(--board-d); aspect-ratio: 1; overflow: hidden; border-radius: 5px; }
  /* The board sets the row's height; the panel scrolls inside it, so a longer panel (a finished game) never moves the board. */
  aside { position: relative; min-width: 0; height: 0; min-height: 100%; box-sizing: border-box; overflow-y: auto; padding: 28px; border-left: 1px solid #45634c; background: #294635; display: flex; flex-direction: column; gap: 18px; }
  aside > * { flex-shrink: 0; }
  aside::before { content: ''; position: absolute; inset: 0 0 auto; height: 4px; background: linear-gradient(90deg, #c5a3ff, #85c6ff); }
  .stage-label { display: flex; justify-content: space-between; padding-bottom: 16px; border-bottom: 1px solid #476752; color: #cdb6ff; font-size: 11px; font-weight: 900; letter-spacing: .13em; }
  .stage-label span + span { color: #b5cdb8; }
  .opponent, .panel, .moves { padding: 18px; border: 1px solid #46664e; border-radius: 16px; background: #203b2a; }
  .opponent { display: flex; align-items: center; gap: 15px; }.avatar { flex: 0 0 76px; height: 76px; border-radius: 20px; overflow: hidden; background: #765c9c; }.avatar img { width: 100%; height: 100%; display: block; }
  small { color: #b6d4b0; font-size: 10px; font-weight: 900; letter-spacing: .12em; } h2, h3 { margin: 5px 0; } h2 { font-size: 24px; } h3 { font-size: 20px; }.elo-badge { display: inline-block; padding: 4px 8px; border-radius: 7px; background: #4b4262; color: #e0ceff; font-size: 11px; vertical-align: middle; }.opponent p, .panel p { color: #b8cbbb; margin: 5px 0 0; font-size: 13px; line-height: 1.5; }
  .choices { display: flex; gap: 8px; margin: 15px 0; }.promotions { flex-wrap: wrap; }
  button { cursor: pointer; font: inherit; font-weight: 850; border-radius: 12px; padding: 12px 15px; }.choices button, .secondary { border: 1px solid #55735b; background: #294936; color: #e0eee0; }.choices button.selected { border-color: #b6eb88; color: #c7f59e; background: #385d3b; }.primary { width: 100%; margin-top: 18px; background: #b6eb88; color: #15341d; border: 0; box-shadow: 0 4px 0 #719d54; }.secondary { margin-top: 18px; }.moves { min-height: 70px; }.moves p { color: #e0eee0; font-size: 14px; line-height: 1.8; max-height: 140px; overflow-y: auto; }
  .rating-label { display: flex; justify-content: space-between; gap: 12px; margin-top: 22px; color: #e0eee0; font-size: 14px; font-weight: 800; }.rating-label strong { color: #b6eb88; }.rating-slider { display: block; width: 100%; margin: 14px 0 5px; accent-color: #b6eb88; cursor: pointer; }.rating-range { display: flex; justify-content: space-between; color: #b8cbbb; font-size: 11px; font-weight: 800; }.panel .rating-hint { margin-top: 10px; font-size: 12px; }
  @media (max-width: 900px) { .bot-page { padding: 12px 7px 32px; } main { width: 100%; margin-top: 18px; }.game-layout { grid-template-columns: minmax(0, 1fr); border-left: 0; border-right: 0; }.board-column { padding: 0; }.board-wrap { width: min(100%, 464px); }.game-layout aside { height: auto; min-height: 0; overflow: visible; padding: 20px; border-left: 0; border-top: 1px solid #45634c; }.brand { font-size: 19px; } }
  .rating-change { display: flex; align-items: baseline; gap: 8px; margin: 12px 0 0; color: #b8cbbb; font-size: 13px; }.rating-change strong { color: #b6eb88; font-size: 22px; }.rating-change .up { color: #b6eb88; font-weight: 900; }.rating-change .down { color: #f3b4a0; font-weight: 900; }.rating-change small { color: #9cb5a0; }
</style>
