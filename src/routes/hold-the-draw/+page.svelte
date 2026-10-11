<script lang="ts">
  import LichessButton from '$lib/components/LichessButton.svelte';
  import { onMount, onDestroy, tick } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import { goto, replaceState } from '$app/navigation';
  import { Chess } from 'chess.js';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { getSharedStockfish } from '$lib/engine/sharedStockfish';
  import type { StockfishClient } from '$lib/engine/stockfishClient';
  import { evalPosition } from '$lib/engine/convertDefense';
  import { getTablebaseAll } from '$lib/engine/tablebase';
  import { chooseAttackerMove } from '$lib/engine/holdAttack';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { userName, avatarPiece, boardTheme, pieceSet, addRatingGain } from '$lib/stores/progress';
  import { recordModeScore } from '$lib/skill/history';
  import { requestArcadeRun } from '$lib/arcadeSession';
  import { track } from '$lib/analytics';
  import { recordSkillAttempt } from '$lib/skill/record';
  import { classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
  import { HOLD_CONCEPT } from '$lib/endgame/concepts';
  import { celebratePersonalBest } from '$lib/confetti';
  import { checkRankUpAndNotify } from '$lib/utils/rankUp';
  import { popScore } from '$lib/juice';
  import { focusCategoryFromUrl, nextFocusModeHref } from '$lib/training/focusFlow';
  import { loadFocusJson, recordFocusModeResult } from '$lib/training/focusSession';
  import GameIntro from '$lib/components/GameIntro.svelte';
  import GameResult from '$lib/components/GameResult.svelte';
  import ArcadeLeaderboard from '$lib/components/ArcadeLeaderboard.svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import { loadPackDrill, nextPackDrill, nextPackHref, packDrillChapter, packDrillHref, packDrillIdFrom, packDrillSource, packGameMoveNote, savePackDrillResult, type LoadedPackDrill } from '$lib/pack/play';
  import { formatPoints, isRematch, pointsAtStake } from '$lib/pack/build';
  import { REMATCH_HOLD_MOVES } from '$lib/pack/types';
  import RematchVerdict from '$lib/components/RematchVerdict.svelte';
  import type { HoldDrill } from '$lib/training/drills';
  import {
    HOLD_CONFIGS,
    HOLD_TYPES_BY_CATEGORY,
    pickRoundOrder,
    pickFromPool,
    availableTypes,
    chooseDrawPreservingMove,
    positionKey,
    computeHoldRoundScore,
    computeRatingDelta,
    type HoldType,
    type HoldPoolEntry,
    type HoldOutcome,
  } from '$lib/endgame/holdTheDraw';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/styles/board-theme.css';
  import { lichessAnalysisUrl } from '$lib/chess/lichess';

  const htdGame = GAME_BY_KEY['hold-the-draw'];

  const ROUNDS = 5;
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

  let roundOrder: HoldType[] = [];

  type Phase = 'lobby' | 'playing' | 'round-end' | 'results';
  let phase: Phase = 'lobby';

  // ?pack=current&drill=id — one drill from the weekly pack, played as a
  // single round of this mode: same board, clock, attacker and analysis,
  // minus the run's scoring, stats and leaderboard.
  const packDrillId = packDrillIdFrom(get(page).url);
  const focusCategory = focusCategoryFromUrl(get(page).url);
  const focusNextHref = focusCategory ? nextFocusModeHref(focusCategory, 'hold-the-draw') : null;
  const focusTypes = focusCategory ? (HOLD_TYPES_BY_CATEGORY[focusCategory] ?? []) : [];
  let packPlay: LoadedPackDrill | null = null;
  $: rematch = !!packPlay && isRematch(packPlay.drill);
  let packStarted = false;
  // Positions from the player's own games have no pool budget; these sit
  // in the middle of the pool's range.
  const GAME_DRILL_MOVE_CAP = 40;
  const GAME_DRILL_TIME_SECS = 110;

  // Everything a round needs, whether it came from the pool or the pack.
  interface RoundSpec {
    id: string | null;
    type: HoldType | null;
    fen: string;
    preFen: string | null;
    openingMove: string | null;
    playerColor: 'white' | 'black';
    savingMoves: string[];
    timeLimitSecs: number;
    moveCap: number;
    difficulty: number;
  }
  let packRound: RoundSpec | null = null;
  // Pool positions always have White defending; one from the player's own
  // game can have them defending with Black.
  let roundPlayerColor: 'white' | 'black' = 'white';

  interface RoundResult { type: HoldType; outcome: HoldOutcome; score: number; }

  const engine = createTrainerEngine();
  let boardEl: HTMLDivElement | null = null;
  let panelEl: HTMLDivElement | null = null;
  let stockfish: StockfishClient | null = null;
  let engineReady = false;
  let engineFailed = false;
  let pool: HoldPoolEntry[] = [];
  let poolReady = false;
  let poolFailed = false;
  $: readyToPlay = engineReady && poolReady;
  $: loadFailed = engineFailed || poolFailed;

  let roundIdx = 0;
  let roundResults: RoundResult[] = [];
  let totalScore = 0;
  let bestScore = 0;
  let isNewBest = false;
  $: heldCount = roundResults.filter((r) => r.outcome !== 'cracked').length;
  let sessionToken: string | null = null;
  let startingRun = false; // true while the quota check on startRun() is in flight
  let focusAutoPending = !!focusCategory && !packDrillId;
  let focusAutoStarted = false;
  let reloadKey = 0;

  let currentType: HoldType | null = null;
  let currentTimeLimitSecs = 0;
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
  // The round exactly as played (not any sandbox line tried afterwards),
  // opened on a Lichess analysis board from the post-round panel.
  $: lichessUrl = roundHistoryFens.length
    ? lichessAnalysisUrl(roundHistoryFens[0], roundHistory.map((m) => m.san), {
      event: 'ConvertChess · Hold the Draw',
      orientation: roundPlayerColor,
    })
    : null;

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

  let liveTimer: ReturnType<typeof setInterval> | undefined;
  let awaitingOpeningMove = false;

  async function resetPanelScroll() {
    await tick();
    if (panelEl) panelEl.scrollTop = 0;
  }

  $: if (phase === 'round-end') void resetPanelScroll();

  $: currentConfig = currentType ? HOLD_CONFIGS[currentType] : null;
  // A pack drill from the player's own game has no archetype, so "is a round
  // set up" can't hang off currentConfig alone.
  $: roundReady = !!currentConfig || !!packRound;
  $: timeRemainingSecs = roundReady ? Math.max(0, currentTimeLimitSecs - Math.floor(elapsedMs / 1000)) : 0;
  $: clockPct = roundReady && currentTimeLimitSecs > 0
    ? Math.max(0, Math.min(100, (timeRemainingSecs / currentTimeLimitSecs) * 100)) : 100;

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
    shared.ready.then(() => { engineReady = true; }).catch(() => { engineFailed = true; });

    loadFocusJson<HoldPoolEntry[]>('/pools/hold-the-draw-pool.json')
      .then((data: HoldPoolEntry[]) => {
        if (!Array.isArray(data) || !data.length) throw new Error('pool empty');
        pool = focusTypes.length ? data.filter((entry) => focusTypes.includes(entry.archetype)) : data;
        if (!pool.length) pool = data;
        poolReady = true;
      })
      .catch(() => { poolFailed = true; });

    await tick();
    if (boardEl) engine.mount(boardEl, (orig, dest) => onUserMove(orig, dest));
  });

  onDestroy(() => {
    clearLiveTimer();
    if (!packDrillId && (phase === 'playing' || phase === 'round-end') && roundResults.length > 0) finalizeRun();
    engine.destroy();
  });

  function clearLiveTimer() { if (liveTimer) clearInterval(liveTimer); liveTimer = undefined; }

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

  async function startRun(): Promise<boolean> {
    if (!readyToPlay) return false;
    unlockAudio();
    sessionToken = null;

    startingRun = true;
    try {
      const access = await requestArcadeRun('hold-the-draw');
      if (!access.allowed) return false;
      sessionToken = access.token;
    } finally {
      startingRun = false;
    }

    roundIdx = 0;
    roundOrder = pickRoundOrder(ROUNDS, availableTypes(pool));
    roundResults = [];
    totalScore = 0;
    phase = 'playing';
    await tick();
    startRound();
    return true;
  }

  async function startFocusRun() {
    focusAutoStarted = true;
    if (!(await startRun())) focusAutoPending = false;
  }

  $: if (focusAutoPending && readyToPlay && !focusAutoStarted && phase === 'lobby') void startFocusRun();

  // Bumped every round so a stale opening move can tell it's been overtaken.
  let roundSeq = 0;

  async function startRound() {
    clearLiveTimer();
    currentType = packRound ? packRound.type : roundOrder[roundIdx];
    const roundToken = ++roundSeq;

    const picked = packRound || !currentType ? null : pickFromPool(currentType, pool) ?? pickFromPool(pool[0]?.archetype, pool);
    const round: RoundSpec | null = packRound ?? (picked && { ...picked, type: currentType });
    if (!round) return;
    const { fen, preFen, openingMove, savingMoves } = round;
    roundPlayerColor = round.playerColor;
    roundContentId = round.id;
    roundCategory = classifyEndgame(fen);
    liveSavingMoves = savingMoves;
    currentTimeLimitSecs = round.timeLimitSecs;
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
        const from = openingMove.slice(0, 2);
        const to = openingMove.slice(2, 4);
        const promotion = openingMove.length >= 5 ? openingMove[4] : 'q';
        if (engine.applyMoveToGame(from, to, promotion)
            && positionKey(engine.getFen()) === positionKey(fen)) {
          engine.syncBoard([from as any, to as any]);
          playMoveSound(preFen, from, to, promotion);
          openingApplied = true;
          await new Promise((resolve) => setTimeout(resolve, 600));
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
    liveTimer = setInterval(() => { elapsedMs = Date.now() - roundStartMs; }, 100);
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
    if (analysisMode) { onAnalysisMove(orig, dest); return; }
    if (phase !== 'playing' || boardLocked || !roundReady) return;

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
    clearLiveTimer();
    judgeAndReply(fenBeforeMove, san);
  }

  function resumeClock() {
    liveTimer = setInterval(() => {
      elapsedMs = Date.now() - roundStartMs;
      if (roundReady && elapsedMs >= currentTimeLimitSecs * 1000) {
        clearLiveTimer();
        // Ran out the clock with the draw still intact — that's a hold.
        finishRound('timeout');
      }
    }, 100);
  }

  async function judgeAndReply(fenBeforePlayerMove: string, playerSan: string) {
    if (!stockfish || !roundReady) return;
    const fenAfterPlayer = engine.getFen(); // attacker to move
    const playerUci = roundHistory[roundHistory.length - 1]?.uci ?? '';

    // chess.js terminal draws are an immediate hold.
    if (engine.isStalemate() || engine.isDraw()) { finishRound('held'); return; }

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
      const ev = await evalPosition(fenAfterPlayer, stockfish, { movetimeMs: 700 }).catch(() => null);
      const whiteCp = ev?.whiteCp ?? null;
      const cp = whiteCp === null ? null : roundPlayerColor === 'white' ? whiteCp : -whiteCp;
      const lost = ev?.exact ? (cp !== null && cp < 0) : (cp !== null && cp < DEEP_LOSE_CP);
      if (lost) { recordCrack(fenBeforePlayerMove, playerSan); finishRound('cracked'); return; }
    }

    if (moveCount >= currentMoveCap) { finishRound('moveCap'); return; }

    // Attacker replies — actively steering toward the defender's hardest task.
    let reply;
    try {
      reply = await chooseAttackerMove(fenAfterPlayer, stockfish, { movetimeMs: 650, probeMovetimeMs: 240 });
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
    const verifiedReply = attackerTb
      ? chooseDrawPreservingMove(attackerTb.category, attackerTb.moves, reply.uci)
      : reply.uci;

    if (!verifiedReply) {
      finishRound('held');
      return;
    }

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
    resumeClock();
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
    clearLiveTimer();
    const score = computeHoldRoundScore(outcome, roundDifficulty);
    roundOutcome = outcome;
    lastRoundScore = score;
    roundResults = [...roundResults, { type: currentType!, outcome, score }];
    totalScore += score;

    const held = outcome !== 'cracked';
    playSound(held ? 'success' : 'fail');
    if (packPlay) {
      packPlay = { ...packPlay, pack: savePackDrillResult(packPlay.pack, packPlay.drill.id, held) };
      track('pack_drill_graded', { kind: 'hold', correct: held });
    } else if (score > 0) popScore(`+${score}`, { color: htdGame.accent, big: true });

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
    if (held) {
      engine.lockBoard();
    } else {
      enterAnalysisMode();
    }
  }

  function nextRound() {
    if (packPlay) { void nextPackStep(); return; }
    if (roundIdx + 1 >= ROUNDS) { endRun(); return; }
    roundIdx += 1;
    phase = 'playing';
    startRound();
  }
  // ── Weekly pack ──────────────────────────────────────────────────
  $: if (packDrillId && readyToPlay && !packStarted) void startPackDrill(packDrillId);

  async function startPackDrill(drillId: string) {
    packStarted = true;
    const loaded = await loadPackDrill(drillId);
    if (!loaded || loaded.drill.kind !== 'hold') { await goto(loaded ? packDrillHref(loaded.drill) : '/pack', { replaceState: true }); return; }
    packPlay = loaded;
    await playPackRound();
  }

  async function playPackRound() {
    if (!packPlay) return;
    const d = packPlay.drill as HoldDrill;
    // Pool drills keep their pool entry's own budget and verified opening;
    // the pack's copy only carries the tighter /train cap.
    const poolId = d.id.startsWith('hold-') ? d.id.slice('hold-'.length) : null;
    const entry = poolId ? pool.find((e) => String(e.id) === poolId) : undefined;
    packRound = {
      id: entry ? entry.id : null,
      type: entry && entry.archetype in HOLD_CONFIGS ? entry.archetype : null,
      fen: d.fen,
      preFen: entry ? entry.preFen : d.preFen ?? null,
      openingMove: entry ? entry.opening_move : d.openingUci ?? null,
      playerColor: d.fen.split(' ')[1] === 'b' ? 'black' : 'white',
      savingMoves: entry?.saving_moves ?? [],
      timeLimitSecs: entry?.timeLimitSecs ?? GAME_DRILL_TIME_SECS,
      // A rematch from the player's own game is won back by surviving the
      // critical stretch after the slip, not a full 40-move grind.
      moveCap: entry?.moveCap ?? (isRematch(packPlay.drill) ? REMATCH_HOLD_MOVES : GAME_DRILL_MOVE_CAP),
      difficulty: entry?.difficulty ?? 0.5,
    };
    unlockAudio();
    roundIdx = 0;
    roundResults = [];
    totalScore = 0;
    phase = 'playing';
    await tick();
    startRound();
  }

  /** Next pack drill: in place when it's another Hold the Draw drill, else its own mode. */
  async function nextPackStep() {
    if (!packPlay) return;
    const next = nextPackDrill(packPlay.pack);
    const href = nextPackHref(packPlay.pack);
    if (next?.kind !== 'hold') { await goto(href); return; }
    replaceState(href, {});
    packPlay = { pack: packPlay.pack, drill: next, number: packPlay.pack.drills.indexOf(next) + 1 };
    await playPackRound();
  }

  function endRun() {
    finalizeRun();
    if (focusCategory) {
      recordFocusModeResult(focusCategory, {
        mode: 'hold-the-draw', correct: heldCount, attempted: roundResults.length, score: totalScore,
      });
    }
    track('activation_completed', { kind: 'arcade', mode: 'hold-the-draw', score: totalScore });
    phase = 'results';
  }
  function finalizeRun() { saveStat(); if (totalScore > 0) submitScore(); }

  function saveStat() {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('hold-the-draw-stats');
    const st = raw ? JSON.parse(raw) : { runsPlayed: 0, bestScore: 0, roundsPlayed: 0, heldCount: 0, byType: {} };
    st.runsPlayed = (st.runsPlayed ?? 0) + 1;
    const isBest = totalScore > (st.bestScore ?? 0);
    isNewBest = isBest && totalScore > 0;
    if (isBest) st.bestScore = totalScore;

    const heldRounds = roundResults.filter((r) => r.outcome !== 'cracked').length;

    // Per-archetype hold rate, so the stats page can show which defensive
    // archetype (fortress, wrong bishop, opposition...) actually cracks the
    // player, not just an aggregate best-run number.
    st.roundsPlayed = (st.roundsPlayed ?? 0) + roundResults.length;
    st.heldCount = (st.heldCount ?? 0) + heldRounds;
    st.byType = st.byType ?? {};
    for (const r of roundResults) {
      const bucket = st.byType[r.type] ?? { held: 0, total: 0 };
      bucket.total += 1;
      if (r.outcome !== 'cracked') bucket.held += 1;
      st.byType[r.type] = bucket;
    }

    localStorage.setItem('hold-the-draw-stats', JSON.stringify(st));
    bestScore = st.bestScore;
    recordModeScore('hold-the-draw', totalScore);

    const delta = computeRatingDelta(heldRounds);
    if (delta !== 0) addRatingGain(delta);
    if (isBest && totalScore > 0) celebratePersonalBest();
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
          username: get(userName),
          avatarPiece: get(avatarPiece),
          score: totalScore,
          accuracy: Math.round((roundResults.filter((r) => r.outcome !== 'cracked').length / ROUNDS) * 100),
          bestCombo: null,
          sessionToken,
        }),
      });
      reloadKey += 1;
      void checkRankUpAndNotify('hold-the-draw');
    } catch { /* never break the game on a leaderboard error */ }
  }

  function outcomeLabel(o: HoldOutcome): string {
    if (o === 'held') return 'Held the draw!';
    if (o === 'cracked') return 'Draw slipped';
    if (o === 'timeout') return 'Held on the clock';
    return 'Held to the move cap';
  }

  function retryLoad() { location.reload(); }
</script>

<svelte:head>
  <title>Hold the Draw — ConvertChess</title>
  <meta name="description" content="Defend a tablebase-verified draw against Stockfish without cracking." />
  <meta property="og:title" content="Hold the Draw — ConvertChess" />
  <meta property="og:description" content="Defend a tablebase-verified draw against Stockfish without cracking." />
</svelte:head>

<div class="page-container">
  {#if phase === 'lobby' && !packDrillId && !focusAutoPending}
    <GameIntro
      game={htdGame}
      rules={htdGame.rules}
      bestLabel={bestScore > 0 ? String(bestScore) : null}
      bestSubLabel="Best score"
      playLabel={loadFailed ? 'Retry' : readyToPlay ? 'Start' : 'Loading…'}
      disabled={!readyToPlay && !loadFailed}
      loading={startingRun}
      note={loadFailed ? 'Failed to load. Tap Retry to reload the page.' : null}
      on:start={loadFailed ? retryLoad : startRun}
    />
  {/if}
  <Navbar showStreakAndProfile={true} inGame={true} />

  <div class="arena-grid">
    <div class="arena-board-container">
      <div class="ci-board-row">
        {#if phase === 'round-end' && analysisMode}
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
            <div bind:this={boardEl} class="board-el"></div>
          </div>
        </div>
      </div>
    </div>

    <div bind:this={panelEl} class="arena-panel" class:round-end-panel={phase === 'round-end'}>
      <div class="panel-top">
        <span class="header-label">{packPlay ? `${packDrillChapter(packPlay.drill)} · Hold the Draw` : packDrillId ? 'Your focus · Hold the Draw' : 'Hold the Draw'}</span>
        {#if packPlay && rematch && (phase === 'playing' || phase === 'round-end')}
          <span class="ci-round-tag">+{formatPoints(pointsAtStake(packPlay.drill))} at stake</span>
        {:else if packPlay && (phase === 'playing' || phase === 'round-end')}
          <span class="ci-round-tag">Drill {packPlay.number} / {packPlay.pack.drills.length}</span>
        {:else if phase === 'playing' || phase === 'round-end'}
          <span class="ci-round-tag">Round {roundIdx + 1} / {ROUNDS}</span>
        {/if}
      </div>

      {#if packPlay && (phase === 'playing' || phase === 'round-end')}
        {@const source = packDrillSource(packPlay.drill)}
        <p class="pack-source" class:pack-source-playing={phase === 'playing'}>
          {source.text}
          {#if source.gameUrl}<a href={source.gameUrl} target="_blank" rel="noopener noreferrer">See the game</a>{/if}
        </p>
      {/if}

      {#if phase === 'lobby' && packDrillId}
        <p class="ci-intro">{loadFailed ? 'Failed to load. Reload the page to try again.' : 'Loading your drill…'}</p>
      {:else if phase === 'lobby'}
        <p class="ci-intro">
          It looks lost, but it's a draw. Hold it against Stockfish.
        </p>

      {:else if phase === 'playing' || phase === 'round-end'}
        {#if roundReady}
          <div class="ci-tag-row">
            <span class="ci-move-count">{rematch ? 'Survive' : 'Move'} {moveCount} / {currentMoveCap}</span>
          </div>
        {/if}

        {#if phase === 'playing'}
          <div class="ci-clock-hero">
            <svg class="ci-clock-icon" class:ci-timer-warning={timeRemainingSecs <= 20} class:ci-timer-critical={timeRemainingSecs <= 8} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3.2 3.2" />
            </svg>
            <div class="ci-clock-time" class:ci-timer-warning={timeRemainingSecs <= 20} class:ci-timer-critical={timeRemainingSecs <= 8}>
              {timeRemainingSecs}s
            </div>
            <div class="ci-clock-track">
              <div class="ci-clock-fill" class:ci-timer-warning={timeRemainingSecs <= 20} class:ci-timer-critical={timeRemainingSecs <= 8} style="width: {clockPct}%"></div>
            </div>
            {#if boardLocked}
              <div class="ci-thinking">{awaitingOpeningMove ? 'The attacking side moves first…' : 'Stockfish is pressing…'}</div>
            {/if}
          </div>
        {:else if phase === 'round-end' && roundReady}
          {#if rematch && packPlay}
            <RematchVerdict drill={packPlay.drill} won={roundOutcome !== 'cracked'} firstSan={roundHistory[0]?.san ?? null} />
          {:else}
          <div class="ci-outcome" class:good={roundOutcome !== 'cracked'} class:bad={roundOutcome === 'cracked'}>
            {outcomeLabel(roundOutcome!)}
          </div>
          {/if}
          {#if rematch}
            {#if roundOutcome === 'cracked' && crackHeldSans.length}
              <p class="ci-slip">Held instead: <strong>{crackHeldSans.join(', ')}</strong>.</p>
            {/if}
          {:else if roundOutcome === 'cracked'}
            <p class="ci-slip">
              {#if crackMoveSan}<strong>{crackMoveSan}</strong> let the win in.{/if}
              {#if crackHeldSans.length}
                {' '}Held instead: <strong>{crackHeldSans.join(', ')}</strong>.
              {/if}
            </p>
          {:else if roundOutcome === 'timeout'}
            <p class="ci-slip">Clock ran out with the draw intact — that counts.</p>
          {:else if roundOutcome === 'moveCap'}
            <p class="ci-slip">Survived the whole move budget without cracking.</p>
          {/if}

          {#if analysisMode}
            <div class="ci-seq-controls">
              <div class="ci-seq-nav">
                <button class="ci-seq-btn" on:click={analysisStepBackward} disabled={analysisIndex <= 0} aria-label="Previous move">‹</button>
                <span class="ci-seq-label">
                  {#if analysisIndex === 0}Starting position
                  {:else}Move {analysisIndex}/{analysisSans.length}: <strong>{analysisSans[analysisIndex - 1]}</strong>{/if}
                </span>
                <button class="ci-seq-btn" on:click={analysisStepForward} disabled={analysisIndex >= analysisFens.length - 1} aria-label="Next move">›</button>
              </div>
              <p class="ci-analysis-hint">Bad moves show Stockfish's top move with a green arrow. Move either side to test another line.</p>
              {#if lichessUrl}
                <LichessButton href={lichessUrl} />
              {/if}
            </div>
          {/if}
          {#if packPlay && !rematch && packGameMoveNote(packPlay.drill)}
            <p class="ci-slip">{packGameMoveNote(packPlay.drill)}</p>
          {/if}
          {#if !packPlay}
            <div class="ci-round-score">+{lastRoundScore} <span>pts</span></div>
          {/if}
          <div class="ci-spacer"></div>
          <button class="ci-primary" on:click={nextRound}>
            {#if packPlay && rematch}
              {nextPackDrill(packPlay.pack) ? 'Next rematch →' : 'See your points →'}
            {:else if packPlay}
              {nextPackDrill(packPlay.pack) ? 'Next position →' : 'Finish plan →'}
            {:else}
              {roundIdx + 1 >= ROUNDS ? 'See results' : 'Next round'}
            {/if}
          </button>
        {/if}

      {/if}
    </div>
  </div>

  {#if phase === 'results'}
    <GameResult
      game={htdGame}
      title="{heldCount} of {ROUNDS} held"
      subtitle="{totalScore} total points"
      newBest={isNewBest}
      stats={[
        { label: 'Score', value: String(totalScore), sub: 'total points' },
        { label: 'Best', value: String(bestScore), sub: 'personal best' },
        { label: 'Held', value: `${heldCount}/${ROUNDS}`, sub: 'rounds' },
      ]}
      primaryLabel={focusNextHref ? 'See training summary' : 'Play again'}
      primaryLoading={focusNextHref ? false : startingRun}
      backHref={focusCategory ? '/pack' : '/#practice'}
      backLabel={focusCategory ? 'Back to your focus' : 'Back to training area'}
      shareText={`I held ${heldCount}/${ROUNDS} draws in Hold the Draw on ConvertChess. Beat it:`}
      sharePath="/hold-the-draw"
      on:primary={() => focusNextHref ? goto(focusNextHref) : startRun()}
    >
      <svelte:fragment slot="extra">
        <div class="ci-result-table">
          {#each roundResults as r, i}
            <div class="ci-result-row">
              <span class="ci-rr-idx">{i + 1}</span>
              <span class="ci-rr-type">{HOLD_CONFIGS[r.type].label}</span>
              <span class="ci-rr-outcome" class:good={r.outcome !== 'cracked'} class:bad={r.outcome === 'cracked'}>
                {outcomeLabel(r.outcome)}
              </span>
              <span class="ci-rr-score">+{r.score}</span>
            </div>
          {/each}
        </div>
        <ArcadeLeaderboard mode="hold-the-draw" accent={htdGame.accent} {reloadKey} />
      </svelte:fragment>
    </GameResult>
  {/if}
</div>

<style>
  .page-container { min-height: 100vh; background: #0a0a09; display: flex; flex-direction: column; }
  .arena-grid { margin: auto; display: grid; grid-template-columns: auto 380px; background: #262421; border-radius: 4px; overflow: hidden; }
  .arena-board-container { position: relative; background: #161512; width: 85vh; height: 85vh; display: flex; align-items: center; justify-content: center; padding: 30px 24px; }
  .ci-board-row { display: flex; align-items: stretch; justify-content: center; gap: 14px; width: 100%; height: 100%; }
  .board-wrapper { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; justify-content: center; }
  .board-square { position: relative; aspect-ratio: 1/1; width: 100%; max-height: 100%; }
  .board-el { width: 100%; height: 100%; }

  .ci-eval-bar-wrap { flex-shrink: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; width: 42px; padding: 4px 0; }
  .ci-eval-bar-track { flex: 1; width: 100%; background: #f0ede8; border-radius: 4px; overflow: hidden; display: flex; flex-direction: column; position: relative; border: 1px solid #5a574c; box-shadow: 0 0 0 1px rgba(0,0,0,0.5), 0 0 8px rgba(0,0,0,0.4); }
  .ci-eval-bar-fill-black { background: #2b2a26; width: 100%; transition: height 0.5s cubic-bezier(0.4,0,0.2,1); }
  .ci-eval-bar-mid { position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: rgba(96,165,250,0.6); z-index: 1; pointer-events: none; }
  .ci-eval-bar-cp { font-size: 0.72rem; font-weight: 800; color: #d8d6cf; white-space: nowrap; text-align: center; flex-shrink: 0; }

  .arena-panel { padding: 20px; display: flex; flex-direction: column; gap: 12px; font-family: 'Inter', sans-serif; }
  .panel-top { display: flex; align-items: center; justify-content: space-between; padding-bottom: 12px; border-bottom: 1px solid #1e1e1c; }
  .header-label { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #60a5fa; }
  .ci-round-tag { font-size: 0.75rem; color: #888; font-weight: 700; }

  .ci-intro { font-size: 0.88rem; color: #b4b4bd; line-height: 1.5; }

  .ci-tag-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .ci-move-count { font-size: 0.8rem; color: #9a978f; }

  .ci-clock-hero { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; min-height: 0; }
  .ci-clock-icon { width: 44px; height: 44px; color: #5a584f; transition: color 0.2s; }
  .ci-clock-time { font-size: 4.6rem; font-weight: 900; color: #e8e6df; font-variant-numeric: tabular-nums; line-height: 1; transition: color 0.2s; }
  .ci-clock-track { width: 78%; height: 8px; border-radius: 999px; background: #1e1e1c; overflow: hidden; flex-shrink: 0; }
  .ci-clock-fill { height: 100%; width: 100%; border-radius: 999px; background: #60a5fa; transition: width 0.2s linear, background 0.2s; }
  .ci-clock-icon.ci-timer-warning, .ci-clock-time.ci-timer-warning { color: #f5c542; }
  .ci-clock-icon.ci-timer-critical, .ci-clock-time.ci-timer-critical { color: #ef4444; }
  .ci-clock-fill.ci-timer-warning { background: #f5c542; }
  .ci-clock-fill.ci-timer-critical { background: #ef4444; }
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
  .ci-analysis-hint { font-size: 0.76rem; color: #7a776f; text-align: center; margin: 0; }

  .ci-round-score { text-align: center; font-size: 2rem; font-weight: 900; color: #60a5fa; margin-top: 8px; }
  .ci-round-score span { font-size: 0.9rem; color: #9a978f; }
  .ci-spacer { flex: 1; min-height: 8px; }

  .ci-primary { padding: 12px 16px; border-radius: 10px; border: none; cursor: pointer; background: #60a5fa; color: #04122b; font-weight: 800; font-size: 0.95rem; }
  .ci-result-table { display: flex; flex-direction: column; gap: 6px; }
  .ci-result-row { display: grid; grid-template-columns: 20px 1fr auto auto; gap: 8px; align-items: center; padding: 6px 8px; border-radius: 8px; background: #17160f; font-size: 0.8rem; }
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
    .arena-panel:not(.round-end-panel) .ci-clock-track { height: 6px; }
    .arena-panel.round-end-panel {
      padding: 9px 12px;
      gap: 5px;
      overflow-y: hidden;
    }
    .round-end-panel .panel-top { display: none; }
    .round-end-panel .ci-move-count { font-size: 0.68rem; }
    .round-end-panel .ci-outcome { font-size: 1.08rem; line-height: 1.1; }
    .round-end-panel .ci-slip { font-size: 0.72rem; line-height: 1.25; margin: 1px 0; }
    .round-end-panel .ci-seq-controls { gap: 3px; margin-top: 1px; }
    .round-end-panel .ci-seq-nav { width: 100%; gap: 6px; padding: 4px 7px; }
    .round-end-panel .ci-seq-btn { width: 25px; height: 25px; }
    .round-end-panel .ci-seq-label { min-width: 0; flex: 1; font-size: 0.72rem; }
    .round-end-panel .ci-analysis-hint { display: none; }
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
  .pack-source { margin: 0 0 10px; color: #8f8c85; font-size: 0.8rem; line-height: 1.4; }
  .pack-source a { margin-left: 4px; color: #72f495; font-weight: 700; text-decoration: none; }
  .pack-source a:hover { text-decoration: underline; }
  /* Phones keep the board as big as the mode's own; the source line waits for the result. */
  @media (max-width: 640px) { .pack-source-playing { display: none; } }
</style>
