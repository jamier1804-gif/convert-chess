<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { Chess } from 'chess.js';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { authedFetch } from '$lib/authedFetch';
  import { authLoading, currentUser, showSignInModal } from '$lib/stores/auth';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { track } from '$lib/analytics';
  import { claimGuestLevelsOnce } from '$lib/levelClaim';
  import { AbortedError, fetchWithReconnect } from '$lib/practice/retry';
  import { DRAW_HOLD_MOVES, MOVE_CAP } from '$lib/practice/finish';
  import type { TurnResult } from '$lib/practice/turn';
  import type { ExamPositionResult, ExamScore, SkillScore } from '$lib/exam';
  import { EXAM_PASS_MARK, EXAM_SIZE, LEVEL_DISCLAIMER } from '$lib/levels';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  interface SkillInfo { id: string; name: string; lessons: { title: string; href: string }[] }
  export let data: {
    level: {
      id: number; label: string; name: string; examLive: boolean;
      plan: { theme: string; skillId: string; count: number }[];
      skills: SkillInfo[];
    };
  };

  interface ExamPosition {
    index: number; id: string; fen: string; sideToPlay: 'white' | 'black';
    goal: 'win' | 'draw' | 'mate' | 'promote' | 'win-pawn'; theme: string; skillId: string;
  }
  type Phase = 'intro' | 'loading' | 'playing' | 'graded' | 'summary' | 'unavailable';

  const level = data.level;
  const storageKey = `cc_level_exam_${level.id}`;
  const engine = createTrainerEngine();
  let boardEl: HTMLDivElement | null = null;
  let phase: Phase = 'intro';
  let examId: string | null = null;
  let positions: ExamPosition[] = [];
  let results: (ExamPositionResult | null)[] = [];
  let index = 0;
  let moves: string[] = [];
  let userMoves = 0;
  let statusText = 'Your move.';
  let lastResult: ExamPositionResult | null = null;
  let score: ExamScore | null = null;
  let skills: SkillScore[] | null = null;
  let pendingPromotion: { orig: string; dest: string } | null = null;
  let reconnecting = false;
  let reconnectAttempt = 0;
  let turnAbort: AbortController | null = null;
  let busy = false;

  $: current = positions[index];
  $: sideToPlay = current?.sideToPlay ?? 'white';
  $: passedSoFar = results.filter((result) => result?.passed).length;
  $: gradedSoFar = results.filter(Boolean).length;
  $: skillName = (id: string) => level.skills.find((skill) => skill.id === id)?.name ?? id;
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

  function remember(id: string | null) {
    try { if (id) localStorage.setItem(storageKey, id); else localStorage.removeItem(storageKey); } catch { /* optional */ }
  }

  async function resume(id: string) {
    const response = await authedFetch(`/api/levels/exam/${id}`, { cache: 'no-store' }).catch(() => null);
    if (!response?.ok) { remember(null); return; }
    const body = await response.json() as { examId: string; positions: ExamPosition[]; results: (ExamPositionResult | null)[]; finished: boolean };
    if (body.finished) { remember(null); return; }
    examId = body.examId;
    positions = body.positions;
    results = body.results;
    index = Math.max(0, results.findIndex((result) => !result));
    await beginPosition();
  }

  async function startExam() {
    unlockAudio();
    phase = 'loading';
    const response = await authedFetch(`/api/levels/${level.id}/exam`, { method: 'POST' }).catch(() => null);
    if (!response?.ok) {
      // 429 opens the paywall (via authedFetch); stay on the intro.
      phase = response?.status === 429 ? 'intro' : 'unavailable';
      return;
    }
    const body = await response.json() as { examId: string; positions: ExamPosition[] };
    examId = body.examId;
    positions = body.positions;
    results = positions.map(() => null);
    score = null;
    skills = null;
    index = 0;
    remember(examId);
    track('level_exam_started', { level: level.id });
    await beginPosition();
  }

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
        () => authedFetch(`/api/levels/exam/${examId}/turn`, {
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
    if (!position) { phase = 'summary'; return; }
    moves = [];
    userMoves = 0;
    lastResult = null;
    pendingPromotion = null;
    statusText = 'Your move.';
    phase = 'playing';
    await tick();
    showPosition(position.fen);
    engine.setOrientation(position.sideToPlay);
    engine.disableUserMoves();
    if (new Chess(position.fen).turn() !== position.sideToPlay[0]) statusText = 'Opponent is thinking…';
    const reply = await requestTurn({ index, moves: [] });
    if (positions[index] !== position || phase !== 'playing') return;
    await handle(position, reply);
  }

  async function handle(position: ExamPosition, reply: any) {
    if (!reply || reply.error) {
      if (reply?.error === 409) { await resume(examId!); return; }
      phase = 'unavailable';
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
      phase = 'graded';
      playSound(reply.result.passed ? 'success' : 'fail');
      if (score?.complete) {
        remember(null);
        track('level_exam_finished', { level: level.id, score: score.score, passed: score.passed, perfect: score.perfect });
      }
      return;
    }
    statusText = 'Your move.';
    engine.enableUserMoves();
  }

  async function showReply(uci: string) {
    // A beat so the reply reads as a move, not a jump. Kept short: the
    // server round trip already takes a moment.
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
    await handle(position, reply);
  }

  async function resign() {
    if (busy || phase !== 'playing' || !current) return;
    busy = true;
    engine.disableUserMoves();
    const position = current;
    const reply = await requestTurn({ index, resign: true });
    busy = false;
    if (positions[index] !== position) return;
    await handle(position, reply);
  }

  function nextPosition() {
    index += 1;
    if (index >= positions.length || score?.complete) { phase = 'summary'; return; }
    void beginPosition();
  }

  function retry() {
    examId = null;
    positions = [];
    phase = 'intro';
    void startExam();
  }

  onMount(() => {
    if (boardEl) {
      engine.mount(boardEl, (orig, dest) => void onUserMove(orig, dest));
      engine.setPremoveEnabled(false);
    }
    let saved: string | null = null;
    try { saved = localStorage.getItem(storageKey); } catch { /* optional */ }
    if (saved && level.examLive) void resume(saved);
  });
  onDestroy(() => { turnAbort?.abort(); engine.destroy(); });

  $: if (!$authLoading && $currentUser && phase === 'summary') void claimGuestLevelsOnce($currentUser.id);

  const promotionChoices = [
    { piece: 'q', name: 'queen' }, { piece: 'r', name: 'rook' },
    { piece: 'b', name: 'bishop' }, { piece: 'n', name: 'knight' },
  ];
  $: promotionMenuFromTop = pendingPromotion
    ? (sideToPlay === 'white' ? pendingPromotion.dest[1] === '8' : pendingPromotion.dest[1] === '1') : true;
  $: promotionMenuStyle = pendingPromotion
    ? `left: ${(sideToPlay === 'white' ? 'abcdefgh'.indexOf(pendingPromotion.dest[0]) : 7 - 'abcdefgh'.indexOf(pendingPromotion.dest[0])) * 12.5}%;` : '';
  $: goalText = current ? `${current.sideToPlay === 'white' ? 'White' : 'Black'} to ${GOAL_TEXT[current.goal]}` : '';
  $: weakSkills = (skills ?? []).filter((entry) => entry.passed < entry.total);
</script>

<svelte:head><title>Level {level.label} exam — ConvertChess</title></svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} mobileTitle={`Level ${level.label} exam`} mobileBackHref="/levels" />
  <main class="arena">
    <section class="board-column" aria-label="Exam position">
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
        <span>Level {level.label} exam</span>
        {#if positions.length && phase !== 'intro'}<strong>{passedSoFar} / {gradedSoFar} · {Math.min(index + 1, positions.length)} of {positions.length}</strong>{/if}
      </div>

      {#if !level.examLive}
        <div class="message"><h1>Exam coming soon</h1><p>The Level {level.label} exam isn’t ready yet. Prepare with the lessons for {level.name}.</p></div>
        <a class="primary link" href={`/levels#level-${level.id}`}>Back to the ladder</a>
      {:else if phase === 'intro'}
        <div class="message">
          <h1>{level.name}</h1>
          <p>{EXAM_SIZE} positions against an opponent that never makes a mistake. Win or hold each one. Get {EXAM_PASS_MARK} to pass, all {EXAM_SIZE} for gold.</p>
          <ul class="plan">
            {#each level.plan as slot}<li>{slot.count} × {skillName(slot.skillId)}</li>{/each}
          </ul>
          <p class="small">No hints and no takebacks. One move that throws the result away ends that position. Free players get one exam a day.</p>
        </div>
        <button class="primary" on:click={startExam}>Start the exam →</button>
        <a class="secondary link" href={`/levels#level-${level.id}`}>Prepare first</a>
      {:else if phase === 'loading'}
        <div class="message"><h1>Dealing your positions…</h1></div>
      {:else if phase === 'unavailable'}
        <div class="message"><h1>The exam is temporarily unavailable</h1><p>We couldn’t load the exam right now. Please try again in a minute.</p></div>
        <a class="primary link" href="/levels">Back to the ladder</a>
      {:else if phase === 'playing' && current}
        <div class="message">
          <span class="skill">{skillName(current.skillId)}</span>
          <h1>{goalText}</h1>
          {#if reconnecting}
            <p class="reconnecting" role="status">Reconnecting… (attempt {reconnectAttempt})</p>
            <p class="small">Your opponent only plays moves the tablebase has checked, so it waits rather than guessing.</p>
          {:else}
            <p>{statusText}</p>
          {/if}
          <p class="small">{progressText}</p>
        </div>
        <button class="secondary" on:click={resign} disabled={busy}>Give up this position</button>
      {:else if phase === 'graded' && lastResult}
        <div class="message" class:failed={!lastResult.passed} class:success={lastResult.passed}>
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
        {#if score && !score.complete && !score.stillPassable}<p class="note-inline">A pass is out of reach this time. Finish the rest for practice, or retry with new positions.</p>{/if}
        <button class="primary" on:click={nextPosition}>{score?.complete ? 'See your result →' : 'Next position →'}</button>
      {:else if phase === 'summary' && score}
        <div class="message summary" class:success={score.passed}>
          <span class="skill">Level {level.label} · {level.name}</span>
          <h1>{score.perfect ? `Gold: ${score.score}/${score.total}` : score.passed ? `Passed: ${score.score}/${score.total}` : `${score.score}/${score.total}. Not yet`}</h1>
          <p>{score.passed ? `Your ConvertChess Endgame Level is ${level.label}.` : `You need ${EXAM_PASS_MARK} to pass.`}</p>
          {#if skills}
            <ul class="breakdown">
              {#each skills as entry}
                <li class:weak={entry.passed < entry.total}><span>{skillName(entry.skillId)}</span><strong>{entry.passed}/{entry.total}</strong></li>
              {/each}
            </ul>
          {/if}
          {#if weakSkills.length}
            <p class="small">Work on:</p>
            <ul class="lessons">
              {#each weakSkills as entry}
                {#each level.skills.find((skill) => skill.id === entry.skillId)?.lessons ?? [] as lesson}
                  <li><a href={lesson.href}>{lesson.title} →</a></li>
                {/each}
              {/each}
            </ul>
          {/if}
          {#if !$currentUser}<p class="guest">Sign up to keep your level and track your progress.</p>{/if}
        </div>
        <div class="actions">
          {#if !$currentUser}<button class="primary" on:click={() => showSignInModal()}>Save my level</button>{/if}
          <button class={$currentUser ? 'primary' : 'secondary'} on:click={retry}>Retry with new positions</button>
          <a class="secondary link" href="/levels">Back to the ladder</a>
        </div>
        <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
      {/if}
    </section>
  </main>
</div>

<style>
  .page{min-height:100vh;background:#0b0b09;color:#eeeae3;font-family:Inter,sans-serif}.arena{width:min(1080px,calc(100% - 32px));margin:0 auto;padding:34px 0 60px;display:grid;grid-template-columns:minmax(0,620px) minmax(290px,380px);gap:34px;align-items:start}.board-square{position:relative;width:100%;aspect-ratio:1;border-radius:8px;overflow:hidden;background:#171612}.panel{display:flex;flex-direction:column;gap:14px;padding:22px;border:1px solid #2c2a25;border-radius:18px;background:#151410}.head{display:flex;justify-content:space-between;gap:12px;color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.09em;text-transform:uppercase}.head strong{color:#bbb6ae;font-variant-numeric:tabular-nums}.message{padding:20px;border-radius:14px;background:#1d1c18;border:1px solid #302e28}.message h1{margin:0 0 9px;font-size:1.35rem}.message p{margin:6px 0;color:#b7b2a9;line-height:1.55}.message .small,.small{font-size:.82rem;color:#7f7b74}.message.failed{border-color:#6b2d2d;background:#211515}.message.success{border-color:#2d6b3d;background:#122018}.skill{display:block;margin-bottom:6px;color:#62db84;font-size:.7rem;font-weight:900;letter-spacing:.08em;text-transform:uppercase}.plan{margin:8px 0;padding-left:20px;color:#d6d2ca}.breakdown{list-style:none;margin:12px 0;padding:0;display:flex;flex-direction:column;gap:6px}.breakdown li{display:flex;justify-content:space-between;padding:8px 10px;border-radius:8px;background:#151410}.breakdown li.weak strong{color:#ff9c9c}.lessons{margin:4px 0 0;padding-left:18px}.lessons a{color:#62db84;font-weight:800;text-decoration:none}.reconnecting{color:#e8c46a!important;font-weight:800}.guest{margin-top:12px!important;color:#82d99a!important}.note-inline{margin:0;color:#e8c46a;font-size:.84rem;line-height:1.5}.disclaimer{margin:0;color:#6f6b64;font-size:.74rem;line-height:1.5}.primary,.secondary{box-sizing:border-box;width:100%;border:0;border-radius:11px;padding:13px 16px;font:inherit;font-weight:900;cursor:pointer;text-align:center}.primary{background:#62db84;color:#07150a}.secondary{background:#24221e;color:#d1cdc5;border:1px solid #39362f}.secondary:disabled{opacity:.5}.link{display:block;text-decoration:none}.actions{display:flex;flex-direction:column;gap:9px}.promotion-menu{position:absolute;top:0;width:12.5%;z-index:20;display:flex;flex-direction:column;background:#eee}.promotion-menu-bottom{top:auto;bottom:0;flex-direction:column-reverse}.promotion-choice,.promotion-cancel{width:100%;aspect-ratio:1;border:0;background:#eee;cursor:pointer}.promotion-choice piece{display:block;width:100%;height:100%;background-size:cover}.promotion-cancel{aspect-ratio:auto;padding:5px;background:#25231f;color:#fff}.board-column{min-width:0}
  @media(max-width:760px){.arena{width:min(100% - 20px,520px);padding:16px 0 36px;grid-template-columns:1fr;gap:16px}.panel{padding:16px}.board-square{max-width:calc(100vw - 20px)}}
</style>
