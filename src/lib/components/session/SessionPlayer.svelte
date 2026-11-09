<script lang="ts">
  import '$lib/styles/board-size.css';
  import EmojiText from '$lib/components/EmojiText.svelte';
  // Plays a server-graded session (exam, placement or workout): one board,
  // one panel, every move judged on the server against the tablebase. The
  // page around it owns the intro and the summary; this owns the positions.
  import { createEventDispatcher, onDestroy, onMount, tick } from 'svelte';
  import { Chess } from 'chess.js';
  import Board from '$lib/components/Board.svelte';
  import MoveEffect from '$lib/components/MoveEffect.svelte';
  import SlowWait from '$lib/components/SlowWait.svelte';
  import { celebrateCombo } from '$lib/arcadeFeel';
  import Icon from '$lib/components/Icon.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { validatePosition } from '$lib/trainer/validatePosition';
  import { playMoveSound, playVerdictSound, unlockAudio } from '$lib/sound';
  import { popScore } from '$lib/juice';
  import { authedFetch } from '$lib/authedFetch';
  import { pieceSet, boardTheme, coachTone } from '$lib/stores/progress';
  import { wrongLine } from '$lib/voice';
  import masteryReactions from '$lib/data/masteryReactions.json';
  import { currentUser } from '$lib/stores/auth';
  import { AbortedError, fetchWithReconnect } from '$lib/practice/retry';
  import { DRAW_HOLD_MOVES, MOVE_CAP } from '$lib/practice/finish';
  import type { TurnResult } from '$lib/practice/turn';
  import { fenAfter } from '$lib/practice/line';
  import type { PositionReview, ReviewPly } from '$lib/practice/review';
  import type { ExamPositionResult, ExamScore, SkillScore } from '$lib/exam';
  import { skillById } from '$lib/levels';
  import type { SessionPosition } from './types';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  export let sessionId: string;
  export let positions: SessionPosition[];
  export let results: (ExamPositionResult | null)[];
  /** What this session is, for screen readers (the panel shows only the goal). */
  export let title: string;
  /** Rating tests: the Elo so far, and how the last position moved it. */
  export let liveRating: { value: string; delta: number | null } | null = null;
  /** Show the running score (exams). Placement keeps it quiet. */
  export let showScore = true;
  /** The adaptive rating test uses a quieter, purpose-built test layout. */
  export let ratingTest = false;
  /** Rating-test round review: no "??" verdict on the player's own move (board badge,
   *  move list), and no red miss styling (board ring, message panel). The green
   *  better-move arrow stays. */
  export let hideBlunderBadge = false;
  /**
   * Where the position's technique is named: 'always' in practice, where
   * knowing the theme is the point; 'after' in a test, where naming it
   * before the move would be a hint; 'never' when the page already says.
   */
  export let themeMode: 'always' | 'after' | 'never' = 'never';
  /** The one-position Daily gets its own challenge card instead of the generic
   *  internal goal label ("Win"). The number is display-only; grading stays
   *  exactly the same as every other server session. */
  export let dailyChallenge: { number: number } | null = null;
  /** Completed-session analysis: open this exact graded round instead of playing. */
  export let reviewIndex: number | null = null;
  /**
   * Positions in the whole session. An adaptive rating test starts with one
   * and the server deals each next position as the last is graded.
   */
  export let total: number = positions.length;
  /**
   * The session has a pass mark (EXAM_PASS_MARK of 10, the retired Final
   * Challenges). Mastery Tests, workouts and the rating test don't, so they
   * never say "a pass is out of reach": with 3 positions it said so after
   * every position, even a solved one.
   */
  export let hasPassMark = false;
  /**
   * Replaces the "N of M" count and the run's pips, e.g. "12/30 perfected"
   * (a fixed-set Mastery Test, which you can leave at any point).
   */
  export let counter: string | null = null;
  /**
   * A fixed-set Mastery Test: the skill's name and how many of its positions
   * are mastered. Shown as the panel's header with a progress bar, and the
   * goal as a mission card, in place of `counter`.
   */
  export let mastery: { name: string; done: number; total: number } | null = null;
  /** A line under a graded position's message (the rating test's halfway note). */

  const dispatch = createEventDispatcher<{
    graded: { index: number; result: ExamPositionResult; score: ExamScore };
    done: { results: (ExamPositionResult | null)[]; score: ExamScore | null; skills: SkillScore[] | null; rating: number | null };
    unavailable: void;
    reviewclose: void;
  }>();

  type Phase = 'playing' | 'graded';
  const engine = createTrainerEngine();
  /** How long the board shows the position before the opponent's opening move. */
  // How long the starting position shows before the opponent's first move,
  // so you see it happen, like a puzzle (0.12s read as no move at all).
  const SETUP_PAUSE_MS = 220;
  /** Long enough to register right/wrong without turning each round into a decision screen. */
  const RATING_ADVANCE_MS = 200;
  /** Keep misses just long enough to register without stalling the test. */
  const RATING_MISS_ADVANCE_MS = 250;
  /** After the last position there's nothing left to read: go to the result. */
  const RATING_FINISH_MS = 0;
  /** The reply lands at least this long after your move, so it reads as a move, not a jump. */
  const REPLY_GAP_MS = 250;
  let boardEl: HTMLDivElement | null = null;
  let phase: Phase = 'playing';
  let index = Math.max(0, results.findIndex((result) => !result));
  let moves: string[] = [];
  let userMoves = 0;
  let statusText = 'Your move.';
  const ROUTINE_STATUS = new Set(['Your move.', 'Your call.', 'Getting the position ready…', 'Checking your move…', 'Checking your call…', 'Opponent to move…', 'Opponent is thinking…']);
  let lastResult: ExamPositionResult | null = null;
  let masteryReaction: string | null = null;
  const reactionFallback = { win: 0, miss: 0, drawHeld: 0, drawLost: 0, moveCorrect: 0, moveIncorrect: 0 };

  // Cycle once per graded position, independently for each account and outcome.
  // Local storage also lets guests keep their place across visits on this device.
  function nextMasteryReaction(kind: keyof typeof reactionFallback): string {
    const pool = masteryReactions[kind];
    const key = `cc-mastery-reaction:${$currentUser?.id ?? 'guest'}:${kind}`;
    let count = reactionFallback[kind];
    try {
      const saved = localStorage.getItem(key);
      if (saved !== null && /^\d+$/.test(saved)) count = Number(saved);
      localStorage.setItem(key, String((count + 1) % pool.length));
    } catch { /* Storage can be unavailable; use the in-memory cycle. */ }
    reactionFallback[kind] = (count + 1) % pool.length;
    return pool[count % pool.length];
  }
  let score: ExamScore | null = null;
  let skills: SkillScore[] | null = null;
  let rating: number | null = null;
  let pendingPromotion: { orig: string; dest: string } | null = null;
  let reconnecting = false;
  let reconnectAttempt = 0;
  let turnAbort: AbortController | null = null;
  let busy = false;
  let resigning = false;
  // A brief ring + sparkle on the square a move just landed on, so every
  // move gets feedback, not only the one that ends the position (which
  // used to leave multi-move draw holds reading as silent until the end).
  let moveEffect: { dest: string; correct: boolean; id: number } | null = null;
  let moveEffectId = 0;
  function showMoveEffect(dest: string, correct: boolean) {
    const id = ++moveEffectId;
    moveEffect = { dest, correct, id };
    setTimeout(() => { if (moveEffect?.id === id) moveEffect = null; }, 500);
  }
  let mounted = false;
  let ratingAdvanceTimer: ReturnType<typeof setTimeout> | null = null;

  $: current = positions[index];
  $: format = current?.format ?? 'play';
  /** Moves a round lasts when it's counted on screen: a quick round's, or a full draw hold's. */
  $: countedMoves = current?.keepMoves ?? (format === 'play' && current?.goal === 'draw' ? DRAW_HOLD_MOVES : null);
  $: ringTotal = countedMoves ?? MOVE_CAP;
  /** What the goal is, in a word, for the safe-or-blunder copy. */
  $: stakes = current?.goal === 'draw' ? 'draw' : 'win';
  $: sideToPlay = current?.sideToPlay ?? 'white';
  $: passedSoFar = results.filter((result) => result?.passed).length;
  $: gradedSoFar = results.filter(Boolean).length;

  $: themeFound = current ? skillById(current.skillId) : null;
  $: themeTag = themeFound ? `${themeFound.skill.name} · ${themeFound.level.label} Elo` : null;
  const GOAL_TEXT = { win: 'win', draw: 'hold the draw', mate: 'checkmate', promote: 'win', 'win-pawn': 'win' } as const;
  const PASS_TEXT: Record<string, string> = {
    promoted: 'The pawn promoted and it’s still winning.',
    checkmate: 'Checkmate.',
    rook_won: 'Their rook is gone and the win is safe.',
    pawn_won: 'Their pawn is gone and the win is safe.',
    held: `You held the draw for ${DRAW_HOLD_MOVES} moves.`,
    theoretical_draw: 'Held: they can’t win from here. It’s a dead draw.',
  };

  function showPosition(fen: string): boolean {
    const check = validatePosition(fen);
    if (!check.valid) {
      console.error('[session] rejected invalid position', check.reasons, check.parseError);
      engine.disableUserMoves();
      dispatch('unavailable');
      return false;
    }
    engine.loadFen(fen);
    engine.setAutoArrowsAndSquares([], []);
    engine.setMoveAnnotation(null, null, null);
    engine.syncBoard();
    return true;
  }

  // ── Review: after a position is graded, step through it with the
  // tablebase's verdict (eval bar), a badge on each of your moves, and
  // "Watch it play out" for best play from where it ended.
  /** Pause between moves while watching it play out. */
  const WATCH_STEP_MS = 700;
  let review: PositionReview | null = null;
  let reviewFailed = false;
  /** 0 = the starting position; n = after the n-th move shown. */
  let reviewStep = 0;
  /** How many continuation moves have been revealed. */
  let revealed = 0;
  let watching = false;
  let reviewToken = 0;

  $: shownPlies = review ? [...review.plies, ...review.continuation.slice(0, revealed)] : [];
  // A played move graded "blunder", unless the "??" verdict is hidden (rating-test review).
  $: isMarkedBlunder = (ply: ReviewPly, i: number) => !hideBlunderBadge && i < playedCount && ply.quality === 'blunder';
  $: playedCount = review?.plies.length ?? 0;
  $: shownEval = review ? (reviewStep === 0 ? review.start : shownPlies[reviewStep - 1] ?? null) : null;
  $: shownVerdict = shownEval?.verdict ?? null;
  $: shownMate = shownEval?.mate ?? null;
  /** The opponent's share of the eval bar, from the top: full for a known forced mate, nearly full for a win. */
  $: opponentShare = shownVerdict === 'win' ? (shownMate !== null ? 0 : 8) : shownVerdict === 'loss' ? (shownMate !== null ? 100 : 92) : 50;
  // Like an engine bar: M4 when you mate in 4, -M4 when you're mated, # once it's on the board.
  // A number, like an engine: a draw is 0.0 (exact, from the tablebase);
  // a win or loss with no known mate distance gets the engine's score.
  $: shownEngine = shownEval ? engineEvals[shownEval.fen] ?? null : null;
  $: verdictLabel = shownMate === 0 ? '#'
    : shownMate !== null ? (shownMate > 0 ? `M${shownMate}` : `-M${-shownMate}`)
    : shownVerdict === 'draw' ? '0.0'
    : shownEngine?.mate != null ? (shownEngine.mate > 0 ? `M${shownEngine.mate}` : `-M${-shownEngine.mate}`)
    : shownEngine?.cp != null ? `${shownEngine.cp >= 0 ? '+' : '−'}${(Math.abs(shownEngine.cp) / 100).toFixed(1)}`
    : '…';
  $: if (!ratingTest && shownEval && shownMate === null && shownVerdict && shownVerdict !== 'draw') void engineEval(shownEval.fen);
  $: verdictSpoken = shownMate === 0 ? 'checkmate'
    : shownMate !== null ? (shownMate > 0 ? `you mate in ${shownMate}` : `you're mated in ${-shownMate}`)
    : `${shownVerdict ?? 'unknown'} for you`;
  $: canWatch = !!review && !!lastResult && !lastResult.passed && review.continuation.length > 0;
  // Say what the replay shows: after a mistake it's the punishment, otherwise
  // the line that would have done the job.
  $: watchLabel = lastResult?.reason === 'result_changed'
    ? 'See how it’s a blunder'
    : current?.goal === 'draw' ? 'See how to hold it' : 'See how to finish it';

  // Engine scores for the eval bar, from the learner's side, cached by FEN.
  // Desktop only: the bar is hidden on phones, so don't spend their battery.
  let engineEvals: Record<string, { cp: number | null; mate: number | null }> = {};
  const engineAsked = new Set<string>();
  async function engineEval(fen: string) {
    if (engineAsked.has(fen) || typeof window === 'undefined' || !window.matchMedia('(min-width: 641px)').matches) return;
    engineAsked.add(fen);
    try {
      const { getSharedStockfish } = await import('$lib/engine/sharedStockfish');
      const shared = getSharedStockfish();
      await shared.ready;
      const best = await shared.client.getBestMove(fen, { movetimeMs: 300 });
      const sign = sideToPlay === 'white' ? 1 : -1; // client scores are White-positive
      engineEvals = { ...engineEvals, [fen]: { cp: best.cp == null ? null : sign * best.cp, mate: best.mate == null ? null : sign * best.mate } };
    } catch {
      engineAsked.delete(fen);
    }
  }

  function resetReview() {
    reviewToken += 1;
    review = null;
    reviewFailed = false;
    reviewStep = 0;
    revealed = 0;
    watching = false;
  }

  async function loadReview(at: number, played: string[]) {
    const token = ++reviewToken;
    const response = await authedFetch(`/api/levels/exam/${sessionId}/review`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ index: at, moves: played }),
    }).catch(() => null);
    if (token !== reviewToken || phase !== 'graded') return;
    if (!response?.ok) { reviewFailed = true; return; }
    const loaded = await response.json() as PositionReview;
    review = loaded;
    await tick(); // let shownPlies catch up before stepping to the end
    if (token !== reviewToken) return;
    showReviewStep(loaded.plies.length, false);
  }

  function showReviewStep(step: number, withSound: boolean) {
    if (!review || !current) return;
    reviewStep = Math.max(0, Math.min(step, shownPlies.length));
    const ply: ReviewPly | undefined = shownPlies[reviewStep - 1];
    const before = reviewStep > 1 ? shownPlies[reviewStep - 2].fen : review.start.fen;
    const reviewFen = ply?.fen ?? review.start.fen;
    if (!showPosition(reviewFen)) return;
    engine.syncBoard(ply ? [ply.uci.slice(0, 2) as any, ply.uci.slice(2, 4) as any] : undefined);
    if (withSound && ply) playMoveSound(before, ply.uci.slice(0, 2), ply.uci.slice(2, 4), ply.uci[4]);
    // Badges only on your own moves that were actually played.
    const graded = ply && ply.byLearner && ply.quality && reviewStep <= playedCount ? ply : null;
    const badge = graded && !(hideBlunderBadge && graded.quality === 'blunder') ? graded : null;
    engine.setMoveAnnotation(badge ? badge.uci.slice(0, 2) : null, badge ? badge.uci.slice(2, 4) : null, badge?.quality ?? null);
    const better = graded?.quality === 'blunder' ? graded.better?.uci : null;
    engine.setAutoArrows(better ? [{ orig: better.slice(0, 2), dest: better.slice(2, 4), brush: 'g' }] : []);
  }

  function step(delta: number) {
    if (watching) return;
    showReviewStep(reviewStep + delta, delta === 1);
  }

  async function watchItPlayOut() {
    if (!review) return;
    // Clicking while it plays stops it where it is.
    if (watching) { reviewToken += 1; watching = false; return; }
    const token = ++reviewToken;
    watching = true;
    revealed = 0;
    await tick();
    showReviewStep(playedCount, false);
    for (let i = 0; i < review.continuation.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, WATCH_STEP_MS));
      if (token !== reviewToken || phase !== 'graded') return;
      revealed = i + 1;
      await tick();
      showReviewStep(playedCount + i + 1, true);
    }
    watching = false;
  }

  function onReviewKey(event: KeyboardEvent) {
    if (phase !== 'graded' || !review || watching) return;
    const target = event.target as HTMLElement | null;
    if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return;
    if (event.key === 'ArrowLeft') { step(-1); event.preventDefault(); }
    if (event.key === 'ArrowRight') { step(1); event.preventDefault(); }
  }

  /** Never guesses: waits and retries while the tablebase or server is unreachable. */
  async function requestTurn(body: Record<string, unknown>, onVerdict?: (correct: boolean) => void): Promise<any | null> {
    turnAbort?.abort();
    const controller = new AbortController();
    turnAbort = controller;
    try {
      const response = await fetchWithReconnect(
        async () => {
          const response = await authedFetch(`/api/levels/exam/${sessionId}/turn`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...(onVerdict ? { accept: 'application/x-ndjson' } : {}) },
          body: JSON.stringify(body),
          signal: controller.signal,
          });
          if (!onVerdict || !response.ok || !response.headers.get('content-type')?.includes('application/x-ndjson') || !response.body) return response;
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let pending = '';
          let result: { status: number; payload: unknown } | null = null;
          for (;;) {
            const { value, done } = await reader.read();
            pending += decoder.decode(value, { stream: !done });
            const lines = pending.split('\n');
            pending = lines.pop() ?? '';
            for (const line of lines) {
              if (!line) continue;
              const event = JSON.parse(line);
              if (event.type === 'verdict' && !controller.signal.aborted) onVerdict(event.correct);
              if (event.type === 'result') result = event;
            }
            if (done) break;
          }
          if (!result) throw new Error('Incomplete turn response');
          return new Response(JSON.stringify(result.payload), { status: result.status, headers: { 'content-type': 'application/json' } });
        },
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
    if (ratingAdvanceTimer) { clearTimeout(ratingAdvanceTimer); ratingAdvanceTimer = null; }
    const position = positions[index];
    if (!position) { dispatch('done', { results, score, skills, rating }); return; }
    resetReview();
    moves = [];
    userMoves = 0;
    lastResult = null;
    pendingPromotion = null;
    // Not "Your move." yet: moves are only accepted once the server's first
    // turn is in (and any opening move has played). Saying it early let
    // players move into a board that snapped their move back.
    statusText = 'Getting the position ready…';
    busy = true; // Give up waits too: cancelling the first turn read as a server error
    phase = 'playing';
    await tick();
    engine.setOrientation(position.sideToPlay);
    engine.disableUserMoves();
    // Resuming after a reload: carry on from the moves the server kept.
    const resumed = position.line?.length ? fenAfter(position.fen, position.line) : null;
    if (resumed) moves = [...position.line!];
    const openingFen = resumed ?? position.setup?.fen ?? position.fen;
    if (!validatePosition(openingFen).valid) { dispatch('unavailable'); return; }
    // Ask for the first turn now; it's ready by the time the opening move has played.
    const firstTurn = requestTurn({ index, moves });
    firstTurn.catch(() => {}); // handled where it's awaited below
    if (resumed) {
      showPosition(resumed);
    } else if (position.setup) {
      // Like a puzzle: the opponent moves first, then it's your turn.
      statusText = 'Opponent to move…';
      showPosition(position.setup.fen);
      engine.disableUserMoves();
      await new Promise((resolve) => setTimeout(resolve, SETUP_PAUSE_MS));
      if (positions[index] !== position || phase !== 'playing') return;
      const { uci } = position.setup;
      const before = engine.getFen();
      if (engine.applyMoveToGame(uci.slice(0, 2), uci.slice(2, 4))) {
        if (!validatePosition(engine.getFen()).valid) { dispatch('unavailable'); return; }
        engine.syncBoard([uci.slice(0, 2) as any, uci.slice(2, 4) as any]);
        playMoveSound(before, uci.slice(0, 2), uci.slice(2, 4), undefined);
      } else {
        showPosition(position.fen);
      }
    } else {
      showPosition(position.fen);
    }
    // syncBoard sets destinations from the FEN. Keep the board locked until
    // the server's opening turn (and any opponent move) has actually arrived.
    engine.disableUserMoves();
    const shownAt = Date.now();
    const opponentFirst = !resumed && new Chess(position.fen).turn() !== position.sideToPlay[0];
    if (new Chess(resumed ?? position.fen).turn() !== position.sideToPlay[0]) statusText = 'Opponent is thinking…';
    const reply = await firstTurn.catch(() => undefined);
    // The server plays the opponent's first move: let the position be seen first.
    if (opponentFirst && reply?.turn?.reply) {
      const pause = SETUP_PAUSE_MS;
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, pause - (Date.now() - shownAt))));
    }
    // null = cancelled on purpose (a newer request owns the outcome).
    if (reply === null) return;
    if (positions[index] !== position || phase !== 'playing') return;
    busy = false;
    await handle(reply ?? null);
  }

  async function beginCompletedReview() {
    if (reviewIndex === null) return;
    const position = positions[reviewIndex];
    const result = results[reviewIndex];
    if (!position || !result) { dispatch('unavailable'); return; }
    index = reviewIndex;
    resetReview();
    moves = [...(position.line ?? [])];
    userMoves = result.userMoves;
    lastResult = result;
    pendingPromotion = null;
    busy = false;
    phase = 'graded';
    await tick();
    engine.setOrientation(position.sideToPlay);
    engine.disableUserMoves();
    if (!showPosition(position.fen)) return;
    await loadReview(reviewIndex, moves);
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

  async function handle(reply: any, movedAt?: number) {
    if (!reply || reply.error) {
      if (reply?.error === 409) { await reload(); return; }
      dispatch('unavailable');
      return;
    }
    const turn = reply.turn as TurnResult;
    userMoves = turn.userMoves;
    if (turn.status !== 'ready' && turn.reply && !(await showReply(turn.reply.uci, movedAt))) {
      // The server already saved its reply. Restore its authoritative line
      // instead of enabling the board while it is still the opponent's turn.
      await reload();
      return;
    }
    if (reply.result) {
      results[index] = reply.result;
      if (Array.isArray(reply.tail)) {
        positions = [...positions.slice(0, index + 1), ...reply.tail];
        const done = results.slice(0, index + 1);
        results = [...done, ...reply.tail.map(() => null)];
      }
      results = results;
      if (reply.result.passed) {
        let streak = 0;
        for (let i = index; i >= 0 && results[i]?.passed; i--) streak++;
        celebrateCombo(streak, $coachTone === 'funny');
      }
      lastResult = reply.result;
      masteryReaction = null;
      if (mastery && $coachTone === 'funny') {
        const reason = reply.result.reason;
        if (reason === 'found' || reason === 'missed') {
          masteryReaction = nextMasteryReaction(reason === 'found' ? 'moveCorrect' : 'moveIncorrect');
        } else if (current?.goal === 'draw' && reason !== 'judged' && reason !== 'misjudged') {
          if (reply.result.passed) masteryReaction = nextMasteryReaction('drawHeld');
          else if (reason === 'result_changed') masteryReaction = nextMasteryReaction('drawLost');
        } else if (current?.goal !== 'draw') {
          if (reply.result.passed && !['judged', 'kept'].includes(reason)) {
            masteryReaction = nextMasteryReaction('win');
          } else if (!reply.result.passed && ['result_changed', 'stalemate'].includes(reason)) {
            masteryReaction = nextMasteryReaction('miss');
          }
        }
      }
      score = reply.score;
      skills = reply.skills;
      rating = reply.rating ?? null;
      if (reply.next) { positions = [...positions, reply.next]; results = [...results, null]; }
      phase = 'graded';
      playVerdictSound(reply.result.passed);
      if (reply.result.passed) {
        popScore(format === 'judge' ? 'Correct!' : current?.goal === 'mate' ? 'Checkmate!' : current?.goal === 'draw' && format !== 'puzzle' ? 'Held!' : 'Solved!', {
          big: true,
          color: '#b6eb88',
          ttl: 1050,
        });
      }
      dispatch('graded', { index, result: reply.result, score: reply.score });
      if (ratingTest) {
        ratingAdvanceTimer = setTimeout(() => {
          ratingAdvanceTimer = null;
          if (phase === 'graded') nextPosition();
        }, reply.score?.complete || format === 'judge' ? RATING_FINISH_MS : reply.result.passed ? RATING_ADVANCE_MS : RATING_MISS_ADVANCE_MS);
      } else {
        void loadReview(index, moves);
      }
      return;
    }
    if (current?.format === 'judge' && current.candidate) {
      // Nothing to play: the arrowed move is the question.
      statusText = 'Your call.';
      const { uci } = current.candidate;
      // Nothing moves in a judge round: syncBoard hands the pieces back after the setup move.
      engine.lockBoard();
      engine.setAutoArrows([{ orig: uci.slice(0, 2), dest: uci.slice(2, 4), brush: 'g' }]);
      return;
    }
    statusText = 'Your move.';
    engine.enableUserMoves();
  }

  /** Safe or blunder: send the call, then play the arrowed move so the verdict has something to point at. */
  async function answer(call: 'safe' | 'blunder') {
    const position = current;
    if (busy || phase !== 'playing' || !position?.candidate) return;
    unlockAudio();
    busy = true;
    statusText = 'Checking your call…';
    const reply = await requestTurn({ index, answer: call });
    busy = false;
    if (reply === null) return;
    if (positions[index] !== position || phase !== 'playing') return;
    if (reply?.result) {
      const { uci } = position.candidate;
      const before = engine.getFen();
      engine.setAutoArrows([]);
      if (engine.applyMoveToGame(uci.slice(0, 2), uci.slice(2, 4), uci[4])) {
        moves = [uci];
        engine.syncBoard([uci.slice(0, 2) as any, uci.slice(2, 4) as any]);
        playMoveSound(before, uci.slice(0, 2), uci.slice(2, 4), uci[4]);
        showMoveEffect(uci.slice(2, 4), !!reply.result.safe);
      }
    }
    await handle(reply);
  }

  async function showReply(uci: string, movedAt?: number): Promise<boolean> {
    // A beat so the reply reads as a move, not a jump. The server's round
    // trip already counts towards it, so a quick reply isn't held back twice.
    const wait = movedAt === undefined ? 0 : REPLY_GAP_MS - (Date.now() - movedAt);
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    const before = engine.getFen();
    const [from, to, promotion] = [uci.slice(0, 2), uci.slice(2, 4), uci[4]];
    if (!engine.applyMoveToGame(from, to, promotion)) return false;
    if (!validatePosition(engine.getFen()).valid) { dispatch('unavailable'); return true; }
    moves = [...moves, uci];
    engine.syncBoard([from as any, to as any]);
    playMoveSound(before, from, to, promotion);
    return true;
  }

  function needsPromotion(orig: string, dest: string) {
    const piece = new Chess(engine.getFen()).get(orig as any);
    return piece?.type === 'p' && (dest[1] === '8' || dest[1] === '1');
  }

  async function onUserMove(orig: string, dest: string) {
    if (phase !== 'playing') { engine.holdMove(orig, dest); return; }
    if (busy) { engine.revertToCurrent(); engine.disableUserMoves(); return; }
    // A safe-or-blunder round is answered with the buttons, never on the board.
    if (current?.format === 'judge') { engine.revertToCurrent(); engine.lockBoard(); return; }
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
    if (!validatePosition(engine.getFen()).valid) { engine.revertToCurrent(); dispatch('unavailable'); return; }
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(before, orig, dest, promotion);
    const played = [...moves, `${orig}${dest}${promotion ?? ''}`];
    moves = played;
    statusText = 'Checking your move…';
    const movedAt = Date.now();
    let verdictShown = false;
    const reply = await requestTurn({ index, moves: played }, (correct) => {
      if (verdictShown || positions[index] !== position || phase !== 'playing') return;
      verdictShown = true;
      showMoveEffect(dest, correct);
    });
    // null = this request was cancelled on purpose (e.g. Give up pressed while
    // the reply was pending); the newer request handles the outcome. Treating
    // it as an error showed "The test stopped working".
    if (reply === null) return;
    if (positions[index] !== position || phase !== 'playing') return;
    if (reply?.error === 400) {
      moves = played.slice(0, -1);
      showPosition(before);
      statusText = 'That move couldn’t be checked. Please play it again.';
      engine.enableUserMoves();
      return;
    }
    // Only show a verdict once the server has checked the move. An optimistic
    // green cue incorrectly celebrated losing moves on slow connections.
    if (!verdictShown && reply?.turn && !reply.error) showMoveEffect(dest, reply.turn.status !== 'fail');
    await handle(reply, movedAt);
  }

  async function giveUp() {
    if (resigning || phase !== 'playing' || !current) return;
    resigning = true;
    busy = true;
    engine.disableUserMoves();
    const position = current;
    const reply = await requestTurn({ index, resign: true });
    busy = false;
    resigning = false;
    if (positions[index] !== position) return;
    await handle(reply);
  }

  function nextPosition() {
    if (ratingAdvanceTimer) { clearTimeout(ratingAdvanceTimer); ratingAdvanceTimer = null; }
    const nextIndex = results.findIndex((result) => !result);
    if (nextIndex < 0 || score?.complete) { dispatch('done', { results, score, skills, rating }); return; }
    index = nextIndex;
    void beginPosition();
  }

  onMount(() => {
    if (boardEl) {
      engine.mount(boardEl, (orig, dest) => void onUserMove(orig, dest));
    }
    mounted = true;
    if (reviewIndex !== null) void beginCompletedReview();
    else void beginPosition();
  });
  onDestroy(() => {
    turnAbort?.abort();
    if (ratingAdvanceTimer) clearTimeout(ratingAdvanceTimer);
    if (mounted) engine.destroy();
  });

  const promotionChoices = [
    { piece: 'q', name: 'queen' }, { piece: 'r', name: 'rook' },
    { piece: 'b', name: 'bishop' }, { piece: 'n', name: 'knight' },
  ];
  $: promotionMenuFromTop = pendingPromotion
    ? (sideToPlay === 'white' ? pendingPromotion.dest[1] === '8' : pendingPromotion.dest[1] === '1') : true;
  $: promotionMenuStyle = pendingPromotion
    ? `left: ${(sideToPlay === 'white' ? 'abcdefgh'.indexOf(pendingPromotion.dest[0]) : 7 - 'abcdefgh'.indexOf(pendingPromotion.dest[0])) * 12.5}%;` : '';
  $: goalText = current ? `${GOAL_TEXT[current.goal][0].toUpperCase()}${GOAL_TEXT[current.goal].slice(1)}` : '';
  $: ratingGoalText = format === 'puzzle'
    ? (current?.theme === 'tactics' ? 'Find the best move' : current?.goal === 'mate' ? 'Checkmate in one' : current?.goal === 'draw' ? 'Find the only move that holds' : 'Find the only winning move')
    : format === 'judge' ? 'Safe or blunder?'
    : format === 'convert' ? 'Finish the win'
    : format === 'hold' ? `Hold the draw for ${countedMoves} moves`
    : goalText;
  $: missionCard = ratingTest || !!mastery || !!dailyChallenge;
  $: masteryBrief = !current ? ''
    : current.goal === 'mate' ? `Deliver checkmate within ${MOVE_CAP} moves. Solve it once and it’s mastered.`
    : current.goal === 'draw' ? `Hold the draw for ${DRAW_HOLD_MOVES} moves. Solve it once and it’s mastered.`
    : `Keep the win and finish it within ${MOVE_CAP} moves. Solve it once and it’s mastered.`;
  $: sessionTotal = Math.max(total, positions.length);
  $: isLast = gradedSoFar >= sessionTotal || !!score?.complete;
</script>

<svelte:window on:keydown={onReviewKey} />

<div class="arena" class:rating-test={ratingTest} class:daily-challenge={!!dailyChallenge}>
  {#if ratingTest}
    <header class="arena-header">
      <div>
        <span class="test-name">{title}</span>
      </div>
      <div
        class="header-progress"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax={sessionTotal}
        aria-valuenow={gradedSoFar}
        aria-valuetext={`${Math.min(index + 1, sessionTotal)} of ${sessionTotal}`}
      >
        <span aria-hidden="true">Round {Math.min(index + 1, sessionTotal)} of {sessionTotal}</span>
        <ol class="pips" aria-hidden="true">
          {#each Array(sessionTotal) as _, i}
            <li class:current={i === index && phase === 'playing'} class:pass={results[i]?.passed} class:fail={results[i] && !results[i]?.passed}></li>
          {/each}
        </ol>
      </div>
    </header>
  {/if}
  <section class="board-column" aria-label="Position">
    <div class="board-row">
    <!-- Always laid out (hidden while playing) so the board never changes
         size when the review opens: chessground draws arrows from the size
         it measured, and a late resize left them off-centre. -->
    {#if !ratingTest && phase === 'graded' && review}
      <div class="eval-bar" class:learner-black={sideToPlay === 'black'} role="img" aria-label={`Tablebase: ${verdictSpoken}`}>
        <div class="eval-track"><div class="eval-fill" style:height={`${opponentShare}%`}></div><div class="eval-mid"></div></div>
        <span class="eval-label">{verdictLabel}</span>
      </div>
    {:else}
      <div class="eval-bar placeholder" aria-hidden="true"><div class="eval-track"></div><span class="eval-label">&nbsp;</span></div>
    {/if}
    <div class="board-square" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
      <Board bind:el={boardEl} success={phase === 'graded' && !!lastResult?.passed} failed={!ratingTest && !hideBlunderBadge && phase === 'graded' && !lastResult?.passed} />
      {#if moveEffect}
        {#key moveEffect.id}
          <MoveEffect dest={moveEffect.dest} correct={moveEffect.correct} orientation={sideToPlay} />
        {/key}
      {/if}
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
    </div>
    {#if phase === 'playing' && current && format !== 'judge' && !ratingTest}
      <!-- Phones: below the board, so the first thing under the goal is the
           position, not an invitation to quit. The panel's copy is hidden there. -->
      <button class="give-up give-up-below" on:click={giveUp} disabled={resigning}>{resigning ? 'Giving up…' : 'Give up this position'}</button>
    {/if}
  </section>

  <section class="panel" aria-label={title}>
    {#if mastery && !ratingTest}
      <header class="mastery-head">
        <span class="mastery-eyebrow">Mastery Test</span>
        <h2 class="mastery-name">{mastery.name}</h2>
        <div class="mastery-progress">
          <!-- A test is a short run of the set: the run leads, the whole set is the small print. -->
          <span class="mastery-count">Position <strong>{Math.min(index + 1, positions.length)}</strong> of {positions.length}<span class="mastery-set">&nbsp;·&nbsp;{mastery.done}/{mastery.total} mastered</span></span>
          <ol class="mastery-bar" aria-hidden="true">
            {#each positions as _, i}<li class:done={results[i]?.passed} class:missed={results[i] && !results[i]?.passed} class:now={i === index && !results[i]}></li>{/each}
          </ol>
        </div>
      </header>
    {:else if dailyChallenge}<header class="daily-head">
      <span><span class="daily-mark" aria-hidden="true">♟︎</span> Daily Endgame #{dailyChallenge.number}</span>
      <small>One attempt</small>
    </header>
    {:else if !ratingTest}<div class="head">
      <!-- While a position is being played the Elo sits big under the goal;
           in the review there's no room there, so it moves up here. -->
      {#if liveRating && phase !== 'playing'}
        <span class="live-elo" aria-live="polite"><small>Elo</small> {liveRating.value}{#if liveRating.delta}<b class:up={liveRating.delta > 0} class:down={liveRating.delta < 0}>{liveRating.delta > 0 ? '▲' : '▼'}{Math.abs(liveRating.delta)}</b>{/if}</span>
      {:else}<span></span>{/if}
      <span class="count">{counter ?? `${Math.min(index + 1, sessionTotal)} of ${sessionTotal}`}</span>
    </div>
    {#if !counter}<ol class="pips" aria-label={showScore ? `${passedSoFar} of ${gradedSoFar} correct so far` : `${gradedSoFar} of ${sessionTotal} done`}>
      {#each Array(sessionTotal) as _, i}
        <li class:current={i === index && phase === 'playing'} class:pass={showScore && results[i]?.passed} class:fail={showScore && results[i] && !results[i]?.passed} class:done={!showScore && results[i]}></li>
      {/each}
    </ol>{/if}{/if}

    {#if ratingTest && liveRating}
      <div class="panel-elo" aria-live="polite">
        <span>Estimated Elo</span>
        <strong>{liveRating.value}</strong>
        {#if liveRating.delta}<b class:up={liveRating.delta > 0} class:down={liveRating.delta < 0}>{liveRating.delta > 0 ? '▲' : '▼'} {Math.abs(liveRating.delta)}</b>{/if}
      </div>
    {/if}

    {#if phase === 'playing' && current}
      <div class="message" class:mastery-message={mastery && !ratingTest}>
        {#if themeMode === 'always' && themeTag}<span class="theme-tag">{themeTag}</span>{/if}
        <!-- Phones in a course's frame: the move counter as a ring (see course-chrome.css). -->
        <div class="move-ring" style={`--p: ${Math.min(100, (userMoves / ringTotal) * 100) * 3.6}deg; --ring: ${current.goal === 'draw' ? '#60a5fa' : current.goal === 'mate' ? '#fb923c' : '#b6eb88'}`} aria-hidden="true">
          <b>{Math.min(userMoves, ringTotal)}</b><small>of {ringTotal}</small>
        </div>
        <p class="goal-sub">{current.goal === 'draw' ? `Survive ${ringTotal} moves` : current.goal === 'mate' ? `Checkmate within ${ringTotal} moves` : `Finish within ${ringTotal} moves`}</p>
        {#if missionCard}
          <div class="mission-heading">
            <span class="mission-icon" aria-hidden="true"><Icon name="target" size={22} tone="inherit" /></span>
            <span class="mission-title">
              <small>{ratingTest ? 'Your mission' : dailyChallenge ? 'Today’s challenge' : 'Your goal'}</small>
              <h1>{dailyChallenge ? 'Convert the win' : ratingGoalText}</h1>
            </span>
          </div>
          {#if dailyChallenge}
            <p class="prompt-copy daily-brief">You have a winning position. Finish the job against Maia without letting the advantage slip.</p>
          {:else if !ratingTest}<p class="prompt-copy">{masteryBrief}</p>{/if}
          {#if format === 'judge' && current.candidate}
            <p class="judge-copy">Does <strong>{current.candidate.san}</strong> keep the {stakes}, or throw it away?</p>
            <div class="judge-buttons">
              <button type="button" class="judge safe" on:click={() => answer('safe')} disabled={busy}>Safe</button>
              <button type="button" class="judge blunder" on:click={() => answer('blunder')} disabled={busy}>Blunder</button>
            </div>
          {:else}
            <div class="mission-meta" aria-label={dailyChallenge ? 'Daily challenge conditions' : 'Test conditions'}>
              {#if dailyChallenge}
                <span><Icon name="target" size={13} tone="inherit" glow={false} />You play {sideToPlay}</span>
                <span><Icon name="bolt" size={13} tone="inherit" glow={false} />Maia defends</span>
                <span><Icon name="flame" size={13} tone="inherit" glow={false} />Fewer moves is better</span>
              {:else if format === 'puzzle'}
                <span><Icon name="target" size={13} tone="inherit" glow={false} />One move</span>
              {:else}
                <span><Icon name="bolt" size={13} tone="inherit" glow={false} />Maia defends</span>
              {/if}
              <span><Icon name="bulb" size={13} tone="inherit" glow={false} />No hints</span>
            </div>
          {/if}
        {:else}
          <h1>{goalText}</h1>
        {/if}
        {#if countedMoves}
          <!-- A quick round's goal already says how many moves. -->
          <p class="hold-line">{current.keepMoves ? 'Moves' : `Survive ${countedMoves} moves`}</p>
          <p class="hold-progress" aria-live="polite">{Math.min(userMoves, countedMoves)}/{countedMoves}</p>
        {/if}
        {#if liveRating && !ratingTest}
          <p class="live-big" aria-live="polite">Elo {liveRating.value}{#if liveRating.delta}<b class:up={liveRating.delta > 0} class:down={liveRating.delta < 0}>{liveRating.delta > 0 ? '▲' : '▼'}{Math.abs(liveRating.delta)}</b>{/if}</p>
        {/if}
        <!-- Just the goal. Routine status ("Your move.", "Checking…") stays
             out of the way; only a real problem is worth words here. -->
        {#if reconnecting}
          <p class="reconnecting" role="status">Reconnecting… (attempt {reconnectAttempt})</p>
        {:else if !ROUTINE_STATUS.has(statusText)}
          <p aria-live="polite">{statusText}</p>
        {:else if ['Getting the position ready…', 'Checking your move…', 'Checking your call…', 'Opponent to move…', 'Opponent is thinking…'].includes(statusText)}
          <SlowWait funny={$coachTone === 'funny'} thinking={statusText === 'Opponent is thinking…'} />
        {/if}
      </div>
      {#if ratingTest}
        <div class="test-note">
          <span class="test-note-icon"><Icon name="bolt" size={18} tone="inherit" glow={false} /></span>
          <span><strong>Adaptive test</strong><small>Your next position gets harder or easier based on this result.</small></span>
        </div>
      {/if}
      <!-- A quiet link, not a button: quitting shouldn't be the loudest thing on screen. -->
      {#if format !== 'judge' && !ratingTest}<button class="give-up" on:click={giveUp} disabled={resigning}>{resigning ? 'Giving up…' : 'Give up this position'}</button>{/if}
    {:else if phase === 'graded' && lastResult && !ratingTest}
      <div class="message" class:failed={!lastResult.passed} class:soft={hideBlunderBadge} class:success={lastResult.passed} role="status">
        {#if themeMode !== 'never' && themeTag}<span class="theme-tag">{themeTag}</span>{/if}
        {#if lastResult.reason === 'judged' || lastResult.reason === 'misjudged'}
          <h1>{#if lastResult.passed}{#if ratingTest}<span class="rating-check-pop" aria-hidden="true"><Icon name="check" size={20} tone="green" glow={false} /></span>{/if}Correct — {lastResult.safe ? 'it’s safe' : 'it’s a blunder'}{:else}Not quite — {lastResult.safe ? 'it was safe' : 'it was a blunder'}{/if}</h1>
          <p><strong>{current?.candidate?.san}</strong> {lastResult.safe ? `keeps the ${stakes}.` : `throws away the ${stakes}.`}</p>
          {#if !lastResult.safe && !lastResult.passed && lastResult.alternatives?.length}<p>Kept it: <strong>{lastResult.alternatives.join(', ')}</strong>.</p>{/if}
        {:else if lastResult.reason === 'found'}
          <h1>{#if ratingTest}<span class="rating-check-pop" aria-hidden="true"><Icon name="check" size={20} tone="green" glow={false} /></span>{/if}<EmojiText text={masteryReaction ?? `Correct — ${current?.goal === 'mate' ? 'checkmate' : 'the only move'}`} /></h1>
          <p>{current?.goal === 'mate' ? 'Mate in one, found.' : `Every other move ${current?.goal === 'draw' ? 'loses' : 'lets the win slip'}.`}</p>
        {:else if lastResult.reason === 'missed'}
          <!-- Keep the move-specific explanation below the tone-aware headline. -->
          <h1><EmojiText text={masteryReaction ?? wrongLine(index).replace(/\.$/, '')} /></h1>
          <p>{current?.goal === 'mate' ? 'Mate in one was' : 'The only move was'} <strong>{lastResult.alternatives?.join(' or ')}</strong>.</p>
        {:else if lastResult.reason === 'kept'}
          <h1>{#if ratingTest}<span class="rating-check-pop" aria-hidden="true"><Icon name="check" size={20} tone="green" glow={false} /></span>{/if}<EmojiText text={masteryReaction ?? `Correct — ${current?.goal === 'draw' ? 'held' : 'still winning'}`} /></h1>
          <p>You kept the {stakes} for {lastResult.userMoves} moves.</p>
        {:else if lastResult.passed}
          <h1>{#if ratingTest}<span class="rating-check-pop" aria-hidden="true"><Icon name="check" size={20} tone="green" glow={false} /></span>{/if}<EmojiText text={masteryReaction ?? (ratingTest ? `Correct — ${current?.goal === 'draw' ? 'held' : current?.goal === 'mate' ? 'checkmate' : 'converted'}` : current?.goal === 'draw' ? 'Held' : current?.goal === 'mate' ? 'Checkmate' : 'Converted')} /></h1>
          <p>{current?.goal === 'mate' ? `You mated in ${lastResult.userMoves} moves.` : PASS_TEXT[lastResult.reason] ?? 'Done.'}</p>
        {:else if ratingTest}
          <!-- Rating test misses stay generic: no chess reasoning, win-the-room
               neutrality, no matter the actual reason (stalemate, resigned, …). -->
          <h1>Not quite</h1>
          <p>On to the next one.</p>
        {:else if lastResult.reason === 'stalemate'}
          <h1><EmojiText text={masteryReaction ?? 'Stalemate'} /></h1>
          <p><strong>{lastResult.played}</strong> leaves their king out of check but with no legal move, so it’s a draw.</p>
          {#if lastResult.alternatives?.length}<p>Kept the win: <strong>{lastResult.alternatives.join(', ')}</strong>.</p>{/if}
        {:else if lastResult.reason === 'result_changed'}
          <h1><EmojiText text={masteryReaction ?? (current?.goal === 'draw' ? 'That loses' : 'That throws away the win')} /></h1>
          {#if masteryReaction}<p>{current?.goal === 'draw' ? 'That move loses the draw.' : 'That move lets the win slip.'}</p>{/if}
        {:else if lastResult.reason === 'repetition'}
          <h1>Draw by repetition</h1><p>The same position came up three times, which is a draw. Make progress instead of repeating.</p>
        {:else if lastResult.reason === 'resigned'}
          <h1>Position given up</h1><p>{mastery ? 'No problem: it comes back in your next run.' : 'It counts as a miss.'}{review ? ' Watch how it’s finished below.' : ''}</p>
        {:else}
          <h1>{MOVE_CAP} moves without finishing</h1><p>{current?.goal === 'mate' ? 'Still winning, but the mate has to come inside the move limit.' : 'Still winning, but it has to be finished inside the move limit.'}</p>
        {/if}
      </div>
      {#if !ratingTest && review}
        <div class="review">
          <span class="review-title">Review the line</span>
          <ol class="move-list" aria-label="Moves">
            {#each shownPlies as ply, i}
              <li>
                <button type="button" class="ply" class:active={reviewStep === i + 1} class:yours={ply.byLearner} class:after={i >= playedCount}
                  class:q-blunder={isMarkedBlunder(ply, i)} class:q-best={i < playedCount && ply.quality === 'best'}
                  disabled={watching} on:click={() => showReviewStep(i + 1, false)}
                  aria-label={`${ply.san}${i < playedCount && ply.quality && !(hideBlunderBadge && ply.quality === 'blunder') ? `, ${ply.quality === 'blunder' ? 'changed the result' : ply.quality === 'best' ? 'only move' : 'good'}` : ''}`}
                >{ply.san}{#if isMarkedBlunder(ply, i)}??{:else if i < playedCount && ply.quality === 'best'}!{/if}</button>
              </li>
            {/each}
          </ol>
          {#if reviewStep > playedCount}
            <p class="review-note">Best play from here.</p>
          {/if}
          <div class="review-controls">
          <div class="review-nav">
            <button type="button" aria-label="First position" on:click={() => step(-reviewStep)} disabled={watching || reviewStep === 0}><Icon name="first" size={18} tone="inherit" glow={false} /></button>
            <button type="button" aria-label="Previous move" on:click={() => step(-1)} disabled={watching || reviewStep === 0}><Icon name="prev" size={18} tone="inherit" glow={false} /></button>
            <button type="button" aria-label="Next move" on:click={() => step(1)} disabled={watching || reviewStep >= shownPlies.length}><Icon name="next" size={18} tone="inherit" glow={false} /></button>
            <button type="button" aria-label="Last move" on:click={() => step(shownPlies.length - reviewStep)} disabled={watching || reviewStep >= shownPlies.length}><Icon name="last" size={18} tone="inherit" glow={false} /></button>
          </div>
          {#if canWatch}
            <button type="button" class="secondary watch" on:click={watchItPlayOut}>
              <Icon name={watching ? 'stop' : revealed ? 'replay' : 'play'} size={16} tone="inherit" glow={false} /><span class="watch-long">{watching ? 'Stop' : revealed ? 'Watch again' : watchLabel}</span><span class="watch-short">{watching ? 'Stop' : revealed ? 'Again' : lastResult?.reason === 'result_changed' ? 'Why?' : 'Show me'}</span>
            </button>
          {/if}
          </div>
        </div>
      {:else if reviewFailed}
        <p class="small">The move review couldn’t load.</p>
      {/if}
      {#if hasPassMark && showScore && score && !score.complete && !score.stillPassable}
        <p class="note-inline">A pass is out of reach this time. Finish the rest for practice, or retry with new positions.</p>
      {/if}
      {#if !ratingTest}
        <button class="primary" on:click={reviewIndex !== null ? () => dispatch('reviewclose') : nextPosition}>{reviewIndex !== null ? 'Back to results' : isLast ? 'See your result →' : 'Next position →'}</button>
      {/if}
    {/if}
  </section>
</div>

<style>
  /* Keep the Mastery Test on the exact same stage as Learn: a viewport-sized
     square beside a fixed 440px panel. Changing modes must not move or resize
     either column. */
  .arena{
    --stage-size:calc(var(--board-d) + 60px);
    width:calc(var(--stage-size) + 440px);
    margin:auto;display:grid;grid-template-columns:var(--stage-size) 440px;gap:0;
    overflow:hidden;border-radius:4px;background:#2c4234
  }
  .arena.rating-test{--stage-size:calc(var(--board-d) + 60px);width:calc(var(--stage-size) + 440px);grid-template-columns:var(--stage-size) 440px;grid-template-rows:auto var(--stage-size);border:1px solid #263e2f;border-radius:16px;background:#1e3225;box-shadow:0 22px 60px rgba(0,0,0,.3)}
  .arena-header{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:24px;padding:14px 18px;border-bottom:1px solid #273f30;background:#1d2f24}
  .arena-header>div:first-child{display:flex;align-items:center;gap:12px}.test-name{color:#f1efe9;font-size:.82rem;font-weight:900}
  .header-progress{display:flex;min-width:420px;align-items:center;gap:14px}.header-progress>span{flex:none;min-width:15ch;text-align:right;font-variant-numeric:tabular-nums;color:#aaa79f;font-size:.69rem;font-weight:850;letter-spacing:.06em;text-transform:uppercase}.header-progress .pips{width:100%}
  /* Missed positions are red, so the bar shows at a glance how the test went. */
  .header-progress .pips li.fail{background:#c25454}
  .board-column{position:relative;display:flex;box-sizing:border-box;width:100%;height:var(--stage-size);min-width:0;align-items:center;justify-content:center;padding:30px 0 30px 60px;background:#1e3225}
  .rating-test .board-column{padding:30px;background:#1c2e23}
  .board-row{position:relative;width:100%;max-height:100%;aspect-ratio:1}
  .board-square{position:relative;width:100%;height:100%;min-width:0;aspect-ratio:1;background:#1f3326}
  /* Same look as Convert It's bar, from the tablebase: the learner's colour fills from the bottom. */
  /* The review eval bar lives in Learn's existing board gutter instead of
     taking a grid column and squeezing the chessboard. */
  .eval-bar{position:absolute;z-index:2;top:0;bottom:0;left:-48px;width:32px;display:flex;flex-direction:column;align-items:center;gap:7px}
  .eval-track{position:relative;flex:1;width:100%;display:flex;flex-direction:column;border-radius:4px;overflow:hidden;background:#f0ede8;border:1px solid #4e7254;box-shadow:0 0 0 1px rgba(0,0,0,.5),0 0 8px rgba(0,0,0,.4)}
  .eval-fill{width:100%;background:#263e2f;transition:height .45s cubic-bezier(.4,0,.2,1)}
  .learner-black .eval-track{background:#263e2f}
  .learner-black .eval-fill{background:#f0ede8}
  .eval-mid{position:absolute;left:0;right:0;top:50%;height:1px;background:rgba(251,146,60,.6);pointer-events:none}
  .eval-label{width:48px;text-align:center;font-size:.72rem;font-weight:850;color:#d8d6cf}
  .eval-bar.placeholder{visibility:hidden}
  .review{display:flex;flex-direction:column;gap:10px}
  .review-title{color:#898d84;font-size:.66rem;font-weight:900;letter-spacing:.09em;text-transform:uppercase}
  .review-controls{display:flex;flex-direction:column;gap:10px}
  /* The bottom button (Give up / Next position) sits at the panel's foot, so
     the move review loading in above it can't shift it under the cursor. */
  .panel>.primary{margin-top:auto}
  .watch-short{display:none}
  .move-list{display:flex;flex-wrap:wrap;gap:5px;margin:0;padding:0;list-style:none;max-height:150px;overflow-y:auto}
  .ply{padding:5px 8px;border:1px solid #2a4233;border-radius:8px;background:#253c2e;color:#8f8b84;font:inherit;font-size:.82rem;font-weight:700;cursor:pointer}
  .ply.yours{color:#e8e4dc}
  .ply.after{font-style:italic;border-style:dashed}
  .ply.q-blunder{color:#ff8a8a;border-color:#6b2d2d}
  .ply.q-best{color:#f0c24b}
  .ply.active{background:#243a2c;border-color:#8f8b84}
  .ply:focus-visible{outline:2px solid #f5f3ee;outline-offset:2px}
  .review-note{margin:0;color:#b7b2a9;font-size:.86rem;line-height:1.5}
  .review-nav{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
  .watch{display:inline-flex;align-items:center;justify-content:center;gap:8px}
  .review-nav button{display:grid;place-items:center;padding:9px 0;border:1px solid #2f4736;border-radius:9px;background:#2a4233;color:#d1cdc5;font-size:.9rem;cursor:pointer}
  .review-nav button:disabled{opacity:.4;cursor:default}
  .review-nav button:focus-visible{outline:2px solid #f5f3ee;outline-offset:2px}
  .panel{display:flex;box-sizing:border-box;height:var(--stage-size);min-width:0;flex-direction:column;gap:14px;padding:20px;overflow-y:auto;background:#1f3326}
  .daily-challenge .panel{padding:24px;background:linear-gradient(155deg,#253c2e,#1f3326 72%);border-left:1px solid #284132}
  .daily-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:14px;border-bottom:1px solid #2a4133;color:#e9e7df}
  .daily-head>span{display:flex;align-items:center;gap:9px;font-size:.78rem;font-weight:900}.daily-head small{color:#8e9288;font-size:.63rem;font-weight:900;letter-spacing:.1em;text-transform:uppercase}
  .daily-mark{display:grid;width:29px;height:29px;place-items:center;border:1px solid rgba(182, 235, 136,.28);border-radius:9px;background:rgba(182, 235, 136,.08);color:#b6eb88;font-family:'Segoe UI Symbol','DejaVu Sans',serif;font-size:1rem}
  .daily-challenge .message{position:relative;min-height:252px;padding:25px;overflow:hidden;border-color:#35523b;border-radius:17px;background:#2a4133;box-shadow:0 14px 34px rgba(0,0,0,.2)}
  .daily-challenge .message::before{content:'';position:absolute;top:0;left:25px;width:70px;height:3px;border-radius:0 0 999px 999px;background:#b6eb88}
  .daily-challenge .mission-icon{width:50px;height:50px;border-color:rgba(182, 235, 136,.3);background:#172c1c;color:#b6eb88}
  .daily-challenge .mission-title small{color:#b6eb88}.daily-challenge .mission-title h1{font-size:2.15rem!important}
  .daily-challenge .daily-brief{max-width:34ch;margin-top:22px!important;color:#bdc0b7!important;font-size:.93rem;line-height:1.6!important}
  .daily-challenge .mission-meta{margin-top:20px}.daily-challenge .mission-meta span{border-radius:10px;background:#203528}
  .daily-challenge .give-up{margin-top:auto}
  .rating-test .panel{padding:24px;background:radial-gradient(110% 70% at 12% 0%,rgba(182, 235, 136,.075),transparent 52%),linear-gradient(155deg,#22382a,#1f3326 68%);border-left:1px solid #284132}
  .rating-test .panel>.primary{margin-top:0}
  .panel-elo{display:flex;align-items:baseline;gap:9px;padding:11px 14px;border:1px solid rgba(182, 235, 136,.24);border-radius:11px;background:rgba(182, 235, 136,.06);font-variant-numeric:tabular-nums}.panel-elo span{color:#b6eb88;font-size:.66rem;font-weight:900;letter-spacing:.08em;text-transform:uppercase}.panel-elo strong{color:#fff;font-size:1.35rem;font-weight:950;letter-spacing:-.03em}.panel-elo b{font-size:.78rem}.panel-elo b.up{color:#b6eb88}.panel-elo b.down{color:#ff8a8a}
  .theme-tag{display:block;margin-bottom:8px;color:#b6eb88;font-size:.72rem;font-weight:900;letter-spacing:.09em;text-transform:uppercase}
  .head{display:flex;justify-content:space-between;align-items:center;gap:12px;color:#b6eb88;font-size:.72rem;font-weight:900;letter-spacing:.09em;text-transform:uppercase}
  .count{color:#bbb6ae;font-variant-numeric:tabular-nums}
  .mastery-head{display:flex;flex-direction:column;gap:4px;padding:2px 2px 4px}
  .mastery-eyebrow{color:#b6eb88;font-size:.68rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
  .mastery-name{margin:0;color:#f5f3ee;font-size:1.3rem;font-weight:900;line-height:1.2;letter-spacing:-.02em}
  .mastery-progress{display:flex;flex-direction:column;gap:8px;margin-top:10px;padding:12px 14px;border:1px solid #2a4233;border-radius:12px;background:rgba(23, 37, 29,.28)}
  .mastery-count{color:#a9ada4;font-size:.82rem;font-weight:700;font-variant-numeric:tabular-nums}
  .mastery-count strong{color:#fff;font-size:1rem;font-weight:950}
  .mastery-bar{display:flex;gap:4px;margin:0;padding:0;list-style:none}
  .mastery-bar li{flex:1;height:7px;border-radius:7px;background:#243a2c}
  .mastery-bar li.done{background:#b6eb88;box-shadow:0 0 8px rgba(182, 235, 136,.35)}
  .mastery-bar li.missed{background:#e5534b}
  .mastery-bar li.now{background:#56795c}
  .mastery-set{color:#7d8178;font-weight:650}
  .message .hold-line{margin:6px 0 0;color:#d1cdc5;font-size:1rem;font-weight:800}
  .message .hold-progress{margin:2px 0 0;color:#f4f2ed;font-size:2.25rem;font-weight:950;line-height:1;font-variant-numeric:tabular-nums;letter-spacing:-.04em}
  .message .live-big{margin:14px 0 0;color:#f5f3ee;font-size:1.6rem;font-weight:950;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
  .message .live-big b{margin-left:10px;font-size:1rem}
  .live-big b.up{color:#b6eb88}.live-big b.down{color:#ff8a8a}
  .live-elo{color:#f5f3ee;font-size:.95rem;letter-spacing:0;text-transform:none;font-variant-numeric:tabular-nums}
  .live-elo small{margin-right:4px;color:#b6eb88;font-size:.68rem;font-weight:900;letter-spacing:.09em;text-transform:uppercase}
  .live-elo b{margin-left:6px;font-size:.78rem}
  .live-elo b.up{color:#b6eb88}.live-elo b.down{color:#ff8a8a}
  .pips{display:flex;gap:5px;margin:0;padding:0;list-style:none}
  .pips li{flex:1;height:6px;border-radius:6px;background:#243a2c}
  .pips li.current{background:#527658}
  .pips li.pass,.pips li.done{background:#b6eb88}
  .pips li.fail{background:#c25454}
  .message{padding:20px;border-radius:14px;background:#253c2e;border:1px solid #294132}
  .rating-test .message{position:relative;min-height:220px;padding:24px;overflow:hidden;border-color:#35523b;border-radius:17px;background:linear-gradient(145deg,rgba(43, 66, 52,.98),rgba(33, 54, 41,.96));box-shadow:0 16px 38px rgba(0,0,0,.2),inset 0 1px 0 rgba(255,255,255,.025)}
  .rating-test .message::before{content:'';position:absolute;top:0;left:24px;width:72px;height:2px;border-radius:0 0 999px 999px;background:#b6eb88;box-shadow:0 0 16px rgba(182, 235, 136,.7)}
  .rating-test .message::after{content:'';position:absolute;right:-50px;bottom:-70px;width:170px;height:170px;border-radius:50%;background:rgba(182, 235, 136,.055);filter:blur(20px);pointer-events:none}
  .mission-heading{position:relative;z-index:1;display:flex;align-items:flex-start;gap:14px}
  .mission-icon{display:grid;width:44px;height:44px;flex:none;place-items:center;border:1px solid rgba(182, 235, 136,.24);border-radius:13px;background:rgba(182, 235, 136,.08);color:#b6eb88;box-shadow:inset 0 1px 0 rgba(255,255,255,.035),0 8px 22px rgba(0,0,0,.16)}
  .mission-title{display:flex;min-width:0;flex-direction:column;gap:4px}.mission-title small{color:#b6eb88;font-size:.65rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}.mission-title h1{margin:0!important;color:#f5f6f1;font-size:clamp(1.75rem,2.2vw,2.2rem)!important;line-height:1.08!important;letter-spacing:-.035em!important;text-wrap:balance}
  .prompt-copy{position:relative;z-index:1;margin:18px 0 0!important;max-width:32ch;color:#a9ada4!important;font-size:.88rem;line-height:1.55!important}
  .mission-meta{position:relative;z-index:1;display:flex;flex-wrap:wrap;gap:7px;margin-top:17px}.mission-meta span{display:inline-flex;align-items:center;gap:6px;padding:6px 9px;border:1px solid #36533c;border-radius:999px;background:rgba(23, 37, 29,.32);color:#bfc2b9;font-size:.68rem;font-weight:800;white-space:nowrap}.mission-meta span:first-child{color:#d5d8d0}
  .test-note{display:flex;align-items:center;gap:12px;padding:13px 14px;border:1px solid #2a4233;border-radius:13px;background:rgba(23, 37, 29,.28);color:#b9bcb3}.test-note-icon{display:grid;width:34px;height:34px;flex:none;place-items:center;border-radius:10px;background:rgba(245,197,66,.09);color:#e7c45c}.test-note>span:last-child{display:flex;min-width:0;flex-direction:column;gap:2px}.test-note strong{color:#e6e8e1;font-size:.79rem}.test-note small{color:#898d84;font-size:.72rem;line-height:1.4}
  .judge-copy{position:relative;z-index:1;margin:16px 0 0!important;color:#c9ccc3!important;font-size:.95rem}.judge-copy strong{color:#f5c542}
  .judge-buttons{position:relative;z-index:1;display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}
  .judge{padding:14px 10px;border:0;border-radius:12px;font:inherit;font-size:1.02rem;font-weight:950;cursor:pointer;transition:transform .1s,filter .15s}
  .judge.safe{background:#b6eb88;color:#1e3225;box-shadow:0 4px 0 #2b7a45}
  .judge.blunder{background:#ef5f5f;color:#1c0505;box-shadow:0 4px 0 #8f2b2b}
  .judge:hover{filter:brightness(1.07)}.judge:active{transform:translateY(2px)}.judge:disabled{opacity:.6;cursor:default}
  .judge:focus-visible{outline:2px solid #f5f3ee;outline-offset:3px}
  .message h1{margin:0 0 9px;font-size:2rem;line-height:1.15;letter-spacing:-.02em}
  .message p{margin:6px 0;color:#b7b2a9;line-height:1.55}
  .small{font-size:.82rem;color:#7f7b74!important}
  .message.failed,.message.success,.rating-test .message.failed,.message.failed.soft{border-color:#2c4234;background:#1c2d22}
  .message.failed{animation:shake .32s ease}
  .rating-test .message.failed,.message.failed.soft{animation:none}
  .message.success{animation:pop .28s ease}
  .rating-check-pop{display:inline-flex;align-items:center;justify-content:center;width:1.4em;height:1.4em;margin-right:.3em;border-radius:50%;background:rgba(182, 235, 136,.16);transform:scale(1);vertical-align:-.28em;animation:check-pop .4s cubic-bezier(.34,1.56,.64,1)}
  @keyframes check-pop{0%{transform:scale(0)}60%{transform:scale(1.2)}100%{transform:scale(1)}}
  .skill{display:block;margin-bottom:6px;color:#b6eb88;font-size:.7rem;font-weight:900;letter-spacing:.08em;text-transform:uppercase}
  .note-inline{margin:0;color:#e8c46a;font-size:.84rem;line-height:1.5}
  .reconnecting{color:#e8c46a!important;font-weight:800}
  .primary,.secondary{box-sizing:border-box;width:100%;border:0;border-radius:11px;padding:13px 16px;font:inherit;font-weight:900;cursor:pointer;text-align:center}
  .primary{background:#b6eb88;color:#1e3225;box-shadow:0 4px 0 #2b7a45}
  .primary:active{transform:translateY(2px);box-shadow:0 2px 0 #2b7a45}
  .secondary{background:#2a4233;color:#d1cdc5;border:1px solid #2f4736}
  .secondary:disabled{opacity:.5}
  .give-up-below{display:none}
  .move-ring,.goal-sub{display:none}
  .give-up{align-self:center;margin-top:auto;padding:7px 10px;border:0;background:none;color:#777a72;font:inherit;font-size:.78rem;font-weight:750;text-decoration:none;cursor:pointer;transition:color .15s,background .15s}.give-up:hover{border-radius:8px;background:rgba(255,255,255,.035);color:#c9cdc4}.give-up:disabled{opacity:.5;cursor:default}
  .primary:focus-visible,.secondary:focus-visible{outline:2px solid #f5f3ee;outline-offset:3px}
  /* Same picker as the lesson board. The piece must reset chessground's
     global piece styling (absolute, 12.5% wide), or it escapes its button. */
  .promotion-menu{position:absolute;top:0;width:12.5%;z-index:20;display:flex;flex-direction:column;overflow:hidden;background:#f4f4f4;border-radius:0 0 6px 6px;box-shadow:0 4px 14px rgba(0,0,0,.45)}
  .promotion-menu-bottom{top:auto;bottom:0;flex-direction:column-reverse;border-radius:6px 6px 0 0;box-shadow:0 -4px 14px rgba(0,0,0,.45)}
  .promotion-choice,.promotion-cancel{position:relative;width:100%;aspect-ratio:1;flex:0 0 auto;display:grid;place-items:center;padding:0;border:0;background:#f4f4f4;color:#6e8e73;cursor:pointer}
  .promotion-choice:hover,.promotion-choice:focus-visible,.promotion-cancel:hover,.promotion-cancel:focus-visible{background:#dedede;outline:none}
  .promotion-choice piece{position:relative;inset:auto;width:100%;height:100%;display:block;transform:none;background-size:contain;background-position:center;background-repeat:no-repeat;pointer-events:none}
  .promotion-cancel{font:400 2rem/1 'Nunito Variable',sans-serif}
  @keyframes pop{0%{transform:scale(.98)}60%{transform:scale(1.01)}}
  @keyframes shake{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
  @media(max-width:1000px){
    .give-up{flex:none;padding:4px 8px}
    .panel .give-up{display:none}
    .give-up-below{display:block;margin:4px auto 0}
    /* Draw positions: "Survive 8 moves 3/8" on one line, not two tall ones. */
    .rating-test .message .hold-line{display:inline-block;margin:10px 8px 0 0;font-size:.85rem}
    .rating-test .message .hold-progress{display:inline-block;margin:0;font-size:1.05rem}
    .arena{
      --mobile-nav-height:58px;
      --mobile-panel-height:clamp(250px,34vh,290px);
      --mobile-panel-height:clamp(250px,34svh,290px);
      --mobile-bottom-space:max(12px,env(safe-area-inset-bottom,0px));
      --mobile-arena-size:min(100vw,calc(100vh - var(--mobile-nav-height) - var(--mobile-panel-height) - var(--mobile-bottom-space)));
      --mobile-arena-size:min(100vw,calc(100svh - var(--mobile-nav-height) - var(--mobile-panel-height) - var(--mobile-bottom-space)));
      width:max(280px,var(--mobile-arena-size));max-width:min(100%,480px);grid-template-columns:minmax(0,1fr);margin:0 auto;border-radius:0;
    }
    /* Sized so the full board fits under it on a 568px-tall iPhone SE:
       just the goal and the pills. */
    .arena.rating-test{
      --mobile-panel-height:clamp(150px,23vh,185px);
      --mobile-panel-height:clamp(150px,23svh,185px);
      --mobile-arena-size:min(100vw,calc(100svh - var(--mobile-nav-height) - var(--mobile-panel-height) - 58px - var(--mobile-bottom-space)));
      width:max(280px,var(--mobile-arena-size));max-width:min(100%,480px);grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto;border-radius:12px
    }
    .arena-header{padding:10px 12px;gap:10px}.arena-header>div:first-child{flex-direction:column;align-items:flex-start;gap:5px}.header-progress{min-width:0;flex:1;flex-direction:column;align-items:flex-end;gap:5px}.header-progress .pips{width:100%}
    /* Phones: panel on top, board at the bottom (thumb reach), like every
       other mode. */
    .board-column{order:2;width:100%;height:auto;aspect-ratio:1;padding:12px;box-sizing:border-box;flex-direction:column}
    .board-row{width:100%}
    .panel{order:1;height:var(--mobile-panel-height);min-height:0;max-height:none;padding:12px 16px;overflow:hidden}
    .daily-challenge{--mobile-panel-height:clamp(220px,31svh,270px)}
    .daily-challenge .panel{padding:14px 16px}.daily-challenge .daily-head{padding-bottom:9px}.daily-challenge .message{min-height:0;padding:17px 18px}.daily-challenge .message::before{left:18px}.daily-challenge .mission-icon{width:38px;height:38px}.daily-challenge .mission-title h1{font-size:1.55rem!important}.daily-challenge .daily-brief{margin-top:11px!important;font-size:.8rem;line-height:1.45!important}.daily-challenge .mission-meta{margin-top:10px}.daily-challenge .mission-meta span{padding:4px 7px;font-size:.61rem}
    /* One fixed panel height while playing and reviewing, so the board below
       never moves. The message is the only part that flexes (and scrolls if
       a long explanation doesn't fit); the bottom button (Give up / Next
       position) stays in the same place. */
    .message{flex:1 1 auto;min-height:0;overflow-y:auto}
    .mastery-eyebrow,.mastery-name{display:none}
    .mastery-head{padding:0}
    .mastery-progress{margin-top:0;padding:0;border:0;background:none;gap:6px}
    .mastery-count{font-size:.74rem}.mastery-count strong{font-size:.86rem}
    .mastery-message .prompt-copy{margin-top:10px!important;font-size:.84rem}.mastery-message .mission-meta{margin-top:10px}
    .mastery-message .mission-icon{width:38px;height:38px}.mastery-message .mission-title h1{font-size:1.55rem!important}
    .rating-test .message{min-height:0;padding:16px 18px}.rating-test .message::before{left:18px}.test-note{display:none}.mission-heading{gap:11px}.mission-icon{width:38px;height:38px}.mission-title h1{font-size:1.55rem!important}.prompt-copy{margin-top:10px!important}.mission-meta{margin-top:10px}
    .review-controls{display:grid;grid-template-columns:repeat(4,minmax(34px,44px)) minmax(0,1fr);gap:6px}
    .review-nav{display:contents}
    .watch{padding:8px 10px;font-size:.82rem;white-space:nowrap}
    .watch-long{display:none}
    .watch-short{display:inline}
    .review-note{display:none}
    .panel>.primary{flex:none;height:40px;padding-top:0;padding-bottom:0}
    /* Phones: no eval bar. Making room for it when the review opened made
       the board resize and jitter; the result message already says who
       stood how, so the board just keeps its full width. */
    .board-column{aspect-ratio:auto}
    .board-row{aspect-ratio:auto}
    .eval-bar{display:none}
    /* Phones: the review is the nav buttons and the board; the move chips
       were clutter on a narrow panel. */
    .move-list{display:none}
  }
  @media(max-width:640px){
    .arena{width:min(100%,var(--mobile-arena-size));max-width:480px;overflow:visible;background:#16241c}
    .board-column{padding:8px;background:#16241c}
    /* Compact enough that an in-play panel fits its reserved slot, so the
       whole board stays on screen below it. */
    .panel{padding:10px 12px;gap:10px;background:#16241c}
    .daily-challenge .panel{padding:10px 12px;background:#1c2d22}.daily-challenge .daily-head{padding-bottom:7px}.daily-challenge .daily-head>span{font-size:.7rem}.daily-challenge .daily-mark{width:25px;height:25px}.daily-challenge .message{padding:14px}.daily-challenge .message::before{left:14px;width:48px;height:2px}.daily-challenge .daily-brief{margin-top:8px!important}.daily-challenge .mission-meta span:last-child{display:none}
    .rating-test .panel{padding:10px 12px;background:#1c2d22}.rating-test .board-column{padding:4px}.rating-test .message{min-height:0;padding:13px 14px}.rating-test .message::before{left:14px;width:48px}.rating-test .message::after,.test-note{display:none}.mission-heading{gap:10px}.mission-icon{width:34px;height:34px;border-radius:10px}.mission-title{gap:1px}.mission-title small{font-size:.56rem}.mission-title h1{font-size:1.38rem!important;line-height:1.15!important}.prompt-copy{margin:8px 0 0!important;font-size:.76rem}.mission-meta{gap:5px;margin-top:8px}.mission-meta span{padding:4px 7px;font-size:.61rem}.judge-copy{margin-top:6px!important;font-size:.8rem}.judge-buttons{margin-top:8px;gap:8px}.judge{padding:9px 8px;font-size:.92rem}
    .message{padding:12px 14px}
    .message h1{margin:0 0 4px;font-size:1.5rem;line-height:1.2}
    .message p{margin:3px 0}
    .primary,.secondary{padding:10px 14px}
  }
  @media(max-width:1000px){
    /* Keep the stable-height prompt, but never pay for it by shrinking the
       chessboard. Short phones can scroll the stage by a few pixels. */
    .arena,
    .arena.rating-test{width:min(100%,480px);max-width:480px}
  }
  @media(prefers-reduced-motion:reduce){.message.failed,.message.success,.rating-check-pop{animation:none}}
  /* Phones: one square-wide column gave ~36px buttons down five squares of
     the board. A row of thumb-sized buttons along the promoting edge instead. */
  /* Rating-test stage: the position and the next action remain the focus. */
  .arena.rating-test { border: 1px solid #3b5942; border-radius: 20px; background: #22382a; box-shadow: 0 7px 0 #17251d, 0 24px 60px #0006; }
  .rating-test .arena-header { padding: 16px 22px; border-color: #3b5542; background: #294132; }
  .rating-test .test-name { color: #edf7e8; font-size: .88rem; }
  .rating-test .header-progress>span { color: #c2d5be; }
  .rating-test .board-column { background: #22382a; }
  .rating-test .board-square { border-radius: 9px; box-shadow: 0 7px 0 #192920, 0 12px 25px #0005; }
  .rating-test .panel { background: #294132; border-color: #3b5942; }
  .rating-test .message { border-radius: 16px; border-color: #46674b; background: #263e2c; }
  .rating-test .mission-icon { border-radius: 14px; background: #35583b; color: #b6eb88; }
  .rating-test .mission-title small { color: #b6eb88; }
  .rating-test .mission-title h1 { color: #f4f8ef; }
  .rating-test .mission-meta span { border-radius: 9px; background: #2a4233; color: #d1e2cd; }
  .rating-test .test-note { border-radius: 13px; border-color: #3c5942; background: #20372a; }
  .rating-test .primary { border-radius: 12px; box-shadow: 0 4px 0 #94d46c; }
  @media (max-width: 900px) {
    .arena.rating-test { border-radius: 0 0 16px 16px; }
    .rating-test .arena-header { padding: 10px 14px; }
    .rating-test .panel { padding: 14px; }
  }
</style>
