<script lang="ts">
  // Plays a server-graded session (exam, placement or workout): one board,
  // one panel, every move judged on the server against the tablebase. The
  // page around it owns the intro and the summary; this owns the positions.
  import { createEventDispatcher, onDestroy, onMount, tick } from 'svelte';
  import { Chess } from 'chess.js';
  import Board from '$lib/components/Board.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { authedFetch } from '$lib/authedFetch';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { AbortedError, fetchWithReconnect } from '$lib/practice/retry';
  import { DRAW_HOLD_MOVES, MOVE_CAP } from '$lib/practice/finish';
  import type { TurnResult } from '$lib/practice/turn';
  import type { ExamPositionResult, ExamScore, SkillScore } from '$lib/exam';
  import type { SessionPosition } from './types';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  export let sessionId: string;
  export let positions: SessionPosition[];
  export let results: (ExamPositionResult | null)[];
  /** Shown above the panel, e.g. "Level 1600 exam". */
  export let title: string;
  export let skillName: (skillId: string) => string = (id) => id;
  /** Show the running score (exams). Placement keeps it quiet. */
  export let showScore = true;
  /**
   * Positions in the whole session. An adaptive rating test starts with one
   * and the server deals each next position as the last is graded.
   */
  export let total: number = positions.length;

  const dispatch = createEventDispatcher<{
    graded: { index: number; result: ExamPositionResult; score: ExamScore };
    done: { results: (ExamPositionResult | null)[]; score: ExamScore | null; skills: SkillScore[] | null; rating: number | null };
    unavailable: void;
  }>();

  type Phase = 'playing' | 'graded';
  const engine = createTrainerEngine();
  /** How long the board shows the position before the opponent's opening move. */
  const SETUP_PAUSE_MS = 700;
  let boardEl: HTMLDivElement | null = null;
  let phase: Phase = 'playing';
  let index = Math.max(0, results.findIndex((result) => !result));
  let moves: string[] = [];
  let userMoves = 0;
  let statusText = 'Your move.';
  let lastResult: ExamPositionResult | null = null;
  let score: ExamScore | null = null;
  let skills: SkillScore[] | null = null;
  let rating: number | null = null;
  let pendingPromotion: { orig: string; dest: string } | null = null;
  let reconnecting = false;
  let reconnectAttempt = 0;
  let turnAbort: AbortController | null = null;
  let busy = false;
  let mounted = false;

  $: current = positions[index];
  $: sideToPlay = current?.sideToPlay ?? 'white';
  $: passedSoFar = results.filter((result) => result?.passed).length;
  $: gradedSoFar = results.filter(Boolean).length;
  $: progressText = current?.goal === 'draw'
    ? `Held ${userMoves} of ${DRAW_HOLD_MOVES} moves`
    : `Move ${Math.min(userMoves + 1, MOVE_CAP)} of ${MOVE_CAP}`;

  const GOAL_TEXT = { win: 'win', draw: 'hold the draw', mate: 'checkmate', promote: 'win', 'win-pawn': 'win' } as const;
  const PASS_TEXT: Record<string, string> = {
    promoted: 'The pawn promoted and it’s still winning.',
    checkmate: 'Checkmate.',
    rook_won: 'Their rook is gone and the win is safe.',
    pawn_won: 'Their pawn is gone and the win is safe.',
    held: `You held the draw for ${DRAW_HOLD_MOVES} moves.`,
    theoretical_draw: 'The attack ran out. It’s a dead draw.',
  };

  function showPosition(fen: string) {
    engine.loadFen(fen);
    engine.setAutoArrowsAndSquares([], []);
    engine.syncBoard();
  }

  /** Never guesses: waits and retries while the tablebase or server is unreachable. */
  async function requestTurn(body: Record<string, unknown>): Promise<any | null> {
    turnAbort?.abort();
    const controller = new AbortController();
    turnAbort = controller;
    try {
      const response = await fetchWithReconnect(
        () => authedFetch(`/api/levels/exam/${sessionId}/turn`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
          signal: controller.signal,
        }),
        {
          signal: controller.signal,
          onRetry: (attempt) => { reconnecting = true; reconnectAttempt = attempt; },
          onRecovered: () => { reconnecting = false; reconnectAttempt = 0; },
        },
      );
      reconnecting = false;
      if (!response.ok) return { error: response.status };
      return await response.json();
    } catch (cause) {
      if (cause instanceof AbortedError) return null;
      throw cause;
    } finally {
      if (turnAbort === controller) turnAbort = null;
    }
  }

  async function beginPosition() {
    const position = positions[index];
    if (!position) { dispatch('done', { results, score, skills, rating }); return; }
    moves = [];
    userMoves = 0;
    lastResult = null;
    pendingPromotion = null;
    statusText = 'Your move.';
    phase = 'playing';
    await tick();
    engine.setOrientation(position.sideToPlay);
    engine.disableUserMoves();
    // Ask for the first turn now; it's ready by the time the opening move has played.
    const firstTurn = requestTurn({ index, moves: [] });
    firstTurn.catch(() => {}); // handled where it's awaited below
    if (position.setup) {
      // Like a puzzle: the opponent moves first, then it's your turn.
      statusText = 'Opponent to move…';
      showPosition(position.setup.fen);
      await new Promise((resolve) => setTimeout(resolve, SETUP_PAUSE_MS));
      if (positions[index] !== position || phase !== 'playing') return;
      const { uci } = position.setup;
      const before = engine.getFen();
      if (engine.applyMoveToGame(uci.slice(0, 2), uci.slice(2, 4))) {
        engine.syncBoard([uci.slice(0, 2) as any, uci.slice(2, 4) as any]);
        playMoveSound(before, uci.slice(0, 2), uci.slice(2, 4), undefined);
      } else {
        showPosition(position.fen);
      }
    } else {
      showPosition(position.fen);
    }
    if (new Chess(position.fen).turn() !== position.sideToPlay[0]) statusText = 'Opponent is thinking…';
    const reply = await firstTurn;
    if (positions[index] !== position || phase !== 'playing') return;
    await handle(reply);
  }

  async function reload() {
    const response = await authedFetch(`/api/levels/exam/${sessionId}`, { cache: 'no-store' }).catch(() => null);
    if (!response?.ok) { dispatch('unavailable'); return; }
    const body = await response.json() as { results: (ExamPositionResult | null)[]; positions: SessionPosition[]; finished: boolean; rating?: number | null };
    positions = body.positions;
    results = body.results;
    rating = body.rating ?? null;
    if (body.finished) { dispatch('done', { results, score, skills, rating }); return; }
    index = Math.max(0, results.findIndex((result) => !result));
    await beginPosition();
  }

  async function handle(reply: any) {
    if (!reply || reply.error) {
      if (reply?.error === 409) { await reload(); return; }
      dispatch('unavailable');
      return;
    }
    const turn = reply.turn as TurnResult;
    userMoves = turn.userMoves;
    if (turn.status !== 'ready' && turn.reply) await showReply(turn.reply.uci);
    if (reply.result) {
      results[index] = reply.result;
      results = results;
      lastResult = reply.result;
      score = reply.score;
      skills = reply.skills;
      rating = reply.rating ?? null;
      if (reply.next) { positions = [...positions, reply.next]; results = [...results, null]; }
      phase = 'graded';
      playSound(reply.result.passed ? 'success' : 'fail');
      dispatch('graded', { index, result: reply.result, score: reply.score });
      return;
    }
    statusText = 'Your move.';
    engine.enableUserMoves();
  }

  async function showReply(uci: string) {
    // A beat so the reply reads as a move, not a jump.
    await new Promise((resolve) => setTimeout(resolve, 120));
    const before = engine.getFen();
    const [from, to, promotion] = [uci.slice(0, 2), uci.slice(2, 4), uci[4]];
    if (!engine.applyMoveToGame(from, to, promotion)) return;
    moves = [...moves, uci];
    engine.syncBoard([from as any, to as any]);
    playMoveSound(before, from, to, promotion);
  }

  function needsPromotion(orig: string, dest: string) {
    const piece = new Chess(engine.getFen()).get(orig as any);
    return piece?.type === 'p' && (dest[1] === '8' || dest[1] === '1');
  }

  async function onUserMove(orig: string, dest: string) {
    if (phase !== 'playing') return;
    unlockAudio();
    engine.disableUserMoves();
    if (needsPromotion(orig, dest)) { engine.revertToCurrent(); pendingPromotion = { orig, dest }; return; }
    await playUserMove(orig, dest, undefined);
  }

  async function choosePromotion(piece: string) {
    const move = pendingPromotion;
    if (!move) return;
    pendingPromotion = null;
    await playUserMove(move.orig, move.dest, piece);
  }

  function cancelPromotion() { pendingPromotion = null; engine.enableUserMoves(); }

  async function playUserMove(orig: string, dest: string, promotion: string | undefined) {
    const position = current;
    if (!position) return;
    const before = engine.getFen();
    if (!engine.applyMoveToGame(orig, dest, promotion)) { engine.revertToCurrent(); engine.enableUserMoves(); return; }
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(before, orig, dest, promotion);
    const played = [...moves, `${orig}${dest}${promotion ?? ''}`];
    moves = played;
    statusText = 'Checking your move…';
    const reply = await requestTurn({ index, moves: played });
    if (positions[index] !== position || phase !== 'playing') return;
    if (reply?.error === 400) {
      moves = played.slice(0, -1);
      showPosition(before);
      statusText = 'That move couldn’t be checked. Please play it again.';
      engine.enableUserMoves();
      return;
    }
    await handle(reply);
  }

  async function giveUp() {
    if (busy || phase !== 'playing' || !current) return;
    busy = true;
    engine.disableUserMoves();
    const position = current;
    const reply = await requestTurn({ index, resign: true });
    busy = false;
    if (positions[index] !== position) return;
    await handle(reply);
  }

  function nextPosition() {
    const nextIndex = results.findIndex((result) => !result);
    if (nextIndex < 0 || score?.complete) { dispatch('done', { results, score, skills, rating }); return; }
    index = nextIndex;
    void beginPosition();
  }

  onMount(() => {
    if (boardEl) {
      engine.mount(boardEl, (orig, dest) => void onUserMove(orig, dest));
      engine.setPremoveEnabled(false);
    }
    mounted = true;
    void beginPosition();
  });
  onDestroy(() => { turnAbort?.abort(); if (mounted) engine.destroy(); });

  const promotionChoices = [
    { piece: 'q', name: 'queen' }, { piece: 'r', name: 'rook' },
    { piece: 'b', name: 'bishop' }, { piece: 'n', name: 'knight' },
  ];
  $: promotionMenuFromTop = pendingPromotion
    ? (sideToPlay === 'white' ? pendingPromotion.dest[1] === '8' : pendingPromotion.dest[1] === '1') : true;
  $: promotionMenuStyle = pendingPromotion
    ? `left: ${(sideToPlay === 'white' ? 'abcdefgh'.indexOf(pendingPromotion.dest[0]) : 7 - 'abcdefgh'.indexOf(pendingPromotion.dest[0])) * 12.5}%;` : '';
  $: goalText = current ? `${current.sideToPlay === 'white' ? 'White' : 'Black'} to ${GOAL_TEXT[current.goal]}` : '';
  $: sessionTotal = Math.max(total, positions.length);
  $: isLast = gradedSoFar >= sessionTotal || !!score?.complete;
</script>

<div class="arena">
  <section class="board-column" aria-label="Position">
    <div class="board-square" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
      <Board bind:el={boardEl} success={phase === 'graded' && !!lastResult?.passed} failed={phase === 'graded' && !lastResult?.passed} />
      {#if pendingPromotion}
        <div class="promotion-menu cg-wrap" class:promotion-menu-bottom={!promotionMenuFromTop} style={promotionMenuStyle} aria-label="Choose promotion piece">
          {#each promotionChoices as choice}
            <button type="button" class="promotion-choice" aria-label={`Promote to ${choice.name}`} on:click={() => choosePromotion(choice.piece)}>
              <piece class={choice.name} class:white={sideToPlay === 'white'} class:black={sideToPlay === 'black'} aria-hidden="true"></piece>
            </button>
          {/each}
          <button type="button" class="promotion-cancel" aria-label="Cancel promotion" on:click={cancelPromotion}>×</button>
        </div>
      {/if}
    </div>
  </section>

  <section class="panel">
    <div class="head">
      <span>{title}</span>
      <span class="count">{Math.min(index + 1, sessionTotal)} of {sessionTotal}</span>
    </div>
    <ol class="pips" aria-label={showScore ? `${passedSoFar} of ${gradedSoFar} correct so far` : `${gradedSoFar} of ${sessionTotal} done`}>
      {#each Array(sessionTotal) as _, i}
        <li class:current={i === index && phase === 'playing'} class:pass={showScore && results[i]?.passed} class:fail={showScore && results[i] && !results[i]?.passed} class:done={!showScore && results[i]}></li>
      {/each}
    </ol>

    {#if phase === 'playing' && current}
      <div class="message">
        <span class="skill">{skillName(current.skillId)}</span>
        <h1>{goalText}</h1>
        {#if reconnecting}
          <p class="reconnecting" role="status">Reconnecting… (attempt {reconnectAttempt})</p>
          <p class="small">Your opponent only plays moves the tablebase has checked, so it waits rather than guessing.</p>
        {:else}
          <p aria-live="polite">{statusText}</p>
        {/if}
        <p class="small">{progressText}</p>
      </div>
      <button class="secondary" on:click={giveUp} disabled={busy}>Give up this position</button>
    {:else if phase === 'graded' && lastResult}
      <div class="message" class:failed={!lastResult.passed} class:success={lastResult.passed} role="status">
        {#if lastResult.passed}
          <h1>{current?.goal === 'draw' ? 'Held' : current?.goal === 'mate' ? 'Checkmate' : 'Converted'}</h1>
          <p>{current?.goal === 'mate' ? `You mated in ${lastResult.userMoves} moves.` : PASS_TEXT[lastResult.reason] ?? 'Done.'}</p>
        {:else if lastResult.reason === 'stalemate'}
          <h1>Stalemate</h1>
          <p><strong>{lastResult.played}</strong> leaves their king out of check but with no legal move, so it’s a draw.</p>
          {#if lastResult.alternatives?.length}<p>Kept the win: <strong>{lastResult.alternatives.join(', ')}</strong>.</p>{/if}
        {:else if lastResult.reason === 'result_changed'}
          <h1>{current?.goal === 'draw' ? 'That loses' : 'That throws away the win'}</h1>
          <p>You played <strong>{lastResult.played}</strong>.{#if current?.goal === 'mate'} Their king can take your piece, and without it there’s no mate.{/if}</p>
          {#if lastResult.alternatives?.length}<p>{current?.goal === 'draw' ? 'Held the draw' : 'Kept the win'}: <strong>{lastResult.alternatives.join(', ')}</strong>.</p>{/if}
        {:else if lastResult.reason === 'repetition'}
          <h1>Draw by repetition</h1><p>The same position came up three times, which is a draw. Make progress instead of repeating.</p>
        {:else if lastResult.reason === 'resigned'}
          <h1>Position given up</h1><p>It counts as a miss.</p>
        {:else}
          <h1>{MOVE_CAP} moves without finishing</h1><p>{current?.goal === 'mate' ? 'Still winning, but the mate has to come inside the move limit.' : 'Still winning, but it has to be finished inside the move limit.'}</p>
        {/if}
      </div>
      {#if showScore && score && !score.complete && !score.stillPassable}
        <p class="note-inline">A pass is out of reach this time. Finish the rest for practice, or retry with new positions.</p>
      {/if}
      <button class="primary" on:click={nextPosition}>{isLast ? 'See your result →' : 'Next position →'}</button>
    {/if}
  </section>
</div>

<style>
  .arena{width:min(1080px,calc(100% - 32px));margin:0 auto;padding:34px 0 60px;display:grid;grid-template-columns:minmax(0,620px) minmax(290px,380px);gap:34px;align-items:start}
  .board-column{min-width:0}
  .board-square{position:relative;width:100%;aspect-ratio:1;border-radius:8px;overflow:hidden;background:#171612}
  .panel{display:flex;flex-direction:column;gap:14px;padding:22px;border:1px solid #2c2a25;border-radius:18px;background:#151410}
  .head{display:flex;justify-content:space-between;gap:12px;color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.09em;text-transform:uppercase}
  .count{color:#bbb6ae;font-variant-numeric:tabular-nums}
  .pips{display:flex;gap:5px;margin:0;padding:0;list-style:none}
  .pips li{flex:1;height:6px;border-radius:6px;background:#2a2823}
  .pips li.current{background:#5f5b52}
  .pips li.pass,.pips li.done{background:#62db84}
  .pips li.fail{background:#c25454}
  .message{padding:20px;border-radius:14px;background:#1d1c18;border:1px solid #302e28}
  .message h1{margin:0 0 9px;font-size:1.35rem}
  .message p{margin:6px 0;color:#b7b2a9;line-height:1.55}
  .small{font-size:.82rem;color:#7f7b74!important}
  .message.failed{border-color:#6b2d2d;background:#211515;animation:shake .32s ease}
  .message.success{border-color:#2d6b3d;background:#122018;animation:pop .28s ease}
  .skill{display:block;margin-bottom:6px;color:#62db84;font-size:.7rem;font-weight:900;letter-spacing:.08em;text-transform:uppercase}
  .note-inline{margin:0;color:#e8c46a;font-size:.84rem;line-height:1.5}
  .reconnecting{color:#e8c46a!important;font-weight:800}
  .primary,.secondary{box-sizing:border-box;width:100%;border:0;border-radius:11px;padding:13px 16px;font:inherit;font-weight:900;cursor:pointer;text-align:center}
  .primary{background:#62db84;color:#07150a;box-shadow:0 4px 0 #2b7a45}
  .primary:active{transform:translateY(2px);box-shadow:0 2px 0 #2b7a45}
  .secondary{background:#24221e;color:#d1cdc5;border:1px solid #39362f}
  .secondary:disabled{opacity:.5}
  .primary:focus-visible,.secondary:focus-visible{outline:2px solid #f5f3ee;outline-offset:3px}
  /* Same picker as the lesson board. The piece must reset chessground's
     global piece styling (absolute, 12.5% wide), or it escapes its button. */
  .promotion-menu{position:absolute;top:0;width:12.5%;z-index:20;display:flex;flex-direction:column;overflow:hidden;background:#f4f4f4;border-radius:0 0 6px 6px;box-shadow:0 4px 14px rgba(0,0,0,.45)}
  .promotion-menu-bottom{top:auto;bottom:0;flex-direction:column-reverse;border-radius:6px 6px 0 0;box-shadow:0 -4px 14px rgba(0,0,0,.45)}
  .promotion-choice,.promotion-cancel{position:relative;width:100%;aspect-ratio:1;flex:0 0 auto;display:grid;place-items:center;padding:0;border:0;background:#f4f4f4;color:#777;cursor:pointer}
  .promotion-choice:hover,.promotion-choice:focus-visible,.promotion-cancel:hover,.promotion-cancel:focus-visible{background:#dedede;outline:none}
  .promotion-choice piece{position:relative;inset:auto;width:100%;height:100%;display:block;transform:none;background-size:contain;background-position:center;background-repeat:no-repeat;pointer-events:none}
  .promotion-cancel{font:400 2rem/1 'Inter',sans-serif}
  @keyframes pop{0%{transform:scale(.98)}60%{transform:scale(1.01)}}
  @keyframes shake{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
  @media(max-width:760px){.arena{width:min(100% - 20px,520px);padding:12px 0 28px;grid-template-columns:1fr;gap:14px}.panel{padding:16px}.board-square{max-width:calc(100vw - 20px)}}
  @media(prefers-reduced-motion:reduce){.message.failed,.message.success{animation:none}}
</style>
