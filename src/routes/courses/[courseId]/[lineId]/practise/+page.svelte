<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { Chess } from 'chess.js';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { authedFetch } from '$lib/authedFetch';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { showPaywall } from '$lib/stores/paywall';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { AbortedError, fetchWithReconnect } from '$lib/practice/retry';
  import { DRAW_HOLD_MOVES, MOVE_CAP, type FailReason, type PassReason } from '$lib/practice/finish';
  import type { TurnResult } from '$lib/practice/turn';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  export let data: {
    courseId: string;
    lessonId: string;
    lessonName: string;
    theme: { id: string; name: string; goal: 'win' | 'draw'; brief: string };
  };

  interface PracticePosition { id: string; fen: string; theme: string; sideToPlay: 'white' | 'black' }
  interface SessionResult { position: PracticePosition; success: boolean }
  type Phase = 'intro' | 'loading' | 'playing' | 'failed' | 'passed' | 'summary' | 'unavailable';

  const engine = createTrainerEngine();
  const theme = data.theme;
  const lessonHref = `/courses/${data.courseId}/${data.lessonId}/learn`;
  const guestKey = `cc_${theme.id}_practice_day_v1`;
  const goalVerb = theme.goal === 'win' ? 'Convert' : 'Hold';
  let boardEl: HTMLDivElement | null = null;
  let phase: Phase = 'intro';
  let positions: PracticePosition[] = [];
  let index = 0;
  let results: SessionResult[] = [];
  let moves: string[] = [];
  let userMoves = 0;
  let statusText = 'Your move.';
  let failure: { reason: FailReason; played: string; alternatives: string[] } | null = null;
  let passReason: PassReason | null = null;
  let pendingPromotion: { orig: string; dest: string } | null = null;
  let reconnecting = false;
  let reconnectAttempt = 0;
  let turnAbort: AbortController | null = null;

  $: current = positions[index];
  $: sideToPlay = current?.sideToPlay ?? 'white';
  $: missed = results.filter((result) => !result.success).map((result) => result.position);
  $: passedCount = results.filter((result) => result.success).length;
  $: progressText = theme.goal === 'draw'
    ? `Held ${userMoves} of ${DRAW_HOLD_MOVES} moves`
    : `Move ${Math.min(userMoves + 1, MOVE_CAP)} of ${MOVE_CAP}`;

  const PASS_TEXT: Record<PassReason, string> = {
    promoted: 'The pawn promoted and the position is still won.',
    checkmate: 'Checkmate.',
    rook_won: 'Their rook is gone and the win is safe.',
    held: `You held the draw for ${DRAW_HOLD_MOVES} moves.`,
    theoretical_draw: 'The attack has run out. It’s a dead draw.',
  };

  function utcDay(): string { return new Date().toISOString().slice(0, 10); }

  function guestCanStart(): boolean {
    try { return localStorage.getItem(guestKey) !== utcDay(); } catch { return true; }
  }

  function markGuestStart(): void {
    try { localStorage.setItem(guestKey, utcDay()); } catch { /* storage can be unavailable */ }
  }

  function showGuestLimit(): void {
    const tomorrow = new Date();
    tomorrow.setUTCHours(24, 0, 0, 0);
    showPaywall({
      error: 'quota_exceeded', endpoint: `practice_run:${theme.id}`, tier: 'free', used: 1,
      limit: 1, limit_kind: 'daily', reset_at: tomorrow.toISOString(), upgrade_to: 'premium',
    });
  }

  function showPosition(fen: string): void {
    engine.loadFen(fen);
    engine.setAutoArrowsAndSquares([], []);
    engine.syncBoard();
  }

  async function startSession(): Promise<void> {
    unlockAudio();
    if (!$currentUser && !guestCanStart()) { showGuestLimit(); return; }
    phase = 'loading';
    const response = await authedFetch('/api/practice/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ theme: theme.id }),
    }).catch(() => null);
    if (!response?.ok) { phase = response?.status === 429 ? 'intro' : 'unavailable'; return; }
    const payload = await response.json() as { positions: PracticePosition[] };
    positions = payload.positions;
    results = [];
    index = 0;
    if (!$currentUser) markGuestStart();
    await beginPosition();
  }

  /**
   * Ask the server to judge `list` and reply. Pauses in a "reconnecting"
   * state and retries with backoff while the tablebase is unreachable: the
   * computer never guesses a move.
   */
  async function requestTurn(position: PracticePosition, list: string[]): Promise<TurnResult | null> {
    turnAbort?.abort();
    const controller = new AbortController();
    turnAbort = controller;
    try {
      const response = await fetchWithReconnect(
        () => fetch('/api/practice/turn', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ positionId: position.id, moves: list }),
          signal: controller.signal,
        }),
        {
          signal: controller.signal,
          onRetry: (attempt) => { reconnecting = true; reconnectAttempt = attempt; },
          onRecovered: () => { reconnecting = false; reconnectAttempt = 0; },
        },
      );
      reconnecting = false;
      if (!response.ok) return null;
      return await response.json() as TurnResult;
    } catch (cause) {
      if (cause instanceof AbortedError) return null;
      throw cause;
    } finally {
      if (turnAbort === controller) turnAbort = null;
    }
  }

  async function beginPosition(): Promise<void> {
    const position = positions[index];
    if (!position) { phase = 'summary'; return; }
    moves = [];
    userMoves = 0;
    failure = null;
    passReason = null;
    pendingPromotion = null;
    reconnecting = false;
    statusText = 'Your move.';
    phase = 'playing';
    await tick();
    showPosition(position.fen);
    engine.setOrientation(position.sideToPlay);
    engine.disableUserMoves();
    const learnerToMove = new Chess(position.fen).turn() === position.sideToPlay[0];
    if (!learnerToMove) statusText = 'Opponent is thinking…';
    // Learner to move: this just prefetches the position. Otherwise the
    // computer plays first.
    const result = await requestTurn(position, []);
    if (positions[index] !== position || phase !== 'playing') return;
    if (!result) { phase = 'unavailable'; return; }
    await handleTurn(position, result);
  }

  async function handleTurn(position: PracticePosition, result: TurnResult): Promise<void> {
    userMoves = result.userMoves;
    if (result.status === 'fail') {
      failure = { reason: result.reason, played: result.played, alternatives: result.alternatives };
      await record(position, false);
      phase = 'failed';
      playSound('fail');
      return;
    }
    if (result.status !== 'ready' && result.reply) await showReply(result.reply.uci);
    if (result.status === 'pass') {
      passReason = result.reason;
      await record(position, true);
      phase = 'passed';
      playSound('success');
      return;
    }
    statusText = 'Your move.';
    engine.enableUserMoves();
  }

  async function showReply(uci: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const before = engine.getFen();
    const [from, to, promotion] = [uci.slice(0, 2), uci.slice(2, 4), uci[4]];
    if (!engine.applyMoveToGame(from, to, promotion)) return;
    moves = [...moves, uci];
    engine.syncBoard([from as any, to as any]);
    playMoveSound(before, from, to, promotion);
  }

  function needsPromotion(orig: string, dest: string): boolean {
    const piece = new Chess(engine.getFen()).get(orig as any);
    return piece?.type === 'p' && (dest[1] === '8' || dest[1] === '1');
  }

  async function onUserMove(orig: string, dest: string): Promise<void> {
    if (phase !== 'playing') return;
    unlockAudio();
    engine.disableUserMoves();
    if (needsPromotion(orig, dest)) {
      engine.revertToCurrent();
      pendingPromotion = { orig, dest };
      return;
    }
    await finishUserMove(orig, dest, undefined);
  }

  async function choosePromotion(piece: string): Promise<void> {
    const move = pendingPromotion;
    if (!move) return;
    pendingPromotion = null;
    await finishUserMove(move.orig, move.dest, piece);
  }

  function cancelPromotion(): void {
    pendingPromotion = null;
    engine.enableUserMoves();
  }

  async function finishUserMove(orig: string, dest: string, promotion: string | undefined): Promise<void> {
    const position = current;
    if (!position) return;
    const before = engine.getFen();
    if (!engine.applyMoveToGame(orig, dest, promotion)) { engine.revertToCurrent(); engine.enableUserMoves(); return; }
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(before, orig, dest, promotion);
    const played = [...moves, `${orig}${dest}${promotion ?? ''}`];
    moves = played;
    statusText = 'Checking your move…';

    const result = await requestTurn(position, played);
    if (positions[index] !== position || phase !== 'playing') return;
    if (!result) {
      // A 4xx: the server rejected the move list. Put the move back.
      moves = played.slice(0, -1);
      showPosition(before);
      statusText = 'That move couldn’t be checked. Please play it again.';
      engine.enableUserMoves();
      return;
    }
    await handleTurn(position, result);
  }

  async function record(position: PracticePosition, success: boolean): Promise<void> {
    if (!results.some((result) => result.position.id === position.id)) {
      results = [...results, { position, success }];
    }
    if (!$currentUser) return;
    const learnerFirst = new Chess(position.fen).turn() === position.sideToPlay[0];
    void authedFetch('/api/practice/attempt', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        positionId: position.id,
        success,
        failedAtPly: success ? null : userMoves * 2 - (learnerFirst ? 1 : 0),
      }),
    }).catch(() => { /* Progress is best-effort; the session result stands. */ });
  }

  function replay(): void { void beginPosition(); }

  function nextPosition(): void {
    index += 1;
    if (index >= positions.length) phase = 'summary';
    else void beginPosition();
  }

  function retryMissed(): void {
    positions = missed;
    results = [];
    index = 0;
    void beginPosition();
  }

  onMount(() => {
    if (!boardEl) return;
    engine.mount(boardEl, (orig, dest) => void onUserMove(orig, dest));
    engine.setPremoveEnabled(false);
  });
  onDestroy(() => {
    turnAbort?.abort();
    engine.destroy();
  });

  const promotionChoices = [
    { piece: 'q', name: 'queen' }, { piece: 'r', name: 'rook' },
    { piece: 'b', name: 'bishop' }, { piece: 'n', name: 'knight' },
  ];
  $: promotionMenuFromTop = pendingPromotion
    ? (sideToPlay === 'white' ? pendingPromotion.dest[1] === '8' : pendingPromotion.dest[1] === '1')
    : true;
  $: promotionMenuStyle = pendingPromotion
    ? `left: ${(sideToPlay === 'white' ? 'abcdefgh'.indexOf(pendingPromotion.dest[0]) : 7 - 'abcdefgh'.indexOf(pendingPromotion.dest[0])) * 12.5}%;`
    : '';
  $: failTitle = failure?.reason === 'move_cap'
    ? `${MOVE_CAP} moves without finishing`
    : theme.goal === 'win' ? 'That lets them draw' : 'That loses';
</script>

<svelte:head><title>Practise {theme.name} — ConvertChess</title></svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} mobileTitle={`Practise ${theme.name}`} mobileBackHref={lessonHref} />
  <main class="arena">
    <section class="board-column" aria-label={`${theme.name} position`}>
      <div class="board-square" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
        <Board bind:el={boardEl} success={phase === 'passed'} failed={phase === 'failed'} />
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
      <div class="head"><span>{theme.name} · Practise</span>{#if positions.length && phase !== 'intro'}<strong>{Math.min(index + 1, positions.length)} / {positions.length}</strong>{/if}</div>
      <div class="mode-switch"><a href={lessonHref}>Learn</a><span aria-current="page">Practise</span></div>

      {#if phase === 'intro'}
        <div class="message"><h1>{goalVerb} the {theme.name}</h1><p>{theme.brief}</p><p>Five positions against a tablebase opponent. No hints, arrows or timer.</p><p class="small">Free accounts and guests get one session a day. Premium is unlimited.</p></div>
        <button class="primary" on:click={startSession}>Start session →</button>
      {:else if phase === 'loading'}
        <div class="message"><h1>Preparing positions…</h1></div>
      {:else if phase === 'unavailable'}
        <div class="message"><h1>Practise is temporarily unavailable</h1><p>There aren’t enough approved {theme.name} positions yet, or the service could not load them.</p></div>
        <a class="primary link" href={lessonHref}>Back to the lesson</a>
      {:else if phase === 'playing'}
        <div class="message">
          <h1>{theme.goal === 'win' ? 'Convert to a win' : 'Hold the draw'}</h1>
          {#if reconnecting}
            <p class="reconnecting" role="status">Reconnecting… (attempt {reconnectAttempt})</p>
            <p class="small">The opponent only plays moves the tablebase has checked, so it waits rather than guessing.</p>
          {:else}
            <p>{statusText}</p>
          {/if}
          <p class="small">You play {sideToPlay}. {progressText}</p>
        </div>
      {:else if phase === 'failed' && failure}
        <div class="message failed">
          <h1>{failTitle}</h1>
          {#if failure.reason === 'result_changed'}
            <p>You played <strong>{failure.played}</strong>. The position is shown on the board.</p>
            {#if failure.alternatives.length}
              <p>{failure.alternatives.length === 1 ? 'This move' : 'These moves'} {theme.goal === 'win' ? 'kept the win' : 'held the draw'}: <strong>{failure.alternatives.join(', ')}</strong>.</p>
            {/if}
          {:else}
            <p>{theme.goal === 'win' ? 'The position is still won, but it has to be finished inside the move limit.' : 'You ran out of moves.'}</p>
          {/if}
        </div>
        <div class="actions">
          <button class="primary" on:click={replay}>Replay position →</button>
          <button class="secondary" on:click={nextPosition}>{index + 1 === positions.length ? 'See results' : 'Skip to next'}</button>
        </div>
      {:else if phase === 'passed' && passReason}
        <div class="message success"><h1>{theme.goal === 'win' ? 'Converted' : 'Held'}</h1><p>{PASS_TEXT[passReason]}</p></div>
        <button class="primary" on:click={nextPosition}>{index + 1 === positions.length ? 'See results →' : 'Next position →'}</button>
      {:else if phase === 'summary'}
        <div class="message summary"><h1>{passedCount} / {results.length} {theme.goal === 'win' ? 'converted' : 'held'}</h1>
          {#if missed.length}<p>{missed.length} position{missed.length === 1 ? '' : 's'} to try again.</p>{:else}<p>Every position done first time.</p>{/if}
          {#if !$currentUser}<p class="guest">Sign up to save your {theme.name} progress across devices.</p>{/if}
        </div>
        <div class="actions">
          {#if missed.length}<button class="primary" on:click={retryMissed}>Retry missed →</button>{/if}
          {#if !$currentUser}<button class="secondary" on:click={() => showSignInModal()}>Sign up to save progress</button>{/if}
          <a class="secondary link" href={lessonHref}>Back to the lesson</a>
        </div>
      {/if}
    </section>
  </main>
</div>

<style>
  .page{min-height:100vh;background:#0b0b09;color:#eeeae3;font-family:Inter,sans-serif}.arena{width:min(1080px,calc(100% - 32px));margin:0 auto;padding:34px 0 60px;display:grid;grid-template-columns:minmax(0,620px) minmax(290px,380px);gap:34px;align-items:start}.board-square{position:relative;width:100%;aspect-ratio:1;border-radius:8px;overflow:hidden;background:#171612}.panel{display:flex;flex-direction:column;gap:16px;padding:22px;border:1px solid #2c2a25;border-radius:18px;background:#151410}.head{display:flex;justify-content:space-between;gap:12px;color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.09em;text-transform:uppercase}.head strong{color:#bbb6ae;font-variant-numeric:tabular-nums}.mode-switch{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px;border:1px solid #34322e;border-radius:12px;background:#1d1c19}.mode-switch a,.mode-switch span{padding:9px 12px;border-radius:8px;color:#918e87;font-size:.84rem;font-weight:850;text-align:center;text-decoration:none}.mode-switch span{color:#07150a;background:#62db84}.message{padding:20px;border-radius:14px;background:#1d1c18;border:1px solid #302e28}.message h1{margin:0 0 9px;font-size:1.35rem}.message p{margin:6px 0;color:#b7b2a9;line-height:1.55}.message .small{font-size:.82rem;color:#7f7b74}.message.failed{border-color:#6b2d2d;background:#211515}.message.success{border-color:#2d6b3d;background:#122018}.reconnecting{color:#e8c46a!important;font-weight:800}.guest{margin-top:14px!important;color:#82d99a!important}.primary,.secondary{box-sizing:border-box;width:100%;border:0;border-radius:11px;padding:13px 16px;font:inherit;font-weight:900;cursor:pointer;text-align:center}.primary{background:#62db84;color:#07150a}.secondary{background:#24221e;color:#d1cdc5;border:1px solid #39362f}.link{display:block;text-decoration:none}.actions{display:flex;flex-direction:column;gap:9px}.promotion-menu{position:absolute;top:0;width:12.5%;z-index:20;display:flex;flex-direction:column;background:#eee}.promotion-menu-bottom{top:auto;bottom:0;flex-direction:column-reverse}.promotion-choice,.promotion-cancel{width:100%;aspect-ratio:1;border:0;background:#eee;cursor:pointer}.promotion-choice piece{display:block;width:100%;height:100%;background-size:cover}.promotion-cancel{aspect-ratio:auto;padding:5px;background:#25231f;color:#fff}.board-column{min-width:0}
  @media(max-width:760px){.arena{width:min(100% - 20px,520px);padding:16px 0 36px;grid-template-columns:1fr;gap:16px}.panel{padding:16px}.board-square{max-width:calc(100vw - 20px)}}
</style>
