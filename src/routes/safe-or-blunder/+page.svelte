<script lang="ts">
  import { COURSE_RECOMMENDATION } from '$lib/skill/diagnostics';
  import { localYmd } from '$lib/journey/rewards';
  import { goto } from '$app/navigation';
  import Icon from '$lib/components/Icon.svelte';
  import { onMount, onDestroy, tick } from 'svelte';
  import { Chess } from 'chess.js';
  import { cancelXpCelebrationThrottle, syncXpAndCelebrateThrottled } from '$lib/utils/xpSync';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import GameIntro from '$lib/components/GameIntro.svelte';
  import { ladderHref, ladderLabel, recordLadderRun, type LadderLevel, type LadderVerdict } from '$lib/arcade/ladder';
  import { runLadderLevel } from '$lib/arcade/ladderAccess';
  import { sobLevelBand } from '$lib/arcade/sobScoring';
  import GameResult from '$lib/components/GameResult.svelte';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import { supabase } from '$lib/supabase';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { getSharedStockfish } from '$lib/engine/sharedStockfish';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { pieceSet, boardTheme, playerRating, addRatingGain } from '$lib/stores/progress';
  import { recordSkillAttempt } from '$lib/skill/record';
  import { CATEGORY_LABEL, classifyEndgame, asEndgameCategory, type EndgameCategory } from '$lib/endgame/categories';
  import { recordModeScore } from '$lib/skill/history';
  import { markArcadeRunPlayed, requestArcadeRun } from '$lib/arcadeSession';
  import { track } from '$lib/analytics';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import { celebratePersonalBest } from '$lib/confetti';
  import { bestLine } from '$lib/arcadeFeel';
  import { checkRankUpAndNotify } from '$lib/utils/rankUp';
  import { popScore } from '$lib/juice';
  import '$lib/styles/theme.css';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';
  import {
    SOB_RUN_POSITIONS,
    QUESTION_TIME,
    buildRefutationLine,
    comboMultiplier,
  } from '$lib/arcade/sobScoring';
  import { correctSobCall, sobOutcomeReward, sobRunSummary, type SobOutcome } from '$lib/arcade/sobOutcome';
  import type { SobAnswerLog } from '$lib/arcade/runLog';
  import {
    buildReplaySequence,
    hasPromotionReadyPawn,
    promotionEpilogue,
    type ReplayMove,
  } from '$lib/arcade/sobReplay';
  import {
    CHECKUP_DRILL_IDS,
    SOB_ONBOARDING_POSITIONS,
    SOB_ONBOARDING_STORAGE_KEY,
    SOB_ONBOARDING_TIME,
    checkupWeakSpot,
    nextStepForCategory,
    orderCheckupDrills,
    selectOnboardingDrills,
    shouldFinishSobRun,
    shouldShowSobCheckup,
  } from '$lib/arcade/sobOnboarding';

  interface SobRow {
    id: number;
    fen: string;
    proposed_move_uci: string;
    proposed_move_san: string;
    is_safe: boolean;
    refutation_move_uci: string | null;
    refutation_move_san: string | null;
    pattern_tag: string;
    difficulty: number;
    continuation_moves_uci: string | null;
    endgame_category: string | null;
  }

  let drills: SobRow[] = [];
  let currentIndex = 0;
  let loading = true;
  let loadError = '';

  // phase: 'question' | 'refutation' | 'result'
  type Phase = 'question' | 'refutation' | 'result';
  let phase: Phase = 'question';
  let wasCorrect = false;
  let autoFailedRefutation = false;
  let timedOutQuestion = false;

  // Full punishing line the player must play out (their moves + auto opponent replies).
  let refutationLine: { uci: string; san: string; isUser: boolean }[] = [];
  let refIdx = 0;
  $: refUserTotal = refutationLine.filter((m) => m.isUser).length;
  $: refUserDone = refutationLine.slice(0, refIdx).filter((m) => m.isUser).length;

  // Stats (per-run)
  let streak = 0;
  let correctCount = 0;
  let totalCount = 0;
  $: solveRate = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  // Per-run log → end-of-run review screen.
  type RunOutcome = SobOutcome;
  interface RunEntry {
    san: string;
    isSafe: boolean;
    patternTag: string;
    refutationSan: string | null;
    outcome: RunOutcome;
    drill: SobRow; // full drill so it can be replayed on the board in review
  }
  let runLog: RunEntry[] = [];
  const entryCategory = (entry: RunEntry): EndgameCategory =>
    asEndgameCategory(entry.drill.endgame_category) ?? classifyEndgame(entry.drill.fen);
  // Weak spots diagnose verdict judgment, not the separate ability to
  // execute a refutation. A right blunder call must count as a right call.
  $: runSummary = sobRunSummary(runLog.map((entry) => entry.outcome));
  $: weakSpot = checkupWeakSpot(
    runLog.map((entry) => ({ category: entryCategory(entry), correct: correctSobCall(entry.outcome) })),
  );
  $: onboardingNextStep = nextStepForCategory(
    weakSpot?.category ?? (runLog[0] ? entryCategory(runLog[0]) : 'other'),
  );
  // Every call and refutation move this run, for the leaderboard server to re-score.
  let answerLog: SobAnswerLog[] = [];

  const PATTERN_LABEL: Record<string, string> = {
    fork: 'Fork', hangingPiece: 'Hanging piece', pin: 'Pin', skewer: 'Skewer',
    discoveredAttack: 'Discovered attack', trappedPiece: 'Trapped piece', deflection: 'Deflection',
    attraction: 'Attraction', sacrifice: 'Sacrifice', intermezzo: 'In-between move',
    overloading: 'Overloading', removeTheDefender: 'Remove the defender',
    defensiveMove: 'Defensive move', quietMove: 'Quiet move',
  };
  const patternLabel = (tag: string, isSafe: boolean) =>
    isSafe ? 'Safe move' : (PATTERN_LABEL[tag] ?? 'Tactic');
  const outcomeLabel = (o: RunOutcome) =>
    o === 'correct' ? 'Solved' : o === 'timeout' ? 'Timed out' : o === 'refutation-missed' ? 'Missed refutation' : 'Wrong call';

  // Short, theme-only line — no per-position free text. The generated
  // per-drill `explanation` field (board-specific detail like "your rook on
  // g4 falls for nothing") is sometimes wrong, so neither the live result
  // nor the review view use it; this fixed wording is always accurate.
  const PATTERN_MISSED_MESSAGE: Record<string, string> = {
    fork: 'You missed a fork.',
    hangingPiece: 'That piece was hanging.',
    pin: 'You missed a pin.',
    skewer: 'You missed a skewer.',
    discoveredAttack: 'You missed a discovered attack.',
    trappedPiece: 'That piece was trapped.',
    deflection: 'You missed a deflection.',
    attraction: 'You missed an attraction sacrifice.',
    sacrifice: 'You missed a winning sacrifice.',
    intermezzo: 'You missed an in-between move.',
    overloading: 'The defender was overloaded.',
    removeTheDefender: 'You missed removing the defender.',
    defensiveMove: 'There was a defensive resource.',
    quietMove: 'You missed a quiet move.',
  };
  function reviewMessage(e: RunEntry): string {
    if (e.isSafe) return e.outcome === 'correct' ? 'Correctly called safe.' : 'This move was actually safe.';
    if (e.outcome === 'correct') return 'Correctly spotted as a blunder and played its refutation.';
    if (e.outcome === 'refutation-missed') return 'You correctly spotted the blunder, but missed the move that punishes it. No points or streak were awarded.';
    return PATTERN_MISSED_MESSAGE[e.patternTag] ?? 'You missed the tactic here.';
  }

  // ── Ten-position timed run ──────────────────────────────────────
  // Scoring rules live in $lib/arcade/sobScoring so the leaderboard server
  // scores the run log by exactly the same rules.
  const POOL_SIZE = 60; // total drills fetched per run, split between blunder/safe

  const sobGame = GAME_BY_KEY['safe-or-blunder'];
  let started = false;
  let autoStartTried = false;
  let isOnboarding = false;
  // A full run is played at one ladder level: positions from its difficulty band.
  let ladderLevel: LadderLevel = 1000;
  let ladderVerdict: LadderVerdict | null = null;

  let runScore = 0;
  let longestCombo = 0;
  let runOver = false;
  let isNewBest = false;
  let bestRunScore = 0;
  let timeLeft = QUESTION_TIME;
  let timerId: ReturnType<typeof setInterval> | null = null;
  $: questionTime = isOnboarding ? SOB_ONBOARDING_TIME : QUESTION_TIME;
  $: introGame = isOnboarding
    ? {
        ...sobGame,
        name: 'Your first check-up',
        objective: 'Judge five endgame moves at a relaxed pace. It takes about 90 seconds and helps you learn how the mode works.',
      }
    : sobGame;
  $: introRules = isOnboarding
    ? [
        'Five positions, with 25 seconds for each decision.',
        'Call the shown move safe or a blunder.',
        'If it is a blunder, try the refutation. A mistake never ends the check-up early.',
      ]
    : sobGame.rules;

  // Combo multiplier grows every 3 correct in a row (x1 → x5).
  $: comboMult = comboMultiplier(streak);
  // bestRunScore only changes when a run ends, so it is steady to chase mid-run.
  $: chase = bestLine(runScore, bestRunScore);

  // A moment to read the position before the clock moves.
  const READ_GRACE_MS = 1000;
  let graceId: ReturnType<typeof setTimeout> | null = null;
  function stopTimer() {
    if (graceId) { clearTimeout(graceId); graceId = null; }
    if (timerId) { clearInterval(timerId); timerId = null; }
  }
  function startTimer() {
    stopTimer();
    timeLeft = questionTime;
    graceId = setTimeout(() => {
      graceId = null;
      timerId = setInterval(() => {
        timeLeft = Math.max(0, +(timeLeft - 0.1).toFixed(1));
        if (timeLeft <= 0) { stopTimer(); onAnswer(null); }
      }, 100);
    }, READ_GRACE_MS);
  }

  // Rating delta animation
  let ratingDelta: number | null = null;
  let ratingDeltaKey = 0;
  let ratingAnimDir: 'up' | 'down' = 'up';

  // Sequence navigation
  type SequenceMove = ReplayMove;
  let sequenceMoves: SequenceMove[] = [];
  let sequenceFens: string[] = [];
  let sequenceStep = 0; // 0 = at original position, k = after k moves
  let playingThrough = false;
  let sequencePreparing = false;
  let sequenceBuildToken = 0;
  let sequenceExtension: Promise<void> = Promise.resolve();

  function awardRating(delta: number) {
    addRatingGain(delta);
    ratingDelta = delta;
    ratingAnimDir = delta > 0 ? 'up' : 'down';
    ratingDeltaKey++;
  }

  function saveSobStat(correct: boolean, isSafe: boolean, patternTag: string, newStreak: number, category?: string) {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('sob-stats');
    const s = raw ? JSON.parse(raw) : {
      totalPlayed: 0, totalCorrect: 0, bestStreak: 0,
      safeCorrect: 0, safeTotal: 0,
      blunderCorrect: 0, blunderTotal: 0,
      patternStats: {} as Record<string, { correct: number; total: number }>,
      categoryStats: {} as Record<string, { correct: number; total: number }>
    };
    s.totalPlayed++;
    if (correct) {
      s.totalCorrect++;
      if (newStreak > (s.bestStreak ?? 0)) s.bestStreak = newStreak;
    }
    if (isSafe) { s.safeTotal++; if (correct) s.safeCorrect++; }
    else { s.blunderTotal++; if (correct) s.blunderCorrect++; }
    if (!s.patternStats[patternTag]) s.patternStats[patternTag] = { correct: 0, total: 0 };
    s.patternStats[patternTag].total++;
    if (correct) s.patternStats[patternTag].correct++;
    if (category) {
      s.categoryStats ??= {};
      if (!s.categoryStats[category]) s.categoryStats[category] = { correct: 0, total: 0 };
      s.categoryStats[category].total++;
      if (correct) s.categoryStats[category].correct++;
    }
    localStorage.setItem('sob-stats', JSON.stringify(s));
    syncXpAndCelebrateThrottled();
  }

  // Board state
  let boardEl: HTMLDivElement | null = null;
  let panelEl: HTMLDivElement | null = null;
  let isSuccess = false;
  let isFailed = false;
  let currentOrientation: 'white' | 'black' = 'white';
  let moveEffect: { dest: string; type: 'success' | 'error'; id: number } | null = null;
  let blunderSide: 'white' | 'black' = 'white';

  const engine = createTrainerEngine();

  // Safe or Blunder is a verdict game, not a free-move board. syncBoard()
  // derives legal destinations from the current FEN, so always lock again
  // after syncing a question or review position. The refutation phase uses
  // enableUserMoves() explicitly when the player is meant to move.
  function syncReadOnlyBoard(lastMove?: Parameters<typeof engine.syncBoard>[0]) {
    engine.syncBoard(lastMove);
    engine.disableUserMoves();
  }

  function playReadOnlyStep(step: SequenceMove) {
    const result = engine.playStep({ move: step.san, uci: step.uci });
    engine.disableUserMoves();
    return result;
  }

  $: drill = drills[currentIndex] ?? null;

  async function loadDrills() {
    loading = true;
    loadError = '';

    const fields = 'id,fen,proposed_move_uci,proposed_move_san,is_safe,refutation_move_uci,refutation_move_san,pattern_tag,difficulty,continuation_moves_uci,endgame_category';

    if (isOnboarding) {
      const { data: checkupRows } = await supabase
        .from('safe_or_blunder_drills').select(fields).in('id', [...CHECKUP_DRILL_IDS]);
      const checkup = orderCheckupDrills(checkupRows ?? []);
      if (checkup) {
        drills = checkup;
        currentIndex = 0;
        loading = false;
        showDrill(0);
        return;
      }
      const [blunderRes, safeRes] = await Promise.all([
        supabase.from('safe_or_blunder_drills').select(fields).eq('is_safe', false).order('difficulty', { ascending: true }).limit(12),
        supabase.from('safe_or_blunder_drills').select(fields).eq('is_safe', true).order('difficulty', { ascending: true }).limit(12),
      ]);
      if (blunderRes.error || safeRes.error) {
        loadError = 'Failed to load drills.';
        loading = false;
        return;
      }
      drills = selectOnboardingDrills(safeRes.data ?? [], blunderRes.data ?? []);
      if (!drills.length) {
        loadError = 'Failed to load drills.';
        loading = false;
        return;
      }
      currentIndex = 0;
      loading = false;
      showDrill(0);
      return;
    }

    ladderLevel = await runLadderLevel('safe-or-blunder', new URLSearchParams(location.search));
    const band = sobLevelBand(ladderLevel);
    const [blunderCountRes, safeCountRes] = await Promise.all([
      supabase.from('safe_or_blunder_drills').select('*', { count: 'exact', head: true }).eq('is_safe', false).gte('difficulty', band.min).lt('difficulty', band.max),
      supabase.from('safe_or_blunder_drills').select('*', { count: 'exact', head: true }).eq('is_safe', true).gte('difficulty', band.min).lt('difficulty', band.max),
    ]);

    const blunderTotal = blunderCountRes.count ?? 0;
    const safeTotal = safeCountRes.count ?? 0;

    // A stable 50/50 split is meta-gameable (players learn to expect it).
    // Randomize the mix per run within a band that still keeps blunders —
    // the harder, more valuable half — in the majority.
    const blunderShare = 0.5 + Math.random() * 0.25; // 50%–75% blunders
    const blunderCount = Math.round(POOL_SIZE * blunderShare);
    const safeCount = POOL_SIZE - blunderCount;

    const blunderOffset = Math.floor(Math.random() * Math.max(1, blunderTotal - blunderCount));
    const safeOffset = Math.floor(Math.random() * Math.max(1, safeTotal - safeCount));

    const [blunderRes, safeRes] = await Promise.all([
      supabase.from('safe_or_blunder_drills').select(fields).eq('is_safe', false).gte('difficulty', band.min).lt('difficulty', band.max).range(blunderOffset, blunderOffset + blunderCount - 1),
      supabase.from('safe_or_blunder_drills').select(fields).eq('is_safe', true).gte('difficulty', band.min).lt('difficulty', band.max).range(safeOffset, safeOffset + safeCount - 1),
    ]);

    if (blunderRes.error || safeRes.error) {
      loadError = 'Failed to load drills.';
      loading = false;
      return;
    }

    const combined = [...(blunderRes.data ?? []), ...(safeRes.data ?? [])];
    if (!combined.length) { loadError = 'Failed to load drills.'; loading = false; return; }

    // Soft difficulty ramp: order by difficulty with jitter so a run climbs
    // from easier to harder positions without being identical each time.
    drills = combined.sort((a, b) => (a.difficulty - b.difficulty) + (Math.random() - 0.5) * 80);
    currentIndex = 0;
    loading = false;
    showDrill(0);
  }

  function showDrill(index: number) {
    const d = drills[index];
    if (!d) return;

    clearAutoAdvance();
    phase = 'question';
    wasCorrect = false;
    autoFailedRefutation = false;
    timedOutQuestion = false;
    isSuccess = false;
    isFailed = false;
    sequenceMoves = [];
    sequenceFens = [];
    sequenceStep = 0;
    sequencePreparing = false;
    sequenceBuildToken++;
    const chess = new Chess(d.fen);
    blunderSide = chess.turn() === 'w' ? 'white' : 'black';
    currentOrientation = blunderSide;

    engine.setOrientation(blunderSide);
    engine.loadFen(d.fen);
    engine.setAutoArrowsAndSquares(
      [{ orig: d.proposed_move_uci.slice(0, 2), dest: d.proposed_move_uci.slice(2, 4), brush: 'g' }],
      []
    );
    syncReadOnlyBoard();
    startTimer();
  }

  async function extendToPromotion(
    finalFen: string,
    apply: (moves: SequenceMove[], fensAfterMoves: string[]) => void,
  ) {
    if (!hasPromotionReadyPawn(finalFen)) return;
    const shared = getSharedStockfish();
    await shared.ready;
    const [line] = await shared.client.analyze(finalFen, { movetimeMs: 500, multipv: 1 });
    const extension = promotionEpilogue(finalFen, line?.pv ?? [], 6);
    if (extension.moves.length) apply(extension.moves, extension.fens.slice(1));
  }

  // Build the saved line immediately, then add a short engine-verified ending
  // when it stops just before a promotion becomes visible on the board.
  function buildSequence() {
    if (!drill) return;
    const drillId = drill.id;
    const token = ++sequenceBuildToken;
    const { moves, fens } = buildReplaySequence(drill);

    // Assign at end so Svelte picks up the reactivity in one shot
    sequenceMoves = moves;
    sequenceFens = fens;
    sequenceStep = 0;

    const finalFen = fens[fens.length - 1];
    sequencePreparing = hasPromotionReadyPawn(finalFen);
    sequenceExtension = extendToPromotion(finalFen, (extraMoves, extraFens) => {
      if (token !== sequenceBuildToken || drill?.id !== drillId) return;
      sequenceMoves = [...sequenceMoves, ...extraMoves];
      sequenceFens = [...sequenceFens, ...extraFens];
    }).catch(() => {
      // The stored replay remains usable if the optional browser engine fails.
    }).finally(() => {
      if (token === sequenceBuildToken) sequencePreparing = false;
    });

    engine.loadFen(drill.fen);
    engine.setOrientation(blunderSide);
    engine.setAutoArrowsAndSquares(
      [{ orig: drill.proposed_move_uci.slice(0, 2), dest: drill.proposed_move_uci.slice(2, 4), brush: 'g' }],
      []
    );
    syncReadOnlyBoard();

  }

  async function playThrough() {
    if (playingThrough || sequenceMoves.length === 0) return;
    await sequenceExtension;
    if (playingThrough || sequenceMoves.length === 0 || phase !== 'result') return;
    playingThrough = true;
    // Reset to start
    sequenceStep = 0;
    engine.loadFen(sequenceFens[0]);
    engine.setAutoArrowsAndSquares(
      [{ orig: drill!.proposed_move_uci.slice(0, 2), dest: drill!.proposed_move_uci.slice(2, 4), brush: 'g' }],
      []
    );
    syncReadOnlyBoard();
    await new Promise<void>(r => setTimeout(r, 600));
    // Step through all moves
    for (let i = 0; i < sequenceMoves.length; i++) {
      engine.loadFen(sequenceFens[i]);
      engine.setAutoArrowsAndSquares([], []);
      syncReadOnlyBoard();
      playReadOnlyStep(sequenceMoves[i]);
      sequenceStep = i + 1;
      await new Promise<void>(r => setTimeout(r, 800));
    }
    playingThrough = false;
  }

  function stepForward() {
    if (sequenceStep >= sequenceMoves.length) return;
    engine.loadFen(sequenceFens[sequenceStep]);
    engine.setAutoArrowsAndSquares([], []);
    syncReadOnlyBoard();
    const m = sequenceMoves[sequenceStep];
    playReadOnlyStep(m);
    sequenceStep++;
  }

  function stepBackward() {
    if (sequenceStep <= 0) return;
    sequenceStep--;
    engine.loadFen(sequenceFens[sequenceStep]);
    engine.setAutoArrowsAndSquares(
      sequenceStep === 0
        ? [{ orig: drill!.proposed_move_uci.slice(0, 2), dest: drill!.proposed_move_uci.slice(2, 4), brush: 'g' }]
        : [],
      []
    );
    syncReadOnlyBoard();
  }

  // A solved position receives points only after the entire challenge:
  // safe verdict immediately, or a blunder verdict PLUS its refutation.
  // Call accuracy is recorded separately and never awards score by itself.
  function scoreSolve() {
    if (!drill) return;
    const award = sobOutcomeReward('correct', streak, timeLeft, drill.difficulty, !drill.is_safe);
    correctCount++;
    streak = award.nextStreak;
    longestCombo = Math.max(longestCombo, streak);
    const mult = comboMultiplier(streak);
    const scoreBefore = runScore;
    runScore += award.totalPoints;
    popScore(`+${award.callPoints}`, { color: '#44cc44', big: mult >= 2 });
    if (award.refutationBonus > 0) popScore(`+${award.refutationBonus} refutation!`, { big: true, color: '#f5c542' });
    if (mult >= 2) popScore(`x${mult} streak`, { big: true, color: '#f5c542' });
    if (!isOnboarding && bestRunScore > 0 && scoreBefore <= bestRunScore && runScore > bestRunScore) setTimeout(() => popScore('New best!', { big: true, color: '#f5c542', ttl: 1100 }), 380);
    awardRating(2);
    saveSobStat(true, drill.is_safe, drill.pattern_tag, streak, drill.endgame_category ?? undefined);
  }

  let answerPending = false;

  async function onAnswer(guessedSafe: boolean | null) {
    if (!drill || phase !== 'question' || answerPending) return;
    answerPending = true;
    stopTimer();
    // A real call (not a timeout): the visitor actually played.
    if (guessedSafe !== null) countStepOnce('first_play');
    // The first real answer, not opening the board, spends one free run.
    // Recheck the server-authoritative quota before recording the decision;
    // another tab may have spent the last run since preflight.
    if (guessedSafe !== null) {
      const activation = await markArcadeRunPlayed('safe-or-blunder');
      if (!activation.allowed) {
        answerPending = false;
        runOver = true; // The 429 has already opened the shared paywall.
        return;
      }
      if (activation.token) sobSessionToken = activation.token;
    }
    answerPending = false;
    totalCount++;
    answerLog = [...answerLog, {
      drillId: drill.id,
      call: guessedSafe === null ? null : guessedSafe ? 'safe' : 'blunder',
      timeLeft,
      refutation: [],
    }];

    const timedOut = guessedSafe === null;
    timedOutQuestion = timedOut;
    const correct = !timedOut && guessedSafe === drill.is_safe;

    // Authoritative skill evidence (real answers only, not timeouts).
    if (!timedOut) {
      recordSkillAttempt({
        gameKey: 'safe-or-blunder',
        contentId: drill.id,
        answer: guessedSafe,
        correct,
        category: asEndgameCategory(drill.endgame_category) ?? classifyEndgame(drill.fen),
      });
    }

    if (correct) {
      wasCorrect = true;

      if (!drill.is_safe) {
        // Blunder spotted — but points/streak are withheld until the refutation
        // is proven. A missed refutation forfeits them (see onUserMove).
        enterRefutationPhase();
      } else {
        // Safe move: nothing to prove, so score it on the call.
        scoreSolve();
        phase = 'result';
        isSuccess = true;
        unlockAudio();
        playSound('success');
        logRun('correct');
      }
    } else {
      streak = 0;
      wasCorrect = false;
      popScore(timedOut ? 'Time!' : '✗ Wrong', { color: '#ef4444' });
      awardRating(-1);
      saveSobStat(false, drill.is_safe, drill.pattern_tag, 0, drill.endgame_category ?? undefined);
      phase = 'result';
      isFailed = true;
      unlockAudio();
      playSound('fail');
      logRun(timedOut ? 'timeout' : 'wrong');

      if (!drill.is_safe) {
        buildSequence();
      }
    }
  }

  function enterRefutationPhase() {
    if (!drill) return;

    const { ok } = engine.playStep({ move: drill.proposed_move_san, uci: drill.proposed_move_uci });
    if (!ok) {
      scoreSolve();
      phase = 'result';
      isSuccess = true;
      logRun('correct');
      return;
    }

    // The player's moves (even) and the forced replies (odd), trimmed to end
    // on one of the player's moves — same line the leaderboard server checks.
    refutationLine = buildRefutationLine(drill) ?? [];
    refIdx = 0;

    // No usable line → treat the correct call as complete and score it.
    if (!refutationLine.length) { scoreSolve(); phase = 'result'; isSuccess = true; logRun('correct'); return; }

    const refutingSide = blunderSide === 'white' ? 'black' : 'white';
    currentOrientation = refutingSide;
    engine.setOrientation(refutingSide);
    engine.setAutoArrowsAndSquares([], []);
    engine.enableUserMoves();
    phase = 'refutation';
  }

  async function onUserMove(orig: string, dest: string) {
    if (phase !== 'refutation' || refIdx >= refutationLine.length) return;

    const expected = refutationLine[refIdx];
    const answer = answerLog[answerLog.length - 1];
    if (answer) answer.refutation = [...answer.refutation, orig + dest];
    const { ok } = engine.tryUserMove(orig, dest, { move: expected.san, uci: expected.uci });

    if (!ok) {
      // The verdict is right, but the position was NOT solved. Never award
      // points, streak, or a solved stat for a missed refutation in either mode.
      autoFailedRefutation = true;
      streak = sobOutcomeReward('refutation-missed', streak, timeLeft, drill?.difficulty ?? 1150, true).nextStreak;
      awardRating(-1);
      if (drill) saveSobStat(false, drill.is_safe, drill.pattern_tag, 0, drill.endgame_category ?? undefined);
      await unlockAudio();
      playSound('fail');
      moveEffect = { dest, type: 'error', id: Date.now() };
      setTimeout(() => { moveEffect = null; }, 600);
      popScore('✗ Wrong', { color: '#ef4444' });
      engine.lockBoard();
      engine.setAutoArrowsAndSquares(
        [{ orig: expected.uci.slice(0, 2), dest: expected.uci.slice(2, 4), brush: 'r' }],
        []
      );
      phase = 'result';
      isFailed = true;
      logRun('refutation-missed');
      buildSequence();
      return;
    }

    // Correct move in the line.
    await unlockAudio();
    playSound('success');
    moveEffect = { dest, type: 'success', id: Date.now() };
    setTimeout(() => { moveEffect = null; }, 600);
    refIdx++;

    // Auto-play the opponent's forced replies until it's the player's turn again.
    engine.disableUserMoves();
    while (refIdx < refutationLine.length && !refutationLine[refIdx].isUser) {
      const opp = refutationLine[refIdx];
      await new Promise<void>((r) => setTimeout(r, 450));
      const fenBefore = engine.getFen();
      engine.playStep({ move: opp.san, uci: opp.uci });
      playMoveSound(fenBefore, opp.uci.slice(0, 2), opp.uci.slice(2, 4), opp.uci[4]);
      refIdx++;
    }

    if (refIdx >= refutationLine.length) {
      // Entire refutation played out — only NOW is this a scored solve.
      engine.lockBoard();
      engine.setAutoArrowsAndSquares([], []);
      scoreSolve();
      logRun('correct');
      phase = 'result';
      isSuccess = true;
      // Nailed the whole line — roll into the next position automatically.
      scheduleAutoAdvance();
    } else {
      engine.enableUserMoves();
    }
  }

  function logRun(outcome: RunOutcome) {
    if (!drill) return;
    runLog = [...runLog, {
      san: drill.proposed_move_san,
      isSafe: drill.is_safe,
      patternTag: drill.pattern_tag,
      refutationSan: drill.refutation_move_san,
      outcome,
      drill,
    }];
    // One row per position so drop-off inside a run can be located.
    track('sob_answer', {
      onboarding: isOnboarding,
      position: runLog.length,
      outcome,
      is_safe: drill.is_safe,
      category: drill.endgame_category ?? null,
      difficulty: drill.difficulty ?? null,
      time_left: timeLeft,
    });
  }

  // ── End-of-run review: replay any logged drill on the board ──────
  // Its own screen (like Countdown's review) — pick a drill, step through
  // the proposed move and its punishing line, jump between drills.
  let reviewing = false;
  let reviewIdx = 0;

  async function resetPanelScroll() {
    await tick();
    if (panelEl) panelEl.scrollTop = 0;
  }

  $: if (phase === 'result' || reviewing) void resetPanelScroll();
  let revMoves: SequenceMove[] = [];
  let revFens: string[] = [];
  let revStep = 0;
  let revSide: 'white' | 'black' = 'white';
  let revProposedUci = '';
  let revPreparing = false;
  let revBuildToken = 0;
  let revExtension: Promise<void> = Promise.resolve();

  function computeSeq(d: SobRow): { moves: SequenceMove[]; fens: string[]; side: 'white' | 'black' } {
    const chess = new Chess(d.fen);
    const side: 'white' | 'black' = chess.turn() === 'w' ? 'white' : 'black';
    const { moves, fens } = buildReplaySequence(d);
    return { moves, fens, side };
  }

  function openReview(i: number) {
    const entry = runLog[i];
    if (!entry) return;
    const token = ++revBuildToken;
    clearAutoAdvance();
    reviewing = true;
    reviewIdx = i;
    const { moves, fens, side } = computeSeq(entry.drill);
    revMoves = moves; revFens = fens; revStep = 0; revSide = side; revPlayingThrough = false;
    revProposedUci = entry.drill.proposed_move_uci;
    currentOrientation = side;
    engine.setOrientation(side);
    engine.loadFen(entry.drill.fen);
    engine.setAutoArrowsAndSquares(
      [{ orig: revProposedUci.slice(0, 2), dest: revProposedUci.slice(2, 4), brush: 'g' }],
      []
    );
    syncReadOnlyBoard();
    const finalFen = fens[fens.length - 1];
    revPreparing = hasPromotionReadyPawn(finalFen);
    revExtension = extendToPromotion(finalFen, (extraMoves, extraFens) => {
      if (token !== revBuildToken || !reviewing || reviewIdx !== i) return;
      revMoves = [...revMoves, ...extraMoves];
      revFens = [...revFens, ...extraFens];
    }).catch(() => {
      // Keep the stored line available if the optional extension fails.
    }).finally(() => {
      if (token === revBuildToken) revPreparing = false;
    });
  }

  let revPlayingThrough = false;
  async function revPlayThrough() {
    if (revPlayingThrough || revMoves.length === 0) return;
    await revExtension;
    if (revPlayingThrough || revMoves.length === 0 || !reviewing) return;
    revPlayingThrough = true;
    revStep = 0;
    engine.loadFen(revFens[0]);
    engine.setAutoArrowsAndSquares(
      [{ orig: revProposedUci.slice(0, 2), dest: revProposedUci.slice(2, 4), brush: 'g' }],
      []
    );
    syncReadOnlyBoard();
    await new Promise<void>(r => setTimeout(r, 600));
    for (let i = 0; i < revMoves.length; i++) {
      engine.loadFen(revFens[i]);
      engine.setAutoArrowsAndSquares([], []);
      syncReadOnlyBoard();
      playReadOnlyStep(revMoves[i]);
      revStep = i + 1;
      await new Promise<void>(r => setTimeout(r, 800));
    }
    revPlayingThrough = false;
  }

  function revForward() {
    if (revStep >= revMoves.length) return;
    engine.loadFen(revFens[revStep]);
    engine.setAutoArrowsAndSquares([], []);
    syncReadOnlyBoard();
    const m = revMoves[revStep];
    playReadOnlyStep(m);
    revStep++;
  }
  function revBack() {
    if (revStep <= 0) return;
    revStep--;
    engine.loadFen(revFens[revStep]);
    engine.setAutoArrowsAndSquares(
      revStep === 0 ? [{ orig: revProposedUci.slice(0, 2), dest: revProposedUci.slice(2, 4), brush: 'g' }] : [],
      []
    );
    syncReadOnlyBoard();
  }
  function reviewPrev() { if (reviewIdx > 0) openReview(reviewIdx - 1); }
  function reviewNext() { if (reviewIdx < runLog.length - 1) openReview(reviewIdx + 1); }
  function closeReview() { reviewing = false; }

  // After a nailed refutation we roll straight into the next position to keep
  // the momentum going (like a puzzle rush). Cancelled if the player clicks
  // through manually or the run ends first.
  let autoAdvanceId: ReturnType<typeof setTimeout> | null = null;
  function clearAutoAdvance() { if (autoAdvanceId) { clearTimeout(autoAdvanceId); autoAdvanceId = null; } }
  function scheduleAutoAdvance() {
    clearAutoAdvance();
    autoAdvanceId = setTimeout(() => { autoAdvanceId = null; nextDrill(); }, 1100);
  }

  function nextDrill() {
    clearAutoAdvance();
    if (shouldFinishSobRun({ onboarding: isOnboarding, answered: totalCount })) { endRun(); return; }
    if (currentIndex + 1 >= drills.length) {
      loadDrills();
    } else {
      currentIndex++;
      showDrill(currentIndex);
    }
  }

  // ── Leaderboard (anti-cheat session token + submit) ──────────────
  let sobSessionToken: string | null = null;
  let startingRun = false; // true while the quota check on startRun() is in flight
  // Warm the first drill set while the player reads the intro. Starting a run
  // then waits only for whichever of the quota check or data fetch is slower,
  // instead of doing both sequentially after the button click.
  let prefetchedDrills: Promise<void> | null = null;

  // Returns true when play should be blocked. The shared helper grants one
  // guest run, then opens auth; signed-in users keep the server quota path.
  async function fetchLeaderboardSession(): Promise<boolean> {
    sobSessionToken = null;
    const access = await requestArcadeRun(
      'safe-or-blunder',
      { onboarding: isOnboarding },
      { free: isOnboarding, chargeOnPlay: true },
    );
    sobSessionToken = access.token;
    return !access.allowed;
  }

  async function submitRunScore() {
    if (!sobSessionToken || runScore <= 0) return;
    try {
      const { authedFetch } = await import('$lib/authedFetch');
      await authedFetch('/api/arcade/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'safe-or-blunder',
          sessionToken: sobSessionToken,
          // The player's own date, so a finished run counts towards their training streak.
          localDate: localYmd(),
          log: { answers: answerLog },
        }),
      });
      void checkRankUpAndNotify('safe-or-blunder');
    } catch { /* leaderboard submission must never break the game */ }
  }

  function endRun() {
    stopTimer();
    clearAutoAdvance();
    runOver = true;
    const completedOnboarding = isOnboarding && totalCount >= SOB_ONBOARDING_POSITIONS;
    if (completedOnboarding) {
      try { localStorage.setItem(SOB_ONBOARDING_STORAGE_KEY, '1'); } catch { /* storage unavailable */ }
      countStep('checkup_completed');
    }
    if (!isOnboarding) {
      const prevBest = bestRunScore;
      isNewBest = runScore > prevBest && runScore > 0;
      if (runScore > bestRunScore) {
        bestRunScore = runScore;
        try { localStorage.setItem('sob-best-run', String(runScore)); } catch { /* quota */ }
      }
      recordModeScore('safe-or-blunder', runScore);
      ladderVerdict = totalCount >= SOB_RUN_POSITIONS ? recordLadderRun('safe-or-blunder', ladderLevel, correctCount) : null;
      if (prevBest > 0 && runScore > prevBest) celebratePersonalBest();
      void submitRunScore();
    } else {
      isNewBest = false;
    }
    track('activation_completed', {
      kind: 'arcade', mode: 'safe-or-blunder', score: runScore,
      onboarding: isOnboarding, positions_answered: totalCount,
    });
    if (completedOnboarding) {
      track('premium_offer_viewed', {
        source: 'checkup_result',
        weak_spot: weakSpot?.category ?? null,
        authenticated: !!$currentUser,
        premium: $isPremium,
      });
    }
  }

  // Must await the session/quota check before starting: it's also where
  // the free-tier daily cap is enforced, and starting play first would let
  // a capped user play indefinitely. This runs on EVERY call, including
  // "Play again" (on:primary={startRun}) — one allowed run must not grant
  // unlimited replays, and the session token must not be reused across
  // separately-gated runs. Returns true if the run actually started.
  async function startRun(): Promise<boolean> {
    startingRun = true;
    const drillsReady = prefetchedDrills ?? loadDrills();
    prefetchedDrills = null;
    const [blocked] = await Promise.all([fetchLeaderboardSession(), drillsReady]);
    startingRun = false;
    if (blocked) return false;

    clearAutoAdvance();
    runScore = 0;
    streak = 0;
    longestCombo = 0;
    correctCount = 0;
    totalCount = 0;
    ladderVerdict = null;
    runLog = [];
    answerLog = [];
    runOver = false;
    reviewing = false;
    return true;
  }

  // From the intro screen → hide it and start the first run. Don't hide the
  // intro if blocked — otherwise a capped user on their very first attempt
  // would land on neither the intro nor a results screen.
  async function begin() {
    started = await startRun();
    if (started && isOnboarding) countStep('checkup_started');
  }

  /** Picked on the intro card: play that level instead (drills are re-dealt for it). */
  async function pickLevel(event: CustomEvent<LadderLevel>) {
    ladderLevel = event.detail;
    await goto(ladderHref('safe-or-blunder', event.detail), { replaceState: true, noScroll: true, keepFocus: true });
    prefetchedDrills = loadDrills();
  }

  async function startFullRun() {
    isOnboarding = false;
    await startRun();
  }

  // Free account: keeps the check-up, and is the way into the welcome/reminder
  // training emails. Sits beside the Premium offer rather than being replaced by it.
  function saveResultsFromCheckup() {
    countStep('save_free_clicked');
    track('authentication_prompted', { trigger: 'onboarding_platform_reveal', mode: 'safe-or-blunder' });
    showSignInModal('training-continue');
  }

  async function continueFreeFromCheckup() {
    if (!$currentUser) countStep('guest_continue');
    track('secondary_cta_clicked', {
      cta: 'continue_free_from_checkup',
      authenticated: !!$currentUser,
    });
    await startFullRun();
  }

  async function handleResultPrimary() {
    if (isOnboarding && totalCount >= SOB_ONBOARDING_POSITIONS) {
      if ($isPremium) {
        await goto(onboardingNextStep.href);
        return;
      }
      countStep('premium_offer_clicked');
      track('premium_offer_clicked', {
        source: 'checkup_result',
        weak_spot: weakSpot?.category ?? null,
        authenticated: !!$currentUser,
      });
      await goto('/pricing?from=safe-or-blunder-checkup');
      return;
    }
    await startRun();
  }

  onMount(async () => {
    window.addEventListener('pointerdown', () => unlockAudio(), { once: true, capture: true });
    engine.mount(boardEl!, (orig, dest) => onUserMove(orig, dest));
    try { bestRunScore = parseInt(localStorage.getItem('sob-best-run') ?? '') || 0; } catch { /* ignore */ }
    try { isOnboarding = shouldShowSobCheckup(localStorage.getItem(SOB_ONBOARDING_STORAGE_KEY)); } catch { isOnboarding = true; }
    track('mode_intro_viewed', { mode: 'safe-or-blunder', onboarding: isOnboarding });
    // No intro card: start straight away (the ad lands here, and most visitors
    // left from the old intro). Runs only count once the first call is made.
    // The intro card stays as the fallback if the start is refused.
    prefetchedDrills = loadDrills();
    autoStartTried = true;
    void begin();

  });

  onDestroy(() => {
    stopTimer();
    clearAutoAdvance();
    // Per-answer stats are already persisted by saveSobStat(). An abandoned
    // run must not be recorded as completed, submitted as a leaderboard run,
    // or trigger a personal-best/achievement celebration on the next page.
    cancelXpCelebrationThrottle();
    engine.destroy();
  });
</script>

<svelte:head>
  <title>Safe or Blunder? — ConvertChess</title>
  <meta name="description" content="Real endgame positions, one candidate move on the board. Call it safe or a blunder before the clock runs out." />
  <meta property="og:title" content="Safe or Blunder? — ConvertChess" />
  <meta property="og:description" content="Real endgame positions, one candidate move on the board. Call it safe or a blunder." />
</svelte:head>

<div class="page-container">
  {#if !started && autoStartTried && !startingRun}
    <GameIntro
      game={introGame}
      rules={introRules}
      rulesTitle={isOnboarding ? 'Your check-up' : 'How to play'}
      freeRunsMode={isOnboarding ? null : 'safe-or-blunder'}
      bestLabel={!isOnboarding && bestRunScore > 0 ? bestRunScore.toLocaleString() : null}
      bestSubLabel="Best score"
      playLabel={isOnboarding ? 'Start check-up' : 'Start'}
      loading={startingRun}
      ladderMode={isOnboarding ? null : 'safe-or-blunder'}
      {ladderLevel}
      on:level={pickLevel}
      on:start={begin}
    />
  {/if}

  {#if runOver && !reviewing}
    <GameResult
      game={sobGame}
      ladder={isOnboarding ? null : ladderVerdict}
      title={isOnboarding
        ? (totalCount >= SOB_ONBOARDING_POSITIONS ? 'Check-up complete' : 'Check-up paused')
        : 'Game over'}
      subtitle={isOnboarding
        ? `${runSummary.callsRight}/${runLog.length} calls right · ${correctCount} fully solved`
        : `${runSummary.callsRight}/${runLog.length} calls right · ${correctCount} solved · ${runScore} points`}
      newBest={!isOnboarding && isNewBest}
      stats={isOnboarding
        ? [
            { label: 'Calls right', value: `${runSummary.callsRight}/${runLog.length}`, sub: 'correct verdicts' },
            { label: 'Fully solved', value: `${correctCount}/${runLog.length}`, sub: 'includes refutations' },
            { label: 'Call accuracy', value: `${runSummary.callAccuracy}%`, sub: 'safe or blunder' },
          ]
        : [
            { label: 'Score', value: runScore.toLocaleString(), sub: 'this run' },
            { label: 'Best', value: bestRunScore.toLocaleString(), sub: 'personal best' },
            { label: 'Best streak', value: String(longestCombo), sub: 'in a row' },
            { label: 'Call accuracy', value: `${runSummary.callAccuracy}%`, sub: 'correct verdicts' },
            { label: 'Fully solved', value: `${correctCount}/${runLog.length}`, sub: 'with refutations' },
          ]}
      primaryLabel={isOnboarding
        ? (totalCount >= SOB_ONBOARDING_POSITIONS
            ? ($isPremium ? `Start ${onboardingNextStep.title}` : 'Start my 7-day Premium trial')
            : 'Retry the check-up')
        : 'Play again'}
      primaryLoading={startingRun}
      showGuestNudge={!(isOnboarding && totalCount >= SOB_ONBOARDING_POSITIONS)}
      backHref="/practice"
      backLabel="Back to training area"
      insightTitle={weakSpot ? `${CATEGORY_LABEL[weakSpot.category]} — ${weakSpot.correct}/${weakSpot.total} calls right` : `${runSummary.callsRight}/${runLog.length} calls right`}
      insightBody={weakSpot ? 'This was your lowest-accuracy endgame category in this run.' : 'Complete more positions in the same category to identify a reliable weak spot.'}
      offerBody={weakSpot ? `${CATEGORY_LABEL[weakSpot.category]} are costing you points. Premium unlocks the lessons and unlimited practice to fix it.` : 'Premium unlocks every lesson and unlimited Safe or Blunder runs.'}
      insightCategory={weakSpot?.category ?? null}
      insightAttempts={weakSpot?.total ?? runLog.length}
      evidenceSufficient={!!weakSpot}
      on:primary={handleResultPrimary}
    >
      <svelte:fragment slot="actions">
        {#if !isOnboarding}
          <a class="result-secondary" href="/leaderboard?mode=safe-or-blunder">View leaderboard</a>
        {:else if totalCount >= SOB_ONBOARDING_POSITIONS}
          {#if !$currentUser}
            <button type="button" class="result-secondary" on:click={saveResultsFromCheckup}>Save my results for free</button>
            <button type="button" class="guest-link" disabled={startingRun} on:click={continueFreeFromCheckup}>Keep playing as a guest</button>
          {:else}
            <button type="button" class="result-secondary" disabled={startingRun} on:click={continueFreeFromCheckup}>
              {$isPremium ? 'Play the full challenge' : 'Continue with the free plan'}
            </button>
          {/if}
        {/if}
      </svelte:fragment>
      <svelte:fragment slot="extra">
        {#if isOnboarding && totalCount >= SOB_ONBOARDING_POSITIONS}
          <div class="platform-reveal">
            {#if weakSpot}
              <strong>Weak spot: {CATEGORY_LABEL[weakSpot.category]} ({weakSpot.correct}/{weakSpot.total} right)</strong>
            {:else}
              <strong>No weak spots this time</strong>
            {/if}
            {#if !$isPremium}
              <p><strong class="offer-title">Train the endgames that are costing you games.</strong> Premium unlocks every lesson and unlimited practice.</p>
              <span class="premium-tag">Premium · 7 days free</span>
              <a class="free-lesson" href={onboardingNextStep.href}>Or start with a free lesson: {onboardingNextStep.title} →</a>
            {/if}
          </div>
        {/if}
      </svelte:fragment>
      <svelte:fragment slot="after">
        {#if runLog.length}
          <div class="ro-review">
            <span class="ro-review-title">This run · {runSummary.callsRight}/{runLog.length} calls right · {correctCount} fully solved · tap to review</span>
            <div class="ro-review-list">
              {#each runLog as e, i}
                <button type="button" class="ro-row" class:good={e.outcome === 'correct'} on:click={() => openReview(i)} title="Review this drill">
                  <span class="ro-row-num">{i + 1}</span>
                  <span class="ro-row-icon">
                    {#if e.outcome === 'correct'}
                      <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="3" width="14" height="14"><polyline points="20 6 9 17 4 12"/></svg>
                    {:else}
                      <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="3" width="14" height="14"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    {/if}
                  </span>
                  <span class="ro-row-move">{e.san}</span>
                  <span class="ro-row-tag">{patternLabel(e.patternTag, e.isSafe)}</span>
                  <span class="ro-row-out" class:good={e.outcome === 'correct'}>{outcomeLabel(e.outcome)}</span>
                  <svg class="ro-row-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" width="13" height="13"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              {/each}
            </div>
          </div>
        {/if}
      </svelte:fragment>
    </GameResult>
  {/if}

  <Navbar showStreakAndProfile={true} inGame={true} />
  <div class="arena-grid">
    <!-- Board column -->
    <div class="arena-board-container">
      <div class="board-wrapper">
        <div
          class="board-square"
          class:pieces-custom={$pieceSet === 'custom'}
          class:board-brown={$boardTheme === 'brown'}
          class:board-blue={$boardTheme === 'blue'}
          class:board-pink={$boardTheme === 'pink'}
        >
          <Board bind:el={boardEl} success={isSuccess} failed={isFailed} />

          {#if moveEffect}
            {@const file = moveEffect.dest.charCodeAt(0) - 97}
            {@const rank = 8 - parseInt(moveEffect.dest[1])}
            {@const x = currentOrientation === 'white' ? file : 7 - file}
            {@const y = currentOrientation === 'white' ? rank : 7 - rank}
            <div class="effect-container" style="left: {x * 12.5}%; top: {y * 12.5}%;">
              <div class="ring-pulse {moveEffect.type}"></div>
            </div>
          {/if}
        </div>
      </div>
    </div>

    <!-- Panel column -->
    <div
      bind:this={panelEl}
      class="arena-panel arcade-panel"
      class:question-phase={phase === 'question' && !!drill && !reviewing}
      class:refutation-phase={phase === 'refutation' && !reviewing}
      class:result-phase={phase === 'result' && !reviewing}
      class:reviewing-phase={reviewing}
    >
      <div class="panel-top">
        <span class="header-label">Safe or Blunder?{#if !isOnboarding && started} · Level {ladderLabel(ladderLevel)}{/if}</span>
        {#if started && !runOver && !loading && !loadError}
          <button class="btn-end-run" on:click={endRun}>End run</button>
        {/if}
      </div>

      {#if !reviewing}
      <div class="run-hud">
        <div class="hud-cell">
          <span class="hud-val hud-score">{runScore}</span>
          <span class="hud-lbl">{isOnboarding ? 'score' : chase.text}</span>
        </div>
        <div class="hud-cell">
          <span class="hud-val">{Math.min(totalCount + 1, isOnboarding ? SOB_ONBOARDING_POSITIONS : SOB_RUN_POSITIONS)}/{isOnboarding ? SOB_ONBOARDING_POSITIONS : SOB_RUN_POSITIONS}</span>
          <span class="hud-lbl">position</span>
        </div>
        <div class="hud-cell">
          <span class="hud-val hud-combo" class:on={comboMult > 1}>{streak}{#if comboMult > 1}<span class="hud-combo-mult"> ×{comboMult}</span>{/if}</span>
          <span class="hud-lbl">streak</span>
        </div>
      </div>
      {/if}

      {#if runOver && reviewing}
        {@const e = runLog[reviewIdx]}
        <div class="review-view">
          <button class="rv-back" on:click={closeReview}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" width="14" height="14"><polyline points="15 18 9 12 15 6"/></svg>
            Back to summary
          </button>

          <div class="rv-head">
            <span class="rv-num">Drill {reviewIdx + 1} / {runLog.length}</span>
            <span class="rv-outcome" class:good={e.outcome === 'correct'}>{outcomeLabel(e.outcome)}</span>
          </div>

          <div class="rv-info">
            <p class="rv-move">
              {e.isSafe ? 'Safe move' : 'Blunder'}: <strong>{e.san}</strong>
            </p>
            <p class="rv-explain">{reviewMessage(e)}</p>
          </div>

          <div class="rv-steps">
            <button class="rv-step" on:click={revBack} disabled={revStep <= 0 || revPlayingThrough || revPreparing} aria-label="Previous move">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" width="16" height="16"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <span class="rv-step-count">Move {revStep} / {revMoves.length}</span>
            <button class="rv-step" on:click={revForward} disabled={revStep >= revMoves.length || revPlayingThrough || revPreparing} aria-label="Next move">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" width="16" height="16"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
          <button class="btn-play-through" on:click={revPlayThrough} disabled={revPlayingThrough || revPreparing}>
            {#if !revPreparing}<Icon name="play" size={16} tone="inherit" glow={false} />{/if}{revPreparing ? 'Preparing replay…' : revPlayingThrough ? 'Playing…' : 'Watch it play out'}
          </button>

          <div class="rv-nav">
            <button class="rv-nav-btn" on:click={reviewPrev} disabled={reviewIdx === 0}>← Prev drill</button>
            <button class="rv-nav-btn" on:click={reviewNext} disabled={reviewIdx === runLog.length - 1}>Next drill →</button>
          </div>
        </div>
      {:else if loading}
        <div class="panel-loading">
          <div class="loading-spinner"></div>
          <span>Loading positions…</span>
        </div>
      {:else if loadError}
        <div class="panel-error">
          <p>{loadError}</p>
          <button class="btn-retry" on:click={loadDrills}>Try again</button>
        </div>
      {:else if drill}
        <!-- Phase: question -->
        {#if phase === 'question'}
          <div class="question-section">
            <div class="timer-bar"><div class="timer-fill" class:low={timeLeft <= 5} style="width: {(timeLeft / questionTime) * 100}%"></div></div>
            <p class="question-side">{blunderSide === 'white' ? 'White' : 'Black'} plays <strong>{drill.proposed_move_san}</strong></p>
            <p class="question-heading">Is this move safe?</p>
            <div class="answer-buttons">
              <button class="btn-safe" on:click={() => onAnswer(true)}>
                <span class="btn-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/></svg>
                </span>
                Safe
              </button>
              <button class="btn-blunder" on:click={() => onAnswer(false)}>
                <span class="btn-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                </span>
                Blunder
              </button>
            </div>
          </div>

        <!-- Phase: refutation -->
        {:else if phase === 'refutation'}
          <div class="refutation-section">
            <div class="refutation-correct-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" width="16" height="16"><polyline points="20 6 9 17 4 12"/></svg>
              Correct — it's a blunder!
            </div>
            <p class="refutation-heading">Play the refutation</p>
            {#if refUserTotal > 1}
              <p class="refutation-progress">Move {Math.min(refUserDone + 1, refUserTotal)} of {refUserTotal}</p>
            {/if}
          </div>

        <!-- Phase: result -->
        {:else if phase === 'result'}
          {#if wasCorrect && !autoFailedRefutation}
            <div class="result-card correct">
              <div class="result-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" width="18" height="18"><polyline points="20 6 9 17 4 12"/></svg>
                Correct!
              </div>
              {#if !drill.is_safe && drill.refutation_move_san}
                <p class="result-refutation">The refutation is <strong>{drill.refutation_move_san}</strong></p>
              {:else if drill.is_safe}
                <p class="result-refutation">Correct — this move is safe.</p>
              {/if}
            </div>
          {:else}
            <div class="result-card wrong">
              <div class="result-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" width="18" height="18"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                {#if timedOutQuestion}
                  Time's up!
                {:else if autoFailedRefutation}
                  Refutation missed
                {:else if drill.is_safe}
                  This move is safe!
                {:else}
                  It's a blunder!
                {/if}
              </div>
              {#if timedOutQuestion}
                <p class="result-explanation">You ran out of time before making a call. No score on this position—try the next one.</p>
              {:else if autoFailedRefutation && drill.refutation_move_san}
                <p class="result-refutation">The refutation was <strong>{drill.refutation_move_san}</strong></p>
              {:else if !drill.is_safe && drill.refutation_move_san}
                <p class="result-refutation">The refutation is <strong>{drill.refutation_move_san}</strong></p>
              {:else if drill.is_safe}
                <p class="result-explanation">This move is safe: the opponent has no immediate tactical punishment for it.</p>
              {/if}
              {#if !drill.is_safe && !timedOutQuestion}
                {@const patternMessage = PATTERN_MISSED_MESSAGE[drill.pattern_tag] ?? ''}
                {#if patternMessage}
                  <p class="result-pattern-header">{patternMessage}</p>
                {:else}
                  <p class="result-pattern-header">The opponent can punish this move. Watch the refutation to see what changes.</p>
                {/if}
              {/if}
              {#if !timedOutQuestion}
                <!-- A miss points at the course that teaches this kind of endgame. -->
                {@const lessonRec = COURSE_RECOMMENDATION[asEndgameCategory(drill.endgame_category) ?? classifyEndgame(drill.fen)]}
                {#if lessonRec.courseId}
                  <a class="result-learn" href={`/courses/${lessonRec.courseId}`} on:click={() => track('sob_miss_lesson_clicked', { course: lessonRec.courseId })}>Learn this: {lessonRec.title} →</a>
                {/if}
              {/if}
            </div>
          {/if}
          <!-- Sequence navigation + play-through (blunder drills only) -->
          {#if drill && !drill.is_safe && sequenceMoves.length > 0}
            <div class="seq-controls">
              <div class="seq-nav">
                <button class="seq-btn" aria-label="Previous move" on:click={stepBackward} disabled={sequenceStep <= 0 || playingThrough || sequencePreparing}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                </button>
                <span class="seq-label">
                  {#if sequenceStep === 0}
                    Starting position
                  {:else}
                    Move {sequenceStep}/{sequenceMoves.length}: <strong>{sequenceMoves[sequenceStep - 1].san}</strong>
                  {/if}
                </span>
                <button class="seq-btn" aria-label="Next move" on:click={stepForward} disabled={sequenceStep >= sequenceMoves.length || playingThrough || sequencePreparing}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              </div>
              <button class="btn-play-through" on:click={playThrough} disabled={playingThrough || sequencePreparing}>
                {#if !sequencePreparing}<Icon name="play" size={16} tone="inherit" glow={false} />{/if}{sequencePreparing ? 'Preparing replay…' : playingThrough ? 'Playing…' : 'Watch it play out'}
              </button>
            </div>
          {/if}
          <button class="btn-next" on:click={nextDrill}>
            {shouldFinishSobRun({ onboarding: isOnboarding, answered: totalCount }) ? 'See results' : 'Next position'}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        {/if}

        <!-- Stats footer -->
        <div class="stats-footer">
          <span class="stats-score">Fully solved: {correctCount}/{totalCount}</span>
          {#if totalCount > 0}
            <span class="stats-pct">({solveRate}%) · {runSummary.callsRight} calls right</span>
          {/if}
          <span class="stats-progress">Best {bestRunScore}</span>
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .page-container {
    min-height: 100vh;
    background: #0a0a09;
    display: flex;
    flex-direction: column;
  }
  /* Center the arena in the space left below the top navbar. */
  .arena-grid { margin: auto; }

  .header-label {
    font-size: 0.68rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: #44cc44;
  }

  /* ── Panel top (mode label) ────────────────────────────────────── */
  .panel-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 12px;
    border-bottom: 1px solid #1e1e1c;
  }

  /* ── Run HUD (score / position / combo) ───────────────────────── */
  .run-hud {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 10px 0;
  }
  .hud-cell { display: flex; flex-direction: column; align-items: center; gap: 3px; flex: 1; }
  .hud-val { font-size: 1.5rem; font-weight: 900; line-height: 1; letter-spacing: -0.5px; }
  .hud-score { color: #fff; }
  .hud-combo { color: #999; transition: color 0.2s; }
  .hud-combo.on { color: #f5c542; text-shadow: 0 0 14px rgba(245, 197, 66, 0.5); }
  .hud-combo-mult { font-size: 0.85rem; font-weight: 800; }
  .hud-lbl { font-size: 0.58rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #666; }
  /* Score, position and streak sit above the question and its buttons. */
  .question-phase .panel-top { order: 0; }
  .question-phase .run-hud { order: 1; }
  .question-phase .question-section { order: 2; }
  .question-phase .stats-footer { order: 3; }

  /* ── Decision timer bar ───────────────────────────────────────── */
  .timer-bar { height: 5px; background: #1c1c1a; border-radius: 4px; overflow: hidden; margin-bottom: 14px; }
  .timer-fill { height: 100%; background: #44cc44; border-radius: 4px; transition: width 0.1s linear, background 0.3s; }
  .timer-fill.low { background: #ef4444; }

  /* ── Game over screen ─────────────────────────────────────────── */
  /* ── End run (in the header while playing) ─────────────────────── */
  .btn-end-run {
    font-size: 0.68rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;
    color: #888; background: transparent; border: 1px solid #2e2e2b; border-radius: 7px;
    padding: 4px 10px; cursor: pointer; transition: color 0.15s, border-color 0.15s, background 0.15s;
  }
  .btn-end-run:hover { color: #ef4444; border-color: rgba(239, 68, 68, 0.5); background: rgba(239, 68, 68, 0.08); }

  /* ── End-of-run review list ────────────────────────────────────── */
  .platform-reveal {
    padding: 14px 16px; margin: 2px 0 4px; text-align: left;
    border: 1px solid #2c2a24; border-radius: 12px; background: #1a1915;
  }
  .platform-reveal strong { display: block; color: #f0f0ec; font-size: 0.92rem; }
  .platform-reveal .offer-title { margin-bottom: 4px; color: #f0f0ec; font-size: 0.84rem; }
  .platform-reveal p { margin: 4px 0 10px; color: #a8a69e; font-size: 0.8rem; line-height: 1.45; }
  .free-lesson {
    display: block; margin-top: 10px; color: var(--accent, #f5c542);
    font-size: 0.8rem; font-weight: 700; text-decoration: none;
  }
  .free-lesson:hover { text-decoration: underline; text-underline-offset: 2px; }
  .guest-link {
    padding: 6px; border: none; background: none; cursor: pointer;
    color: #8a8a83; font: inherit; font-size: 0.82rem; font-weight: 600;
  }
  .guest-link:hover { color: #c8c6be; text-decoration: underline; text-underline-offset: 2px; }
  .premium-tag {
    display: inline-block; padding: 2px 6px; border-radius: 5px; vertical-align: 1px;
    color: #f5c542; background: rgba(245, 197, 66, 0.12);
    font-size: 0.6rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;
  }
  .ro-review { width: 100%; display: flex; flex-direction: column; gap: 8px; margin: 6px 0 4px; }
  .ro-review-title { font-size: 0.66rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #777; text-align: left; }
  .ro-review-list { display: flex; flex-direction: column; gap: 5px; max-height: 34vh; overflow-y: auto; }
  .ro-row {
    display: grid; grid-template-columns: 20px 16px 1fr auto 13px; align-items: center; gap: 8px;
    padding: 8px 10px; border-radius: 9px; text-decoration: none; width: 100%;
    background: rgba(239, 68, 68, 0.05); border: 1px solid rgba(239, 68, 68, 0.16);
    transition: background 0.15s, border-color 0.15s; cursor: pointer; font-family: inherit;
    text-align: left; color: inherit;
  }
  .ro-row.good { background: rgba(68, 204, 68, 0.05); border-color: rgba(68, 204, 68, 0.16); }
  .ro-row:hover { border-color: #4a4a46; }
  .ro-row:hover .ro-row-chevron { color: #aaa; transform: translateX(1px); }
  .ro-row-num { font-size: 0.72rem; font-weight: 700; color: #555; font-variant-numeric: tabular-nums; }
  .ro-row-icon { display: flex; align-items: center; justify-content: center; }
  .ro-row-move { font-size: 0.86rem; font-weight: 800; color: #eee; text-align: left; }
  .ro-row-tag { display: none; }
  .ro-row-out { font-size: 0.68rem; font-weight: 700; color: #d07a7a; white-space: nowrap; }
  .ro-row-out.good { color: #7bc47b; }
  .ro-row-chevron { color: #4a4a46; transition: color 0.15s, transform 0.15s; }
  /* Show the pattern label when the panel has room (it usually does). */
  @media (min-width: 400px) {
    .ro-row { grid-template-columns: 20px 16px auto 1fr auto 13px; }
    .ro-row-tag { display: block; font-size: 0.72rem; color: #777; text-align: left; white-space: nowrap; }
  }

  /* ── End-of-run review screen (its own view; board shows the drill) ── */
  .review-view { display: flex; flex-direction: column; gap: 14px; width: 100%; text-align: left; }
  .rv-back {
    align-self: flex-start; display: inline-flex; align-items: center; gap: 6px;
    background: transparent; border: none; color: #888; cursor: pointer; font-family: inherit;
    font-size: 0.76rem; font-weight: 800; letter-spacing: 0.02em; padding: 2px 0;
    transition: color 0.15s;
  }
  .rv-back:hover { color: #ccc; }
  .rv-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .rv-num { font-size: 0.66rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #777; }
  .rv-outcome { font-size: 0.7rem; font-weight: 800; color: #d07a7a; }
  .rv-outcome.good { color: #7bc47b; }
  .rv-info { display: flex; flex-direction: column; gap: 7px; padding: 14px; border-radius: 12px; background: #121110; border: 1px solid #1e1e1c; }
  .rv-move { margin: 0; font-size: 0.92rem; font-weight: 700; color: #ddd; }
  .rv-move strong { color: #fff; }
  .rv-explain { margin: 2px 0 0; font-size: 0.82rem; line-height: 1.5; color: #a8a8a4; }
  .rv-steps { display: flex; align-items: center; justify-content: center; gap: 14px; }
  .rv-step {
    display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px;
    border-radius: 10px; background: #16150f; border: 1px solid #2a2926; color: #ccc; cursor: pointer;
    transition: border-color 0.15s, color 0.15s, background 0.15s;
  }
  .rv-step:hover:not(:disabled) { border-color: #44cc44; color: #44cc44; background: rgba(68,204,68,0.06); }
  .rv-step:disabled { opacity: 0.35; cursor: default; }
  .rv-step-count { font-size: 0.78rem; font-weight: 800; color: #999; font-variant-numeric: tabular-nums; min-width: 84px; text-align: center; }
  .rv-nav { display: flex; gap: 8px; }
  .rv-nav-btn {
    flex: 1; padding: 10px; border-radius: 10px; background: #121110; border: 1px solid #23241f;
    color: #cdd6c6; font-family: inherit; font-size: 0.78rem; font-weight: 800; cursor: pointer;
    transition: border-color 0.15s, color 0.15s, background 0.15s;
  }
  .rv-nav-btn:hover:not(:disabled) { border-color: rgba(68,204,68,0.5); color: #44cc44; background: rgba(68,204,68,0.07); }
  .rv-nav-btn:disabled { opacity: 0.35; cursor: default; }

  /* ── Loading / Error (inside panel) ─────────────────────────────── */
  .panel-loading {
    display: flex;
    align-items: center;
    gap: 12px;
    color: #555;
    font-size: 0.85rem;
    padding: 8px 0;
  }

  .loading-spinner {
    width: 20px;
    height: 20px;
    border: 2px solid #222;
    border-top-color: #44cc44;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    flex-shrink: 0;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  .panel-error {
    display: flex;
    flex-direction: column;
    gap: 12px;
    color: #888;
    font-size: 0.85rem;
  }

  .btn-retry {
    padding: 8px 18px;
    background: #1a1a1a;
    border: 1px solid #2a2a2a;
    border-radius: 8px;
    color: #ccc;
    font-weight: 600;
    font-size: 0.82rem;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
    align-self: flex-start;
  }
  .btn-retry:hover { background: #222; color: #fff; }

  /* ── Layout (matches curriculum's centred card) ────────────────── */
  .arena-grid {
    display: grid;
    grid-template-columns: auto 380px;
    border:1px solid #263027;
    background:#181b18;
    border-radius:14px;
    overflow: hidden;
    box-shadow:0 24px 70px rgba(0,0,0,.48),0 0 0 1px rgba(255,255,255,.025);
  }

  /* ── Board column ───────────────────────────────────────────────── */
  .arena-board-container {
    background: #161512;
    width: 85vh;
    height: 85vh;
    display: flex;
    flex-direction: column;
  }

  .board-wrapper {
    flex: 1;
    padding: 20px 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
  }

  .board-square {
    height: 100%;
    aspect-ratio: 1 / 1;
    position: relative;
  }

  /* Move effect rings */
  .effect-container {
    position: absolute;
    width: 12.5%;
    height: 12.5%;
    pointer-events: none;
    z-index: 10;
  }

  .ring-pulse {
    width: 100%;
    height: 100%;
    border-radius: 50%;
    animation: ring-out 0.55s ease-out forwards;
  }

  .ring-pulse.success { border: 3px solid #44cc44; }
  .ring-pulse.error   { border: 3px solid #ef4444; }

  @keyframes ring-out {
    0%   { transform: scale(0.4); opacity: 1; }
    100% { transform: scale(1.4); opacity: 0; }
  }

  /* ── Sequence navigation ────────────────────────────────────────── */
  .seq-controls {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .seq-nav {
    display: flex;
    align-items: center;
    gap: 10px;
    background: #161614;
    border: 1px solid #2a2a28;
    border-radius: 8px;
    padding: 8px 12px;
  }

  .btn-play-through {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    padding: 8px 16px;
    background: rgba(245, 197, 66, 0.08);
    border: 1px solid rgba(245, 197, 66, 0.25);
    border-radius: 8px;
    color: #f5c542;
    font-size: 0.82rem;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
  }
  .btn-play-through:hover:not(:disabled) {
    background: rgba(245, 197, 66, 0.15);
    border-color: rgba(245, 197, 66, 0.45);
  }
  .btn-play-through:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .seq-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 6px;
    background: #222;
    border: 1px solid #333;
    color: #aaa;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
    flex-shrink: 0;
  }
  .seq-btn:hover:not(:disabled) { background: #333; color: #fff; }
  .seq-btn:disabled { opacity: 0.3; cursor: default; }

  .seq-label {
    font-size: 0.8rem;
    color: #888;
    min-width: 160px;
    text-align: center;
    white-space: nowrap;
  }
  .seq-label strong { color: #ddd; }

  /* ── Panel column ───────────────────────────────────────────────── */
  .arena-panel {
    position:relative;
    background:radial-gradient(circle at 50% 42%,rgba(68,204,68,.045),transparent 40%),linear-gradient(180deg,#20231f,#191b18);
    display: flex;
    flex-direction: column;
    padding: 20px;
    gap: 14px;
    overflow-y: auto;
    height: 85vh;
    border-left:1px solid #293029;
  }
  .arena-panel::before{content:'';position:absolute;inset:0 0 auto;height:3px;background:linear-gradient(90deg,#44cc44,rgba(68,204,68,.14) 70%,transparent);pointer-events:none}

  /* Drill meta (shown in result panel) */
  .result-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 4px;
  }

  .pattern-tag {
    font-size: 0.7rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #888;
    background: #1e1e1e;
    border: 1px solid #2a2a2a;
    padding: 3px 9px;
    border-radius: 6px;
  }

  .difficulty-num {
    font-size: 0.7rem;
    color: #555;
  }

  /* ── Question phase ─────────────────────────────────────────────── */
  .question-section {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
  }

  .question-side {
    font-size: 0.8rem;
    color: #666;
    margin: 0;
  }

  .question-heading {
    font-size: 1.3rem;
    font-weight: 800;
    color: #fff;
    margin: 0;
    letter-spacing: -0.5px;
  }

  .answer-buttons {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 4px;
  }

  .btn-safe,
  .btn-blunder {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 18px;
    border-radius: 10px;
    font-size: 1rem;
    font-weight: 800;
    cursor: pointer;
    border: 2px solid transparent;
    transition: all 0.15s;
    text-align: left;
  }

  .btn-icon {
    font-size: 1.2rem;
    line-height: 1;
  }

  .btn-safe {
    background: rgba(68, 204, 68, 0.1);
    border-color: rgba(68, 204, 68, 0.25);
    color: #44cc44;
  }
  .btn-safe:hover {
    background: rgba(68, 204, 68, 0.18);
    border-color: rgba(68, 204, 68, 0.5);
    transform: translateY(-1px);
  }

  .btn-blunder {
    background: rgba(239, 68, 68, 0.1);
    border-color: rgba(239, 68, 68, 0.25);
    color: #ef4444;
  }
  .btn-blunder:hover {
    background: rgba(239, 68, 68, 0.18);
    border-color: rgba(239, 68, 68, 0.5);
    transform: translateY(-1px);
  }

  /* ── Refutation phase ───────────────────────────────────────────── */
  .refutation-section {
    display: flex;
    flex-direction: column;
    gap: 10px;
    flex: 1;
  }

  .refutation-correct-badge {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.78rem;
    font-weight: 700;
    color: #44cc44;
    background: rgba(68, 204, 68, 0.08);
    border: 1px solid rgba(68, 204, 68, 0.2);
    padding: 6px 12px;
    border-radius: 8px;
    align-self: flex-start;
  }

  .refutation-heading {
    font-size: 1.3rem;
    font-weight: 800;
    color: #fff;
    margin: 0;
    letter-spacing: -0.5px;
  }

  .refutation-progress {
    width:fit-content;
    padding:4px 8px;
    border:1px solid #343832;
    border-radius:7px;
    background:rgba(255,255,255,.025);
    color:#d7dad4;
    font-size:.72rem;
    font-weight:800;
    margin:8px 0 0;
    letter-spacing:.02em;
  }

  /* ── Result phase ───────────────────────────────────────────────── */
  .result-card {
    padding: 16px;
    border-radius: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .result-card.correct {
    background: rgba(68, 204, 68, 0.06);
    border: 1px solid rgba(68, 204, 68, 0.2);
  }

  .result-card.wrong {
    background: rgba(239, 68, 68, 0.06);
    border: 1px solid rgba(239, 68, 68, 0.2);
  }

  .result-title {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 0.95rem;
    font-weight: 700;
  }

  .result-card.correct .result-title { color: #44cc44; }
  .result-card.wrong .result-title   { color: #ef4444; }

  .result-refutation {
    font-size: 0.82rem;
    color: #ccc;
    margin: 0;
  }

  .result-pattern-header {
    font-size: 0.85rem;
    font-weight: 700;
    color: #ddd;
    margin: 0 0 4px;
  }

  .result-learn { display: inline-block; margin-top: 8px; color: #8ce88f; font-size: .82rem; font-weight: 800; text-decoration: none; }
  .result-learn:hover { text-decoration: underline; }
  .result-explanation {
    font-size: 0.78rem;
    color: #aaa;
    margin: 0;
    font-style: italic;
  }

  .btn-next {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 12px 18px;
    background: #44cc44;
    color: #000;
    border: none;
    border-radius: 10px;
    font-size: 0.95rem;
    font-weight: 800;
    cursor: pointer;
    transition: background 0.15s, transform 0.15s;
    box-shadow: 0 2px 12px rgba(68, 204, 68, 0.25);
  }
  .btn-next:hover {
    background: #55dd55;
    transform: translateY(-1px);
  }


  /* ── Stats footer ───────────────────────────────────────────────── */
  .hud-best { margin-top: 6px; color: #a9a49b; font-size: .76rem; font-weight: 650; text-align: center; }
  .hud-best.tied, .hud-best.beaten { color: #f5c542; font-weight: 850; }
  .stats-footer {
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.75rem;
    color: #444;
    padding-top: 12px;
    border-top: 1px solid #1e1e1e;
  }

  .stats-score { color: #555; font-weight: 600; }
  .stats-pct { color: #444; }
  .stats-progress { margin-left: auto; color: #3a3a3a; }

  /* ── Responsive: stack panel above board ─────────────────────── */
  @media (max-width: 900px) {
    .page-container {
      --mobile-bottom-space: max(12px, env(safe-area-inset-bottom, 0px));
      --mobile-board-lift: 26px;
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100vh - 58px - 12px - var(--mobile-bottom-space) - 300px)));
      --mobile-panel-height: max(266px, min(300px, calc(100vh - 58px - 12px - var(--mobile-bottom-space) - var(--mobile-board-lift) - var(--mobile-arena-size))));
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100svh - 58px - 12px - var(--mobile-bottom-space) - 300px)));
      --mobile-panel-height: max(266px, min(300px, calc(100svh - 58px - 12px - var(--mobile-bottom-space) - var(--mobile-board-lift) - var(--mobile-arena-size))));
      min-height: calc(100vh - 58px);
      min-height: calc(100dvh - 58px);
      align-items: flex-start;
      padding: 12px 0 var(--mobile-bottom-space);
      overflow-anchor: none;
    }
    .arena-grid {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto auto;
      width: min(100%, var(--mobile-arena-size));
      max-width: 480px;
      /* Not the base rule's auto-on-all-sides — otherwise a panel height
         change between moves visibly shifts the board vertically to stay
         centered around the new total height. */
      margin: 0 auto;
      overflow-anchor: none;
    }
    .arena-board-container {
      width: 100%;
      height: auto;
      aspect-ratio: 1 / 1;
      order: 2;
      min-width: 0;
      touch-action: none;
      overflow-anchor: none;
    }
    /* Same 8px frame as the other modes; the desktop 20/24px made this
       board visibly smaller on phones. */
    .board-wrapper { padding: 8px; }
    .arena-panel {
      height: var(--mobile-panel-height);
      max-height: var(--mobile-panel-height);
      overflow-y: auto;
      overscroll-behavior: contain;
      overflow-anchor: none;
      order: 1;
    }
    .arena-panel.question-phase,
    .arena-panel.refutation-phase { padding: 9px 10px; gap: 5px; overflow-y: auto; }
    .question-phase .panel-top,
    .refutation-phase .panel-top { padding-bottom: 5px; }
    /* The panel sits above the board here: push the question to the panel's
       bottom so the Safe/Blunder buttons land right on top of the board. */
    .question-phase .question-section { flex: 0; gap: 5px; margin-top: auto; }
    .question-phase .timer-bar { margin-bottom: 4px; }
    .question-phase .question-heading { font-size: 1.05rem; }
    .question-phase .answer-buttons { gap: 6px; margin-top: 0; }
    .question-phase .btn-safe,
    .question-phase .btn-blunder { padding: 9px 12px; font-size: 0.86rem; }
    .question-phase .run-hud,
    .refutation-phase .run-hud { padding: 2px 0; gap: 5px; }
    .question-phase .hud-val,
    .refutation-phase .hud-val { font-size: 1.12rem; }
    .question-phase .stats-footer,
    .refutation-phase .stats-footer { display: none; }
    .refutation-phase .refutation-section { flex: 0; gap: 5px; }
    .refutation-phase .refutation-correct-badge { padding: 4px 8px; font-size: 0.7rem; }
    .refutation-phase .refutation-heading { font-size: 1.05rem; }
    .refutation-phase .refutation-progress { margin-top: 2px; }
    .arena-panel.result-phase,
    .arena-panel.reviewing-phase {
      padding: 8px 10px;
      gap: 5px;
      overflow-y: auto;
    }
    .result-phase > .panel-top,
    .reviewing-phase > .panel-top,
    .result-phase .stats-footer { display: none; }
    .result-phase .run-hud { padding: 2px 0; gap: 5px; }
    .result-phase .hud-val { font-size: 1.12rem; }
    .result-phase .result-card { padding: 6px 9px; gap: 3px; }
    .result-phase .result-title { font-size: 0.82rem; }
    .result-phase .result-refutation { font-size: 0.72rem; }
    .result-phase .result-pattern-header { font-size: 0.72rem; margin: 0; }
    .result-phase .result-explanation { display: none; }
    .result-phase .seq-controls { gap: 3px; }
    .result-phase .seq-nav { width: 100%; gap: 6px; padding: 4px 7px; }
    .result-phase .seq-btn { width: 25px; height: 25px; }
    .result-phase .seq-label { min-width: 0; flex: 1; font-size: 0.72rem; }
    .result-phase .btn-play-through { width: 100%; padding: 6px 10px; font-size: 0.74rem; }
    .result-phase .btn-next { padding: 8px 12px; font-size: 0.82rem; }

    .reviewing-phase .review-view { gap: 4px; }
    .reviewing-phase .rv-info { padding: 6px 9px; gap: 3px; }
    .reviewing-phase .rv-explain {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      line-clamp: 2;
      overflow: hidden;
    }
    .reviewing-phase .rv-steps,
    .reviewing-phase .btn-play-through,
    .reviewing-phase .rv-nav { margin-top: 0; }
    .reviewing-phase .btn-play-through { width: 100%; padding: 6px 10px; font-size: 0.74rem; }
    .seq-nav { justify-content: center; }
  }

  @media (max-width: 640px) {
    .page-container {
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100vh - 48px - 12px - var(--mobile-bottom-space) - 300px)));
      --mobile-panel-height: max(266px, min(300px, calc(100vh - 48px - 12px - var(--mobile-bottom-space) - var(--mobile-board-lift) - var(--mobile-arena-size))));
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100svh - 48px - 12px - var(--mobile-bottom-space) - 300px)));
      --mobile-panel-height: max(266px, min(300px, calc(100svh - 48px - 12px - var(--mobile-bottom-space) - var(--mobile-board-lift) - var(--mobile-arena-size))));
      min-height: calc(100vh - 48px);
      min-height: calc(100dvh - 48px);
    }
  }

  @media (max-width: 900px) {
    .page-container {
      min-height: calc(100dvh - 58px);
      padding: 8px 0 max(12px, env(safe-area-inset-bottom, 0px));
      overflow-y: auto;
    }
    .arena-grid { width: min(100%, 480px); max-width: 480px; grid-template-rows: auto auto; border-radius: 0 0 12px 12px; }
    .arena-panel,
    .arena-panel.question-phase,
    .arena-panel.refutation-phase,
    .arena-panel.result-phase,
    .arena-panel.reviewing-phase {
      width: 100%;
      height: auto;
      max-height: none;
      min-height: 0;
      overflow: visible;
    }
    .arena-board-container { width: 100%; height: auto; aspect-ratio: 1; }
    .board-wrapper { padding: 6px; }
    .question-phase .question-section { margin-top: 2px; }
  }

  @media (max-width: 640px) {
    .page-container { min-height: calc(100dvh - 48px); }
  }
</style>
