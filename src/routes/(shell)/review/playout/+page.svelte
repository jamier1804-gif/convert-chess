<script lang="ts">
  // Win it again: the positions where the player was winning and let the game go, from their own games, played out
  // against the engine. The engine defends at full strength (exact tablebase defence with seven pieces or fewer), and
  // every move of the player's is checked: one that throws the win away stops the game there, says what kept it,
  // and offers the move back. Keeping it winning for a stretch, or reaching a forced mate, counts as converted.
  // Free plays the first position; the rest are Premium.
  import '$lib/styles/board-size.css';
  import { onDestroy, onMount } from 'svelte';
  import { Chess, type Square } from 'chess.js';
  import Board from '$lib/components/Board.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { createStockfishClient, type StockfishClient } from '$lib/engine/stockfishClient';
  import { evalPosition, getDefenderMove } from '$lib/engine/convertDefense';
  import { winPercent } from '$lib/review/grade';
  import { chanceWords, momentsForSkill, type Moment } from '$lib/review/coach';
  import { loadReportRecords } from '$lib/review/coachStore';
  import { boardTheme, pieceSet } from '$lib/stores/progress';
  import { track } from '$lib/analytics';
  import { countStep } from '$lib/funnelCount';
  import { isPremium } from '$lib/stores/tier';
  import { FREE_GAME_POSITIONS_PER_DAY } from '$lib/limits';
  import { canPlayPosition, positionsLeft, spendPosition } from '$lib/review/positionAllowance';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  /** Below this winning chance after a move, the win has gone. */
  const SLIPPED = 65;
  /** Still winning after this many moves counts as converted. */
  const HOLD_MOVES = 15;
  const MAX = 8;

  type Spot = Moment & { game: string };
  let all = $state<Spot[]>([]);
  const spots = $derived(all);
  /** A free account's positions from its games left today (shared with the other trainers). */
  let freeLeft = $state(FREE_GAME_POSITIONS_PER_DAY);
  let ready = $state(false);
  let index = $state(0);
  let stage = $state<'playing' | 'thinking' | 'won' | 'slipped' | 'done' | 'limit'>('playing');
  let movesMade = $state(0);
  let chance = $state(0);
  let message = $state('');
  let converted = $state(0);

  const spot = $derived(spots[index]);
  const last = $derived(index === spots.length - 1);
  const moveNo = (m: Moment) => `${Math.ceil(m.ply / 2)}${m.ply % 2 ? '.' : '...'}`;

  const board = createTrainerEngine();
  let boardEl = $state<HTMLDivElement>();
  let game = new Chess();
  let color: 'w' | 'b' = 'w';
  /** The position before the player's last move, to take it back. */
  let before: string | null = null;
  let engine: StockfishClient | null = null;
  let run = 0;

  const mine = (whiteCp: number | null) => winPercent(Math.max(-10000, Math.min(10000, color === 'w' ? whiteCp ?? 0 : -(whiteCp ?? 0))));

  function sync(from?: string, to?: string) {
    board.loadFen(game.fen());
    board.syncBoard(from && to ? [from as never, to as never] : undefined);
    if (stage === 'playing') board.enableUserMoves();
    else board.lockBoard();
  }

  function load(i: number) {
    run++;
    index = i;
    const s = spots[i];
    if (!s) { stage = 'done'; countStep('trainer_finished'); return; }
    // A free account plays FREE_GAME_POSITIONS_PER_DAY positions from its games a day, across every trainer.
    // Opening it costs nothing; the first move does (see onMove).
    if (!$isPremium) {
      freeLeft = positionsLeft();
      if (!canPlayPosition(`${s.game}:${s.ply}`)) { stage = 'limit'; return; }
    }
    game = new Chess(s.fen);
    color = game.turn();
    before = null;
    movesMade = 0;
    chance = s.wb;
    message = '';
    stage = 'playing';
    board.setOrientation(color === 'w' ? 'white' : 'black');
    sync();
  }

  async function client(): Promise<StockfishClient> {
    engine ??= createStockfishClient({ nnue: true });
    await engine.init();
    return engine;
  }

  async function onMove(from: string, to: string) {
    if (stage !== 'playing') return;
    if (!$isPremium && movesMade === 0) { spendPosition(`${spot.game}:${spot.ply}`); freeLeft = positionsLeft(); }
    const id = run;
    const fenBefore = game.fen();
    let move;
    try { move = game.move({ from: from as Square, to: to as Square, promotion: 'q' }); } catch { sync(); return; }
    before = fenBefore;
    movesMade++;
    stage = 'thinking';
    sync(move.from, move.to);
    if (game.isCheckmate()) return finish('won', 'Checkmate. That one is converted.');
    if (game.isDraw()) return slip(fenBefore, game.isStalemate() ? 'Stalemate: the win is gone, and the game is a draw.' : 'That is a draw now, and the win is gone.');

    const sf = await client();
    const after = await evalPosition(game.fen(), sf, { movetimeMs: 400 });
    if (id !== run) return;
    chance = Math.round(mine(after.whiteCp));
    if (chance < SLIPPED) return slip(fenBefore, '');
    const mateFor = after.mateInN != null && (after.mateInN > 0) === (color === 'w');
    if (mateFor) return finish('won', `You have a forced mate now. That one is converted.`);
    if (movesMade >= HOLD_MOVES) return finish('won', `Still winning after ${HOLD_MOVES} moves against the engine's best defence. That one is converted.`);

    const reply = await getDefenderMove(game.fen(), sf, { movetimeMs: 500 });
    if (id !== run) return;
    if (!reply.uci) return finish('won', 'Your opponent has no good move left. That one is converted.');
    const r = game.move({ from: reply.uci.slice(0, 2) as Square, to: reply.uci.slice(2, 4) as Square, promotion: reply.uci[4] as never });
    if (game.isDraw()) return slip(fenBefore, 'That allowed a draw, and the win is gone.');
    stage = 'playing';
    message = '';
    sync(r.from, r.to);
  }

  async function slip(fenBefore: string, why: string) {
    const id = run;
    stage = 'slipped';
    sync();
    message = why || `That lets the win go: you are ${chanceWords(chance)} now.`;
    track('coach_playout_slipped', { moves: movesMade });
    try {
      const best = await evalPosition(fenBefore, await client(), { movetimeMs: 500 });
      if (id !== run || !best.uci) return;
      const san = new Chess(fenBefore).move({ from: best.uci.slice(0, 2), to: best.uci.slice(2, 4), promotion: best.uci[4] }).san;
      message = `${message} ${san} kept it.`;
    } catch { /* the message stands without the better move */ }
  }

  function finish(result: 'won', text: string) {
    stage = result;
    converted++;
    message = text;
    sync();
    track('coach_playout_converted', { moves: movesMade });
  }

  function takeBack() {
    if (!before) return;
    run++;
    game = new Chess(before);
    before = null;
    movesMade = Math.max(0, movesMade - 1);
    chance = spot.wb;
    message = 'Your move again. Look for what your opponent is threatening first.';
    stage = 'playing';
    sync();
  }

  // Phones: the site's header and tabs make way for the board while a position is on screen (AppShell).
  $effect(() => { document.body.classList.toggle('trainer-focus', !!spot && stage !== 'done' && stage !== 'limit'); });

  onMount(() => {
    // One position per game: the move where the win went, from games that were not won.
    const seen = new Set<string>();
    all = momentsForSkill('convert', [...loadReportRecords()]).filter((m) => !seen.has(m.game) && seen.add(m.game)).slice(0, MAX);
    ready = true;
    track('coach_playout_opened', { count: all.length });
    if (all.length) countStep('trainer_opened');
    board.setPremoveEnabled(false);
    if (boardEl) board.mount(boardEl, (from: string, to: string) => void onMove(from, to));
    if (all.length) load(0);
  });
  onDestroy(() => { run++; board.destroy(); engine?.destroy(); if (typeof document !== 'undefined') document.body.classList.remove('trainer-focus'); });
</script>

<svelte:head><title>Win it again | ConvertChess</title><meta name="robots" content="noindex" /></svelte:head>

<div class="page">
  <a class="back" href="/review"><ShellIcon name="back" size={16} /> Your review</a>

  {#if ready && !spots.length}
    <section class="ui-card empty">
      <h1 class="ui-h1">No won games let slip</h1>
      <p>In the games reviewed so far you never let a winning position go. Review more games and any you let slip will show up here to play again.</p>
      <a class="ui-btn" href="/review">Back to your review →</a>
    </section>
  {:else if stage === 'done'}
    <section class="ui-card empty">
      <span class="ui-eyebrow ui-accent-text">Done</span>
      <h1 class="ui-h1">You converted {converted} of {spots.length}</h1>
      <p>Each of these was a game you were winning and did not win. Play a few more games, review them, and the new ones will be here.</p>
      <div class="row"><a class="ui-btn" href="/review">Back to your review →</a><a class="again" href="/review/playout" data-sveltekit-reload>Go again</a></div>
    </section>
  {:else if stage === 'limit'}
    <!-- A free account past today's positions from its games. -->
    <section class="ui-card empty">
      <span class="ui-eyebrow ui-accent-text">That's today's {FREE_GAME_POSITIONS_PER_DAY}</span>
      <h1 class="ui-h1">You've played today's free positions</h1>
      <p>A free account plays {FREE_GAME_POSITIONS_PER_DAY} positions from your games a day, across your weekly plan and the replays. {spots.length - index} more {spots.length - index === 1 ? 'game is' : 'games are'} waiting to be won again: they'll be here tomorrow, or go unlimited with Premium.</p>
      <div class="row"><a class="ui-btn" href="/pricing?from=trainer" onclick={() => { countStep('trainer_locked_clicked'); track('coach_trainer_locked', { trainer: 'playout', left: spots.length - index }); }}>Play them all · 7 days free →</a><a class="again" href="/review">Back to your review</a></div>
    </section>
  {/if}

  <div class="stage" hidden={!spot || stage === 'done' || stage === 'limit'}>
    <div class="board-col">
      <div class="board-wrap" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
        <Board bind:el={boardEl} />
      </div>
    </div>
    {#if spot}
      <aside class="panel ui-card">
        <div class="count">
          <span class="ui-eyebrow">Win it again · {index + 1} of {spots.length}{$isPremium ? '' : ` · ${freeLeft} free left today`}</span>
          <span class="ui-bar"><i style="width:{(index / spots.length) * 100}%"></i></span>
        </div>
        <div class="say" aria-live="polite">
          {#if stage === 'won'}
            <strong class="ok">Converted</strong>
            <p>{message}</p>
          {:else if stage === 'slipped'}
            <strong class="bad">The win slipped</strong>
            <p>{message}</p>
          {:else}
            <strong>You are {chanceWords(chance)} · {movesMade ? `${movesMade} of ${HOLD_MOVES} moves` : `move ${moveNo(spot)}`}</strong>
            <p>{message || `Your own game: here you were winning and played ${spot.san}, and the win slipped away. Play it out against the engine. Keep it winning for ${HOLD_MOVES} moves, or mate.`}</p>
            {#if stage === 'thinking'}<p class="faint">Your opponent is thinking…</p>{/if}
          {/if}
        </div>
        <div class="actions">
          {#if stage === 'slipped'}
            <button class="ui-btn" onclick={takeBack}>Take the move back</button>
            <button class="hint" onclick={() => load(index + 1)}>{last ? 'Finish' : 'Next position'}</button>
          {:else if stage === 'won'}
            <button class="ui-btn" onclick={() => load(index + 1)}>{last ? 'Finish' : 'Next position'} →</button>
          {:else}
            <button class="hint" onclick={() => load(index)}>Start again</button>
            <button class="hint" onclick={() => load(index + 1)}>Skip</button>
          {/if}
        </div>
      </aside>
    {/if}
  </div>
</div>

<style>
  .page { display: grid; gap: 18px; }
  .back { justify-self: start; display: inline-flex; align-items: center; gap: 7px; color: var(--muted); font-size: 12px; font-weight: 850; }
  .empty { display: grid; gap: 12px; max-width: 560px; padding: 28px; }
  .empty p { margin: 0; color: var(--muted); font-size: 15px; line-height: 1.55; }
  .empty .ui-btn { justify-self: start; }
  .row { display: flex; flex-wrap: wrap; gap: 18px; align-items: center; }
  .again { color: var(--muted); font-size: 13px; font-weight: 800; }
  /* The board and a roomy panel side by side, centred together, with no gap between them to cross. */
  .stage { display: grid; grid-template-columns: minmax(0, min(var(--board-d, 560px), calc(100svh - 170px))) clamp(360px, 30vw, 460px); justify-content: center; gap: 20px; align-items: start; }
  .stage[hidden] { display: none; }
  .board-col { display: grid; place-items: center; }
  .board-wrap { position: relative; width: min(100%, min(var(--board-d, 560px), calc(100svh - 170px))); aspect-ratio: 1; }
  .panel { display: grid; gap: 16px; padding: 26px; }
  .count { display: grid; gap: 8px; }
  .say { display: grid; gap: 8px; padding: 14px 15px; border: 1px solid #2b4234; border-radius: 13px; background: #22382a; }
  .say strong { font-size: 19px; font-weight: 900; }
  .say strong.ok { color: var(--accent); }
  .say strong.bad { color: var(--danger); }
  .say p { margin: 0; color: #e6e3dc; font-size: 16px; line-height: 1.55; }
  .faint { color: var(--muted) !important; font-size: 13px !important; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .hint { padding: 10px 14px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: transparent; color: var(--text); font: inherit; font-size: 13px; font-weight: 800; cursor: pointer; }
  /* Phones: the panel on top and the board under it, like every lesson. */
  /* Phones: the panel on top, kept short (it scrolls inside), and the board the full width under it, with the site's
     header and tab bar out of the way while a position is being played (AppShell, body.trainer-focus). */
  @media (max-width: 860px) {
    .stage { display: flex; flex-direction: column; gap: 10px; }
    .panel { order: 1; gap: 10px; padding: 12px; max-height: max(150px, calc(100svh - min(100vw, 560px) - 64px)); overflow-y: auto; }
    .board-col { order: 2; width: 100%; }
    .say { gap: 6px; padding: 10px 12px; }
    .say strong { font-size: 15px; }
    .say p { font-size: 14px; line-height: 1.45; }
    .hint { padding: 8px 11px; font-size: 12px; }
    .board-wrap { width: min(100%, calc(100svh - 230px)); }
  }
</style>
