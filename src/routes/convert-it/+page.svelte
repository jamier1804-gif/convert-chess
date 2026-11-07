<script lang="ts">
  import EmojiText from '$lib/components/EmojiText.svelte';
  import { localYmd } from '$lib/journey/rewards';
  import type { PoolRoundLog, PoolRunLog } from '$lib/arcade/runLog';
  import { onMount, onDestroy, tick } from 'svelte';
  import { Chess } from 'chess.js';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { pauseLikeAHuman } from '$lib/opponentPause';
  import { getSharedStockfish } from '$lib/engine/sharedStockfish';
  import type { StockfishClient } from '$lib/engine/stockfishClient';
  import { getDefenderMove, isEngineTopMove, evalPosition, humanEngineOptions, type PositionEvalResult } from '$lib/engine/convertDefense';
  import { chooseHumanMove, likeliestMove, requestHumanProbabilities } from '$lib/engine/humanMove';
  import { getTablebaseAll } from '$lib/engine/tablebase';
  import { softDefenceUcis } from '$lib/endgame/softDefence';
  import { playMoveSound, playVerdictSound, unlockAudio } from '$lib/sound';
  import { boardTheme, pieceSet, addRatingGain, coachTone } from '$lib/stores/progress';
  import { maiaLine, maiaThinking, reactionSeed } from '$lib/voice';
  import { recordModeScore } from '$lib/skill/history';
  import { markArcadeRunPlayed, requestArcadeRun } from '$lib/arcadeSession';
  import { countStepOnce } from '$lib/funnelCount';
  import { track } from '$lib/analytics';
  import { recordSkillAttempt } from '$lib/skill/record';
  import { classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
  import { CONVERT_CONCEPT } from '$lib/endgame/concepts';
  import { gradeMoveQuality } from '$lib/endgame/convertGrading';
  import { celebrateLessonComplete, celebratePersonalBest, stopConfetti } from '$lib/confetti';
  import { checkRankUpAndNotify } from '$lib/utils/rankUp';
  import { popScore } from '$lib/juice';
  import { feelAfterRound, freshFeel, playFeel, type FeelState } from '$lib/arcadeFeel';
  import GameIntro from '$lib/components/GameIntro.svelte';
  import GameResult from '$lib/components/GameResult.svelte';
  import ArcadeLeaderboard from '$lib/components/ArcadeLeaderboard.svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { beforeNavigate } from '$app/navigation';
  import CourseModeChrome from '$lib/components/CourseModeChrome.svelte';
  import { promptSaveCourseProgress } from '$lib/courses/saveProgressPrompt';
  let quitOpen = false;
  // Leaving part-way (the logo, a link, the back arrow) shows the result card first.
  beforeNavigate((nav) => {
    if (nav.type === 'leave' || !nav.to || quitOpen || !(!!courseRunId && phase !== 'results')) return;
    nav.cancel();
    quitOpen = true;
    promptSaveCourseProgress(courseSolvedCount, 'convert-it');
  });
  import Board from '$lib/components/Board.svelte';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import { currentUser } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import { ladderHref, ladderLabel, recordLadderRun, type LadderLevel, type LadderVerdict } from '$lib/arcade/ladder';
  import { runLadderLevel } from '$lib/arcade/ladderAccess';
  import { courseFromSearch, courseTheme, learnedThemes, MIN_COURSE_POSITIONS } from '$lib/arcade/courseGames';
  import { lessonLearned } from '$lib/courses/progress';
  import { skillById } from '$lib/levels';
  import { isFreeSkill } from '$lib/courses/entitlements';
  import { courseGameSolvedIds, recordCourseGameSolve } from '$lib/courses/gameProgress';
  import { courseBackHref } from '$lib/courses/gameSet';
  import { noteResult, practiceFromEntries, remainingCount, takeNext, unorderedDifficulty, WRONG_MOVE_ENCOURAGEMENT, type PracticeRun } from '$lib/practice/adaptivePractice';
  import CourseGameComplete from '$lib/components/CourseGameComplete.svelte';
  import { goto } from '$app/navigation';
  import {
    CONVERT_CONFIGS,
    CONVERT_LEVELS,
    pickForLevel,
    pickGentleFirstPosition,
    isGentleFirstRun,
    isFirstEverRun,
    applyRunCounts,
    type ConvertRunCounts,
    startLevel,
    computeConvertRoundScore,
    moveLostWinningAdvantage,
    shouldPlayOpening,
    STILL_WINNING_CP,
    type ConvertType,
    type ConvertPoolEntry,
  } from '$lib/endgame/convertIt';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/styles/board-theme.css';
  import '$lib/styles/arcade-stage.css';
  import '$lib/styles/course-chrome.css';

  const ciGame = GAME_BY_KEY['convert-it'];

  const ROUNDS = 3;
  // Keep recent runs' positions out of the immediate rotation. Every level
  // has at least 34 positions; if the history ever covers a level,
  // pickForLevel relaxes the exclusion.
  const RECENT_POOL_KEY = 'convert-it-recent-pool-v1';
  const RECENT_POOL_LIMIT = 40;
  // A run is played at one ladder level (see $lib/arcade/ladder): convert
  // all three to clear it and unlock the next.
  let runLevel = startLevel(null);
  let roundLevel = runLevel;
  let ladderLevel: LadderLevel = 1000;
  // A course run (?course=<skill id>) deals only that course's positions and
  // stays out of the level ladder.
  let courseRunId: string | null = null;
  // A review run (?learned=1) deals positions from the courses the player has finished.
  let reviewRun = false;
  // A course run plays the course's whole set: every position not yet solved.
  // A position stays queued until it is converted on the first try, so a miss
  // comes round again. Each solve is saved as it happens.
  let courseEntries: ConvertPoolEntry[] = [];
  let coursePractice: PracticeRun | null = null;
  function courseHasMore(): boolean {
    if (!coursePractice) return false;
    const pendingMiss = !retrying && roundOutcome !== null && roundOutcome !== 'converted' && !!roundContentId;
    return remainingCount(coursePractice) > 0 || pendingMiss;
  }
  let courseTotal = 0;
  let courseSolvedIds = new Set<string>();
  let courseBack = '/';
  $: courseSolvedCount = courseSolvedIds.size;
  let runPool: ConvertPoolEntry[] = [];
  $: courseRunName = courseRunId ? skillById(courseRunId)?.skill.name ?? null : null;
  let ladderVerdict: LadderVerdict | null = null;
  let runTypes = new Set<ConvertType>();
  // Set once per run at startRun(); only round 1 reads it (see startRound).
  let firstRoundGentle = false;
  // No completed run in this browser yet.
  let firstEverRun = false;
  let recentPoolIds: string[] = [];
  // Mate/tablebase sentinels (±100000-scale, see convertDefense.ts) share
  // the cp axis with real centipawns but aren't real material — dividing
  // one by 100 and calling it "pawns" is the same mistake as the tablebase
  // 0-fallback bug: a value on the wrong scale reading as a plausible
  // number. Anything past a real position's possible cp range is a mate,
  // not a pawn count, and should read as one.
  //
  // Also doubles as a floor for the shallower non-mate case: at these
  // movetimes (350-700ms) Stockfish sometimes "smells" a forced mate well
  // before it can actually prove the exact line, and reports a very high
  // (but not literally mate-flagged) cp instead — e.g. 7700 rendering as
  // an absurd "+77.0". No genuine non-mate material edge in these curated
  // endgame positions realistically approaches this magnitude (that's
  // several extra queens' worth), so treating anything past it as an
  // unresolved mate — generic "M", since the exact count isn't known — is
  // far more honest than printing the raw number.
  const SENTINEL_CP_FLOOR = 2000;

  type Phase = 'lobby' | 'playing' | 'round-end' | 'results' | 'review';
  let phase: Phase = 'lobby';
  const ROUND_ADVANCE_MS = 0;
  let roundAdvanceTimer: ReturnType<typeof setTimeout> | undefined;


  // Everything a round needs.
  interface RoundSpec {
    fen: string;
    preFen: string | null;
    openingUci: string | null;
    playerColor: 'white' | 'black';
    startCp: number | null;
    timeLimitSecs: number;
    contentId: string | null;
    type: ConvertType | null;
  }

  type RoundOutcome = 'converted' | 'blundered' | 'timeout' | 'mated';
  interface RoundResult { type: ConvertType | null; outcome: RoundOutcome; score: number; }
  interface LoggedMove {
    san: string; uci: string; fenBefore: string;
    // Memoized per move the first time it's checked, since isEngineTopMove
    // is a real (non-deterministic-ish, shallow) engine call — used by
    // playDefenderMove's real-time "did this move actually cost the win"
    // check, so a move already checked once doesn't get asked twice.
    wasTopMove?: boolean;
  }

  const engine = createTrainerEngine();
  let boardEl: HTMLDivElement | null = null;
  let panelEl: HTMLDivElement | null = null;
  let stockfish: StockfishClient | null = null;
  let engineReady = false;
  let engineFailed = false;
  // Positions come from a static pool (see scripts/generate_convert_it_pool.py
  // and convertIt.ts's file-level comment for why) — fetched once here,
  // not generated live. Round start no longer needs the engine at all for
  // *picking* a position, only for actually playing the round (opening
  // move, defender replies).
  let pool: ConvertPoolEntry[] = [];
  let poolReady = false;
  let poolFailed = false;
  $: readyToPlay = engineReady && poolReady;
  $: loadFailed = engineFailed || poolFailed;

  let roundIdx = 0;
  let roundResults: RoundResult[] = [];
  // Each scored round as played, for the leaderboard server to re-score.
  let roundLogs: PoolRoundLog[] = [];
  let totalScore = 0;
  // Combo and the "beat your best" line; visual only, never part of the score.
  let feel: FeelState = freshFeel();
  let bestAtStart = 0;
  let bestScore = 0;
  let isNewBest = false;
  $: convertedCount = roundResults.filter((r) => r.outcome === 'converted').length;
  let sessionToken: string | null = null;
  let startingRun = false; // true while the quota check on startRun() is in flight
  let reloadKey = 0;

  let currentType: ConvertType | null = null;
  // Difficulty-scaled per the picked pool entry, not a static per-
  // archetype value — see convertIt.ts's ConvertPoolEntry/pickFromPool.
  let currentTimeLimitSecs = 0;
  let moveCount = 0;
  // How many times this run's player has used "retry from slip" — a proxy
  // for being hooked but stuck, the moment the save-progress nudge targets.
  let slipRetryCount = 0;
  let roundStartMs = 0;
  let elapsedMs = 0;
  let boardLocked = false;
  let roundOutcome: RoundOutcome | null = null;
  let lastRoundScore = 0;
  let moveLog: LoggedMove[] = [];
  let pendingPlayerSan: string | null = null;
  let pendingPlayerUci: string | null = null;
  let pendingFenBefore: string | null = null;
  // The verified eval of the round's actual starting position (White's
  // POV), from the pool entry itself (see scripts/generate_convert_it_pool.py
  // — every entry was verified offline before shipping). Shown in the
  // type-tag pill during play.
  let roundStartCp: number | null = null;
  // Filled when post-round analysis evaluates the opening position. The
  // static pool only stores its cp/sentinel value, so this gives mate
  // positions a useful "Mate in 7" label instead of the vague "+M".
  let roundStartMateInN: number | null = null;

  // For the cross-mode endgame-category stats (see /api/skill-attempts): the
  // pool entry id (dedupe key) + its endgame type, captured at round start.
  let roundContentId: string | null = null;
  let roundCategory: EndgameCategory | null = null;

  // Full half-move history for the round (both player and defender moves,
  // in order), plus the FEN after each — roundHistoryFens[0] is the
  // position before roundHistory[0]. This is what seeds analysis mode's
  // move list once the round ends (see enterAnalysisMode) — the real game
  // as played, not a synthesized continuation.
  interface HistoryMove { san: string; uci: string; }
  let roundHistory: HistoryMove[] = [];
  let roundHistoryFens: string[] = [];
  let reviewRounds: { history: HistoryMove[]; fens: string[]; playerColor: 'white' | 'black'; outcome: RoundOutcome }[] = [];
  // Free-form post-round analysis: both sides are draggable (see
  // engine.setAnalysisMode), the eval bar tracks whatever position is
  // currently loaded (not a fixed per-move value), and playing a move
  // truncates any recorded "future" and continues as a new line — same
  // idea as any real analysis board (chess.com's game review, a Lichess
  // study), not a scripted, engine-vs-engine replay the player just
  // watches. analysisFens[0..]/analysisSans[0..] start as a copy of the
  // real game (roundHistoryFens/roundHistory) and diverge from there the
  // moment the player makes their own move instead of stepping forward.
  let analysisMode = false;
  let analysisFens: string[] = [];
  let analysisSans: string[] = [];
  let analysisIndex = 0;
  let analysisEvalCp: number | null = null;
  // White-positive moves-to-mate, when the current position is a known
  // forced mate (from the tablebase's dtm or the engine's own "score mate
  // N" — see evalPosition's mateInN). Null whenever it isn't a forced
  // mate, or it is but the exact count isn't known.
  let analysisMateInN: number | null = null;
  let analysisEvalPending = false;
  let analysisEvalToken = 0;
  // Move-quality badges (chess.com-style ?? / ?! / ★) for the moves the
  // player actually made. Computed once per round, lazily, when analysis
  // mode opens — indexed to match roundHistory 1:1 (odd indices are the
  // defender's automated replies and are left null; we only grade the
  // player's own moves). Requires an eval at every ply, which is exactly
  // what an engine search at each roundHistoryFens position gives us.
  type MoveQuality = 'blunder' | 'mistake' | 'inaccuracy' | 'good' | 'best';
  interface MoveAnnotation { origin: string; dest: string; quality: MoveQuality; bestUci: string | null }
  let roundPlayerColor: 'white' | 'black' = 'white';
  let moveAnnotations: (MoveAnnotation | null)[] = [];
  let annotationsReady = false;
  let annotationToken = 0;
  // Eval of the round's final position when the game itself ended there
  // (mate, stalemate, repetition, 50-move), read off the live game in
  // finishRound. Stockfish can't score these: with no legal moves it
  // answers "bestmove (none)" with no score, which used to leave the move
  // that caused it — usually a capture, e.g. taking a desperado rook into
  // stalemate — with no badge at all. A FEN-only search also can't see a
  // repetition, so it would grade the drawing move as still winning.
  let roundEndCp: number | null = null;
  // Evals of positions reached this round, keyed by FEN, filled while the
  // round is still being played so the review badges are mostly ready the
  // moment analysis opens: the defender's own search scores every position
  // after a player move, and the engine evaluates each position the player
  // has to move from while they think (the worker is idle then anyway).
  let evalCache = new Map<string, PositionEvalResult>();
  let prefetchToken = 0;
  let prefetchFen: string | null = null;

  let liveTimer: ReturnType<typeof setInterval> | undefined;
  let isSuccess = false;
  let isFailed = false;
  // Retry from the slip: after a blunder the player can rewind to the
  // position before the losing move and play on. The round's first result
  // already stands (score, stats, leaderboard); a retry is
  // practice only and never adds points.
  let slipFen: string | null = null;
  let retrying = false;
  // True only for the brief window where the opponent's opening move is
  // being played before the player gets control — distinct from boardLocked
  // during normal defender replies, so the UI can say "Black moves first"
  // instead of "Stockfish is defending" (which would be a lie here).
  let awaitingOpeningMove = false;
  // One hint per round: highlights only the piece to move (not where it
  // goes), no written explanation. hintPending guards the brief window
  // while an eval is in flight so a double-click can't ask twice.
  let hintUsedThisRound = false;
  let hintPending = false;

  async function useHint() {
    // Course practice does not ask the engine for a hint.
    if (courseRunId || hintUsedThisRound || hintPending || phase !== 'playing' || boardLocked || !roundReady || !stockfish) return;
    hintPending = true;
    const fen = engine.getFen();
    try {
      let ev = evalCache.get(fen);
      if (!ev) {
        cancelPrefetch();
        ev = await evalPosition(fen, stockfish, { movetimeMs: 400 });
        if (engine.getFen() !== fen || phase !== 'playing') return;
        evalCache.set(fen, ev);
      }
      if (!ev.uci) return;
      hintUsedThisRound = true;
      engine.circleSquare(ev.uci.slice(0, 2));
      track('convert_it_hint_used', { round: roundIdx + 1 });
    } finally {
      hintPending = false;
    }
  }

  async function resetPanelScroll() {
    await tick();
    if (panelEl) panelEl.scrollTop = 0;
  }

  $: if (phase === 'round-end') void resetPanelScroll();

  $: currentConfig = currentType ? CONVERT_CONFIGS[currentType] : null;
  $: roundReady = !!currentConfig;
  // The starting-eval pill reads from the player's side: a Black player who
  // is winning sees "+3.0", not White's "-3.0".
  $: povSign = roundPlayerColor === 'black' ? -1 : 1;
  $: timeRemainingSecs = roundReady ? Math.max(0, currentTimeLimitSecs - Math.floor(elapsedMs / 1000)) : 0;
  // Drives the big clock's progress track — fraction of the round's time
  // budget still left, not a countdown from some arbitrary max.
  $: clockPct = roundReady && currentTimeLimitSecs > 0 ? Math.max(0, Math.min(100, (timeRemainingSecs / currentTimeLimitSecs) * 100)) : 100;

  // Eval bar, shown during analysis mode — tracks the live-computed eval
  // of whatever position the player has navigated/played to, not a
  // pre-recorded per-move value.
  $: evalBarBlackHeightPct = analysisEvalCp === null ? 50 : Math.max(5, Math.min(95, 50 - analysisEvalCp / 20));
  $: evalBarLabel = analysisEvalCp === null ? (analysisEvalPending ? '…' : '—') : formatEval(analysisEvalCp, analysisMateInN);

  // Always a short signed number (never a word) — this sits in a narrow
  // fixed-width label under the bar, and "White winning"/"Black winning"
  // in vertical rotated text was both easy to clip and easy to misread
  // (e.g. a value like "+9.3" reads as garbled when character-stacked).
  function formatEvalBarCp(cp: number): string {
    if (Math.abs(cp) >= SENTINEL_CP_FLOOR) return cp > 0 ? '+M' : '-M';
    const pawns = (Math.abs(cp) / 100).toFixed(1);
    return cp > 0 ? `+${pawns}` : cp < 0 ? `-${pawns}` : '0.0';
  }

  // Same as formatEvalBarCp, but shows the actual mate count ("M4"/"-M2")
  // whenever it's known, instead of a bare "+M"/"-M" that tells you
  // there's a forced mate but not how far off — used anywhere a live
  // mateInN is available (analysis mode; the round's own starting eval
  // pill doesn't have one, since the pool only stores startCp).
  function formatEval(cp: number | null, mateInN: number | null): string {
    if (mateInN !== null) return mateInN > 0 ? `M${mateInN}` : `-M${Math.abs(mateInN)}`;
    if (cp === null) return '—';
    return formatEvalBarCp(cp);
  }


  // Null when there's no saved stats or storage is unavailable (private
  // mode) — isGentleFirstRun treats that the same as "no completed runs".
  function readConvertItStats(): (ConvertRunCounts & { bestScore?: number }) | null {
    try {
      const raw = localStorage.getItem('convert-it-stats');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  onMount(async () => {
    bestScore = readConvertItStats()?.bestScore ?? 0;

    const shared = getSharedStockfish();
    stockfish = shared.client;
    // Don't wait for the engine's ~40 MB download: its searches wait for it
    // themselves, and most rounds are answered by the tablebase instead.
    engineReady = true;
    shared.ready.catch(() => { engineFailed = true; });

    const loadPool = (url: string) => fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`pool fetch ${r.status}`)))) as Promise<ConvertPoolEntry[]>;
    // Mined archetypes (1600-2000) plus the level positions below them.
    Promise.all([loadPool('/convert-it-pool.json'), loadPool('/convert-it-levels.json')])
      .then(([mined, levels]) => {
        if (!mined.length || !levels.length) throw new Error('pool fetch succeeded but returned no entries');
        pool = [...mined, ...levels];
        poolReady = true;
      })
      .catch(() => { poolFailed = true; });

    await tick();
    if (boardEl) engine.mount(boardEl, (orig, dest) => onUserMove(orig, dest));
  });

  onDestroy(() => {
    clearLiveTimer();
    clearRoundAdvance();
    stopConfetti();
    if ((phase === 'playing' || phase === 'round-end') && roundResults.length > 0) finalizeRun(false);
    engine.destroy();
  });

  function clearLiveTimer() { if (liveTimer) clearInterval(liveTimer); liveTimer = undefined; }

  function loadRecentPoolIds(): string[] {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_POOL_KEY) || '[]');
      const currentIds = new Set(pool.map((entry) => entry.id));
      return Array.isArray(saved)
        ? saved.filter((id): id is string => typeof id === 'string' && currentIds.has(id)).slice(0, RECENT_POOL_LIMIT)
        : [];
    } catch {
      return [];
    }
  }

  function rememberPoolPosition(id: string) {
    recentPoolIds = [id, ...recentPoolIds.filter((seen) => seen !== id)].slice(0, RECENT_POOL_LIMIT);
    try { localStorage.setItem(RECENT_POOL_KEY, JSON.stringify(recentPoolIds)); } catch { /* private mode / storage unavailable */ }
  }

  // SAN + resulting FEN for a UCI move against a given position, computed
  // on a scratch instance so it never touches the live board — used both
  // for history logging and for recording the defender's punishing reply
  // on an immediate-blunder round end (where that move is never actually
  // played on the live board, only recorded for the replay).
  function playUciOnScratch(fen: string, uci: string): { san: string; fen: string } | null {
    try {
      const scratch = new Chess(fen);
      const mv = scratch.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length >= 5 ? uci[4] : 'q' });
      if (!mv) return null;
      return { san: mv.san, fen: scratch.fen() };
    } catch { return null; }
  }

  // No intro card: the game starts as soon as it's ready. The run only counts
  // against the daily allowance once the first move is made, so arriving or
  // reloading never uses one up. The intro card is kept only as the fallback
  // when a start is refused (allowance used) or loading fails.
  let runCharged = true;
  async function chargeRunOnFirstMove() {
    if (runCharged) return;
    runCharged = true;
    countStepOnce('first_play');
    unlockAudio();
    const access = await markArcadeRunPlayed('convert-it');
    if (access.token) sessionToken = access.token;
  }
  let autoStartTried = false;
  $: if (readyToPlay && phase === 'lobby' && !autoStartTried) {
    autoStartTried = true;
    void startRun();
  }

  /** Picked on the intro card: play that level instead. */
  async function pickLevel(event: CustomEvent<LadderLevel>) {
    ladderLevel = event.detail;
    await goto(ladderHref('convert-it', event.detail), { replaceState: true, noScroll: true, keepFocus: true });
  }

  async function startRun(): Promise<boolean> {
    if (!readyToPlay) return false;
    unlockAudio();
    sessionToken = null;

    // A run on a course's own positions decides its access first: a free
    // course's games have no daily limit (the course is free in full).
    const wantedCourse = courseFromSearch(new URLSearchParams(location.search));
    const theme = courseTheme(wantedCourse);
    const scoped = theme ? pool.filter((entry) => entry.theme === theme) : [];
    const courseRun = scoped.length >= MIN_COURSE_POSITIONS ? wantedCourse : null;

    startingRun = true;
    try {
      const access = await requestArcadeRun('convert-it', {}, { chargeOnPlay: true, free: !!courseRun && isFreeSkill(courseRun), premiumOnly: !!courseRun && !isFreeSkill(courseRun) });
      if (!access.allowed) return false;
      sessionToken = access.token;
      runCharged = false;
    } finally {
      startingRun = false;
    }

    roundIdx = 0;
    slipRetryCount = 0;
    ladderVerdict = null;
    ladderLevel = await runLadderLevel('convert-it', new URLSearchParams(location.search));
    // A new or struggling player's first round at the bottom level is its
    // most forgiving position — see pickGentleFirstPosition in startRound.
    courseRunId = courseRun;
    if (courseRun) {
      const already = courseGameSolvedIds('convert-it', courseRun);
      courseSolvedIds = new Set(scoped.filter((entry) => already.has(entry.id)).map((entry) => entry.id));
      // No within-theme rating. File order, whole unsolved set, no padding.
      courseEntries = scoped.filter((entry) => !courseSolvedIds.has(entry.id));
      coursePractice = practiceFromEntries(courseEntries, unorderedDifficulty, true);
      courseTotal = scoped.length;
      courseBack = courseBackHref(new URLSearchParams(location.search));
    } else {
      courseEntries = [];
      coursePractice = null;
    }
    const learned = new URLSearchParams(location.search).get('learned') === '1' ? learnedThemes(lessonLearned) : null;
    const reviewPool = learned ? pool.filter((entry) => !!entry.theme && learned.has(entry.theme)) : [];
    reviewRun = !courseRunId && reviewPool.length >= MIN_COURSE_POSITIONS;
    runPool = courseRunId ? scoped : reviewRun ? reviewPool : pool;
    firstRoundGentle = !courseRunId && !reviewRun && ladderLevel === CONVERT_LEVELS[0] && isGentleFirstRun(readConvertItStats(), null);
    firstEverRun = isFirstEverRun(readConvertItStats());
    runLevel = ladderLevel;
    runTypes = new Set();
    recentPoolIds = loadRecentPoolIds();
    savedRoundCount = 0;
    runStatStarted = false;
    runCompletedSaved = false;
    historyPointSaved = false;
    bestRunWasImproved = false;
    roundResults = [];
    reviewRounds = [];
    roundLogs = [];
    totalScore = 0;
    feel = freshFeel();
    bestAtStart = bestScore;
    phase = 'playing';
    await tick();
    startRound();
    return true;
  }

  // Bumped every round so a stale opening move can tell it's been overtaken.
  let roundSeq = 0;

  async function startRound() {
    clearLiveTimer();
    const roundToken = ++roundSeq;

    // Positions come from the static pools (see convertIt.ts) — already
    // verified offline, no live validation or reroll needed. pickForLevel
    // only returns null for an empty pool. Round 1 of a gentle first run
    // gets the single most forgiving position at the rung instead of the
    // usual adaptive pick.
    let picked: ReturnType<typeof pickForLevel>;
    if (courseRunId && coursePractice) {
      const taken = takeNext(coursePractice);
      coursePractice = taken.run;
      const entry = taken.id ? courseEntries.find((row) => row.id === taken.id) ?? null : null;
      if (!entry) { finishCourseSet(); return; }
      picked = pickForLevel(entry.level ?? 1000, [entry]);
    } else {
      picked = (roundIdx === 0 && firstRoundGentle && pickGentleFirstPosition(runPool, runLevel))
        || pickForLevel(runLevel, runPool, new Set(recentPoolIds), runTypes);
    }
    currentType = picked?.type ?? null;
    if (picked) {
      roundLevel = picked.level;
      runTypes = new Set([...runTypes, picked.type]);
    }
    const round: RoundSpec | null = (picked && {
      fen: picked.fen, preFen: picked.preFen, openingUci: picked.openingUci ?? null, playerColor: picked.playerColor,
      startCp: picked.startCp, timeLimitSecs: picked.timeLimitSecs,
      contentId: picked.id, type: picked.type,
    });
    if (roundSeq !== roundToken) return;
    if (!round) return; // pool is empty — nothing playable, bail out of the round
    if (picked) rememberPoolPosition(picked.id);
    const { fen, playerColor, preFen, openingUci: storedOpening } = round;
    roundPlayerColor = playerColor;
    roundStartCp = round.startCp;
    roundStartMateInN = null;
    currentTimeLimitSecs = round.timeLimitSecs;
    roundContentId = round.contentId;
    roundCategory = classifyEndgame(fen);

    engine.cancelPremove();
    exitAnalysisMode();
    moveCount = 0;
    roundOutcome = null;
    isSuccess = false;
    isFailed = false;
    moveLog = [];
    pendingPlayerSan = null;
    pendingPlayerUci = null;
    pendingFenBefore = null;
    elapsedMs = 0;
    slipFen = null;
    retrying = false;

    // Open with the opponent's own move already played, so the position the
    // player first sees is one where black has just moved — which side is
    // which, and what black was going for, is legible immediately instead
    // of the player having to infer it from a static, never-moved position.
    engine.loadFen(preFen ?? fen);
    engine.setOrientation(playerColor);
    engine.syncBoard();
    engine.lockBoard();
    boardLocked = true;
    awaitingOpeningMove = !!preFen;

    let openingApplied = false;
    if (preFen && storedOpening) {
      // The opponent's move into the position is stored and tablebase-checked:
      // play it after a beat, so the player sees it and then reacts.
      await new Promise((resolve) => setTimeout(resolve, 500));
      if (roundSeq !== roundToken) return;
      const from = storedOpening.slice(0, 2);
      const to = storedOpening.slice(2, 4);
      const promotion = storedOpening.length >= 5 ? storedOpening[4] : 'q';
      if (engine.applyMoveToGame(from, to, promotion) && engine.getFen().split(' ')[0] === fen.split(' ')[0]) {
        engine.syncBoard([from as any, to as any]);
        engine.lockBoard();
        playMoveSound(preFen, from, to, promotion);
        openingApplied = true;
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    } else if (preFen && stockfish) {
      try {
        const result = await getDefenderMove(preFen, stockfish, { movetimeMs: 500 });
        // Only play the defender's computed opening move if it provably keeps the player (White) winning.
        const openingUci = shouldPlayOpening(result.attackerCp, playerColor) ? result.uci : null;
        if (openingUci) {
          const from = openingUci.slice(0, 2);
          const to = openingUci.slice(2, 4);
          const promotion = openingUci.length >= 5 ? openingUci[4] : 'q';
          if (engine.applyMoveToGame(from, to, promotion) && !engine.isCheckmate() && !engine.isStalemate()) {
            engine.syncBoard([from as any, to as any]);
            // syncBoard hands the player their moves straight back; keep
            // them locked through the pause below, until the round is ready.
            engine.lockBoard();
            playMoveSound(preFen, from, to, promotion);
            openingApplied = true;
            await new Promise((resolve) => setTimeout(resolve, 220));
          }
        }
      } catch { /* fall through to the direct-load fallback below */ }
    }
    // The round may have moved on (user backed out / next round started)
    // while the opening move was in flight — don't clobber it.
    if (roundSeq !== roundToken) return;

    if (!openingApplied) {
      // Engine hiccup, the opening search produced nothing usable, or the
      // shouldPlayOpening guard skipped the move (no eval, sub-threshold
      // eval, or a non-White player) — skip the intro and land straight on
      // the pre-validated position.
      engine.loadFen(fen);
      engine.syncBoard();
    }

    // Move history starts once the player takes control, not from the
    // pre-opening-move position — this seeds analysis mode if the round
    // fails (see enterAnalysisMode).
    roundHistory = [];
    roundHistoryFens = [engine.getFen()];
    evalCache = new Map();
    hintUsedThisRound = false;
    engine.clearShapes();

    awaitingOpeningMove = false;
    boardLocked = false;
    engine.enableUserMoves();
    prefetchPlayerEval();
    roundStartMs = Date.now();
    // resumeClock, not a bare tick: a player who never moves must still
    // run out of time — the bare tick showed 0s and left the round stuck.
    resumeClock();
  }

  // Single source of truth for "was this move the engine's own top choice"
  // — memoized on the move itself, since it's a real (non-deterministic-
  // ish, shallow) engine call and playDefenderMove only needs the answer
  // once per move.
  async function checkWasTopMove(move: LoggedMove): Promise<boolean> {
    if (move.wasTopMove !== undefined) return move.wasTopMove;
    const v = !!(move.fenBefore && move.uci && stockfish
      && await isEngineTopMove(move.fenBefore, move.uci, stockfish));
    move.wasTopMove = v;
    return v;
  }

  async function playerEvalForFen(fen: string): Promise<number | null> {
    if (!stockfish || !fen) return null;
    let ev = evalCache.get(fen);
    if (!ev) {
      try {
        ev = await evalPosition(fen, stockfish, { movetimeMs: 500 });
        evalCache.set(fen, ev);
      } catch {
        return null;
      }
    }
    return ev.whiteCp === null
      ? null
      : roundPlayerColor === 'white' ? ev.whiteCp : -ev.whiteCp;
  }

  // Entered automatically whenever a round doesn't convert (see
  // finishRound) — a free analysis sandbox seeded with the real game as
  // played, not a scripted replay. Both sides become draggable
  // (engine.setAnalysisMode) and the eval bar tracks whatever position is
  // currently loaded, live, the same way chess.com's post-game review or
  // a Lichess study board works: step through what actually happened, or
  // deviate at any point and see what the engine thinks of your idea.
  function enterAnalysisMode() {
    analysisMode = true;
    analysisFens = [...roundHistoryFens];
    analysisSans = roundHistory.map((m) => m.san);
    analysisIndex = analysisFens.length - 1;
    engine.setAnalysisMode(true);
    engine.cancelPremove();
    loadAnalysisPosition(analysisIndex);
    void classifyRoundMoves();
  }

  function exitAnalysisMode() {
    analysisMode = false;
    analysisEvalToken += 1; // invalidate any eval request still in flight
    annotationToken += 1;   // invalidate any classification pass still running
    analysisEvalPending = false;
    moveAnnotations = [];
    annotationsReady = false;
    engine.setAnalysisMode(false);
    engine.setMoveAnnotation(null, null, null);
    engine.setAutoArrows([]);
  }

  // Grade each of the player's own moves by diffing the evals of the
  // positions before and after it. Most evals are already in evalCache from
  // the round itself; the rest are searched newest-first, since the move
  // that lost the win is usually near the end, and each badge appears as
  // soon as both of its evals are known. whiteCp is always from White's
  // perspective, so a Black player's "good" move shows up as whiteCp getting
  // MORE negative — flip the sign for a Black round before comparing
  // against the (White-framed) thresholds.
  async function classifyRoundMoves() {
    const token = ++annotationToken;
    annotationsReady = false;
    if (!stockfish || roundHistory.length === 0) { moveAnnotations = []; annotationsReady = true; return; }

    const lastIndex = roundHistoryFens.length - 1;
    const cps: (number | null)[] = roundHistoryFens.map(() => null);
    const bestUcis: (string | null)[] = roundHistoryFens.map(() => null);
    const known: boolean[] = roundHistoryFens.map(() => false);
    moveAnnotations = roundHistory.map(() => null);

    const record = (positionIndex: number, ev: PositionEvalResult | null) => {
      known[positionIndex] = true;
      cps[positionIndex] = ev?.whiteCp ?? null;
      bestUcis[positionIndex] = ev?.uci ?? null;
      if (positionIndex === 0 && ev) {
        roundStartMateInN = ev.mateInN;
        if (analysisIndex === 0) analysisMateInN = ev.mateInN;
      }
    };

    // Player moves sit on even plies; ply i is graded from positions i, i+1.
    const gradeReady = () => {
      let changed = false;
      for (let i = 0; i < roundHistory.length; i += 2) {
        if (moveAnnotations[i] || !known[i] || !known[i + 1]) continue;
        const annotation = gradeMove(roundHistory[i].uci, cps[i], cps[i + 1], bestUcis[i]);
        if (annotation) { moveAnnotations[i] = annotation; changed = true; }
      }
      if (changed) {
        moveAnnotations = moveAnnotations;
        applyMoveAnnotationForIndex(analysisIndex);
      }
    };

    const pending: number[] = [];
    for (const [positionIndex, posFen] of roundHistoryFens.entries()) {
      if (positionIndex === lastIndex && roundEndCp !== null) {
        record(positionIndex, { uci: null, whiteCp: roundEndCp, exact: true, dtz: null, mateInN: null });
      } else if (evalCache.has(posFen)) {
        record(positionIndex, evalCache.get(posFen)!);
      } else {
        pending.push(positionIndex);
      }
    }
    gradeReady();

    for (const positionIndex of pending.reverse()) {
      if (token !== annotationToken) return;
      let ev: PositionEvalResult | null = null;
      try {
        ev = await evalPosition(roundHistoryFens[positionIndex], stockfish, { movetimeMs: 350 });
      } catch { /* no eval → that move just goes unbadged */ }
      if (token !== annotationToken) return;
      if (ev) evalCache.set(roundHistoryFens[positionIndex], ev);
      record(positionIndex, ev);
      gradeReady();
    }
    annotationsReady = true;
  }

  function gradeMove(uci: string, before: number | null, after: number | null, bestUci: string | null): MoveAnnotation | null {
    if (before === null || after === null) return null;
    const origin = uci.slice(0, 2);
    const dest = uci.slice(2, 4);
    const quality = gradeMoveQuality(before, after, roundPlayerColor, uci === bestUci);
    return { origin, dest, quality, bestUci };
  }

  // The move that reaches analysisIndex is roundHistory[analysisIndex - 1]
  // (analysisFens[0] is the pre-move position). Only show the badge while
  // we're still on the original recorded line — the moment the player
  // branches off in onAnalysisMove, analysisSans stops
  // matching roundHistory's SANs at that ply and the badge no longer means
  // anything for the position now on the board.
  function applyMoveAnnotationForIndex(index: number) {
    const ply = index - 1;
    const onOriginalLine = ply >= 0 && ply < roundHistory.length && analysisSans[ply] === roundHistory[ply]?.san;
    const annotation = onOriginalLine ? moveAnnotations[ply] : null;
    // No "??" (blunder) badge on the player's move: beginner-friendly, no verdicts.
    const badge = annotation && annotation.quality !== 'blunder' ? annotation : null;
    engine.setMoveAnnotation(badge?.origin ?? null, badge?.dest ?? null, badge?.quality ?? null);
    const showRecommendation = annotation && ['blunder', 'mistake', 'inaccuracy'].includes(annotation.quality);
    const bestUci = showRecommendation ? annotation.bestUci : null;
    engine.setAutoArrows(bestUci && bestUci.length >= 4
      ? [{ orig: bestUci.slice(0, 2), dest: bestUci.slice(2, 4), brush: 'g' }]
      : []);
  }

  $: if (analysisMode) applyMoveAnnotationForIndex(analysisIndex);

  function loadAnalysisPosition(index: number) {
    analysisIndex = Math.max(0, Math.min(index, analysisFens.length - 1));
    const fen = analysisFens[analysisIndex];
    engine.loadFen(fen);
    engine.syncBoard();
    refreshAnalysis(fen);
  }

  // Debounced via a monotonic token, not a timer — the position can change
  // faster than a single eval call resolves (rapid stepping, or a quick
  // follow-up move), and a stale result landing after a newer request has
  // already started would flash a wrong number. Drives the eval bar via
  // evalPosition — tablebase-first, the same source of truth the live
  // round itself uses.
  //
  // stockfish.stop() first: getBestMove/analyze calls are strictly
  // serialized through one worker (see stockfishClient.ts), so without
  // this a still-running search for the position the player just moved
  // away from can sit in front of this request in the queue. Interrupting
  // it keeps the displayed evaluation tied to the visible position.
  async function refreshAnalysis(fen: string) {
    const token = ++analysisEvalToken;
    analysisEvalPending = true;
    if (!stockfish) {
      analysisEvalCp = null;
      analysisMateInN = null;
      analysisEvalPending = false;
      return;
    }
    // Interrupting a review-badge search would cache a cut-short eval, so
    // only stop once grading is done — until then this request waits behind
    // at most one 350ms search.
    if (annotationsReady) stockfish.stop();

    // The starting position's eval is already known — it's roundStartCp,
    // the same number the header pill shows, verified offline by the pool
    // generator at far greater depth than a 500ms in-browser search can
    // reach. Re-deriving it live risked landing on a different number for
    // the exact same position (a shallow client-side search misjudging a
    // sharp position by a pawn or more), which reads as a bug — the pill
    // and the eval bar disagreeing about one unchanged position — rather
    // than what it actually was: two different-quality estimates of the
    // same thing. Every other position the player has actually reached
    // still gets a real live search; there's no pre-verified number for
    // those.
    if (analysisIndex === 0 && roundStartCp !== null) {
      analysisEvalCp = roundStartCp;
      analysisMateInN = roundStartMateInN;
    } else if (evalCache.has(fen)) {
      const ev = evalCache.get(fen)!;
      analysisEvalCp = ev.whiteCp;
      analysisMateInN = ev.mateInN;
    } else {
      try {
        const ev = await evalPosition(fen, stockfish, { movetimeMs: 500 });
        if (token !== analysisEvalToken) return; // superseded (and maybe cut short by stop())
        evalCache.set(fen, ev);
        analysisEvalCp = ev.whiteCp;
        analysisMateInN = ev.mateInN;
      } catch {
        if (token !== analysisEvalToken) return;
        analysisEvalCp = null;
        analysisMateInN = null;
      }
    }
    if (token === analysisEvalToken) analysisEvalPending = false;
  }

  function analysisStepBackward() {
    if (analysisIndex <= 0) return;
    loadAnalysisPosition(analysisIndex - 1);
  }
  function analysisStepForward() {
    if (analysisIndex >= analysisFens.length - 1) return;
    loadAnalysisPosition(analysisIndex + 1);
  }

  // Player moved a piece while exploring — for either side, whichever is
  // actually to move at the current analysis position (see
  // engine.setAnalysisMode). Truncates any recorded "future" beyond the
  // position being viewed and continues as a new line, same as branching
  // off the mainline on any real analysis board.
  function onAnalysisMove(orig: string, dest: string) {
    const fenBefore = engine.getFen();
    let mv;
    try {
      const scratch = new Chess(fenBefore);
      mv = scratch.move({ from: orig, to: dest, promotion: 'q' });
    } catch { return; }
    if (!mv) return;
    const ok = engine.applyMoveToGame(orig, dest, mv.promotion);
    if (!ok) return;
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(fenBefore, orig, dest, mv.promotion);
    const newFen = engine.getFen();
    analysisFens = [...analysisFens.slice(0, analysisIndex + 1), newFen];
    analysisSans = [...analysisSans.slice(0, analysisIndex), mv.san];
    analysisIndex += 1;
    refreshAnalysis(newFen);
  }

  function onUserMove(orig: string, dest: string) {
    void chargeRunOnFirstMove();
    if (analysisMode) { onAnalysisMove(orig, dest); return; }
    if (phase !== 'playing' || boardLocked || !roundReady) {
      // The board let a move through while the round wasn't taking one.
      // Put the piece back: left as it was, the board showed the move as
      // played, flipped to the defender's turn, and the round sat frozen
      // with no reply coming until the clock ran out.
      // Mid-round (the reply is still coming) keep it queued as a premove.
      if (phase === 'playing') { engine.holdMove(orig, dest); engine.lockBoard(); return; }
      engine.syncBoard();
      engine.lockBoard();
      return;
    }

    engine.clearShapes();
    const fenBeforeMove = engine.getFen();
    let san = '';
    let promotion: string | undefined;
    try {
      const scratch = new Chess(fenBeforeMove);
      const mv = scratch.move({ from: orig, to: dest, promotion: 'q' });
      san = mv?.san ?? '';
      promotion = mv?.promotion;
    } catch { /* keep going even without a SAN for the log */ }

    const ok = engine.applyMoveToGame(orig, dest);
    if (!ok) return;
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(fenBeforeMove, orig, dest, promotion);
    moveCount += 1;
    pendingPlayerSan = san;
    pendingPlayerUci = orig + dest + (promotion ?? '');
    pendingFenBefore = fenBeforeMove;
    roundHistory = [...roundHistory, { san, uci: pendingPlayerUci }];
    roundHistoryFens = [...roundHistoryFens, engine.getFen()];

    if (engine.isCheckmate()) { finishRound('converted'); return; }
    if (engine.isStalemate() || engine.isDraw()) { finishRound('blundered'); return; }

    boardLocked = true;
    engine.lockBoard();
    clearLiveTimer();
    cancelPrefetch();
    playDefenderMove();
  }

  function resumeClock() {
    liveTimer = setInterval(() => {
      elapsedMs = Date.now() - roundStartMs;
      if (roundReady && elapsedMs >= currentTimeLimitSecs * 1000) {
        clearLiveTimer();
        finishRound('timeout');
      }
    }, 100);
  }

  async function playDefenderMove() {
    if (!stockfish || !roundReady) return;
    const thinkStart = performance.now();
    const fenAtRequest = engine.getFen();
    // Ask Maia now, so its answer arrives while the engine searches.
    const humanProbabilities = requestHumanProbabilities(fenAtRequest);
    let result;
    try {
      // evalPosition rather than getDefenderMove (the same search, renamed)
      // so the full result can be kept for the review badges.
      const ev = await evalPosition(fenAtRequest, stockfish, { movetimeMs: 300 });
      evalCache.set(fenAtRequest, ev);
      // The player's advantage, from their side of the board.
      const attackerCp = ev.whiteCp === null ? null : roundPlayerColor === 'white' ? ev.whiteCp : -ev.whiteCp;
      result = { uci: ev.uci, attackerCp };
    } catch {
      if (phase === 'playing') { boardLocked = false; engine.enableUserMoves(); resumeClock(); }
      return;
    }
    if (phase !== 'playing' || engine.getFen() !== fenAtRequest) return;

    if (pendingPlayerSan) {
      moveLog = [...moveLog, {
        san: pendingPlayerSan,
        uci: pendingPlayerUci ?? '',
        fenBefore: pendingFenBefore ?? '',
      }];
      pendingPlayerSan = null;
      pendingPlayerUci = null;
      pendingFenBefore = null;
    }

    // End only when THIS move dropped the position out of a clear win.
    // A best move can make a shallow live estimate settle below the static
    // pool's deeper start eval; a later move that leaves that estimate
    // unchanged did not cause the slip and must not be blamed for it.
    // Exempt the engine's own top move: it can never correctly be graded
    // as a mistake, so if it ever looks like one here, the check is wrong,
    // not the move (see isEngineTopMove).
    if (result.attackerCp !== null && result.attackerCp < STILL_WINNING_CP) {
      const last = moveLog[moveLog.length - 1];
      const beforeCp = last ? await playerEvalForFen(last.fenBefore) : null;
      const lostWin = moveLostWinningAdvantage(beforeCp, result.attackerCp, STILL_WINNING_CP);
      const wasSound = lostWin && last ? await checkWasTopMove(last) : false;
      if (lostWin && !wasSound) {
        // The defender's punishing reply never gets played on the live
        // board here (the round's already over) — but analysis mode needs
        // it to actually show why the move lost, so record it into the
        // history off a scratch position instead.
        if (result.uci) {
          const punish = playUciOnScratch(fenAtRequest, result.uci);
          if (punish) {
            roundHistory = [...roundHistory, { san: punish.san, uci: result.uci }];
            roundHistoryFens = [...roundHistoryFens, punish.fen];
          }
        }
        finishRound('blundered');
        return;
      }
    }

    if (!result.uci) { boardLocked = false; engine.enableUserMoves(); resumeClock(); return; }
    // Still clearly winning. The defender plays like a human at the
    // player's rating (Maia), but only among moves already shown sound: in
    // tablebase range the eased defender's decent moves (the set the run
    // verifier accepts), otherwise the engine lines within a few
    // centipawns of its best.
    let defenderUci: string = result.uci;
    let options: string[] = [];
    if (evalCache.get(fenAtRequest)?.exact) {
      const listing = await getTablebaseAll(fenAtRequest).catch(() => null);
      options = listing ? softDefenceUcis(listing.moves) : [];
    } else {
      // The extra search only runs when Maia would rather play something
      // other than the engine's best; otherwise the best already is the
      // human move.
      const likeliest = likeliestMove(await humanProbabilities);
      if (likeliest && likeliest !== result.uci) {
        const lines = await stockfish.analyze(fenAtRequest, { movetimeMs: 150, multipv: 3 }).catch(() => []);
        options = humanEngineOptions(lines);
      }
    }
    if (phase !== 'playing' || engine.getFen() !== fenAtRequest) return;
    if (options.length) defenderUci = (await chooseHumanMove(fenAtRequest, options, humanProbabilities)) ?? defenderUci;
    await pauseLikeAHuman(thinkStart);
    if (phase !== 'playing' || engine.getFen() !== fenAtRequest) return;
    const from = defenderUci.slice(0, 2);
    const to = defenderUci.slice(2, 4);
    const promotion = defenderUci.length >= 5 ? defenderUci[4] : 'q';
    const defenderSan = playUciOnScratch(fenAtRequest, defenderUci)?.san ?? '';
    const applied = engine.applyMoveToGame(from, to, promotion);
    if (!applied) { boardLocked = false; engine.enableUserMoves(); resumeClock(); return; }
    engine.syncBoard([from as any, to as any]);
    playMoveSound(fenAtRequest, from, to, promotion);
    roundHistory = [...roundHistory, { san: defenderSan, uci: defenderUci }];
    roundHistoryFens = [...roundHistoryFens, engine.getFen()];

    // The defender mated the player — this is not a timeout (the player
    // wasn't "still winning, just slow"; they lost the game outright) and
    // it's the single most instructive failure a round can produce, so it
    // gets its own outcome with a free analysis board too (see finishRound).
    if (engine.isCheckmate()) { finishRound('mated'); return; }
    if (engine.isStalemate() || engine.isDraw()) { finishRound('blundered'); return; }

    boardLocked = false;
    engine.enableUserMoves();
    resumeClock();
    prefetchPlayerEval();
  }

  // Grades the position the player is about to move from while they think,
  // with the same 350ms search classifyRoundMoves would run later. When the
  // player moves first, cancelPrefetch stops the search so the defender's
  // reply isn't left queued behind it — a cut-short search is discarded,
  // never cached, and that position is simply evaluated during review.
  async function prefetchPlayerEval() {
    if (!stockfish) return;
    const fen = engine.getFen();
    if (evalCache.has(fen)) return;
    const token = ++prefetchToken;
    prefetchFen = fen;
    try {
      const ev = await evalPosition(fen, stockfish, { movetimeMs: 350 });
      if (token === prefetchToken) evalCache.set(fen, ev);
    } catch { /* evaluated during review instead */ }
    if (token === prefetchToken) prefetchFen = null;
  }

  function cancelPrefetch() {
    if (prefetchFen === null) return;
    prefetchToken += 1;
    prefetchFen = null;
    stockfish?.stop();
  }

  function finishRound(outcome: RoundOutcome) {
    clearLiveTimer();
    // A first-try conversion on a course run counts towards the course's tile.
    if (!retrying && courseRunId && coursePractice && roundContentId) {
      const converted = outcome === 'converted';
      if (converted) {
        recordCourseGameSolve('convert-it', courseRunId, roundContentId);
        courseSolvedIds = new Set([...courseSolvedIds, roundContentId]);
      }
      coursePractice = noteResult(coursePractice, roundContentId, converted);
    }
    // The losing move is the player's last one: still pending if it ended
    // the game itself (stalemate), otherwise already in the log.
    slipFen = outcome === 'blundered' ? pendingFenBefore ?? moveLog[moveLog.length - 1]?.fenBefore ?? null : null;

    if (retrying) {
      roundOutcome = outcome;
      lastRoundScore = 0;
      playVerdictSound(outcome === 'converted');
      isSuccess = outcome === 'converted';
      isFailed = outcome !== 'converted';
      phase = 'round-end';
      engine.lockBoard();
      scheduleNextRound();
      return;
    }

    const score = roundReady ? computeConvertRoundScore(
      outcome === 'converted' ? 'converted' : 'failed', elapsedMs, currentTimeLimitSecs, roundLevel,
    ) : 0;
    roundOutcome = outcome;
    lastRoundScore = score;
    roundEndCp = engine.getFen() !== roundHistoryFens[roundHistoryFens.length - 1] ? null
      : engine.isCheckmate() ? (engine.getFen().split(' ')[1] === 'w' ? -100000 : 100000)
      : engine.isStalemate() || engine.isDraw() ? 0
      : null;
    roundResults = [...roundResults, { type: currentType, outcome, score }];
    reviewRounds = [...reviewRounds, {
      history: roundHistory.map((move) => ({ ...move })),
      fens: [...roundHistoryFens],
      playerColor: roundPlayerColor,
      outcome,
    }];
    roundLogs = [...roundLogs, {
      fen: roundHistoryFens[0],
      moves: roundHistory.map((m) => m.uci),
      elapsedMs,
      poolId: roundContentId,
    }];
    totalScore += score;
    const feelNext = feelAfterRound(feel, { won: outcome === 'converted', score: totalScore, bestAtStart });
    feel = feelNext.state;
    playFeel(feelNext.pops);
    saveStat(); // Incrementally persist completed rounds so reloads do not lose them.

    // Cross-mode endgame-category signal: did the player convert this round?
    // Client-graded (like Endgame Rush) — the server stamps user_id + dedupes
    // per pool entry so a position can't be farmed.
    if (roundContentId && roundCategory) {
      recordSkillAttempt({
        gameKey: 'convert-it',
        contentId: roundContentId,
        answer: outcome === 'converted',
        correct: outcome === 'converted',
        category: roundCategory,
        concept: currentType ? CONVERT_CONCEPT[currentType] : null,
      });
    }

    playVerdictSound(outcome === 'converted');
    if (score > 0) popScore(`+${score}`, { color: ciGame.accent, big: true });
    isSuccess = outcome === 'converted';
    isFailed = outcome !== 'converted';
    // The per-round win moment: checkmark + "+1 converted" + streak (see
    // the ci-reward block below). Confetti respects prefers-reduced-motion
    // itself (canvas-confetti's disableForReducedMotion, see confetti.ts).
    if (outcome === 'converted') {
      celebrateLessonComplete();
      track('reward_shown', { mode: 'convert-it', combo: feel.combo });
    }

    phase = 'round-end';
    engine.lockBoard();
    scheduleNextRound();
  }

  function clearRoundAdvance() {
    if (roundAdvanceTimer) clearTimeout(roundAdvanceTimer);
    roundAdvanceTimer = undefined;
  }

  function scheduleNextRound() {
    clearRoundAdvance();
    roundAdvanceTimer = setTimeout(nextRound, ROUND_ADVANCE_MS);
  }

  function retryFromSlip() {
    const at = slipFen ? roundHistoryFens.lastIndexOf(slipFen) : -1;
    if (at < 0 || at % 2 !== 0) return;
    exitAnalysisMode();
    // History alternates player/defender from index 0, so the position
    // before the slip (player to move) sits at an even index.
    roundHistory = roundHistory.slice(0, at);
    roundHistoryFens = roundHistoryFens.slice(0, at + 1);
    moveLog = moveLog.slice(0, at / 2);
    moveCount = at / 2;
    pendingPlayerSan = null;
    pendingPlayerUci = null;
    pendingFenBefore = null;
    roundOutcome = null;
    isSuccess = false;
    isFailed = false;
    retrying = true;
    slipRetryCount += 1;
    track('convert_it_retry_from_slip', { move: moveCount + 1 });
    engine.loadFen(roundHistoryFens[at]);
    engine.syncBoard();
    phase = 'playing';
    boardLocked = false;
    engine.enableUserMoves();
    // The clock carries on from where the round stopped.
    roundStartMs = Date.now() - elapsedMs;
    resumeClock();
    prefetchPlayerEval();
  }

  function nextRound() {
    clearRoundAdvance();
    if (courseRunId) {
      if (!coursePractice || remainingCount(coursePractice) === 0) { finishCourseSet(); return; }
      roundIdx += 1;
      phase = 'playing';
      startRound();
      return;
    }
    if (roundIdx + 1 >= ROUNDS) { endRun(); return; }
    roundIdx += 1;
    phase = 'playing';
    startRound();
  }

  /** Every position of the course is solved. */
  function finishCourseSet() {
    finalizeRun();
    track('course_game_completed', { mode: 'convert-it', skill: courseRunId, total: courseTotal });
    promptSaveCourseProgress(courseSolvedCount, 'convert-it');
    phase = 'results';
  }

  function endRun() {
    finalizeRun();
    // Practice retries never reach roundResults, so only first-try conversions count.
    ladderVerdict = courseRunId || reviewRun ? null : recordLadderRun('convert-it', ladderLevel, convertedCount);
    track('activation_completed', { kind: 'arcade', mode: 'convert-it', score: totalScore });
    phase = 'results';
  }

  function openRoundReview(index: number) {
    const saved = reviewRounds[index];
    if (!saved) return;
    clearRoundAdvance();
    roundHistory = saved.history.map((move) => ({ ...move }));
    roundHistoryFens = [...saved.fens];
    roundPlayerColor = saved.playerColor;
    roundOutcome = saved.outcome;
    roundEndCp = null;
    phase = 'review';
    enterAnalysisMode();
  }

  function closeRoundReview() {
    exitAnalysisMode();
    phase = 'results';
  }

  function finalizeRun(celebrate = true) {
    saveStat(true, celebrate);
    if (totalScore > 0) submitScore();
  }

  // The profile must reflect each completed round even if the player closes
  // the tab before finishing all rounds. Do not recount previously saved
  // rounds on a later checkpoint or the normal end-of-run save.
  let savedRoundCount = 0;
  let runStatStarted = false;
  let runCompletedSaved = false;
  let historyPointSaved = false;
  let bestRunWasImproved = false;

  function saveStat(final = false, celebrate = true) {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('convert-it-stats');
    const st = raw ? JSON.parse(raw) : { runsPlayed: 0, runsCompleted: 0, bestScore: 0, roundsPlayed: 0, convertedCount: 0, byType: {} };
    const newRounds = roundResults.slice(savedRoundCount);
    const startsRun = newRounds.length > 0 && !runStatStarted;
    // Only a run with every round finished uses up the gentle first run.
    const completesRun = !runCompletedSaved && roundResults.length >= ROUNDS;
    applyRunCounts(st, startsRun, completesRun);
    runStatStarted ||= startsRun;
    runCompletedSaved ||= completesRun;
    const isBest = totalScore > (st.bestScore ?? 0);
    bestRunWasImproved ||= isBest && totalScore > 0;
    isNewBest = bestRunWasImproved;
    if (isBest) st.bestScore = totalScore;

    // Per-archetype conversion rate, so the stats page can show which
    // winning-position type (queen vs rook, rook endings, the exchange...)
    // the player actually converts, not just an aggregate best-run number.
    st.roundsPlayed = (st.roundsPlayed ?? 0) + newRounds.length;
    st.convertedCount = (st.convertedCount ?? 0) + newRounds.filter((r) => r.outcome === 'converted').length;
    st.byType = st.byType ?? {};
    for (const r of newRounds) {
      if (!r.type) continue;
      const bucket = st.byType[r.type] ?? { converted: 0, total: 0 };
      bucket.total += 1;
      if (r.outcome === 'converted') bucket.converted += 1;
      st.byType[r.type] = bucket;
    }

    localStorage.setItem('convert-it-stats', JSON.stringify(st));
    savedRoundCount = roundResults.length;
    bestScore = st.bestScore;
    if (final && !historyPointSaved && runStatStarted) {
      historyPointSaved = true;
      recordModeScore('convert-it', totalScore);
      const gain = Math.min(45, Math.round(totalScore / 12));
      if (gain > 0) addRatingGain(gain);
      if (celebrate && bestRunWasImproved && totalScore > 0) celebratePersonalBest();
    }
  }

  async function submitScore() {
    if (!sessionToken) return;
    try {
      const { authedFetch } = await import('$lib/authedFetch');
      await authedFetch('/api/arcade/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'convert-it',
          sessionToken,
          // The player's own date, so a finished run counts towards their training streak.
          localDate: localYmd(),
          log: { rounds: roundLogs } satisfies PoolRunLog,
        }),
      });
      reloadKey += 1;
      void checkRankUpAndNotify('convert-it');
    } catch { /* leaderboard submission should never break the game */ }
  }

  // Plain wording: what happened, nothing more.
  function outcomeLabel(o: RoundOutcome): string {
    if (o === 'converted') return 'Converted';
    if (o === 'blundered') return 'Win lost';
    if (o === 'mated') return 'Checkmated';
    return 'Time’s up';
  }

  // Shorter labels for the results table rows.
  function outcomeShort(o: RoundOutcome): string {
    if (o === 'converted') return 'Converted';
    if (o === 'blundered') return 'Win lost';
    if (o === 'mated') return 'Checkmated';
    return 'Time’s up';
  }

  // Only the checkmated heading needs a kind line under it.
  function kindMissLine(o: RoundOutcome): string | null {
    return o === 'mated' ? 'Nearly! Try again.' : null;
  }


  // getSharedStockfish() is a page-lifetime singleton (see sharedStockfish.ts)
  // — its `ready` promise only ever resolves or rejects once, so calling it
  // again here would just resubscribe to the same already-rejected promise
  // and instantly "fail" again. A real retry needs a fresh module/worker
  // instance (or a fresh fetch, for the pool), which only a reload gives us.
  function retryLoad() { location.reload(); }

</script>

<svelte:head>
  <title>Convert It — ConvertChess</title>
  <meta name="description" content="You're up material in a won endgame. Convert it cleanly against Maia, a human-like chess AI, before the moves run out." />
  <meta property="og:title" content="Convert It — ConvertChess" />
  <meta property="og:description" content="You're up material in a won endgame. Convert it cleanly against Maia, a human-like chess AI." />
  <link rel="preload" href="/engines/stockfish-nnue-16-single.wasm" as="fetch" type="application/wasm" crossorigin="anonymous" />
  <link rel="preload" href="/convert-it-pool.json" as="fetch" type="application/json" crossorigin="anonymous" />
  <link rel="preload" href="/convert-it-levels.json" as="fetch" type="application/json" crossorigin="anonymous" />
</svelte:head>

<div class="page-container arcade-stage mode-convert" class:course-chrome={!!courseRunId}>
  {#if phase === 'lobby' && (loadFailed || (autoStartTried && !startingRun))}
    <GameIntro
      game={ciGame}
      freeRunsMode="convert-it"
      rules={ciGame.rules}
      bestLabel={bestScore > 0 ? String(bestScore) : null}
      bestSubLabel="Best score"
      playLabel={loadFailed ? 'Retry' : readyToPlay ? 'Start' : 'Loading…'}
      disabled={!readyToPlay && !loadFailed}
      loading={startingRun}
      note={loadFailed ? 'Failed to load. Tap Retry to reload the page.' : null}
      ladderMode="convert-it"
      {ladderLevel}
      on:level={pickLevel}
      on:start={loadFailed ? retryLoad : startRun}
    />
  {/if}
  <div class:chrome-hide={!!courseRunId}><Navbar showStreakAndProfile={true} inGame={true} /></div>
  {#if courseRunId}
    <CourseModeChrome skillId={courseRunId} current="convert-it" backHref={courseBack} solved={courseSolvedCount} total={courseTotal} fen={engine.getFen()} quit on:quit={() => { quitOpen = true; promptSaveCourseProgress(courseSolvedCount, 'convert-it'); }} on:flip={() => engine.flipBoard()} />
  {/if}
  {#if quitOpen && courseRunId}
    <CourseGameComplete partial game="Convert It" verb="converted" done={courseSolvedCount} total={courseTotal} course={courseRunName ?? 'this course'} backHref={courseBack} on:keep={() => (quitOpen = false)} />
  {/if}

  <div class="arena-grid">
    <div class="arena-board-container">
      <div class="ci-board-row">
        {#if phase === 'review' && analysisMode}
          <div class="ci-eval-bar-wrap">
            <div class="ci-eval-bar-track">
              <div class="ci-eval-bar-mid"></div>
              <div class="ci-eval-bar-fill-black" style="height: {evalBarBlackHeightPct}%"></div>
            </div>
            <div class="ci-eval-bar-cp">{evalBarLabel}</div>
          </div>
        {/if}
        <div class="board-wrapper">
          <div
            class="board-square"
            class:pieces-custom={$pieceSet === 'custom'}
            class:board-brown={$boardTheme === 'brown'}
            class:board-blue={$boardTheme === 'blue'}
            class:board-pink={$boardTheme === 'pink'}
          >
            <Board bind:el={boardEl} success={phase === 'round-end' && roundOutcome === 'converted'} failed={phase === 'round-end' && !!roundOutcome && roundOutcome !== 'converted'} />
          </div>
        </div>
      </div>
    </div>

    <div bind:this={panelEl} class="arena-panel" class:round-end-panel={phase === 'round-end'} class:review-panel={phase === 'review'}>
      <div class="panel-top">
        <!-- Just where you are: the level, and the round. -->
        <span class="header-label">{phase === 'review' ? 'Round review' : phase === 'playing' || phase === 'round-end' ? courseRunName ?? (reviewRun ? 'Review' : `Level ${ladderLabel(ladderLevel)}`) : 'Convert It'}</span>
        {#if phase === 'playing' || phase === 'round-end'}
          <span class="ci-round-progress">
            {#if courseRunId}
              <span class="ci-round-tag">{courseSolvedCount} / {courseTotal} solved</span>
              <a class="ci-exit" href={courseBack} data-sveltekit-reload>Back to course</a>
            {:else}
              <span class="ci-round-tag">Round {roundIdx + 1} of {ROUNDS}</span>
              <span class="ci-round-pips" aria-hidden="true">{#each Array(ROUNDS) as _, i}<i class:done={i < roundIdx} class:current={i === roundIdx}></i>{/each}</span>
            {/if}
          </span>
        {/if}
      </div>


      {#if phase === 'lobby'}
        <p class="ci-intro">
          You're winning. Convert it against Maia, a human-like AI, before the clock runs
          out. The number by the board is your advantage in pawns.
        </p>
        {#if !loadFailed && !(autoStartTried && !startingRun)}
          <p class="board-loading" role="status"><span class="board-loading-dot" aria-hidden="true"></span>{$coachTone === 'funny' ? 'Preparing your winning position… no pressure.' : 'Setting up the board…'}</p>
        {/if}

      {:else if phase === 'playing' || phase === 'round-end'}

        {#if phase === 'playing'}
          <div class="ci-clock-hero">
            <div class="ci-clock-ring" class:ci-timer-warning={timeRemainingSecs <= 20} class:ci-timer-critical={timeRemainingSecs <= 8} style={`--clock-angle: ${clockPct * 3.6}deg`}>
              <div class="ci-clock-core">
                <svg class="ci-clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3.2 3.2" />
                </svg>
                <div class="ci-clock-time">{timeRemainingSecs}<small>seconds</small></div>
              </div>
            </div>
            {#if boardLocked}
              <div class="ci-thinking">{awaitingOpeningMove ? `${roundPlayerColor === 'white' ? 'Black' : 'White'} moves first…` : maiaThinking($coachTone, 'defending')}</div>
            {:else if !hintUsedThisRound && !courseRunId}
              <button type="button" class="ci-hint" on:click={useHint} disabled={hintPending}>Hint</button>
            {/if}
          </div>
        {:else if phase === 'round-end' && roundReady}
          <div class="ci-outcome" class:good={roundOutcome === 'converted'} class:bad={roundOutcome !== 'converted'}>
            {outcomeLabel(roundOutcome!)}
          </div>
          {#if courseRunId && roundOutcome !== 'converted'}
            <p class="ci-slip">{WRONG_MOVE_ENCOURAGEMENT}</p>
          {:else if maiaLine($coachTone, roundOutcome!, reactionSeed(roundContentId ?? roundIdx))}
            <p class="ci-slip"><EmojiText text={maiaLine($coachTone, roundOutcome!, reactionSeed(roundContentId ?? roundIdx))} /></p>
          {:else if roundOutcome !== 'converted' && kindMissLine(roundOutcome!)}
            <p class="ci-slip">{kindMissLine(roundOutcome!)}</p>
          {/if}
          {#if roundOutcome === 'converted' && !retrying}
            <div class="ci-reward">
              <span class="ci-reward-check" aria-hidden="true">✓</span>
              <span>+1 converted</span>
              {#if feel.combo >= 2}<span class="ci-reward-streak">{feel.combo} in a row</span>{/if}
            </div>
          {/if}
          {#if analysisMode && !(courseRunId && roundOutcome !== 'converted')}
            <div class="ci-seq-controls">
              <div class="ci-seq-nav">
                <button class="ci-seq-btn" on:click={analysisStepBackward} disabled={analysisIndex <= 0} aria-label="Previous move">‹</button>
                <span class="ci-seq-label">
                  {#if analysisIndex === 0}
                    Starting position
                  {:else}
                    Move {analysisIndex}/{analysisSans.length}: <strong>{analysisSans[analysisIndex - 1]}</strong>
                  {/if}
                </span>
                <button class="ci-seq-btn" on:click={analysisStepForward} disabled={analysisIndex >= analysisFens.length - 1} aria-label="Next move">›</button>
              </div>
            </div>
          {/if}
          {#if retrying}
            <p class="ci-round-note">{roundOutcome === 'converted' ? 'Converted on the retry.' : ''} Retries are practice: no points.</p>
          {:else if !retrying}
            {#if roundOutcome === 'converted'}
              <div class="ci-round-score">+{lastRoundScore} <span>pts</span></div>
            {/if}
          {/if}
          {#if roundOutcome === 'blundered' && slipFen && timeRemainingSecs > 0}
            <button class="ci-secondary" on:click={retryFromSlip}>Retry</button>
          {/if}
          <div class="ci-spacer"></div>
          <button class="ci-primary" on:click={nextRound}>
            {courseRunId ? (courseHasMore() ? 'Next position →' : 'Finish →') : roundIdx + 1 >= ROUNDS ? 'See results' : 'Next round →'}
          </button>
        {/if}

      {:else if phase === 'review'}
        <div class="ci-outcome">Review the position</div>
        <div class="ci-seq-controls">
          <div class="ci-seq-nav">
            <button class="ci-seq-btn" on:click={analysisStepBackward} disabled={analysisIndex <= 0} aria-label="Previous move">‹</button>
            <span class="ci-seq-label">{analysisIndex === 0 ? 'Starting position' : `Move ${analysisIndex}/${analysisSans.length}: ${analysisSans[analysisIndex - 1]}`}</span>
            <button class="ci-seq-btn" on:click={analysisStepForward} disabled={analysisIndex >= analysisFens.length - 1} aria-label="Next move">›</button>
          </div>
        </div>
        <div class="ci-spacer"></div>
        <button class="ci-primary" on:click={closeRoundReview}>Back to results</button>
      {/if}
    </div>
  </div>

  {#if phase === 'results' && courseRunId}
    <CourseGameComplete game="Convert It" verb="converted" course={courseRunName ?? 'this course'} total={courseTotal} backHref={courseBack} accent="#ff8a3d" />
  {:else if phase === 'results'}
    <GameResult
      game={ciGame}
      ladder={ladderVerdict}
      title="{convertedCount} of {ROUNDS} converted"
      subtitle="{totalScore} total points"
    >
      <svelte:fragment slot="extra">
        <div class="ci-result-table">
          {#each roundResults as r, i}
            <button type="button" class="ci-result-row" on:click={() => openRoundReview(i)} aria-label={`Review round ${i + 1}`}>
              <span class="ci-rr-idx">{i + 1}</span>
              <span class="ci-rr-type">{r.type ? CONVERT_CONFIGS[r.type].label : '—'}</span>
              <span class="ci-rr-outcome" class:good={r.outcome === 'converted'} class:bad={r.outcome !== 'converted'}>
                {outcomeShort(r.outcome)}
              </span>
              <span class="ci-rr-score">+{r.score}</span>
            </button>
          {/each}
        </div>
        <ArcadeLeaderboard mode="convert-it" accent={ciGame.accent} {reloadKey} />
      </svelte:fragment>
    </GameResult>
  {/if}
</div>

<style>
  .page-container { min-height: 100vh; background: #0a0a09; display: flex; flex-direction: column; }
  .arena-grid { margin: auto; display: grid; grid-template-columns: auto 400px; border:1px solid #2c2924;background:#1a1916;border-radius:14px;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.48),0 0 0 1px rgba(255,255,255,.025); }
  .arena-board-container { position: relative; background: #161512; width: 85vh; height: 85vh; display: flex; align-items: center; justify-content: center; padding: 30px 24px; }
  /* Bar and board are one visual unit — stretched to the same height by
     the row, sitting flush with a deliberate gap, instead of the bar
     floating on top of the container as a separate absolutely-positioned
     afterthought. */
  .ci-board-row { display: flex; align-items: stretch; justify-content: center; gap: 14px; width: 100%; height: 100%; }
  .board-wrapper { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; justify-content: center; }
  .board-square { position: relative; aspect-ratio: 1/1; width: 100%; max-height: 100%; }
  .ci-eval-bar-wrap { flex-shrink: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; width: 42px; padding: 4px 0; }
  /* Both the fill and the page behind the board are near-black — a plain
     1px border is nearly invisible, so the track needs its own outer glow
     to read as a distinct object rather than blending into the backdrop. */
  .ci-eval-bar-track { flex: 1; width: 100%; background: #f0ede8; border-radius: 4px; overflow: hidden; display: flex; flex-direction: column; position: relative; border: 1px solid #5a574c; box-shadow: 0 0 0 1px rgba(0,0,0,0.5), 0 0 8px rgba(0,0,0,0.4); }
  .ci-eval-bar-fill-black { background: #2b2a26; width: 100%; transition: height 0.5s cubic-bezier(0.4,0,0.2,1); }
  .ci-eval-bar-mid { position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: rgba(251,146,60,0.6); z-index: 1; pointer-events: none; }
  /* Plain horizontal text — a vertical writing-mode label was cramped
     enough to clip and, with mixed content like "+9.3", could render in
     a genuinely confusing order. A short signed number reads fine
     horizontally at this width. */
  .ci-eval-bar-cp { font-size: 0.72rem; font-weight: 800; color: #d8d6cf; white-space: nowrap; text-align: center; flex-shrink: 0; }

  .arena-panel { position:relative;padding:22px 24px;display:flex;flex-direction:column;gap:14px;border-left:1px solid #302d28;background:radial-gradient(circle at 50% 42%,rgba(251,146,60,.055),transparent 38%),linear-gradient(180deg,#24221f,#1d1c19);font-family:'Inter',sans-serif;box-shadow:inset 1px 0 rgba(255,255,255,.025); }
  .arena-panel::before{content:'';position:absolute;inset:0 0 auto;height:3px;background:linear-gradient(90deg,#fb923c,rgba(251,146,60,.18) 70%,transparent);pointer-events:none}
  .panel-top { display: flex; align-items: center; justify-content: space-between; padding-bottom: 14px; border-bottom: 1px solid #34312c; }
  .header-label { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #fb923c; }
  .ci-round-tag { font-size: 0.75rem; color: #888; font-weight: 700; }
  .ci-round-progress{display:flex;flex-direction:column;align-items:flex-end;gap:6px}.ci-round-pips{display:flex;gap:4px}.ci-round-pips i{display:block;width:18px;height:4px;border-radius:999px;background:#3a3732;transition:background .2s,box-shadow .2s}.ci-round-pips i.done{background:#8a572c}.ci-round-pips i.current{background:#fb923c;box-shadow:0 0 10px rgba(251,146,60,.55)}

  .board-loading { display: flex; align-items: center; gap: 8px; margin: 14px 0 0; color: #8f8b84; font-size: 0.82rem; font-weight: 600; }
  .board-loading-dot { width: 8px; height: 8px; border-radius: 50%; background: #44cc44; animation: board-loading-pulse 1s ease-in-out infinite; }
  @keyframes board-loading-pulse { 50% { opacity: 0.25; } }
  @media (prefers-reduced-motion: reduce) { .board-loading-dot { animation: none; } }
  .ci-intro { font-size: 0.88rem; color: #b4b4bd; line-height: 1.5; }


  /* The clock is the thing that actually ends the round unexpectedly, and
     it used to be a small "33s" tucked next to the move counter — easy to
     miss until it was nearly too late. It's now the dominant thing in the
     panel while a round is live, filling the space that otherwise sits
     empty once the intro copy and move/eval tag are done. */
  .ci-clock-hero { flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;min-height:0; }
  .ci-clock-ring{display:grid;width:210px;height:210px;place-items:center;border-radius:50%;background:conic-gradient(#fb923c var(--clock-angle),#34312c 0);box-shadow:0 0 38px rgba(251,146,60,.09),inset 0 0 0 1px rgba(255,255,255,.04);transition:background .2s}.ci-clock-ring::before{content:'';position:absolute}.ci-clock-core{display:flex;width:190px;height:190px;flex-direction:column;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(circle at 50% 35%,#2d2a25,#1c1b18 70%);box-shadow:inset 0 0 0 1px #3b3731,0 8px 24px rgba(0,0,0,.35)}
  .ci-clock-icon { width:30px;height:30px;margin-bottom:8px;color:#6e6960;transition:color .2s; }
  .ci-clock-time { display:flex;flex-direction:column;align-items:center;font-size:4.15rem;font-weight:950;color:#f2f0e9;font-variant-numeric:tabular-nums;line-height:.9;letter-spacing:-.06em;transition:color .2s; }.ci-clock-time small{margin-top:10px;color:#87837a;font-size:.64rem;font-weight:850;letter-spacing:.1em;text-transform:uppercase}
  .ci-clock-ring.ci-timer-warning{background:conic-gradient(#f5c542 var(--clock-angle),#34312c 0);box-shadow:0 0 38px rgba(245,197,66,.13)}.ci-clock-ring.ci-timer-critical{background:conic-gradient(#ef4444 var(--clock-angle),#34312c 0);box-shadow:0 0 40px rgba(239,68,68,.2)}.ci-clock-ring.ci-timer-warning .ci-clock-icon,.ci-clock-ring.ci-timer-warning .ci-clock-time{color:#f5c542}.ci-clock-ring.ci-timer-critical .ci-clock-icon,.ci-clock-ring.ci-timer-critical .ci-clock-time{color:#ef4444}
  .ci-thinking { font-size: 0.85rem; color: #888; font-style: italic; }
  .ci-hint { display: flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; padding: 8px 20px; border-radius: 10px; border: 1px solid #fb923c66; background: none; color: #fdba74; font-weight: 800; font-size: 0.88rem; cursor: pointer; }
  .ci-hint:hover:not(:disabled) { background: #fb923c14; }
  .ci-hint:disabled { opacity: 0.5; cursor: wait; }

  .ci-outcome { font-size: 1.4rem; font-weight: 900; text-align: center; }
  .ci-outcome.good { color: #44cc44; }
  /* Neutral, not alarm red: a missed round is part of practice. */
  .ci-outcome.bad { color: #e9e6df; }
  .ci-slip { font-size: 0.8rem; color: #9a978f; text-align: center; margin: 6px 0 0; }

  /* The per-round win moment: a static badge, popping in unless the player
     asked for less motion. */
  .ci-reward { display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; margin-top: 8px; color: #44cc44; font-weight: 800; font-size: 0.95rem; animation: ci-reward-pop .4s cubic-bezier(.34,1.56,.64,1); }
  .ci-reward-check { display: inline-flex; align-items: center; justify-content: center; width: 1.5em; height: 1.5em; border-radius: 50%; background: rgba(68,204,68,.16); }
  .ci-reward-streak { padding: 3px 9px; border-radius: 999px; background: rgba(245,197,66,.12); color: #f5c542; font-size: 0.78rem; }
  @keyframes ci-reward-pop { 0% { transform: scale(0.85); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .ci-reward { animation: none; } }

  .ci-seq-controls { display: flex; flex-direction: column; align-items: center; gap: 8px; margin-top: 10px; }
  .ci-seq-nav { display: flex; align-items: center; gap: 10px; background: #161614; border: 1px solid #2a2a28; border-radius: 8px; padding: 8px 12px; }
  .ci-seq-btn { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 6px; background: #222; border: 1px solid #333; color: #aaa; cursor: pointer; transition: background 0.15s, color 0.15s; flex-shrink: 0; }
  .ci-seq-btn:hover:not(:disabled) { background: #333; color: #fff; }
  .ci-seq-btn:disabled { opacity: 0.3; cursor: default; }
  .ci-seq-label { font-size: 0.8rem; color: #888; min-width: 160px; text-align: center; white-space: nowrap; }
  .ci-seq-label strong { color: #ddd; }

  .ci-round-note { text-align: center; font-size: 0.8rem; color: #9a978f; margin: 8px 0 0; }
  .ci-secondary { margin-top: 10px; padding: 10px 14px; border-radius: 10px; border: 1px solid #fb923c66; background: none; color: #fdba74; font-weight: 800; font-size: 0.88rem; cursor: pointer; }
  .ci-secondary:hover { background: #fb923c14; }
  .ci-round-score { text-align: center; font-size: 2rem; font-weight: 900; color: #fb923c; margin-top: 8px; }
  .ci-round-score span { font-size: 0.9rem; color: #9a978f; }
  .ci-spacer { flex: 1; min-height: 8px; }

  .ci-primary { padding: 12px 16px; border-radius: 10px; border: none; cursor: pointer; background: #fb923c; color: #1a0f00; font-weight: 800; font-size: 0.95rem; }
  .ci-result-table { display: flex; flex-direction: column; gap: 6px; }
  .ci-result-row { display: grid; width:100%; grid-template-columns: 20px 1fr auto auto; gap: 8px; align-items: center; padding: 6px 8px; border:0; border-radius: 8px; background: #17160f; color:inherit; font:inherit; font-size: 0.8rem; text-align:left; cursor:pointer; }
  .ci-rr-idx { color: #666; }
  .ci-rr-type { color: #e8e6df; font-weight: 700; }
  .ci-rr-outcome.good { color: #44cc44; }
  .ci-rr-outcome.bad { color: #b9b4aa; }
  .ci-rr-score { color: #fb923c; font-weight: 800; }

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
    /* margin: 0 auto (not the base rule's `auto` on all sides) so panel
       height changes between moves never shift the board vertically —
       that was the page-wide "jitter" report: a taller/shorter coach
       message resized the panel, and since the whole grid was centered
       with auto top/bottom margins, the board visibly hopped to stay
       centered around the new total height. */
    .arena-grid {
      grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto;
      width: min(100%, var(--mobile-arena-size)); max-width: 480px;
      margin: 0 auto; overflow-anchor: none;
    }
    /* Was a bare 85vh — on a narrow, tall phone that's taller than the
       screen is wide, so the board rendered far wider than the viewport
       ("zoomed in"). width:100%/aspect-ratio lets it fill the actual
       available width instead. */
    .arena-board-container {
      width: 100%; height: auto; aspect-ratio: 1; padding: 8px;
      order: 2; min-width: 0; touch-action: none; overflow-anchor: none;
    }
    .ci-board-row { height: auto; gap: 8px; }
    .ci-eval-bar-wrap { width: 26px; gap: 4px; }
    .ci-eval-bar-cp { font-size: 0.62rem; }
    .arena-panel {
      height: var(--mobile-panel-height);
      max-height: var(--mobile-panel-height);
      overflow-y: auto;
      overscroll-behavior: contain;
      overflow-anchor: none;
      order: 1;
    }
    .arena-panel:not(.round-end-panel) { padding: 10px 12px; gap: 6px; overflow-y: auto; }
    .arena-panel:not(.round-end-panel) .panel-top { padding-bottom: 6px; }
    .arena-panel:not(.round-end-panel) .ci-clock-hero { gap: 8px; }
    .arena-panel:not(.round-end-panel) .ci-clock-ring { width: 112px; height: 112px; }
    .arena-panel:not(.round-end-panel) .ci-clock-core { width: 100px; height: 100px; }
    .arena-panel:not(.round-end-panel) .ci-clock-icon { width: 17px; height: 17px; margin-bottom: 3px; }
    .arena-panel:not(.round-end-panel) .ci-clock-time { font-size: 2.35rem; }
    .arena-panel:not(.round-end-panel) .ci-clock-time small { margin-top: 4px; font-size: .48rem; }
    .arena-panel.round-end-panel {
      padding: 9px 12px;
      gap: 5px;
      overflow-y: hidden;
    }
    .round-end-panel .panel-top { display: none; }
    .round-end-panel .ci-outcome { font-size: 1.08rem; line-height: 1.1; }
    .round-end-panel .ci-slip { font-size: 0.72rem; line-height: 1.25; margin: 1px 0; }
    .round-end-panel .ci-seq-controls { gap: 3px; margin-top: 1px; }
    .round-end-panel .ci-seq-nav { width: 100%; gap: 6px; padding: 4px 7px; }
    .round-end-panel .ci-seq-btn { width: 25px; height: 25px; }
    .round-end-panel .ci-seq-label { min-width: 0; flex: 1; font-size: 0.72rem; }
    .round-end-panel .ci-round-score { font-size: 1.3rem; line-height: 1; margin-top: 1px; }
    .round-end-panel .ci-spacer { display: none; }
    .round-end-panel .ci-primary { padding: 8px 12px; font-size: 0.82rem; }
    .round-end-panel .ci-secondary { margin-top: 4px; padding: 7px 10px; font-size: 0.78rem; }
    .round-end-panel .ci-round-note { font-size: 0.72rem; margin: 2px 0 0; }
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

  /* A phone is too narrow to make the board and a desktop-sized sidebar
     share a fixed viewport budget. Keep the board genuinely full-width and
     let short screens scroll through a compact HUD instead. */
  @media (max-width: 900px) {
    .page-container {
      min-height: calc(100dvh - 58px);
      padding: 8px 0 max(12px, env(safe-area-inset-bottom, 0px));
      overflow-y: auto;
    }
    .arena-grid {
      width: min(100%, 480px);
      max-width: 480px;
      grid-template-rows: auto auto;
      border-radius: 0 0 12px 12px;
    }
    /* Keep the board steady during play and let result and review content grow. */
    .arena-panel,
    .arena-panel.round-end-panel {
      width: 100%;
      height: clamp(200px, 30svh, 250px); max-height: none; min-height: 0; overflow-y: auto; overscroll-behavior: contain; overflow-anchor: none;
    }
    /* Keep round controls visible when feedback wraps on narrow screens. */
    .arena-panel.round-end-panel,
    .arena-panel.review-panel {
      height: auto;
      min-height: clamp(200px, 30svh, 250px);
      overflow-y: visible;
    }
    .arena-board-container {
      width: 100%;
      height: auto;
      aspect-ratio: 1;
      padding: 6px;
    }
    .arena-panel:not(.round-end-panel) .ci-clock-hero {
      flex: none;
      gap: 6px;
    }
    .arena-panel:not(.round-end-panel) .ci-clock-ring {
      width: 100%;
      height: 58px;
      border-radius: 10px;
      background: rgba(10, 10, 9, .28);
      box-shadow: inset 0 0 0 1px #38342e;
    }
    .arena-panel:not(.round-end-panel) .ci-clock-ring.ci-timer-warning,
    .arena-panel:not(.round-end-panel) .ci-clock-ring.ci-timer-critical {
      background: rgba(10, 10, 9, .28);
      box-shadow: inset 0 0 0 1px #38342e;
    }
    .arena-panel:not(.round-end-panel) .ci-clock-core {
      width: 100%;
      height: 100%;
      flex-direction: row;
      gap: 7px;
      border-radius: 10px;
      background: transparent;
      box-shadow: none;
    }
    .arena-panel:not(.round-end-panel) .ci-clock-icon { display: none; }
    .arena-panel:not(.round-end-panel) .ci-clock-time {
      flex-direction: row;
      gap: 7px;
      font-size: 2.15rem;
      line-height: 1;
    }
    .arena-panel:not(.round-end-panel) .ci-clock-time small {
      margin: 0;
      font-size: .5rem;
    }
  }

  @media (max-width: 640px) {
    .page-container { min-height: calc(100dvh - 48px); }
  }
  /* Phones keep the board as big as the mode's own; the source line waits for the result. */
  .ci-exit { margin-left: 10px; color: #8f8b84; font-size: .75rem; font-weight: 700; text-decoration: none; white-space: nowrap; }
  .ci-exit:hover { color: #fff; }

  /* Phones: course runs use the lesson player's frame (CourseModeChrome): the
     site navbar goes, a slim bar sits on top and the controls under the board. */
  @media (max-width: 640px) {
    .chrome-hide { display: none; }
    .page-container.course-chrome :is(.ci-exit, .course-exit) { display: none; }
  }
</style>
