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
  import { FREE_DAILY_PLAYS } from '$lib/limits';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import { promptSignup } from '$lib/signupPrompt';
  import '$lib/styles/board-theme.css';

  export let data: { courseId: string; lessonId: string; lessonName: string };

  interface PracticePosition { id: string; fen: string; side_to_move: 'white' | 'black' }
  interface SessionResult { position: PracticePosition; success: boolean }
  type Phase = 'intro' | 'loading' | 'playing' | 'failed' | 'converted' | 'summary' | 'unavailable';

  const engine = createTrainerEngine();
  const lessonHref = `/courses/${data.courseId}/${data.lessonId}/learn`;
  const guestKey = 'cc_lucena_practice_day_v1';
  let boardEl: HTMLDivElement | null = null;
  let phase: Phase = 'intro';
  let positions: PracticePosition[] = [];
  let index = 0;
  let results: SessionResult[] = [];
  let userMoves = 0;
  let consecutiveChecks = 0;
  let attacker: 'white' | 'black' = 'white';
  let lastMoveSan = '';
  let failureText = '';
  let statusText = 'Your move.';
  let pendingPromotion: { orig: string; dest: string } | null = null;
  let defenderRetry = false;

  $: current = positions[index];
  $: missed = results.filter((result) => !result.success).map((result) => result.position);
  $: converted = results.filter((result) => result.success).length;

  function utcDay(): string { return new Date().toISOString().slice(0, 10); }

  /** Sessions a guest has started today (stored as "YYYY-MM-DD:count"). */
  function guestStartsToday(): number {
    try {
      const [day, count] = (localStorage.getItem(guestKey) ?? '').split(':');
      return day === utcDay() ? Number(count) || 1 : 0;
    } catch { return 0; }
  }

  function guestCanStart(): boolean {
    return guestStartsToday() < FREE_DAILY_PLAYS;
  }

  function markGuestStart(): void {
    try { localStorage.setItem(guestKey, `${utcDay()}:${guestStartsToday() + 1}`); } catch { /* storage can be unavailable */ }
  }

  function showGuestLimit(): void {
    const tomorrow = new Date();
    tomorrow.setUTCHours(24, 0, 0, 0);
    showPaywall({
      error: 'quota_exceeded', endpoint: 'practice_run:lucena', tier: 'free', used: FREE_DAILY_PLAYS,
      limit: FREE_DAILY_PLAYS, limit_kind: 'daily', reset_at: tomorrow.toISOString(), upgrade_to: 'premium',
    });
  }

  function attackerFor(fen: string): 'white' | 'black' {
    const pawn = new Chess(fen).board().flat().find((piece) => piece?.type === 'p');
    return pawn?.color === 'b' ? 'black' : 'white';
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
    const response = await authedFetch('/api/practice/lucena/session', { method: 'POST' });
    if (!response.ok) { phase = response.status === 429 ? 'intro' : 'unavailable'; return; }
    const payload = await response.json() as { positions: PracticePosition[] };
    positions = payload.positions;
    results = [];
    index = 0;
    if (!$currentUser) markGuestStart();
    await beginPosition();
  }

  async function beginPosition(): Promise<void> {
    const position = positions[index];
    if (!position) { phase = 'summary'; return; }
    attacker = attackerFor(position.fen);
    userMoves = 0;
    consecutiveChecks = 0;
    lastMoveSan = '';
    failureText = '';
    statusText = 'Your move.';
    pendingPromotion = null;
    defenderRetry = false;
    phase = 'playing';
    await tick();
    showPosition(position.fen);
    engine.setOrientation(attacker);
    engine.disableUserMoves();
    if (engine.turn() !== attacker) await playDefenderTurn();
    else engine.enableUserMoves();
  }

  async function tablebase(fen: string): Promise<Response> {
    return authedFetch('/api/practice/lucena/tablebase', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fen, consecutiveChecks }),
    });
  }

  async function playDefenderTurn(existing?: { move: string | null; moveGivesCheck: boolean }): Promise<boolean> {
    statusText = 'Defender is thinking…';
    defenderRetry = false;
    engine.disableUserMoves();
    let reply = existing;
    if (!reply) {
      const response = await tablebase(engine.getFen());
      if (!response.ok) { statusText = 'The defender is temporarily unavailable. Try again.'; defenderRetry = true; return false; }
      reply = await response.json();
    }
    const chosen = reply;
    if (!chosen?.move) { statusText = 'The defender could not find a move. Try again.'; defenderRetry = true; return false; }
    await new Promise((resolve) => setTimeout(resolve, 350));
    const before = engine.getFen();
    if (!engine.applyMoveToGame(chosen.move.slice(0, 2), chosen.move.slice(2, 4), chosen.move[4])) {
      statusText = 'The defender could not play that move. Try again.';
      defenderRetry = true;
      return false;
    }
    engine.syncBoard([chosen.move.slice(0, 2) as any, chosen.move.slice(2, 4) as any]);
    playMoveSound(before, chosen.move.slice(0, 2), chosen.move.slice(2, 4), chosen.move[4]);
    consecutiveChecks = chosen.moveGivesCheck ? consecutiveChecks + 1 : 0;
    statusText = 'Your move.';
    engine.enableUserMoves();
    return true;
  }

  function needsPromotion(orig: string, dest: string): boolean {
    const piece = new Chess(engine.getFen()).get(orig as any);
    return piece?.type === 'p' && (dest[1] === '8' || dest[1] === '1');
  }

  async function onUserMove(orig: string, dest: string): Promise<void> {
    if (phase !== 'playing') { engine.revertToCurrent(); return; }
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
    const before = engine.getFen();
    const preview = new Chess(before);
    let played;
    try { played = preview.move({ from: orig, to: dest, promotion: promotion ?? 'q' }); } catch { played = null; }
    if (!played || !engine.applyMoveToGame(orig, dest, promotion)) { engine.revertToCurrent(); engine.enableUserMoves(); return; }
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(before, orig, dest, promotion);
    lastMoveSan = played.san;
    userMoves += 1;
    statusText = 'Checking your move…';

    const response = await tablebase(engine.getFen());
    if (!response.ok) {
      userMoves -= 1;
      showPosition(before);
      statusText = 'Couldn’t check that move. Please play it again.';
      engine.enableUserMoves();
      return;
    }
    const verdict = await response.json() as { attackerVerdict: string; move: string | null; moveGivesCheck: boolean };
    if (verdict.attackerVerdict !== 'win') {
      await record(false);
      failureText = 'This lets them draw';
      phase = 'failed';
      playSound('fail');
      return;
    }
    if (played.promotion) {
      await record(true);
      phase = 'converted';
      playSound('success');
      return;
    }
    if (userMoves >= 40) {
      await record(false);
      failureText = '40 moves without promoting';
      phase = 'failed';
      playSound('fail');
      return;
    }
    await playDefenderTurn(verdict);
  }

  async function record(success: boolean): Promise<void> {
    if (!current) return;
    if (!results.some((result) => result.position.id === current.id)) {
      results = [...results, { position: current, success }];
    }
    if (!$currentUser) return;
    void authedFetch('/api/practice/lucena/attempt', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        positionId: current.id,
        success,
        failedAtPly: success ? null : userMoves * 2 - (new Chess(current.fen).turn() === attacker[0] ? 1 : 0),
      }),
    });
  }

  function replay(): void { void beginPosition(); }

  function nextPosition(): void {
    index += 1;
    if (index >= positions.length) {
      phase = 'summary';
      promptSignup('mastery-save', 'practice_finished', { delayMs: 1500 });
    }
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
  onDestroy(() => engine.destroy());

  const promotionChoices = [
    { piece: 'q', name: 'queen' }, { piece: 'r', name: 'rook' },
    { piece: 'b', name: 'bishop' }, { piece: 'n', name: 'knight' },
  ];
  $: promotionColor = attacker;
  $: promotionMenuFromTop = pendingPromotion
    ? (attacker === 'white' ? pendingPromotion.dest[1] === '8' : pendingPromotion.dest[1] === '1')
    : true;
  $: promotionMenuStyle = pendingPromotion
    ? `left: ${(attacker === 'white' ? 'abcdefgh'.indexOf(pendingPromotion.dest[0]) : 7 - 'abcdefgh'.indexOf(pendingPromotion.dest[0])) * 12.5}%;`
    : '';
</script>

<svelte:head><title>Practise Lucena — ConvertChess</title></svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} mobileTitle="Practise Lucena" mobileBackHref={lessonHref} />
  <main class="arena">
    <section class="board-column" aria-label="Lucena position">
      <div class="board-square" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
        <Board bind:el={boardEl} success={phase === 'converted'} failed={phase === 'failed'} />
        {#if pendingPromotion}
          <div class="promotion-menu cg-wrap" class:promotion-menu-bottom={!promotionMenuFromTop} style={promotionMenuStyle} aria-label="Choose promotion piece">
            {#each promotionChoices as choice}
              <button type="button" class="promotion-choice" aria-label={`Promote to ${choice.name}`} on:click={() => choosePromotion(choice.piece)}>
                <piece class={choice.name} class:white={promotionColor === 'white'} class:black={promotionColor === 'black'} aria-hidden="true"></piece>
              </button>
            {/each}
            <button type="button" class="promotion-cancel" aria-label="Cancel promotion" on:click={cancelPromotion}>×</button>
          </div>
        {/if}
      </div>
    </section>

    <section class="panel">
      <div class="head"><span>Lucena · Practise</span>{#if positions.length && phase !== 'intro'}<strong>{Math.min(index + 1, positions.length)} / {positions.length}</strong>{/if}</div>
      <div class="mode-switch"><a href={lessonHref}>Learn</a><span aria-current="page">Practise</span></div>

      {#if phase === 'intro'}
        <div class="message"><h1>Convert the Lucena</h1><p>Play five winning positions against a tablebase defender. No hints, arrows or timer. Promote while keeping the win.</p><p class="small">Free accounts and guests get {FREE_DAILY_PLAYS} sessions a day. Premium is unlimited.</p></div>
        <button class="primary" on:click={startSession}>Start session →</button>
      {:else if phase === 'loading'}
        <div class="message"><h1>Preparing positions…</h1></div>
      {:else if phase === 'unavailable'}
        <div class="message"><h1>Practise is temporarily unavailable</h1><p>There aren’t enough approved Lucena positions yet, or the service could not load them.</p></div>
        <a class="primary link" href={lessonHref}>Back to the lesson</a>
      {:else if phase === 'playing'}
        <div class="message"><h1>Convert to a win</h1><p>{statusText}</p><p class="small">Move {userMoves + 1} of 40</p></div>
        {#if defenderRetry}<button class="primary" on:click={() => playDefenderTurn()}>Retry defender →</button>{/if}
      {:else if phase === 'failed'}
        <div class="message failed"><h1>{failureText}</h1>{#if lastMoveSan}<p>You played <strong>{lastMoveSan}</strong>. The position is shown on the board.</p>{/if}</div>
        <button class="primary" on:click={replay}>Replay position →</button>
      {:else if phase === 'converted'}
        <div class="message success"><h1>Converted</h1><p>The pawn promoted and the position is still won.</p></div>
        <button class="primary" on:click={nextPosition}>{index + 1 === positions.length ? 'See results →' : 'Next position →'}</button>
      {:else if phase === 'summary'}
        <div class="message summary"><h1>{converted} / {results.length} converted</h1>
          {#if missed.length}<p>Missed positions:</p><ul>{#each missed as position}<li>{position.id}</li>{/each}</ul>{:else}<p>Every position was converted first time.</p>{/if}
          {#if !$currentUser}<p class="guest">Sign up to save your Lucena progress across devices.</p>{/if}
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
  .page{min-height:100vh;background:#0b0b09;color:#eeeae3;font-family:Inter,sans-serif}.arena{width:min(1080px,calc(100% - 32px));margin:0 auto;padding:34px 0 60px;display:grid;grid-template-columns:minmax(0,620px) minmax(290px,380px);gap:34px;align-items:start}.board-square{position:relative;width:100%;aspect-ratio:1;border-radius:8px;overflow:hidden;background:#171612}.panel{display:flex;flex-direction:column;gap:16px;padding:22px;border:1px solid #2c2a25;border-radius:18px;background:#151410}.head{display:flex;justify-content:space-between;gap:12px;color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.09em;text-transform:uppercase}.head strong{color:#bbb6ae;font-variant-numeric:tabular-nums}.mode-switch{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px;border:1px solid #34322e;border-radius:12px;background:#1d1c19}.mode-switch a,.mode-switch span{padding:9px 12px;border-radius:8px;color:#918e87;font-size:.84rem;font-weight:850;text-align:center;text-decoration:none}.mode-switch span{color:#07150a;background:#62db84}.message{padding:20px;border-radius:14px;background:#1d1c18;border:1px solid #302e28}.message h1{margin:0 0 9px;font-size:1.35rem}.message p{margin:6px 0;color:#b7b2a9;line-height:1.55}.message .small{font-size:.82rem;color:#7f7b74}.message.failed{border-color:#6b2d2d;background:#211515}.message.success{border-color:#2d6b3d;background:#122018}.message ul{margin:8px 0 0;padding-left:20px;color:#aaa69e}.guest{margin-top:14px!important;color:#82d99a!important}.primary,.secondary{box-sizing:border-box;width:100%;border:0;border-radius:11px;padding:13px 16px;font:inherit;font-weight:900;cursor:pointer;text-align:center}.primary{background:#62db84;color:#07150a}.secondary{background:#24221e;color:#d1cdc5;border:1px solid #39362f}.link{display:block;text-decoration:none}.actions{display:flex;flex-direction:column;gap:9px}.promotion-menu{position:absolute;top:0;width:12.5%;z-index:20;display:flex;flex-direction:column;overflow:hidden;background:#f4f4f4;border-radius:0 0 6px 6px;box-shadow:0 4px 14px rgba(0,0,0,.45)}.promotion-menu-bottom{top:auto;bottom:0;flex-direction:column-reverse;border-radius:6px 6px 0 0;box-shadow:0 -4px 14px rgba(0,0,0,.45)}.promotion-choice,.promotion-cancel{position:relative;width:100%;aspect-ratio:1;flex:0 0 auto;display:grid;place-items:center;padding:0;border:0;background:#f4f4f4;color:#777;cursor:pointer}.promotion-choice:hover,.promotion-choice:focus-visible,.promotion-cancel:hover,.promotion-cancel:focus-visible{background:#dedede;outline:none}.promotion-choice piece{position:relative;inset:auto;width:100%;height:100%;display:block;transform:none;background-size:contain;background-position:center;background-repeat:no-repeat;pointer-events:none}.promotion-cancel{font:400 2rem/1 'Inter',sans-serif}.board-column{min-width:0}
  @media(max-width:760px){.arena{width:min(100% - 20px,520px);padding:16px 0 36px;grid-template-columns:1fr;gap:16px}.panel{order:1;padding:16px}.board-column{order:2}.board-square{max-width:calc(100vw - 20px)}}
  /* Phones: one square-wide column gave ~36px buttons down five squares of
     the board. A row of thumb-sized buttons along the promoting edge instead. */
  @media (max-width: 640px){.promotion-menu,.promotion-menu-bottom{left:50%!important;transform:translateX(-50%);width:auto;flex-direction:row;border-radius:0 0 10px 10px}.promotion-menu-bottom{border-radius:10px 10px 0 0}.promotion-choice,.promotion-cancel{width:52px;height:52px}}
</style>
