<script lang="ts">
  // Lesson Challenge: three drills for one lesson, each using the mechanics
  // of an arcade mode on positions from that lesson
  // (content/challenges/<courseId>.json, built and tablebase-checked by
  // scripts/challenges/build-lesson-challenges.mjs):
  //   Safe or Blunder — call the proposed move; punish a blunder
  //   Convert It      — win a won position against a perfect defender
  //   Hold the Draw   — survive a drawn position against a tricky attacker
  //   Mate Rush       — mate a lone king efficiently (checkmate lessons)
  // No clocks, lives or scores: retries are unlimited and the result is how
  // many drills were solved first time. Same access rule as the lesson, no
  // arcade session, no daily run quota, and nothing written to mode stats.
  import { onMount, onDestroy, tick } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import MoveEffect from '$lib/components/MoveEffect.svelte';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { validatePosition } from '$lib/trainer/validatePosition';
  import { lookupPosition, type TablebaseLookup } from '$lib/courses/tablebase';
  import { authedFetch } from '$lib/authedFetch';
  import { chooseHumanMove, requestHumanProbabilities, type HumanProbabilities } from '$lib/engine/humanMove';
  import { markChallengeComplete } from '$lib/courses/progress';
  import { recordActivity } from '$lib/journey/activity';
  import { coachParagraphs } from '$lib/courses/coachCopy';
  import type { Side } from '$lib/courses/types';
  import {
    bestMoves,
    challengeSummary,
    chooseTrickiestMove,
    convertGoalReached,
    countPosition,
    gradeCall,
    gradeRefutation,
    humanDefenceMoves,
    keepsResult,
    learnerResultAfterMove,
    movesKeeping,
    newRecords,
    positionKey,
    preferPawnPush,
    recordAnswer,
    uciToSan,
    type ItemRecord,
  } from '$lib/challenges/grade';
  import type { ChallengeItem, LessonChallenge, PlayItem, SafeOrBlunderItem } from '$lib/challenges/types';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { celebrateLessonComplete } from '$lib/confetti';
  import { pieceSet, boardTheme, coachTone } from '$lib/stores/progress';
  import { rightLine, wrongLine } from '$lib/voice';
  import { track } from '$lib/analytics';
  import { Chess } from 'chess.js';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  export let data: {
    courseId: string;
    trackId: string;
    lessonId: string;
    lessonName: string;
    nextLessonHref: string | null;
  };

  const { courseId, lessonId } = data;
  let challenge: LessonChallenge | null = null;
  const lessonHref = `/courses/${courseId}/${lessonId}/learn`;
  const libraryHref = '/';

  type Phase = 'loading' | 'premium-locked' | 'guard-failed' | 'intro' | 'item' | 'summary';
  // answer: waiting for the learner · busy: grading / opponent moving ·
  // correct / wrong: feedback · offline: a lookup failed, retry ·
  // promotion: choosing the promotion piece
  type ItemPhase = 'answer' | 'busy' | 'correct' | 'wrong' | 'offline' | 'promotion';

  let phase: Phase = 'loading';
  let itemPhase: ItemPhase = 'answer';
  // Safe or Blunder has two stages: the call, then (for a blunder) the
  // punishing move with the board turned to the refuting side.
  let sobStage: 'call' | 'refute' = 'call';
  let index = 0;
  let records: ItemRecord[] = [];
  let run = 0; // how many times the challenge has been started on this visit
  let orientation: Side = 'white';

  let boardEl: HTMLDivElement | null = null;
  let panelEl: HTMLDivElement | null = null;
  const engine = createTrainerEngine();

  // Feedback for the current drill.
  let wrongCall: 'safe' | 'blunder' | null = null;
  let feedbackText = '';
  let feedbackDetail = '';
  let showMeUci: string | null = null;
  // Where a retry resumes: the drill's start, the position after the
  // proposed blunder, or (Convert It / Hold the Draw) just before the slip.
  let retryFen = '';
  let learnerMoves = 0;
  let retryLearnerMoves = 0;
  // Positions reached in this attempt, for the repetition rule.
  let seen = new Map<string, number>();
  let pendingPromotion: { orig: string; dest: string } | null = null;
  let moveEffect: { dest: string; correct: boolean; id: number } | null = null;

  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const REPETITION_TEXT = 'That repeats the same position for the third time, which is a draw.\nTry again, and look for a move that makes progress.';

  $: item = challenge?.items[index] as ChallengeItem | undefined;
  $: mode = item ? GAME_BY_KEY[item.kind] : null;
  $: summary = challengeSummary(records);
  $: solvedCount = records.filter((record) => record.solved).length;

  function startOrientation(drill: ChallengeItem): Side {
    return drill.kind === 'safe-or-blunder' ? drill.moverSide : drill.learnerSide;
  }

  function refuterSide(drill: SafeOrBlunderItem): Side {
    return drill.moverSide === 'white' ? 'black' : 'white';
  }

  function showMoveEffect(dest: string, correct: boolean) {
    const id = Date.now();
    moveEffect = { dest, correct, id };
    setTimeout(() => { if (moveEffect?.id === id) moveEffect = null; }, 500);
  }

  async function resetPanelScroll() {
    await tick();
    panelEl?.scrollTo({ top: 0 });
  }

  // Positions are verified at build time; this is the same runtime guard the
  // Learn page uses, so a bad position never reaches the board.
  function allPositionsLegal(): boolean {
    if (!challenge) return false;
    for (const candidate of challenge.items) {
      const result = validatePosition(candidate.fen);
      if (!result.valid) {
        console.error('[practice] validatePosition rejected a position', candidate.fen, result.reasons, result.parseError);
        return false;
      }
    }
    return true;
  }

  function setOrientation(side: Side) {
    orientation = side;
    engine.setOrientation(side);
  }

  function showPosition(fen: string) {
    seen = new Map([[positionKey(fen), 1]]);
    engine.cancelPremove();
    engine.loadFen(fen);
    engine.setAutoArrowsAndSquares([], []);
    engine.syncBoard();
  }

  // Safe or Blunder's question: the position with the proposed move drawn
  // as an arrow, the board turned to the side making it, no moves allowed.
  function showCall(drill: SafeOrBlunderItem) {
    sobStage = 'call';
    setOrientation(drill.moverSide);
    showPosition(drill.fen);
    engine.setAutoArrowsAndSquares([{ orig: drill.proposedMove.slice(0, 2), dest: drill.proposedMove.slice(2, 4), brush: 'g' }], []);
    engine.disableUserMoves();
  }

  async function startItem(i: number) {
    if (!challenge) return;
    index = i;
    const current = challenge.items[i];
    wrongCall = null;
    feedbackText = '';
    feedbackDetail = '';
    showMeUci = null;
    pendingPromotion = null;
    learnerMoves = 0;
    retryLearnerMoves = 0;
    retryFen = current.fen;
    phase = 'item';
    itemPhase = 'answer';
    await tick();
    if (boardEl && !engine.isMounted()) {
      engine.mount(boardEl, (o, d) => void onUserMove(o, d));
    }
    if (current.kind === 'safe-or-blunder') {
      showCall(current);
    } else {
      setOrientation(current.learnerSide);
      showPosition(current.fen);
      engine.enableUserMoves();
    }
    void resetPanelScroll();
  }

  function startChallenge() {
    if (!challenge) return;
    unlockAudio();
    records = newRecords(challenge.items.length);
    run += 1;
    track('lesson_challenge_started', { courseId, lineId: lessonId, items: challenge.items.length, run });
    void startItem(0);
  }

  function answered(correct: boolean) {
    if (!item) return;
    const attempt = records[index].attempts + 1;
    records = recordAnswer(records, index, correct);
    track('lesson_challenge_item_result', {
      courseId, lineId: lessonId, itemId: item.id, mode: item.kind, correct, attempt,
    });
  }

  function succeed() {
    answered(true);
    itemPhase = 'correct';
    engine.disableUserMoves();
    playSound('success');
    void resetPanelScroll();
  }

  function fail(text: string, detail = '', showMe: string | null = null) {
    answered(false);
    itemPhase = 'wrong';
    feedbackText = text;
    feedbackDetail = detail;
    showMeUci = showMe;
    engine.disableUserMoves();
    playSound('fail');
    void resetPanelScroll();
  }

  // ── Safe or Blunder ────────────────────────────────────────────────────
  async function makeCall(call: 'safe' | 'blunder') {
    if (!item || item.kind !== 'safe-or-blunder' || sobStage !== 'call' || itemPhase !== 'answer') return;
    unlockAudio();
    const drill = item;
    if (!gradeCall(drill, call)) {
      wrongCall = call;
      fail(drill.failText);
      return;
    }
    if (drill.verdict === 'safe') { succeed(); return; }
    if (!drill.refutation) {
      // A blunder that ends the game on the spot (e.g. stalemate): show it,
      // and the call is the whole drill.
      itemPhase = 'busy';
      engine.setAutoArrowsAndSquares([], []);
      applyMove(drill.proposedMove.slice(0, 2), drill.proposedMove.slice(2, 4), drill.proposedMove[4]);
      await delay(350);
      if (phase === 'item') succeed();
      return;
    }

    // Blunder spotted: play it, turn the board to the refuting side, and
    // have the learner prove it. The call only counts once the refutation is
    // played, as in the arcade mode.
    itemPhase = 'busy';
    engine.setAutoArrowsAndSquares([], []);
    applyMove(drill.proposedMove.slice(0, 2), drill.proposedMove.slice(2, 4), drill.proposedMove[4]);
    await delay(350);
    if (phase !== 'item') return;
    retryFen = engine.getFen();
    sobStage = 'refute';
    setOrientation(refuterSide(drill));
    itemPhase = 'answer';
    engine.enableUserMoves();
    void resetPanelScroll();
  }

  function handleRefutation(drill: SafeOrBlunderItem, orig: string, dest: string, promotion: string | undefined) {
    if (!applyMove(orig, dest, promotion)) { restoreInput(); return; }
    const uci = orig + dest + (promotion ?? '');
    const correct = gradeRefutation(drill, uci);
    showMoveEffect(dest, correct);
    if (correct) succeed();
    else fail(drill.refutation?.failText ?? drill.failText, '', drill.refutation?.solution ?? null);
  }

  // ── board moves ───────────────────────────────────────────────────────
  function needsPromotion(orig: string, dest: string): boolean {
    const piece = new Chess(engine.getFen()).get(orig as Parameters<Chess['get']>[0]);
    return piece?.type === 'p' && (dest[1] === '8' || dest[1] === '1');
  }

  function acceptsMoves(): boolean {
    if (!item || phase !== 'item' || itemPhase !== 'answer') return false;
    return item.kind !== 'safe-or-blunder' || sobStage === 'refute';
  }

  async function onUserMove(orig: string, dest: string) {
    if (!acceptsMoves()) { engine.holdMove(orig, dest); return; }
    unlockAudio();
    engine.disableUserMoves();
    if (needsPromotion(orig, dest)) {
      engine.revertToCurrent();
      pendingPromotion = { orig, dest };
      itemPhase = 'promotion';
      return;
    }
    await handleMove(orig, dest, undefined);
  }

  async function choosePromotion(piece: string) {
    const pending = pendingPromotion;
    if (!pending) return;
    pendingPromotion = null;
    await handleMove(pending.orig, pending.dest, piece);
  }

  function cancelPromotion() {
    pendingPromotion = null;
    itemPhase = 'answer';
    engine.enableUserMoves();
  }

  /** Plays a move on the board; false (and the board reset) if it is illegal. */
  function applyMove(from: string, to: string, promotion?: string): boolean {
    const before = engine.getFen();
    if (!engine.applyMoveToGame(from, to, promotion)) { engine.revertToCurrent(); return false; }
    if (!validatePosition(engine.getFen()).valid) { phase = 'guard-failed'; return false; }
    engine.syncBoard([from as any, to as any]);
    playMoveSound(before, from, to, promotion);
    return true;
  }

  // After a move that couldn't be played: hand the board back.
  function restoreInput() {
    if (phase !== 'item') return;
    itemPhase = 'answer';
    engine.enableUserMoves();
  }

  async function handleMove(orig: string, dest: string, promotion: string | undefined) {
    if (!item) return;
    itemPhase = 'busy';
    if (item.kind === 'safe-or-blunder') handleRefutation(item, orig, dest, promotion);
    else await handlePlayMove(item, orig, dest, promotion);
  }

  // The opponent never throws its result away; the Convert It and Mate Rush
  // defender plays, of its nearly-most-stubborn moves, the one a human at
  // the player's rating would (Maia); Hold the Draw's attacker the trickiest.
  async function opponentMove(drill: PlayItem, fen: string, lookup: TablebaseLookup, humanProbabilities: Promise<HumanProbabilities>): Promise<string | null> {
    if (drill.kind !== 'hold-the-draw') return (await chooseHumanMove(fen, humanDefenceMoves(lookup), humanProbabilities)) ?? bestMoves(lookup)[0] ?? null;
    if (drill.attacker === 'prefer-pawn-push') return preferPawnPush(fen, lookup);
    return chooseTrickiestMove(fen, lookup, drill.result, lookupPosition);
  }

  async function handlePlayMove(drill: PlayItem, orig: string, dest: string, promotion: string | undefined) {
    const fenBefore = engine.getFen();
    if (!applyMove(orig, dest, promotion)) { restoreInput(); return; }
    const fenAfter = engine.getFen();

    const game = new Chess(fenAfter);
    const seenBefore = new Map(seen);
    const occurrences = countPosition(seen, fenAfter);
    const finished = game.isGameOver() || occurrences >= 3;
    // Asked alongside the tablebase lookup, for the opponent's reply.
    const humanProbabilities = !finished && drill.kind !== 'hold-the-draw' ? requestHumanProbabilities(fenAfter) : Promise.resolve(null);
    const lookup: TablebaseLookup | null = finished ? null : await lookupPosition(fenAfter);
    const result = learnerResultAfterMove(fenAfter, lookup, occurrences);
    if (result === null) {
      // Couldn't check the move — never grade it. Put it back.
      showPosition(fenBefore);
      seen = seenBefore;
      itemPhase = 'offline';
      engine.enableUserMoves();
      return;
    }

    if (!keepsResult(drill.result, result)) {
      // The slip: this attempt ends, and the retry starts just before it.
      showMoveEffect(dest, false);
      retryFen = fenBefore;
      retryLearnerMoves = learnerMoves;
      const before = await lookupPosition(fenBefore);
      // The tablebase knows nothing of move history, so leave out any move
      // that would itself repeat a position for the third time.
      const better = (before ? movesKeeping(before, drill.result) : []).filter((uci) => {
        const next = new Chess(fenBefore);
        next.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
        return (seenBefore.get(positionKey(next.fen())) ?? 0) < 2;
      });
      const detail = better.length
        ? `${uciToSan(fenBefore, better[0])} would have ${drill.kind === 'hold-the-draw' ? 'held' : 'kept the win'}.`
        : '';
      fail(occurrences >= 3 ? REPETITION_TEXT : drill.failText, detail, better[0] ?? null);
      return;
    }

    learnerMoves += 1;
    if (drill.kind !== 'hold-the-draw') {
      if (convertGoalReached(drill, fenAfter, !!promotion)) { showMoveEffect(dest, true); succeed(); return; }
      if (learnerMoves >= drill.maxLearnerMoves) {
        retryFen = drill.fen;
        retryLearnerMoves = 0;
        fail('Still winning, but you’re no closer to converting it.\nTry again, and make every move count.');
        return;
      }
    } else if (finished || learnerMoves >= drill.surviveMoves) {
      // Held: the move target reached, or a dead draw (bare kings,
      // stalemate, repetition) sooner.
      showMoveEffect(dest, true);
      succeed();
      return;
    }

    const reply = lookup ? await opponentMove(drill, fenAfter, lookup, humanProbabilities) : null;
    if (phase !== 'item') return;
    if (!reply) {
      showPosition(fenBefore);
      seen = seenBefore;
      learnerMoves -= 1;
      itemPhase = 'offline';
      engine.enableUserMoves();
      return;
    }
    await delay(400);
    if (phase !== 'item') return;
    applyMove(reply.slice(0, 2), reply.slice(2, 4), reply[4]);
    const afterReply = new Chess(engine.getFen());
    const repeated = countPosition(seen, engine.getFen()) >= 3;
    if (afterReply.isGameOver() || repeated) {
      // A dead draw holds Hold the Draw; in Convert It, the defender
      // claiming a repetition ends the attempt.
      if (!afterReply.isCheckmate() && drill.kind === 'hold-the-draw') succeed();
      else {
        retryFen = fenBefore;
        retryLearnerMoves = learnerMoves - 1;
        fail(repeated ? REPETITION_TEXT : drill.failText);
      }
      return;
    }
    itemPhase = 'answer';
    engine.enableUserMoves();
  }

  // ── retry / navigation ────────────────────────────────────────────────
  function tryAgain() {
    if (!item) return;
    wrongCall = null;
    feedbackText = '';
    feedbackDetail = '';
    itemPhase = 'answer';
    if (item.kind === 'safe-or-blunder' && sobStage === 'call') {
      showCall(item);
    } else {
      learnerMoves = retryLearnerMoves;
      showPosition(retryFen);
      engine.enableUserMoves();
    }
    void resetPanelScroll();
  }

  function showMe() {
    if (!showMeUci) return;
    const uci = showMeUci;
    tryAgain();
    engine.setAutoArrowsAndSquares([{ orig: uci.slice(0, 2), dest: uci.slice(2, 4), brush: 'g' }], []);
  }

  function nextItem() {
    if (!challenge) return;
    if (index + 1 < challenge.items.length) { void startItem(index + 1); return; }
    finish();
  }

  function finish() {
    phase = 'summary';
    engine.disableUserMoves();
    markChallengeComplete(courseId, lessonId, summary.firstTry);
    void recordActivity({ kind: 'challenge', courseId, lessonId });
    track('lesson_challenge_completed', {
      courseId, lineId: lessonId, firstTry: summary.firstTry, total: summary.total, run,
    });
    celebrateLessonComplete();
    void resetPanelScroll();
  }

  onMount(async () => {
    const response = await authedFetch(`/api/lessons/${encodeURIComponent(courseId)}/${encodeURIComponent(lessonId)}/challenge`);
    if (response.status === 403) { phase = 'premium-locked'; return; }
    if (!response.ok) { phase = 'guard-failed'; return; }
    challenge = ((await response.json()) as { challenge: LessonChallenge }).challenge;
    records = newRecords(challenge.items.length);
    orientation = startOrientation(challenge.items[0]);
    if (!allPositionsLegal()) { phase = 'guard-failed'; return; }
    phase = 'intro';
    await tick();
    // Show the first position behind the intro so the board never jumps.
    if (boardEl) {
      engine.mount(boardEl, (o, d) => void onUserMove(o, d));
      setOrientation(startOrientation(challenge.items[0]));
      showPosition(challenge.items[0].fen);
      engine.disableUserMoves();
    }
  });

  onDestroy(() => engine.destroy());

  const promotionChoices = [
    { piece: 'q', name: 'queen' },
    { piece: 'r', name: 'rook' },
    { piece: 'b', name: 'bishop' },
    { piece: 'n', name: 'knight' },
  ];
  $: promotionColor = pendingPromotion?.dest[1] === '1' ? 'black' : 'white';
  $: promotionMenuFromTop = pendingPromotion
    ? (orientation === 'white' ? pendingPromotion.dest[1] === '8' : pendingPromotion.dest[1] === '1')
    : true;
  $: promotionMenuStyle = pendingPromotion
    ? `left: ${(orientation === 'white'
      ? 'abcdefgh'.indexOf(pendingPromotion.dest[0])
      : 7 - 'abcdefgh'.indexOf(pendingPromotion.dest[0])) * 12.5}%;`
    : '';
  $: isLast = !!challenge && index === challenge.items.length - 1;
  $: moveStatus = item?.kind === 'hold-the-draw'
    ? `Moves held: ${learnerMoves}/${item.surviveMoves}`
    : 'Your move.';
</script>

<svelte:head>
  <title>Practice: {challenge?.title ?? data.lessonName} — ConvertChess</title>
</svelte:head>

<div class="page">
  <Navbar showStreakAndProfile={true} mobileTitle={`Practice: ${challenge?.title ?? data.lessonName}`} mobileBackHref={libraryHref} />

  {#if phase === 'loading'}
    <div class="wrap"><p class="loading-text">Loading the challenge…</p></div>
  {:else if phase === 'premium-locked'}
    <div class="wrap">
      <div class="empty">
        <h1>Unlock this lesson</h1>
        <p>This practice belongs to a Premium lesson. Premium includes every lesson and its practice.</p>
        <a class="empty-cta" href="/pricing">Go Premium →</a>
      </div>
    </div>
  {:else if phase === 'guard-failed'}
    <div class="wrap">
      <div class="empty">
        <h1>This practice is temporarily unavailable while we check it.</h1>
        <a class="empty-cta" href={lessonHref}>Back to the lesson →</a>
      </div>
    </div>
  {:else if challenge && item && mode}
    <div class="arena-grid">
      <div class="arena-board-container">
        <div
          class="board-square"
          class:pieces-custom={$pieceSet === 'custom'}
          class:board-brown={$boardTheme === 'brown'}
          class:board-blue={$boardTheme === 'blue'}
          class:board-pink={$boardTheme === 'pink'}
        >
          <Board
            bind:el={boardEl}
            success={phase === 'item' && itemPhase === 'correct'}
            failed={phase === 'item' && itemPhase === 'wrong'}
          />
          {#if pendingPromotion}
            <div
              class="promotion-menu cg-wrap"
              class:promotion-menu-bottom={!promotionMenuFromTop}
              style={promotionMenuStyle}
              aria-label="Choose promotion piece"
            >
              {#each promotionChoices as choice}
                <button type="button" class="promotion-choice" aria-label={`Promote to ${choice.name}`} on:click={() => choosePromotion(choice.piece)}>
                  <piece class={choice.name} class:white={promotionColor === 'white'} class:black={promotionColor === 'black'} aria-hidden="true"></piece>
                </button>
              {/each}
              <button type="button" class="promotion-cancel" aria-label="Cancel promotion" on:click={cancelPromotion}>×</button>
            </div>
          {/if}
          {#if moveEffect}
            {#key moveEffect.id}
              <MoveEffect dest={moveEffect.dest} correct={moveEffect.correct} orientation={orientation} />
            {/key}
          {/if}
        </div>
      </div>

      <div class="arena-panel" class:arena-panel-done={phase === 'summary'} bind:this={panelEl}>
        <div class="lesson-head">
          <span class="lesson-name">Practice · {challenge.title}</span>
          {#if phase === 'item'}
            <span class="lesson-progress">Drill {index + 1} of {challenge.items.length}</span>
          {/if}
        </div>
        <div class="lesson-track">
          <span class="lesson-fill" style="width: {Math.round((solvedCount / challenge.items.length) * 100)}%"></span>
        </div>

        {#if phase === 'intro'}
          <div class="bubble">
            <div class="bubble-text">
              <strong>Practice what you learned</strong>
              {#each coachParagraphs(challenge.intro) as paragraph}<p>{paragraph}</p>{/each}
            </div>
          </div>
          <div class="actions">
            <button class="btn btn-primary" on:click={startChallenge}>Start →</button>
            <a class="btn btn-ghost" href={lessonHref}>Back to the lesson</a>
          </div>
        {:else if phase === 'summary'}
          <div class="bubble bubble-complete">
            <div class="bubble-text">
              <strong>Challenge complete!</strong>
              <p class="score"><span>{summary.firstTry}/{summary.total}</span> solved on the first try</p>
              <ul class="item-list">
                {#each records as record, i}
                  <li>
                    <span class="mark" class:first={record.firstTry}>{record.firstTry ? '✓' : '↻'}</span>
                    {GAME_BY_KEY[challenge.items[i].kind].name}{record.firstTry ? '' : ` · solved after ${record.attempts} tries`}
                  </li>
                {/each}
              </ul>
            </div>
          </div>
          <div class="actions">
            {#if data.nextLessonHref}
              <a class="btn btn-primary" href={data.nextLessonHref} data-sveltekit-reload>Next lesson →</a>
            {/if}
            <button class="btn btn-ghost" on:click={startChallenge}>Retry challenge</button>
            <a class="btn btn-ghost" href={libraryHref}>Back to lessons</a>
          </div>
        {:else}
          <div class="mode-chip" style="--accent: {mode.accent}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html mode.icon}</svg>
            <span>{mode.name}</span>
          </div>
          <div class="bubble" class:bubble-wrong={itemPhase === 'wrong'} class:bubble-complete={itemPhase === 'correct'}>
            <div class="bubble-text">
              {#if itemPhase === 'correct'}
                <strong>{rightLine($coachTone, index)}</strong>
                {#each coachParagraphs(item.explanation) as paragraph}<p>{paragraph}</p>{/each}
              {:else if itemPhase === 'wrong'}
                <strong>{wrongLine($coachTone, index)}</strong>
                {#each coachParagraphs(feedbackText) as paragraph}<p>{paragraph}</p>{/each}
                {#if feedbackDetail}<p class="detail">{feedbackDetail}</p>{/if}
              {:else if itemPhase === 'offline'}
                <p>Couldn’t check that move. Check your connection, then try it again.</p>
              {:else if item.kind === 'safe-or-blunder' && sobStage === 'refute'}
                <strong>Right, it’s a blunder.</strong>
                <p>Now prove it: play {refuterSide(item) === 'white' ? 'White' : 'Black'}’s move that punishes it.</p>
              {:else}
                {#each coachParagraphs(item.prompt) as paragraph}<p>{paragraph}</p>{/each}
                {#if item.kind !== 'safe-or-blunder'}
                  <p class="detail">{itemPhase === 'busy' ? 'Opponent is thinking…' : moveStatus}</p>
                {/if}
              {/if}
            </div>
          </div>

          {#if item.kind === 'safe-or-blunder' && sobStage === 'call' && (itemPhase === 'answer' || itemPhase === 'wrong')}
            <div class="calls" role="group" aria-label="Your call">
              <button
                class="call call-safe"
                class:call-wrong={itemPhase === 'wrong' && wrongCall === 'safe'}
                disabled={itemPhase !== 'answer'}
                on:click={() => makeCall('safe')}
              >Safe</button>
              <button
                class="call call-blunder"
                class:call-wrong={itemPhase === 'wrong' && wrongCall === 'blunder'}
                disabled={itemPhase !== 'answer'}
                on:click={() => makeCall('blunder')}
              >Blunder</button>
            </div>
          {/if}

          <div class="actions">
            {#if itemPhase === 'correct'}
              <button class="btn btn-primary" on:click={nextItem}>{isLast ? 'See your result →' : 'Next drill →'}</button>
            {:else if itemPhase === 'wrong'}
              <button class="btn btn-primary" on:click={tryAgain}>Try again</button>
              {#if showMeUci}<button class="btn btn-ghost" on:click={showMe}>Show me</button>{/if}
            {:else if itemPhase === 'offline'}
              <button class="btn btn-primary" on:click={tryAgain}>Try again</button>
            {/if}
          </div>
          <a class="quiet-link" href={libraryHref}>Back to lessons</a>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  /* Same board/panel geometry as the Learn page, so moving from a lesson to
     its practice keeps the board exactly where it was. */
  .page {
    min-height: 100vh; min-height: 100dvh; background: #0a0a09;
    display: flex; flex-direction: column; overflow-anchor: none;
  }
  .wrap { max-width: 640px; margin: 10vh auto 0; padding: 0 24px; font-family: 'Inter', sans-serif; text-align: center; }
  .loading-text { color: #9a978f; }
  .empty h1 { font-size: 1.6rem; font-weight: 900; color: #f2f0ec; margin: 0 0 10px; }
  .empty p { color: #9a978f; margin: 0 0 20px; }
  .empty-cta { display: inline-block; background: #43c76a; color: #06140a; font-weight: 800; text-decoration: none; padding: 11px 20px; border-radius: 12px; }

  .arena-grid {
    margin: auto; display: grid; grid-template-columns: auto 410px;
    background: #262421; border-radius: 4px; overflow: hidden;
  }
  .arena-board-container {
    position: relative; background: #161512; width: 85vh; height: 85vh;
    display: flex; align-items: center; justify-content: center; padding: 30px 24px;
  }
  .board-square { position: relative; aspect-ratio: 1/1; width: 100%; max-height: 100%; }
  .promotion-menu {
    position: absolute; top: 0; width: 12.5%; z-index: 20;
    display: flex; flex-direction: column; overflow: hidden;
    background: #f4f4f4; border-radius: 0 0 6px 6px;
    box-shadow: 0 4px 14px rgba(0,0,0,0.45);
  }
  .promotion-menu-bottom {
    top: auto; bottom: 0; flex-direction: column-reverse;
    border-radius: 6px 6px 0 0; box-shadow: 0 -4px 14px rgba(0,0,0,0.45);
  }
  .promotion-choice,
  .promotion-cancel {
    position: relative; width: 100%; aspect-ratio: 1; flex: 0 0 auto;
    display: grid; place-items: center; padding: 0; border: 0;
    background: #f4f4f4; color: #777; cursor: pointer;
  }
  .promotion-choice:hover, .promotion-choice:focus-visible,
  .promotion-cancel:hover, .promotion-cancel:focus-visible { background: #dedede; outline: none; }
  .promotion-choice piece {
    position: relative; inset: auto; width: 100%; height: 100%; display: block;
    background-size: contain; background-position: center; background-repeat: no-repeat; pointer-events: none;
  }
  .promotion-cancel { font: 400 2rem/1 'Inter', sans-serif; }

  .arena-panel { padding: 20px; display: flex; flex-direction: column; gap: 14px; font-family: 'Inter', sans-serif; min-width: 0; }
  .lesson-head { display: flex; align-items: baseline; justify-content: space-between; gap: 14px; min-width: 0; }
  .lesson-name { font-size: 0.68rem; font-weight: 800; line-height: 1.45; text-transform: uppercase; letter-spacing: 0.1em; color: #62db84; min-width: 0; overflow-wrap: anywhere; }
  .lesson-progress { font-size: 0.82rem; font-weight: 800; color: #b7b4ac; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .lesson-track { height: 8px; border-radius: 999px; background: #26252280; overflow: hidden; flex-shrink: 0; }
  .lesson-fill { display: block; height: 100%; border-radius: 999px; background: #44cc44; transition: width 0.4s cubic-bezier(0.2, 0.7, 0.3, 1); }

  .bubble {
    padding: 17px 18px; border-radius: 14px;
    background: rgba(68,204,68,0.07); border: 1px solid rgba(68,204,68,0.24);
    transition: background 0.2s, border-color 0.2s;
  }
  .bubble.bubble-wrong { background: rgba(239,68,68,0.08); border-color: rgba(239,68,68,0.28); }
  .bubble.bubble-complete { background: rgba(67,199,106,0.08); border-color: rgba(67,199,106,0.28); }
  .arena-panel-done .bubble.bubble-complete { background:#1b1a18; border-color:#34322e; }
  .bubble-text { min-width: 0; }
  .bubble-text strong { display: block; font-size: 1.08rem; color: #fff; margin-bottom: 6px; }
  .bubble-text p { margin: 0; font-size: 1.05rem; color: #f0ede6; line-height: 1.58; white-space: pre-line; }
  .bubble-text p + p { margin-top: 10px; }
  .bubble-text p.detail { color: #c8c4bb; font-weight: 700; }
  .score { font-weight: 700; }
  .score span { font-size: 1.6rem; font-weight: 900; color: #62db84; margin-right: 6px; font-variant-numeric: tabular-nums; }
  .item-list { list-style: none; margin: 12px 0 0; padding: 0; color: #c8c4bb; font-size: 0.95rem; }
  .item-list li + li { margin-top: 6px; }
  .mark { display: inline-block; width: 1.4em; color: #aaa69d; font-weight: 900; }
  .mark.first { color: #62db84; }

  .mode-chip {
    display: inline-flex; align-items: center; gap: 7px; align-self: flex-start; flex-shrink: 0;
    padding: 4px 10px 4px 8px; border-radius: 999px;
    color: color-mix(in srgb, var(--accent) 70%, #fff);
    background: color-mix(in srgb, var(--accent) 12%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 38%, transparent);
    font-size: 0.75rem; font-weight: 800; letter-spacing: 0.02em;
  }
  .mode-chip svg { width: 15px; height: 15px; }

  .calls { display: flex; gap: 8px; }
  .call {
    flex: 1; min-height: 52px; padding: 12px; border-radius: 12px; cursor: pointer;
    font: inherit; font-size: 1.05rem; font-weight: 900; border: 2px solid;
  }
  .call-safe { color: #7ee29a; border-color: rgba(68,204,68,0.5); background: rgba(68,204,68,0.08); }
  .call-blunder { color: #f59494; border-color: rgba(239,68,68,0.5); background: rgba(239,68,68,0.08); }
  .call:disabled { cursor: default; opacity: 0.45; }
  .call.call-wrong { opacity: 1; box-shadow: 0 0 0 3px rgba(239,68,68,0.35); }
  /* Hover only where it is real: a phone keeps :hover on the last tapped
     spot, which would make the next answer look pre-selected. */
  @media (hover: hover) {
    .call-safe:hover:not(:disabled) { background: rgba(68,204,68,0.16); }
    .call-blunder:hover:not(:disabled) { background: rgba(239,68,68,0.16); }
  }

  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .actions .btn { flex: 1 1 140px; }
  .btn {
    padding: 13px; border-radius: 12px; border: none; cursor: pointer;
    font: inherit; font-size: 0.95rem; font-weight: 800; text-align: center;
    text-decoration: none; display: block; min-height: 44px; box-sizing: border-box;
  }
  .btn-primary { background: #43c76a; color: #06140a; }
  .btn-primary:hover { background: #56d67d; }
  .btn-ghost { background: none; color: #8f8c85; border: 1px solid #2f2d29; }
  .btn-ghost:hover { color: #d8d4cb; }
  .quiet-link { margin-top: auto; align-self: center; color: #6f6c66; font-size: 0.82rem; font-weight: 700; text-decoration: none; padding: 6px; }
  .quiet-link:hover { color: #c8c4bb; }

  /* Tablet/phone: panel above, board below, sized like the Learn page. The
     panel has a FIXED height and its text scrolls inside it, so the board
     never moves while you play — chessground caches the board's position and
     only refreshes it on scroll/resize, so a board pushed down by a growing
     panel would take taps on the wrong squares. */
  @media (max-width: 1000px) {
    .page {
      --nav-height: 58px;
      --panel-height: clamp(250px, 36vh, 320px);
      --panel-height: clamp(250px, 36svh, 320px);
      --bottom-space: max(12px, env(safe-area-inset-bottom, 0px));
      --arena-size: min(100vw, 480px, calc(100vh - var(--nav-height) - var(--panel-height) - var(--bottom-space)));
      --arena-size: min(100vw, 480px, calc(100svh - var(--nav-height) - var(--panel-height) - var(--bottom-space)));
      padding-bottom: var(--bottom-space);
    }
    .arena-grid {
      grid-template-columns: minmax(0, 1fr); margin: 0 auto;
      width: max(280px, var(--arena-size)); max-width: 100%; background: none;
    }
    .arena-board-container {
      order: 2; width: 100%; height: auto; aspect-ratio: 1; padding: 8px;
      background: #0a0a09; box-sizing: border-box; min-width: 0;
    }
    .arena-panel {
      order: 1; height: var(--panel-height); box-sizing: border-box;
      padding: 12px 16px; gap: 10px; overflow: hidden;
    }
    /* Nothing left to play on the summary: let it grow to show everything. */
    .arena-panel.arena-panel-done { height: auto; min-height: var(--panel-height); }
    .lesson-head, .calls, .actions { flex-shrink: 0; }
    .bubble {
      flex: 1 1 auto; min-height: 0; overflow-y: auto;
      overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
      padding: 12px 14px; border-radius: 12px;
    }
    .call { min-height: 46px; padding: 10px; }
    .bubble-text p { font-size: 0.95rem; line-height: 1.42; }
    .bubble-text p + p { margin-top: 6px; }
    .bubble-text strong { font-size: 1rem; margin-bottom: 4px; }
    .item-list { margin-top: 8px; font-size: 0.88rem; }
    .score span { font-size: 1.3rem; }
    /* The compact navbar's back link covers this on phones. */
    .quiet-link { display: none; }
  }
  @media (max-width: 640px) {
    .page { --nav-height: 48px; }
  }
  @media (max-width: 1000px) {
    /* Preserve the fixed coach slot (so board coordinates do not jump), but
       keep the board at the device width instead of height-shrinking it. */
    .arena-grid { width: min(100%, 480px); max-width: 480px; }
  }
  /* Phones: one square-wide column gave ~36px buttons down five squares of
     the board. A row of thumb-sized buttons along the promoting edge instead. */
  @media (max-width: 640px){.promotion-menu,.promotion-menu-bottom{left:50%!important;transform:translateX(-50%);width:auto;flex-direction:row;border-radius:0 0 10px 10px}.promotion-menu-bottom{border-radius:10px 10px 0 0}.promotion-choice,.promotion-cancel{width:52px;height:52px}}
</style>
