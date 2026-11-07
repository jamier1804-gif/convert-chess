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
  import { evalPosition } from '$lib/engine/convertDefense';
  import { getTablebaseAll } from '$lib/engine/tablebase';
  import { chooseAttackerMove } from '$lib/engine/holdAttack';
  import { chooseHumanMove, requestHumanProbabilities } from '$lib/engine/humanMove';
  import { playMoveSound, playVerdictSound, unlockAudio } from '$lib/sound';
  import { boardTheme, pieceSet, addRatingGain, coachTone } from '$lib/stores/progress';
  import { maiaLine, maiaThinking, reactionSeed } from '$lib/voice';
  import { recordModeScore } from '$lib/skill/history';
  import { markArcadeRunPlayed, requestArcadeRun } from '$lib/arcadeSession';
  import { countStepOnce } from '$lib/funnelCount';
  import { track } from '$lib/analytics';
  import { recordSkillAttempt } from '$lib/skill/record';
  import { classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
  import { HOLD_CONCEPT } from '$lib/endgame/concepts';
  import { celebratePersonalBest } from '$lib/confetti';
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
    promptSaveCourseProgress(courseSolvedCount, 'hold-the-draw');
  });
  import Board from '$lib/components/Board.svelte';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import { currentUser } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import {
    HOLD_CONFIGS,
    pickForLevel,
    pickForCourse,
    chooseDrawPreservingMove,
    positionKey,
    computeHoldRoundScore,
    computeRatingDelta,
    type HoldType,
    type HoldPoolEntry,
    type HoldOutcome,
  } from '$lib/endgame/holdTheDraw';
  import { goto } from '$app/navigation';
  import { CLEAR_RULES, ladderHref, ladderLabel, recordLadderRun, type LadderLevel, type LadderVerdict } from '$lib/arcade/ladder';
  import { runLadderLevel } from '$lib/arcade/ladderAccess';
  import { courseFromSearch, courseTheme, MIN_COURSE_POSITIONS } from '$lib/arcade/courseGames';
  import { skillById } from '$lib/levels';
  import { isFreeSkill } from '$lib/courses/entitlements';
  import { courseGameSolvedIds, recordCourseGameSolve } from '$lib/courses/gameProgress';
  import { courseBackHref } from '$lib/courses/gameSet';
  import { holdDrawDifficulty, noteResult, practiceFromEntries, remainingCount, takeNext, WRONG_MOVE_ENCOURAGEMENT, type PracticeRun } from '$lib/practice/adaptivePractice';
  import CourseGameComplete from '$lib/components/CourseGameComplete.svelte';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/styles/board-theme.css';
  import '$lib/styles/arcade-stage.css';
  import '$lib/styles/course-chrome.css';

  const htdGame = GAME_BY_KEY['hold-the-draw'];

  // A run is played at one ladder level: hold all three to clear it.
  const ROUNDS = CLEAR_RULES['hold-the-draw'].rounds;
  let ladderLevel: LadderLevel = 1000;
  let ladderVerdict: LadderVerdict | null = null;
  // The player (defender) is always White. A tablebase-exact eval below
  // zero for White means the defence has genuinely collapsed — the round
  // is over. For the (not-yet-shipped) >7-piece archetypes there's no
  // exact verdict, so fall back to a centipawn bound: worse than -1.4 for
  // the defender is "the draw is gone".
  const DEEP_LOSE_CP = -140;
  // No "settled draw" shortcut: a round is played out like Convert It,
  // ending only when the draw cracks, the game itself ends drawn, or the
  // defender survives the move/time budget. (A 4-piece cutoff used to end
  // most rounds after one move, since 61 of 109 pool positions start with
  // 4 pieces — wrong-bishop and stalemate defences that need many moves.)

  /** Archetypes played this run, so a level's three rounds vary. */
  let runArchetypes = new Set<HoldType>();

  type Phase = 'lobby' | 'playing' | 'round-end' | 'results' | 'review';
  let phase: Phase = 'lobby';
  const ROUND_ADVANCE_MS = 0;
  let roundAdvanceTimer: ReturnType<typeof setTimeout> | undefined;

  // Everything a round needs.
  interface RoundSpec {
    id: string | null;
    type: HoldType | null;
    fen: string;
    preFen: string | null;
    openingMove: string | null;
    playerColor: 'white' | 'black';
    savingMoves: string[];
    moveCap: number;
    difficulty: number;
  }
  // Pool positions always have White defending.
  let roundPlayerColor: 'white' | 'black' = 'white';

  interface RoundResult { type: HoldType | null; outcome: HoldOutcome; score: number; }

  const engine = createTrainerEngine();
  let boardEl: HTMLDivElement | null = null;
  let panelEl: HTMLDivElement | null = null;
  let stockfish: StockfishClient | null = null;
  let engineReady = false;
  let engineFailed = false;
  let pool: HoldPoolEntry[] = [];
  /** Level-tagged positions for 1200 and up (hold-the-draw-levels.json). */
  let levelPool: HoldPoolEntry[] = [];
  // A course run (?course=<skill id>) deals only that course's positions and
  // stays out of the level ladder.
  let courseRunId: string | null = null;
  // A course run plays the course's whole set: every position not yet held.
  // A position stays queued until it is held, so a crack comes round again.
  // Each hold is saved as it happens.
  let courseEntries: HoldPoolEntry[] = [];
  let coursePractice: PracticeRun | null = null;
  let courseTotal = 0;
  let courseSolvedIds = new Set<string>();
  let courseBack = '/';
  $: courseSolvedCount = courseSolvedIds.size;
  $: courseRunName = courseRunId ? skillById(courseRunId)?.skill.name ?? null : null;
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
  $: heldCount = roundResults.filter((r) => r.outcome !== 'cracked').length;
  let sessionToken: string | null = null;
  let startingRun = false; // true while the quota check on startRun() is in flight
  let reloadKey = 0;

  let currentType: HoldType | null = null;
  let currentMoveCap = 0;
  let roundDifficulty = 0.5;
  // Cross-mode endgame-category stats (see /api/skill-attempts): pool entry id
  // (dedupe key) + endgame type, captured at round start.
  let roundContentId: string | null = null;
  let roundCategory: EndgameCategory | null = null;
  let moveCount = 0;
  let roundStartMs = 0;
  let elapsedMs = 0;
  let boardLocked = false;
  let roundOutcome: HoldOutcome | null = null;
  let lastRoundScore = 0;
  // The saving moves for the exact position the player is about to move
  // from — refreshed each turn from the tablebase so the "what held
  // instead" hint on a crack is accurate, not just the pool's opening set.
  let liveSavingMoves: string[] = [];
  // The player's move that lost the draw, plus what would have held — for
  // the round-end explanation.
  let crackMoveSan: string | null = null;
  let crackHeldSans: string[] = [];

  interface HistoryMove { san: string; uci: string; }
  let roundHistory: HistoryMove[] = [];
  let roundHistoryFens: string[] = [];
  let reviewRounds: { history: HistoryMove[]; fens: string[]; outcome: HoldOutcome }[] = [];
  // ── analysis sandbox (ported from Convert It — engine-agnostic) ────────
  let analysisMode = false;
  let analysisFens: string[] = [];
  let analysisSans: string[] = [];
  let analysisIndex = 0;
  let analysisEvalCp: number | null = null;
  let analysisMateInN: number | null = null;
  let analysisEvalPending = false;
  let analysisEvalToken = 0;
  // Move-quality badges (chess.com-style ?? / ?! / ★) for the player's own
  // moves — see convert-it/+page.svelte's classifyRoundMoves for the full
  // rationale. Swings are read from roundPlayerColor's side.
  type MoveQuality = 'blunder' | 'mistake' | 'inaccuracy' | 'good' | 'best';
  interface MoveAnnotation { origin: string; dest: string; quality: MoveQuality; bestUci: string | null }
  let moveAnnotations: (MoveAnnotation | null)[] = [];
  let annotationsReady = false;
  let annotationToken = 0;

  let awaitingOpeningMove = false;

  async function resetPanelScroll() {
    await tick();
    if (panelEl) panelEl.scrollTop = 0;
  }

  $: if (phase === 'round-end') void resetPanelScroll();

  $: currentConfig = currentType ? HOLD_CONFIGS[currentType] : null;
  $: roundReady = !!currentConfig;
  // No clock: the round is won by surviving currentMoveCap of your moves.
  $: movesToGo = roundReady ? Math.max(0, currentMoveCap - moveCount) : 0;
  $: survivedPct = roundReady && currentMoveCap > 0 ? Math.min(100, (moveCount / currentMoveCap) * 100) : 0;

  $: evalBarBlackHeightPct = analysisEvalCp === null ? 50 : Math.max(5, Math.min(95, 50 - analysisEvalCp / 20));
  $: evalBarLabel = analysisEvalCp === null ? (analysisEvalPending ? '…' : '—') : formatEval(analysisEvalCp, analysisMateInN);

  // See convert-it/+page.svelte's SENTINEL_CP_FLOOR comment — same fix:
  // catches both the ±100000 tablebase sentinel AND the shallower case
  // where Stockfish "smells" a forced mate at these movetimes but hasn't
  // proven the exact line, reporting a very high (non-mate-flagged) cp
  // instead. No genuine non-mate material edge here realistically nears
  // this magnitude, so anything past it reads as an unresolved mate.
  const SENTINEL_CP_FLOOR = 2000;
  function formatEvalBarCp(cp: number): string {
    if (Math.abs(cp) >= SENTINEL_CP_FLOOR) return cp > 0 ? '+M' : '-M';
    const pawns = (Math.abs(cp) / 100).toFixed(1);
    return cp > 0 ? `+${pawns}` : cp < 0 ? `-${pawns}` : '0.0';
  }
  function formatEval(cp: number | null, mateInN: number | null): string {
    if (mateInN !== null) return mateInN > 0 ? `M${mateInN}` : `-M${Math.abs(mateInN)}`;
    if (cp === null) return '—';
    return formatEvalBarCp(cp);
  }

  onMount(async () => {
    try {
      const raw = localStorage.getItem('hold-the-draw-stats');
      if (raw) bestScore = JSON.parse(raw).bestScore ?? 0;
    } catch { /* ignore */ }

    const shared = getSharedStockfish();
    stockfish = shared.client;
    // Don't wait for the engine's ~40 MB download: its searches wait for it
    // themselves, and most rounds are answered by the tablebase instead.
    engineReady = true;
    shared.ready.catch(() => { engineFailed = true; });

    const load = (url: string) => fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`pool fetch ${r.status}`))))
      .then((data: HoldPoolEntry[]) => {
        if (!Array.isArray(data) || !data.length) throw new Error('pool empty');
        return data;
      });
    Promise.all([load('/pools/hold-the-draw-pool.json'), load('/pools/hold-the-draw-levels.json')])
      .then(([original, levels]) => {
        pool = original;
        levelPool = levels;
        poolReady = true;
      })
      .catch(() => { poolFailed = true; });

    await tick();
    if (boardEl) engine.mount(boardEl, (orig, dest) => onUserMove(orig, dest));
  });

  onDestroy(() => {
    clearRoundAdvance();
    if ((phase === 'playing' || phase === 'round-end') && roundResults.length > 0) finalizeRun();
    engine.destroy();
  });

  function playUciOnScratch(fen: string, uci: string): { san: string; fen: string } | null {
    try {
      const scratch = new Chess(fen);
      const mv = scratch.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length >= 5 ? uci[4] : 'q' });
      if (!mv) return null;
      return { san: mv.san, fen: scratch.fen() };
    } catch { return null; }
  }

  function sansForUcis(fen: string, ucis: string[]): string[] {
    const out: string[] = [];
    for (const u of ucis) {
      const r = playUciOnScratch(fen, u);
      if (r) out.push(r.san);
    }
    return out;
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
    const access = await markArcadeRunPlayed('hold-the-draw');
    if (access.token) sessionToken = access.token;
  }
  let autoStartTried = false;
  $: if (readyToPlay && phase === 'lobby' && !autoStartTried) {
    autoStartTried = true;
    void startRun();
  }

  async function startRun(): Promise<boolean> {
    if (!readyToPlay) return false;
    unlockAudio();
    sessionToken = null;

    // A run on a course's own positions decides its access first: a free
    // course's games have no daily limit (the course is free in full).
    const wantedCourse = courseFromSearch(new URLSearchParams(location.search));
    const theme = courseTheme(wantedCourse);
    const scoped = theme ? levelPool.filter((entry) => entry.theme === theme) : [];
    const courseRun = scoped.length >= MIN_COURSE_POSITIONS ? wantedCourse : null;

    startingRun = true;
    try {
      const access = await requestArcadeRun('hold-the-draw', {}, { chargeOnPlay: true, free: !!courseRun && isFreeSkill(courseRun), premiumOnly: !!courseRun && !isFreeSkill(courseRun) });
      if (!access.allowed) return false;
      sessionToken = access.token;
      runCharged = false;
    } finally {
      startingRun = false;
    }

    roundIdx = 0;
    ladderVerdict = null;
    ladderLevel = await runLadderLevel('hold-the-draw', new URLSearchParams(location.search));
    courseRunId = courseRun;
    if (courseRun) {
      const already = courseGameSolvedIds('hold-the-draw', courseRun);
      courseSolvedIds = new Set(scoped.filter((entry) => already.has(entry.id)).map((entry) => entry.id));
      // Wider tablebase draws first. The whole unsolved set is kept.
      courseEntries = scoped.filter((entry) => !courseSolvedIds.has(entry.id));
      coursePractice = practiceFromEntries(courseEntries, holdDrawDifficulty, true);
      courseTotal = scoped.length;
      courseBack = courseBackHref(new URLSearchParams(location.search));
    } else {
      courseEntries = [];
      coursePractice = null;
    }
    recentPoolIds = loadRecentPoolIds();
    runArchetypes = new Set();
    savedRoundCount = 0;
    runStatStarted = false;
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

  // Positions from recent runs are skipped so runs rotate through the pool
  // instead of repeating (same idea as Convert It). Per browser.
  const RECENT_POOL_KEY = 'hold-the-draw-recent-pool-v1';
  const RECENT_POOL_LIMIT = 40;
  let recentPoolIds: string[] = [];

  function loadRecentPoolIds(): string[] {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_POOL_KEY) || '[]');
      const currentIds = new Set([...pool, ...levelPool].map((entry) => entry.id));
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

  async function startRound() {
    const roundToken = ++roundSeq;

    let picked: ReturnType<typeof pickForLevel>;
    if (courseRunId && coursePractice) {
      const taken = takeNext(coursePractice);
      coursePractice = taken.run;
      const entry = taken.id ? courseEntries.find((row) => row.id === taken.id) ?? null : null;
      if (!entry) { finishCourseSet(); return; }
      picked = pickForCourse([entry]);
    } else {
      picked = pickForLevel(ladderLevel, pool, levelPool, new Set(recentPoolIds), runArchetypes);
    }
    currentType = picked ? [...pool, ...levelPool].find((entry) => entry.id === picked.id)?.archetype ?? null : null;
    if (picked) rememberPoolPosition(picked.id);
    if (currentType) runArchetypes = new Set([...runArchetypes, currentType]);
    const round: RoundSpec | null = picked && { ...picked, type: currentType };
    if (!round) return;
    const { fen, preFen, openingMove, savingMoves } = round;
    roundPlayerColor = round.playerColor;
    roundContentId = round.id;
    roundCategory = classifyEndgame(fen);
    liveSavingMoves = savingMoves;
    currentMoveCap = round.moveCap;
    roundDifficulty = round.difficulty;

    engine.cancelPremove();
    exitAnalysisMode();
    moveCount = 0;
    roundOutcome = null;
    crackMoveSan = null;
    crackHeldSans = [];
    elapsedMs = 0;

    engine.setOrientation(roundPlayerColor);

    // When the entry carries a real one-ply-earlier position, open with
    // the attacker's move already on the board so the player lands on a
    // position where the attacking side has just pressed — the threat is
    // legible instead of static. Entries without a predecessor (seed grid
    // / study positions) start the player defending from `fen` directly.
    let openingApplied = false;
    if (preFen && openingMove) {
      engine.loadFen(preFen);
      engine.syncBoard();
      engine.lockBoard();
      boardLocked = true;
      awaitingOpeningMove = true;
      try {
        // A beat first, so the player sees the starting position and then the attacker's move.
        await new Promise((resolve) => setTimeout(resolve, 500));
        if (roundSeq !== roundToken) return;
        const from = openingMove.slice(0, 2);
        const to = openingMove.slice(2, 4);
        const promotion = openingMove.length >= 5 ? openingMove[4] : 'q';
        if (engine.applyMoveToGame(from, to, promotion)
            && positionKey(engine.getFen()) === positionKey(fen)) {
          engine.syncBoard([from as any, to as any]);
          // syncBoard hands the player their moves straight back; keep
          // them locked through the pause below, until the round is ready.
          engine.lockBoard();
          playMoveSound(preFen, from, to, promotion);
          openingApplied = true;
          await new Promise((resolve) => setTimeout(resolve, 220));
        }
      } catch {
        /* fall through to the verified root below */
      }
      if (roundSeq !== roundToken) return;
    }

    if (!openingApplied) {
      engine.loadFen(fen);
      engine.syncBoard();
    }

    roundHistory = [];
    roundHistoryFens = [engine.getFen()];

    awaitingOpeningMove = false;
    boardLocked = false;
    engine.enableUserMoves();
    roundStartMs = Date.now();
  }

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
    analysisEvalToken += 1;
    annotationToken += 1;
    analysisEvalPending = false;
    moveAnnotations = [];
    annotationsReady = false;
    engine.setAnalysisMode(false);
    engine.setMoveAnnotation(null, null, null);
    engine.setAutoArrows([]);
  }

  // See convert-it/+page.svelte's classifyRoundMoves — identical approach.
  async function classifyRoundMoves() {
    const token = ++annotationToken;
    annotationsReady = false;
    if (!stockfish || roundHistory.length === 0) { moveAnnotations = []; annotationsReady = true; return; }

    const cps: (number | null)[] = [];
    const bestUcis: (string | null)[] = [];
    for (const posFen of roundHistoryFens) {
      if (token !== annotationToken) return;
      try {
        const ev = await evalPosition(posFen, stockfish, { movetimeMs: 350 });
        cps.push(ev.whiteCp);
        bestUcis.push(ev.uci);
      } catch {
        cps.push(null);
        bestUcis.push(null);
      }
    }
    if (token !== annotationToken) return;

    const crackPly = roundOutcome === 'cracked' ? roundHistory.length - 1 : -1;

    moveAnnotations = roundHistory.map((move, i) => {
      if (i % 2 !== 0) return null; // odd plies are the attacker's automated replies
      const origin = move.uci.slice(0, 2);
      const dest = move.uci.slice(2, 4);
      // The move that actually dropped the draw is tablebase-confirmed a
      // blunder regardless of what shallow eval thinks of it — these
      // positions exist precisely because shallow eval gets them wrong, so
      // grading the crack move against shallow "best" would contradict the
      // "Draw slipped" verdict already shown for this round.
      if (i === crackPly) {
        const bestUci = liveSavingMoves[0] ?? bestUcis[i] ?? null;
        return { origin, dest, quality: 'blunder' as const, bestUci };
      }
      const before = cps[i];
      const after = cps[i + 1];
      if (before === null || after === null) return null;
      if (move.uci === bestUcis[i]) return { origin, dest, quality: 'best' as const, bestUci: bestUcis[i] };
      const swing = (after - before) * (roundPlayerColor === 'white' ? 1 : -1);
      if (swing <= -200) return { origin, dest, quality: 'blunder' as const, bestUci: bestUcis[i] };
      if (swing <= -100) return { origin, dest, quality: 'mistake' as const, bestUci: bestUcis[i] };
      if (swing <= -50) return { origin, dest, quality: 'inaccuracy' as const, bestUci: bestUcis[i] };
      return { origin, dest, quality: 'good' as const, bestUci: bestUcis[i] };
    });
    annotationsReady = true;
    applyMoveAnnotationForIndex(analysisIndex);
  }

  function applyMoveAnnotationForIndex(index: number) {
    const ply = index - 1;
    const onOriginalLine = ply >= 0 && ply < roundHistory.length && analysisSans[ply] === roundHistory[ply]?.san;
    const annotation = onOriginalLine ? moveAnnotations[ply] : null;
    engine.setMoveAnnotation(annotation?.origin ?? null, annotation?.dest ?? null, annotation?.quality ?? null);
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
  async function refreshAnalysis(fen: string) {
    const token = ++analysisEvalToken;
    analysisEvalPending = true;
    if (!stockfish) {
      analysisEvalCp = null; analysisMateInN = null; analysisEvalPending = false; return;
    }
    stockfish.stop();
    try {
      const ev = await evalPosition(fen, stockfish, { movetimeMs: 500 });
      if (token !== analysisEvalToken) return;
      analysisEvalCp = ev.whiteCp;
      analysisMateInN = ev.mateInN;
    } catch {
      if (token !== analysisEvalToken) return;
      analysisEvalCp = null; analysisMateInN = null;
    }
    if (token === analysisEvalToken) analysisEvalPending = false;
  }
  function analysisStepBackward() { if (analysisIndex > 0) loadAnalysisPosition(analysisIndex - 1); }
  function analysisStepForward() { if (analysisIndex < analysisFens.length - 1) loadAnalysisPosition(analysisIndex + 1); }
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
      // Put the piece back rather than leave it looking played with no
      // reply ever coming (the round froze until the clock ran out).
      // Mid-round (the reply is still coming) keep it queued as a premove.
      if (phase === 'playing') { engine.holdMove(orig, dest); engine.lockBoard(); return; }
      engine.syncBoard();
      engine.lockBoard();
      return;
    }

    const fenBeforeMove = engine.getFen();
    let san = '';
    let promotion: string | undefined;
    try {
      const scratch = new Chess(fenBeforeMove);
      const mv = scratch.move({ from: orig, to: dest, promotion: 'q' });
      san = mv?.san ?? '';
      promotion = mv?.promotion;
    } catch { /* keep going */ }

    const ok = engine.applyMoveToGame(orig, dest);
    if (!ok) return;
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(fenBeforeMove, orig, dest, promotion);
    moveCount += 1;
    const uci = orig + dest + (promotion ?? '');
    roundHistory = [...roundHistory, { san, uci }];
    roundHistoryFens = [...roundHistoryFens, engine.getFen()];

    // Player's move ended the game outright (mate against the attacker, or
    // a chess.js draw — stalemate / threefold / 50-move / insufficient
    // material): the draw is held, no engine reply needed.
    if (engine.isCheckmate()) { finishRound('held'); return; }
    if (engine.isStalemate() || engine.isDraw()) { finishRound('held'); return; }

    boardLocked = true;
    engine.lockBoard();
    judgeAndReply(fenBeforeMove, san);
  }

  async function judgeAndReply(fenBeforePlayerMove: string, playerSan: string) {
    if (!stockfish || !roundReady) return;
    const thinkStart = performance.now();
    const fenAfterPlayer = engine.getFen(); // attacker to move
    const playerUci = roundHistory[roundHistory.length - 1]?.uci ?? '';

    // chess.js terminal draws are an immediate hold.
    if (engine.isStalemate() || engine.isDraw()) { finishRound('held'); return; }
    // Ask Maia now, so its answer arrives while the move is judged.
    const humanProbabilities = requestHumanProbabilities(fenAfterPlayer);

    // Tracks the saving-move UCIs for fenBeforePlayerMove specifically, so
    // recordCrack() below always gets a list computed for THIS position —
    // never leftover data from an earlier ply. Stays empty in the
    // eval-fallback branch, where there's no tablebase list to offer.
    let drawSaverUcis: string[] = [];

    // Judge the player's move at the position it was made from (defender to
    // move): the tablebase lists every legal move's verdict. A move that
    // isn't one of the drawing moves lost the draw. Every drawing move is
    // accepted equally; tablebase ordering is not a quality grade.
    const tbBefore = await getTablebaseAll(fenBeforePlayerMove).catch(() => null);
    if (tbBefore && tbBefore.category === 'draw' && tbBefore.moves.length) {
      const savers = tbBefore.moves.filter((m) => m.category === 'draw');
      liveSavingMoves = savers.map((m) => m.uci);
      drawSaverUcis = liveSavingMoves;
      const playedSaver = savers.some((m) => m.uci === playerUci);
      if (!playedSaver) {
        recordCrack(fenBeforePlayerMove, playerSan, drawSaverUcis);
        finishRound('cracked');
        return;
      }
    } else {
      // No tablebase verdict for the pre-move position — fall back to a
      // deep-ish engine eval of the resulting position.
      const ev = await evalPosition(fenAfterPlayer, stockfish, { movetimeMs: 300 }).catch(() => null);
      const whiteCp = ev?.whiteCp ?? null;
      const cp = whiteCp === null ? null : roundPlayerColor === 'white' ? whiteCp : -whiteCp;
      const lost = ev?.exact ? (cp !== null && cp < 0) : (cp !== null && cp < DEEP_LOSE_CP);
      if (lost) { recordCrack(fenBeforePlayerMove, playerSan); finishRound('cracked'); return; }
    }

    if (moveCount >= currentMoveCap) { finishRound('moveCap'); return; }

    // Attacker replies — actively steering toward the defender's hardest task.
    let reply;
    try {
      // Eased: the attacker plays sound moves but doesn't hunt for the
      // defender's weakest spot every turn (full steering was too hard).
      // Among those sound moves it plays the one a human at the player's
      // rating would (Maia).
      reply = await chooseAttackerMove(fenAfterPlayer, stockfish, {
        movetimeMs: 300,
        steer: false,
        chooseAmong: (ucis) => chooseHumanMove(fenAfterPlayer, ucis, humanProbabilities),
      });
    } catch {
      // Do not hand the player control of Black when the engine fails on
      // Black's turn. Treat the technical failure as a successful hold.
      if (phase === 'playing') finishRound('held');
      return;
    }
    if (phase !== 'playing' || engine.getFen() !== fenAfterPlayer) return;

    // A heuristic engine may prefer a move that accidentally gives the
    // defender a win. Keep its preference only when the tablebase confirms
    // that move preserves the draw; otherwise use the first exact drawing
    // move. If the lookup is unavailable, a legal attacker move from a drawn
    // root can only preserve the draw or improve the defender's result.
    const attackerTb = await getTablebaseAll(fenAfterPlayer).catch(() => null);
    if (attackerTb?.category === 'win') {
      recordCrack(fenBeforePlayerMove, playerSan, drawSaverUcis);
      finishRound('cracked');
      return;
    }
    if (attackerTb?.category === 'loss') {
      finishRound('held');
      return;
    }
    let verifiedReply = attackerTb
      ? chooseDrawPreservingMove(attackerTb.category, attackerTb.moves, reply.uci)
      : reply.uci;
    // The engine's pick would have handed over the draw: play the most
    // human of the exact drawing moves rather than the first one listed.
    if (attackerTb && verifiedReply && verifiedReply !== reply.uci) {
      const drawing = attackerTb.moves.filter((move) => move.category === 'draw').map((move) => move.uci);
      verifiedReply = (await chooseHumanMove(fenAfterPlayer, drawing, humanProbabilities)) ?? verifiedReply;
    }

    if (!verifiedReply) {
      finishRound('held');
      return;
    }

    await pauseLikeAHuman(thinkStart);
    if (phase !== 'playing' || engine.getFen() !== fenAfterPlayer) return;
    const from = verifiedReply.slice(0, 2);
    const to = verifiedReply.slice(2, 4);
    const promotion = verifiedReply.length >= 5 ? verifiedReply[4] : 'q';
    const replySan = playUciOnScratch(fenAfterPlayer, verifiedReply)?.san ?? '';
    if (!engine.applyMoveToGame(from, to, promotion)) {
      finishRound('held');
      return;
    }
    engine.syncBoard([from as any, to as any]);
    playMoveSound(fenAfterPlayer, from, to, promotion);
    roundHistory = [...roundHistory, { san: replySan, uci: verifiedReply }];
    roundHistoryFens = [...roundHistoryFens, engine.getFen()];
    if (engine.isCheckmate()) { recordCrack(fenBeforePlayerMove, playerSan, drawSaverUcis); finishRound('cracked'); return; }
    if (engine.isStalemate() || engine.isDraw()) { finishRound('held'); return; }

    unlockForPlayer();
  }

  function unlockForPlayer() {
    boardLocked = false;
    engine.enableUserMoves();
  }

  // `heldUcis` must be the saving moves for THIS EXACT fenBeforePlayerMove
  // — never a list left over from an earlier ply. Passing it explicitly
  // (instead of reading liveSavingMoves/currentSavingMoves implicitly)
  // is what prevents a stale list from a previous position being decoded
  // against the current board and shown as a bogus "held instead" move.
  function recordCrack(fenBeforePlayerMove: string, playerSan: string, heldUcis: string[] = []) {
    crackMoveSan = playerSan || null;
    crackHeldSans = sansForUcis(fenBeforePlayerMove, heldUcis).slice(0, 3);
  }

  function finishRound(outcome: HoldOutcome) {
    // A held draw on a course run counts towards the course's tile.
    if (courseRunId && coursePractice && roundContentId) {
      const held = outcome !== 'cracked';
      if (held) {
        recordCourseGameSolve('hold-the-draw', courseRunId, roundContentId);
        courseSolvedIds = new Set([...courseSolvedIds, roundContentId]);
      }
      coursePractice = noteResult(coursePractice, roundContentId, held);
    }
    // Only for the run log: the server checks rounds against its own clock.
    elapsedMs = Date.now() - roundStartMs;
    const score = computeHoldRoundScore(outcome, roundDifficulty);
    roundOutcome = outcome;
    lastRoundScore = score;
    roundResults = [...roundResults, { type: currentType, outcome, score }];
    reviewRounds = [...reviewRounds, {
      history: roundHistory.map((move) => ({ ...move })),
      fens: [...roundHistoryFens],
      outcome,
    }];
    roundLogs = [...roundLogs, {
      fen: roundHistoryFens[0],
      moves: roundHistory.map((m) => m.uci),
      elapsedMs,
      poolId: roundContentId,
    }];
    totalScore += score;
    const feelNext = feelAfterRound(feel, { won: outcome !== 'cracked', score: totalScore, bestAtStart });
    feel = feelNext.state;
    playFeel(feelNext.pops);
    saveStat(); // Incrementally persist completed rounds so reloads do not lose them.

    const held = outcome !== 'cracked';
    playVerdictSound(held);
    if (score > 0) popScore(`+${score}`, { color: htdGame.accent, big: true });

    // Cross-mode endgame-category signal: did the player hold this round?
    // Client-graded — server stamps user_id + dedupes per pool entry.
    if (roundContentId && roundCategory) {
      recordSkillAttempt({
        gameKey: 'hold-the-draw',
        contentId: roundContentId,
        answer: held,
        correct: held,
        category: roundCategory,
        concept: currentType ? HOLD_CONCEPT[currentType] : null,
      });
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

  /** Picked on the intro card: play that level instead. */
  async function pickLevel(event: CustomEvent<LadderLevel>) {
    ladderLevel = event.detail;
    await goto(ladderHref('hold-the-draw', event.detail), { replaceState: true, noScroll: true, keepFocus: true });
  }

  /** Every position of the course is held. */
  function finishCourseSet() {
    finalizeRun();
    track('course_game_completed', { mode: 'hold-the-draw', skill: courseRunId, total: courseTotal });
    promptSaveCourseProgress(courseSolvedCount, 'hold-the-draw');
    phase = 'results';
  }

  function endRun() {
    finalizeRun();
    ladderVerdict = courseRunId ? null : recordLadderRun('hold-the-draw', ladderLevel, heldCount);
    track('activation_completed', { kind: 'arcade', mode: 'hold-the-draw', score: totalScore });
    phase = 'results';
  }

  function openRoundReview(index: number) {
    const saved = reviewRounds[index];
    if (!saved) return;
    clearRoundAdvance();
    roundHistory = saved.history.map((move) => ({ ...move }));
    roundHistoryFens = [...saved.fens];
    roundOutcome = saved.outcome;
    phase = 'review';
    enterAnalysisMode();
  }

  function closeRoundReview() {
    exitAnalysisMode();
    phase = 'results';
  }
  function finalizeRun() { saveStat(true); if (totalScore > 0) submitScore(); }

  // The profile must reflect each completed round even if the player closes
  // the tab before finishing all rounds. Do not recount previously saved
  // rounds on a later checkpoint or the normal end-of-run save.
  let savedRoundCount = 0;
  let runStatStarted = false;
  let historyPointSaved = false;
  let bestRunWasImproved = false;

  function saveStat(final = false) {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('hold-the-draw-stats');
    const st = raw ? JSON.parse(raw) : { runsPlayed: 0, bestScore: 0, roundsPlayed: 0, heldCount: 0, byType: {} };
    const newRounds = roundResults.slice(savedRoundCount);
    if (newRounds.length && !runStatStarted) {
      st.runsPlayed = (st.runsPlayed ?? 0) + 1;
      runStatStarted = true;
    }
    const isBest = totalScore > (st.bestScore ?? 0);
    bestRunWasImproved ||= isBest && totalScore > 0;
    isNewBest = bestRunWasImproved;
    if (isBest) st.bestScore = totalScore;

    const heldRounds = newRounds.filter((r) => r.outcome !== 'cracked').length;

    // Per-archetype hold rate, so the stats page can show which defensive
    // archetype (fortress, wrong bishop, opposition...) actually cracks the
    // player, not just an aggregate best-run number.
    st.roundsPlayed = (st.roundsPlayed ?? 0) + newRounds.length;
    st.heldCount = (st.heldCount ?? 0) + heldRounds;
    st.byType = st.byType ?? {};
    for (const r of newRounds) {
      if (!r.type) continue;
      const bucket = st.byType[r.type] ?? { held: 0, total: 0 };
      bucket.total += 1;
      if (r.outcome !== 'cracked') bucket.held += 1;
      st.byType[r.type] = bucket;
    }

    localStorage.setItem('hold-the-draw-stats', JSON.stringify(st));
    savedRoundCount = roundResults.length;
    bestScore = st.bestScore;
    if (final && !historyPointSaved && runStatStarted) {
      historyPointSaved = true;
      recordModeScore('hold-the-draw', totalScore);
      const delta = computeRatingDelta(roundResults.filter((r) => r.outcome !== 'cracked').length);
      if (delta !== 0) addRatingGain(delta);
      if (bestRunWasImproved && totalScore > 0) celebratePersonalBest();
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
          mode: 'hold-the-draw',
          sessionToken,
          // The player's own date, so a finished run counts towards their training streak.
          localDate: localYmd(),
          log: { rounds: roundLogs } satisfies PoolRunLog,
        }),
      });
      reloadKey += 1;
      void checkRankUpAndNotify('hold-the-draw');
    } catch { /* never break the game on a leaderboard error */ }
  }

  function outcomeLabel(o: HoldOutcome): string {
    if (o === 'held') return 'Held';
    if (o === 'cracked') return 'Draw lost';
    return 'Held';
  }

  function retryLoad() { location.reload(); }
</script>

<svelte:head>
  <title>Hold the Draw — ConvertChess</title>
  <meta name="description" content="Defend a tablebase-verified draw against Maia, a human-like chess AI, without cracking." />
  <meta property="og:title" content="Hold the Draw — ConvertChess" />
  <meta property="og:description" content="Defend a tablebase-verified draw against Maia, a human-like chess AI, without cracking." />
  <link rel="preload" href="/engines/stockfish-nnue-16-single.wasm" as="fetch" type="application/wasm" crossorigin="anonymous" />
  <link rel="preload" href="/pools/hold-the-draw-pool.json" as="fetch" type="application/json" crossorigin="anonymous" />
  <link rel="preload" href="/pools/hold-the-draw-levels.json" as="fetch" type="application/json" crossorigin="anonymous" />
</svelte:head>

<div class="page-container arcade-stage mode-hold" class:course-chrome={!!courseRunId}>
  {#if phase === 'lobby' && (loadFailed || (autoStartTried && !startingRun))}
    <GameIntro
      game={htdGame}
      freeRunsMode="hold-the-draw"
      rules={htdGame.rules}
      bestLabel={bestScore > 0 ? String(bestScore) : null}
      bestSubLabel="Best score"
      playLabel={loadFailed ? 'Retry' : readyToPlay ? 'Start' : 'Loading…'}
      disabled={!readyToPlay && !loadFailed}
      loading={startingRun}
      note={loadFailed ? 'Failed to load. Tap Retry to reload the page.' : null}
      ladderMode="hold-the-draw"
      {ladderLevel}
      on:level={pickLevel}
      on:start={loadFailed ? retryLoad : startRun}
    />
  {/if}
  <div class:chrome-hide={!!courseRunId}><Navbar showStreakAndProfile={true} inGame={true} /></div>
  {#if courseRunId}
    <CourseModeChrome skillId={courseRunId} current="hold-the-draw" backHref={courseBack} solved={courseSolvedCount} total={courseTotal} fen={engine.getFen()} quit on:quit={() => { quitOpen = true; promptSaveCourseProgress(courseSolvedCount, 'hold-the-draw'); }} on:flip={() => engine.flipBoard()} />
  {/if}
  {#if quitOpen && courseRunId}
    <CourseGameComplete partial game="Hold the Draw" verb="held" done={courseSolvedCount} total={courseTotal} course={courseRunName ?? 'this course'} backHref={courseBack} on:keep={() => (quitOpen = false)} />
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
            <Board bind:el={boardEl} success={phase === 'round-end' && !!roundOutcome && roundOutcome !== 'cracked'} failed={phase === 'round-end' && roundOutcome === 'cracked'} />
          </div>
        </div>
      </div>
    </div>

    <div bind:this={panelEl} class="arena-panel" class:round-end-panel={phase === 'round-end'} class:review-panel={phase === 'review'}>
      <div class="panel-top">
        <!-- Just where you are: the level, and the round. -->
        <span class="header-label">{phase === 'review' ? 'Round review' : phase === 'playing' || phase === 'round-end' ? courseRunName ?? `Level ${ladderLabel(ladderLevel)}` : 'Hold the Draw'}</span>
        {#if phase === 'playing' || phase === 'round-end'}
          <span class="ci-round-progress">
            {#if courseRunId}
              <span class="ci-round-tag">{courseSolvedCount} / {courseTotal} held</span>
              <a class="ci-exit" href={courseBack} data-sveltekit-reload>Back to course</a>
            {:else}<span class="ci-round-tag">Round {roundIdx + 1} of {ROUNDS}</span><span class="ci-round-pips" aria-hidden="true">{#each Array(ROUNDS) as _, i}<i class:done={i < roundIdx} class:current={i === roundIdx}></i>{/each}</span>{/if}</span>
        {/if}
      </div>


      {#if phase === 'lobby'}
        <p class="ci-intro">
          It looks lost, but it's a draw. Hold it against Maia, a human-like AI.
        </p>
        {#if !loadFailed && !(autoStartTried && !startingRun)}
          <p class="board-loading" role="status"><span class="board-loading-dot" aria-hidden="true"></span>{$coachTone === 'funny' ? 'Finding a half-point to protect…' : 'Setting up the board…'}</p>
        {/if}

      {:else if phase === 'playing' || phase === 'round-end'}
        {#if phase === 'playing'}
          <div class="ci-clock-hero" style={`--clock-angle: ${survivedPct * 3.6}deg`}>
            <svg class="ci-clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />
            </svg>
            <div class="ci-clock-time">{movesToGo}</div>
            <div class="ci-clock-label">{movesToGo === 1 ? 'move' : 'moves'} to survive</div>
            {#if boardLocked}
              <div class="ci-thinking">{awaitingOpeningMove ? 'The attacking side moves first…' : maiaThinking($coachTone, 'pressing')}</div>
            {/if}
          </div>
        {:else if phase === 'round-end' && roundReady}
          <div class="ci-outcome" class:good={roundOutcome !== 'cracked'} class:bad={roundOutcome === 'cracked'}>
            {outcomeLabel(roundOutcome!)}
          </div>
          {#if courseRunId && roundOutcome === 'cracked'}
            <p class="ci-slip">{WRONG_MOVE_ENCOURAGEMENT}</p>
          {:else}
          {#if maiaLine($coachTone, roundOutcome!, reactionSeed(roundContentId ?? roundIdx))}
            <p class="ci-slip"><EmojiText text={maiaLine($coachTone, roundOutcome!, reactionSeed(roundContentId ?? roundIdx))} /></p>
          {/if}
          {#if roundOutcome === 'cracked'}
            <p class="ci-slip">
              {#if crackMoveSan}<strong>{crackMoveSan}</strong> let the win in.{/if}
              {#if crackHeldSans.length}
                {' '}Held instead: <strong>{crackHeldSans.join(', ')}</strong>.
              {/if}
            </p>
          {:else if roundOutcome === 'moveCap'}
            <p class="ci-slip">Survived all {currentMoveCap} moves without cracking.</p>
          {/if}
          {/if}

          {#if analysisMode && !(courseRunId && roundOutcome === 'cracked')}
            <div class="ci-seq-controls">
              <div class="ci-seq-nav">
                <button class="ci-seq-btn" on:click={analysisStepBackward} disabled={analysisIndex <= 0} aria-label="Previous move">‹</button>
                <span class="ci-seq-label">
                  {#if analysisIndex === 0}Starting position
                  {:else}Move {analysisIndex}/{analysisSans.length}: <strong>{analysisSans[analysisIndex - 1]}</strong>{/if}
                </span>
                <button class="ci-seq-btn" on:click={analysisStepForward} disabled={analysisIndex >= analysisFens.length - 1} aria-label="Next move">›</button>
              </div>
            </div>
          {/if}
          <div class="ci-round-score">+{lastRoundScore} <span>pts</span></div>
          <div class="ci-spacer"></div>
          <button class="ci-primary" on:click={nextRound}>
            {courseRunId ? (coursePractice && remainingCount(coursePractice) ? 'Next position' : 'Finish') : roundIdx + 1 >= ROUNDS ? 'See results' : 'Next round'}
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
    <CourseGameComplete game="Hold the Draw" verb="held" course={courseRunName ?? 'this course'} total={courseTotal} backHref={courseBack} accent="#4de3ff" />
  {:else if phase === 'results'}
    <GameResult
      game={htdGame}
      ladder={ladderVerdict}
      title="{heldCount} of {ROUNDS} held"
      subtitle="{totalScore} total points"
    >
      <svelte:fragment slot="extra">
        <div class="ci-result-table">
          {#each roundResults as r, i}
            <button type="button" class="ci-result-row" on:click={() => openRoundReview(i)} aria-label={`Review round ${i + 1}`}>
              <span class="ci-rr-idx">{i + 1}</span>
              <span class="ci-rr-type">{r.type ? HOLD_CONFIGS[r.type].label : '—'}</span>
              <span class="ci-rr-outcome" class:good={r.outcome !== 'cracked'} class:bad={r.outcome === 'cracked'}>
                {outcomeLabel(r.outcome)}
              </span>
              <span class="ci-rr-score">+{r.score}</span>
            </button>
          {/each}
        </div>
        <ArcadeLeaderboard mode="hold-the-draw" accent={htdGame.accent} {reloadKey} />
      </svelte:fragment>
    </GameResult>
  {/if}
</div>

<style>
  .page-container { min-height: 100vh; background: #0a0a09; display: flex; flex-direction: column; }
  .arena-grid { margin:auto;display:grid;grid-template-columns:auto 400px;border:1px solid #282d34;background:#191b1e;border-radius:14px;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.48),0 0 0 1px rgba(255,255,255,.025); }
  .arena-board-container { position: relative; background: #161512; width: 85vh; height: 85vh; display: flex; align-items: center; justify-content: center; padding: 30px 24px; }
  .ci-board-row { display: flex; align-items: stretch; justify-content: center; gap: 14px; width: 100%; height: 100%; }
  .board-wrapper { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; justify-content: center; }
  .board-square { position: relative; aspect-ratio: 1/1; width: 100%; max-height: 100%; }
  .ci-eval-bar-wrap { flex-shrink: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; width: 42px; padding: 4px 0; }
  .ci-eval-bar-track { flex: 1; width: 100%; background: #f0ede8; border-radius: 4px; overflow: hidden; display: flex; flex-direction: column; position: relative; border: 1px solid #5a574c; box-shadow: 0 0 0 1px rgba(0,0,0,0.5), 0 0 8px rgba(0,0,0,0.4); }
  .ci-eval-bar-fill-black { background: #2b2a26; width: 100%; transition: height 0.5s cubic-bezier(0.4,0,0.2,1); }
  .ci-eval-bar-mid { position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: rgba(96,165,250,0.6); z-index: 1; pointer-events: none; }
  .ci-eval-bar-cp { font-size: 0.72rem; font-weight: 800; color: #d8d6cf; white-space: nowrap; text-align: center; flex-shrink: 0; }

  .arena-panel { position:relative;padding:22px 24px;display:flex;flex-direction:column;gap:14px;border-left:1px solid #2d3239;background:radial-gradient(circle at 50% 48%,rgba(96,165,250,.05),transparent 40%),linear-gradient(180deg,#22252a,#1b1d21);font-family:'Inter',sans-serif;box-shadow:inset 1px 0 rgba(255,255,255,.025); }
  .arena-panel::before{content:'';position:absolute;inset:0 0 auto;height:3px;background:linear-gradient(90deg,#60a5fa,rgba(96,165,250,.16) 70%,transparent);pointer-events:none}
  .panel-top { display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;border-bottom:1px solid #30343a; }
  .header-label { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #60a5fa; }
  .ci-round-tag { font-size: 0.75rem; color: #888; font-weight: 700; }
  .ci-round-progress{display:flex;flex-direction:column;align-items:flex-end;gap:6px}.ci-round-pips{display:flex;gap:4px}.ci-round-pips i{display:block;width:18px;height:4px;border-radius:999px;background:#343941}.ci-round-pips i.done{background:#385f91}.ci-round-pips i.current{background:#60a5fa;box-shadow:0 0 10px rgba(96,165,250,.5)}

  .board-loading { display: flex; align-items: center; gap: 8px; margin: 14px 0 0; color: #8f8b84; font-size: 0.82rem; font-weight: 600; }
  .board-loading-dot { width: 8px; height: 8px; border-radius: 50%; background: #44cc44; animation: board-loading-pulse 1s ease-in-out infinite; }
  @keyframes board-loading-pulse { 50% { opacity: 0.25; } }
  @media (prefers-reduced-motion: reduce) { .board-loading-dot { animation: none; } }
  .ci-intro { font-size: 0.88rem; color: #b4b4bd; line-height: 1.5; }


  .ci-clock-hero { flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;min-height:0; }
  .ci-clock-icon { width:36px;height:36px;color:#53677f;filter:drop-shadow(0 0 14px rgba(96,165,250,.16)); }
  .ci-clock-time { font-size:5.4rem;font-weight:950;color:#f0f3f7;font-variant-numeric:tabular-nums;line-height:.9;letter-spacing:-.06em; }
  .ci-clock-label { margin-top: -8px; color: #9a978f; font-size: 0.9rem; font-weight: 700; }
  .ci-thinking { font-size: 0.85rem; color: #888; font-style: italic; }

  .ci-outcome { font-size: 1.4rem; font-weight: 900; text-align: center; }
  .ci-outcome.good { color: #44cc44; }
  .ci-outcome.bad { color: #ef4444; }
  .ci-slip { font-size: 0.82rem; color: #c8c6bf; text-align: center; margin: 6px 0 0; line-height: 1.5; }
  .ci-slip strong { color: #e8e6df; }

  .ci-seq-controls { display: flex; flex-direction: column; align-items: center; gap: 8px; margin-top: 10px; }
  .ci-seq-nav { display: flex; align-items: center; gap: 10px; background: #161614; border: 1px solid #2a2a28; border-radius: 8px; padding: 8px 12px; }
  .ci-seq-btn { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 6px; background: #222; border: 1px solid #333; color: #aaa; cursor: pointer; transition: background 0.15s, color 0.15s; flex-shrink: 0; }
  .ci-seq-btn:hover:not(:disabled) { background: #333; color: #fff; }
  .ci-seq-btn:disabled { opacity: 0.3; cursor: default; }
  .ci-seq-label { font-size: 0.8rem; color: #888; min-width: 160px; text-align: center; white-space: nowrap; }
  .ci-seq-label strong { color: #ddd; }

  .ci-round-score { text-align: center; font-size: 2rem; font-weight: 900; color: #60a5fa; margin-top: 8px; }
  .ci-round-score span { font-size: 0.9rem; color: #9a978f; }
  .ci-spacer { flex: 1; min-height: 8px; }

  .ci-primary { padding: 12px 16px; border-radius: 10px; border: none; cursor: pointer; background: #60a5fa; color: #04122b; font-weight: 800; font-size: 0.95rem; }
  .ci-result-table { display: flex; flex-direction: column; gap: 6px; }
  .ci-result-row { display: grid; width:100%; grid-template-columns: 20px 1fr auto auto; gap: 8px; align-items: center; padding: 6px 8px; border:0; border-radius: 8px; background: #17160f; color:inherit; font:inherit; font-size: 0.8rem; text-align:left; cursor:pointer; }
  .ci-rr-idx { color: #666; }
  .ci-rr-type { color: #e8e6df; font-weight: 700; }
  .ci-rr-outcome.good { color: #44cc44; }
  .ci-rr-outcome.bad { color: #ef4444; }
  .ci-rr-score { color: #60a5fa; font-weight: 800; }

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
    /* margin: 0 auto, not the base rule's auto-on-all-sides — see the
       identical comment in convert-it/+page.svelte. Without this, the
       panel resizing between moves visibly shifts the board vertically
       to stay centered around the new total height. */
    .arena-grid {
      grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto;
      width: min(100%, var(--mobile-arena-size)); max-width: 480px;
      margin: 0 auto; overflow-anchor: none;
    }
    /* Was a bare 85vh — on a narrow, tall phone that renders far wider
       than the actual viewport ("zoomed in"). Fill the real width instead. */
    .arena-board-container {
      width: 100%; height: auto; aspect-ratio: 1; padding: 8px;
      order: 2; min-width: 0; touch-action: none; overflow-anchor: none;
    }
    .ci-board-row { height: auto; }
    .ci-eval-bar-wrap { display: none; }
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
    .arena-panel:not(.round-end-panel) .ci-clock-icon { width: 32px; height: 32px; }
    .arena-panel:not(.round-end-panel) .ci-clock-time { font-size: 3.2rem; }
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
    /* Keep the board steady during play and let result and review content grow. */
    .arena-panel,
    .arena-panel.round-end-panel { width: 100%; height: clamp(200px, 30svh, 250px); max-height: none; min-height: 0; overflow-y: auto; overscroll-behavior: contain; overflow-anchor: none; }
    /* Keep round controls visible when feedback wraps on narrow screens. */
    .arena-panel.round-end-panel,
    .arena-panel.review-panel {
      height: auto;
      min-height: clamp(200px, 30svh, 250px);
      overflow-y: visible;
    }
    .arena-board-container { width: 100%; height: auto; aspect-ratio: 1; padding: 6px; }
    .arena-panel:not(.round-end-panel) .ci-clock-hero { flex: none; gap: 5px; padding: 3px 0; }
    .arena-panel:not(.round-end-panel) .ci-clock-icon { width: 20px; height: 20px; }
    .arena-panel:not(.round-end-panel) .ci-clock-time { font-size: 2.8rem; }
    .arena-panel:not(.round-end-panel) .ci-clock-label { margin-top: -2px; font-size: .72rem; }
  }

  @media (max-width: 640px) {
    .page-container { min-height: calc(100dvh - 48px); }
  }
  /* Phones keep the board as big as the mode's own; the source line waits for the result. */
  .ci-exit { color: #8f8b84; font-size: .75rem; font-weight: 700; text-decoration: none; white-space: nowrap; }
  .ci-exit:hover { color: #fff; }

  /* Phones: course runs use the lesson player's frame (CourseModeChrome): the
     site navbar goes, a slim bar sits on top and the controls under the board. */
  @media (max-width: 640px) {
    .chrome-hide { display: none; }
    .page-container.course-chrome :is(.ci-exit, .course-exit) { display: none; }
  }
</style>
