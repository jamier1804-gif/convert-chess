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
  import { getDefenderMove, isEngineTopMove, evalPosition, type PositionEvalResult } from '$lib/engine/convertDefense';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { userName, avatarPiece, boardTheme, pieceSet, addRatingGain } from '$lib/stores/progress';
  import { recordModeScore } from '$lib/skill/history';
  import { requestArcadeRun } from '$lib/arcadeSession';
  import { track } from '$lib/analytics';
  import { recordSkillAttempt } from '$lib/skill/record';
  import { classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
  import { CONVERT_CONCEPT } from '$lib/endgame/concepts';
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
  import { REMATCH_CONVERT_MOVES } from '$lib/pack/types';
  import RematchVerdict from '$lib/components/RematchVerdict.svelte';
  import type { ConvertDrill } from '$lib/training/drills';
  import {
    CONVERT_CONFIGS,
    CONVERT_TYPES_BY_CATEGORY,
    pickRoundOrder,
    pickFromPool,
    computeConvertRoundScore,
    type ConvertType,
    type ConvertPoolEntry,
  } from '$lib/endgame/convertIt';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/styles/board-theme.css';
  import { lichessAnalysisUrl } from '$lib/chess/lichess';

  const ciGame = GAME_BY_KEY['convert-it'];

  const ROUNDS = 5;
  // Order picked by pickRoundOrder (convertIt.ts) — 4 archetypes for 5
  // rounds, so one repeats each run (randomized which, never back-to-back),
  // sorted into an ascending difficulty curve rather than fully shuffled.
  let roundOrder: ConvertType[] = [];
  // Still-winning floor, White's (the player's) POV. Below this the round
  // ends immediately as a failed conversion — "eval slipping below a
  // threshold... ends the round" per spec, so a round can't limp on for
  // dozens more moves after the advantage is already gone.
  const STILL_WINNING_CP = 150;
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

  type Phase = 'lobby' | 'playing' | 'round-end' | 'results';
  let phase: Phase = 'lobby';

  // ?pack=current&drill=id — one drill from the weekly pack, played as a
  // single round of this mode: same board, clock, defender and analysis,
  // minus the run's scoring, stats and leaderboard.
  const packDrillId = packDrillIdFrom(get(page).url);
  const focusCategory = focusCategoryFromUrl(get(page).url);
  const focusNextHref = focusCategory ? nextFocusModeHref(focusCategory, 'convert-it') : null;
  const focusTypes = focusCategory ? (CONVERT_TYPES_BY_CATEGORY[focusCategory] ?? []) : [];
  let packPlay: LoadedPackDrill | null = null;
  // A position from the player's own game: won back by keeping the win for
  // REMATCH_CONVERT_MOVES moves past the slip, not by mating inside the clock.
  $: rematch = !!packPlay && isRematch(packPlay.drill);
  let packStarted = false;
  // Positions from the player's own games have no pool budget; these sit
  // in the middle of the pool's range.
  const GAME_DRILL_TIME_SECS = 100;

  // Everything a round needs, whether it came from the pool or the pack.
  interface RoundSpec {
    fen: string;
    preFen: string | null;
    // The opponent's exact opening move (a position from the player's own
    // game); otherwise the engine chooses it from preFen.
    openingUci: string | null;
    playerColor: 'white' | 'black';
    startCp: number | null;
    timeLimitSecs: number;
    contentId: string | null;
    type: ConvertType | null;
  }
  let packRound: RoundSpec | null = null;
  let extraPool: (Omit<ConvertPoolEntry, 'type'> & { type: string })[] = [];

  type RoundOutcome = 'converted' | 'blundered' | 'timeout' | 'mated';
  interface RoundResult { type: ConvertType; outcome: RoundOutcome; score: number; }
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
  let totalScore = 0;
  let bestScore = 0;
  let isNewBest = false;
  $: convertedCount = roundResults.filter((r) => r.outcome === 'converted').length;
  let sessionToken: string | null = null;
  let startingRun = false; // true while the quota check on startRun() is in flight
  let focusAutoPending = !!focusCategory && !packDrillId;
  let focusAutoStarted = false;
  let reloadKey = 0;

  let currentType: ConvertType | null = null;
  // Difficulty-scaled per the picked pool entry, not a static per-
  // archetype value — see convertIt.ts's ConvertPoolEntry/pickFromPool.
  let currentTimeLimitSecs = 0;
  let moveCount = 0;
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
  // The round exactly as played (not any sandbox line tried afterwards),
  // opened on a Lichess analysis board from the post-round panel.
  $: lichessUrl = roundHistoryFens.length
    ? lichessAnalysisUrl(roundHistoryFens[0], roundHistory.map((m) => m.san), {
      event: 'ConvertChess · Convert It',
      orientation: roundPlayerColor,
    })
    : null;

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
  // already stands (score, stats, pack grade, leaderboard); a retry is
  // practice only and never adds points.
  let slipFen: string | null = null;
  let retrying = false;
  // True only for the brief window where the opponent's opening move is
  // being played before the player gets control — distinct from boardLocked
  // during normal defender replies, so the UI can say "Black moves first"
  // instead of "Stockfish is defending" (which would be a lie here).
  let awaitingOpeningMove = false;

  async function resetPanelScroll() {
    await tick();
    if (panelEl) panelEl.scrollTop = 0;
  }

  $: if (phase === 'round-end') void resetPanelScroll();

  $: currentConfig = currentType ? CONVERT_CONFIGS[currentType] : null;
  // A pack drill from the player's own game has no archetype, so "is a round
  // set up" can't hang off currentConfig alone.
  $: roundReady = !!currentConfig || !!packRound;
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

  function formatStartedEval(cp: number, mateInN: number | null): string {
    if (mateInN !== null) {
      return mateInN > 0 ? `Mate in ${mateInN}` : `Getting mated in ${Math.abs(mateInN)}`;
    }
    if (Math.abs(cp) >= SENTINEL_CP_FLOOR) return cp > 0 ? 'Winning' : 'Losing';
    return formatEvalBarCp(cp);
  }

  onMount(async () => {
    try {
      const raw = localStorage.getItem('convert-it-stats');
      if (raw) bestScore = JSON.parse(raw).bestScore ?? 0;
    } catch { /* ignore */ }

    const shared = getSharedStockfish();
    stockfish = shared.client;
    shared.ready.then(() => { engineReady = true; }).catch(() => { engineFailed = true; });

    loadFocusJson<ConvertPoolEntry[]>('/convert-it-pool.json')
      .then((data: ConvertPoolEntry[]) => {
        if (!data.length) throw new Error('pool fetch succeeded but returned no entries');
        pool = focusTypes.length ? data.filter((entry) => focusTypes.includes(entry.type)) : data;
        if (!pool.length) pool = data;
        poolReady = true;
      })
      .catch(() => { poolFailed = true; });
    if (packDrillId) {
      fetch('/pools/convert-extra-pool.json')
        .then((r) => (r.ok ? r.json() : []))
        .then((data) => { extraPool = Array.isArray(data) ? data : []; })
        .catch(() => { extraPool = []; });
    }

    await tick();
    if (boardEl) engine.mount(boardEl, (orig, dest) => onUserMove(orig, dest));
  });

  onDestroy(() => {
    clearLiveTimer();
    if (!packDrillId && (phase === 'playing' || phase === 'round-end') && roundResults.length > 0) finalizeRun();
    engine.destroy();
  });

  function clearLiveTimer() { if (liveTimer) clearInterval(liveTimer); liveTimer = undefined; }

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

  async function startRun(): Promise<boolean> {
    if (!readyToPlay) return false;
    unlockAudio();
    sessionToken = null;

    startingRun = true;
    try {
      const access = await requestArcadeRun('convert-it');
      if (!access.allowed) return false;
      sessionToken = access.token;
    } finally {
      startingRun = false;
    }

    roundIdx = 0;
    roundOrder = pickRoundOrder(ROUNDS, focusTypes.length ? focusTypes : undefined);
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

    // Positions come from the static pool (see convertIt.ts's file-level
    // comment) — already verified offline, no live validation or reroll
    // needed. pickFromPool only returns null if the pool genuinely has no
    // entries for this type at all, which shouldn't happen with the
    // shipped pool; fall back to any entry rather than getting stuck.
    const picked = packRound || !currentType ? null : pickFromPool(currentType, pool) ?? pickFromPool(pool[0]?.type, pool);
    const round: RoundSpec | null = packRound ?? (picked && {
      fen: picked.fen, preFen: picked.preFen, openingUci: null, playerColor: picked.playerColor,
      startCp: picked.startCp, timeLimitSecs: picked.timeLimitSecs,
      contentId: picked.id, type: currentType,
    });
    if (!round) return; // pool is empty — nothing playable, bail out of the round
    const { fen, playerColor, preFen } = round;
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
    if (preFen && (round.openingUci || stockfish)) {
      try {
        const openingUci = round.openingUci
          ?? (await getDefenderMove(preFen, stockfish!, { movetimeMs: 500 })).uci;
        if (openingUci) {
          const from = openingUci.slice(0, 2);
          const to = openingUci.slice(2, 4);
          const promotion = openingUci.length >= 5 ? openingUci[4] : 'q';
          if (engine.applyMoveToGame(from, to, promotion) && !engine.isCheckmate() && !engine.isStalemate()) {
            engine.syncBoard([from as any, to as any]);
            playMoveSound(preFen, from, to, promotion);
            openingApplied = true;
            await new Promise((resolve) => setTimeout(resolve, 650));
          }
        }
      } catch { /* fall through to the direct-load fallback below */ }
    }
    // The round may have moved on (user backed out / next round started)
    // while the opening move was in flight — don't clobber it.
    if (roundSeq !== roundToken) return;

    if (!openingApplied) {
      // Engine hiccup, or the opening search produced nothing usable —
      // skip the intro and land straight on the pre-validated position.
      engine.loadFen(fen);
      engine.syncBoard();
    }

    // Move history starts once the player takes control, not from the
    // pre-opening-move position — this seeds analysis mode if the round
    // fails (see enterAnalysisMode).
    roundHistory = [];
    roundHistoryFens = [engine.getFen()];
    evalCache = new Map();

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
    const sign = roundPlayerColor === 'black' ? -1 : 1;
    const origin = uci.slice(0, 2);
    const dest = uci.slice(2, 4);
    if (uci === bestUci) return { origin, dest, quality: 'best', bestUci };
    // Still a forced win (mate score or tablebase win) after the move:
    // never a mistake. Those numbers are sentinels scaled by distance-to-
    // zeroing, not pawns — a capture resets that distance, so winning the
    // rook could otherwise read as a 2-pawn "blunder".
    if (after * sign >= SENTINEL_CP_FLOOR) return { origin, dest, quality: 'good', bestUci };
    const swing = (after - before) * sign;
    if (swing <= -200) return { origin, dest, quality: 'blunder', bestUci };
    if (swing <= -100) return { origin, dest, quality: 'mistake', bestUci };
    if (swing <= -50) return { origin, dest, quality: 'inaccuracy', bestUci };
    return { origin, dest, quality: 'good', bestUci };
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
    const fenAtRequest = engine.getFen();
    let result;
    try {
      // evalPosition rather than getDefenderMove (the same search, renamed)
      // so the full result can be kept for the review badges.
      const ev = await evalPosition(fenAtRequest, stockfish, { movetimeMs: 700 });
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

    // The player's own last move already dropped the position out of a
    // clear win — end the round now instead of playing on hopelessly.
    // Exempt the engine's own top move: it can never correctly be graded
    // as a mistake, so if it ever looks like one here, the check is wrong,
    // not the move (see isEngineTopMove).
    if (result.attackerCp !== null && result.attackerCp < STILL_WINNING_CP) {
      const last = moveLog[moveLog.length - 1];
      const wasSound = last ? await checkWasTopMove(last) : false;
      if (!wasSound) {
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

    // Rematch: past the moment the game went wrong and still clearly winning
    // for long enough — the points are back. Playing on to mate isn't the test.
    if (rematch && moveCount >= REMATCH_CONVERT_MOVES && result.attackerCp !== null && result.attackerCp >= STILL_WINNING_CP) {
      finishRound('converted');
      return;
    }

    if (!result.uci) { boardLocked = false; engine.enableUserMoves(); resumeClock(); return; }
    const from = result.uci.slice(0, 2);
    const to = result.uci.slice(2, 4);
    const promotion = result.uci.length >= 5 ? result.uci[4] : 'q';
    const defenderSan = playUciOnScratch(fenAtRequest, result.uci)?.san ?? '';
    const applied = engine.applyMoveToGame(from, to, promotion);
    if (!applied) { boardLocked = false; engine.enableUserMoves(); resumeClock(); return; }
    engine.syncBoard([from as any, to as any]);
    playMoveSound(fenAtRequest, from, to, promotion);
    roundHistory = [...roundHistory, { san: defenderSan, uci: result.uci }];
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
    // The losing move is the player's last one: still pending if it ended
    // the game itself (stalemate), otherwise already in the log.
    slipFen = outcome === 'blundered' ? pendingFenBefore ?? moveLog[moveLog.length - 1]?.fenBefore ?? null : null;

    if (retrying) {
      roundOutcome = outcome;
      lastRoundScore = 0;
      playSound(outcome === 'converted' ? 'success' : 'fail');
      isSuccess = outcome === 'converted';
      isFailed = outcome !== 'converted';
      phase = 'round-end';
      if (outcome === 'converted') engine.lockBoard();
      else enterAnalysisMode();
      return;
    }

    const score = currentConfig ? computeConvertRoundScore(
      outcome === 'converted' ? 'converted' : 'failed', elapsedMs, currentTimeLimitSecs,
    ) : 0;
    roundOutcome = outcome;
    lastRoundScore = score;
    roundEndCp = engine.getFen() !== roundHistoryFens[roundHistoryFens.length - 1] ? null
      : engine.isCheckmate() ? (engine.getFen().split(' ')[1] === 'w' ? -100000 : 100000)
      : engine.isStalemate() || engine.isDraw() ? 0
      : null;
    roundResults = [...roundResults, { type: currentType!, outcome, score }];
    totalScore += score;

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

    playSound(outcome === 'converted' ? 'success' : 'fail');
    if (packPlay) {
      packPlay = { ...packPlay, pack: savePackDrillResult(packPlay.pack, packPlay.drill.id, outcome === 'converted') };
      track('pack_drill_graded', { kind: 'convert', correct: outcome === 'converted' });
    } else if (score > 0) popScore(`+${score}`, { color: ciGame.accent, big: true });
    isSuccess = outcome === 'converted';
    isFailed = outcome !== 'converted';

    phase = 'round-end';
    // Any failure gets a free analysis board (see enterAnalysisMode) —
    // timeouts included, since "still winning, just ran out of
    // time/moves" is exactly the kind of thing worth looking at too, not
    // just outright blunders/mates.
    if (outcome === 'converted') {
      engine.lockBoard();
    } else {
      enterAnalysisMode();
    }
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
    if (!loaded || loaded.drill.kind !== 'convert') { await goto(loaded ? packDrillHref(loaded.drill) : '/pack', { replaceState: true }); return; }
    packPlay = loaded;
    await playPackRound();
  }

  async function playPackRound() {
    if (!packPlay) return;
    const d = packPlay.drill as ConvertDrill;
    // Pool drills keep their pool entry's own budget; the pack's copy only
    // carries the tighter /train cap.
    const poolId = d.id.startsWith('convert-') ? d.id.slice('convert-'.length) : null;
    const entry = poolId ? [...pool, ...extraPool].find((e) => String(e.id) === poolId) : undefined;
    let startCp = entry?.startCp ?? null;
    if (!entry && stockfish) {
      try { startCp = (await evalPosition(d.fen, stockfish, { movetimeMs: 400 })).whiteCp; } catch { /* no eval pill */ }
    }
    packRound = {
      fen: d.fen,
      preFen: d.preFen ?? null,
      openingUci: d.openingUci ?? null,
      playerColor: d.fen.split(' ')[1] === 'b' ? 'black' : 'white',
      startCp,
      timeLimitSecs: entry?.timeLimitSecs ?? GAME_DRILL_TIME_SECS,
      contentId: entry ? poolId : null,
      type: entry && entry.type in CONVERT_CONFIGS ? (entry.type as ConvertType) : null,
    };
    unlockAudio();
    roundIdx = 0;
    roundResults = [];
    totalScore = 0;
    phase = 'playing';
    await tick();
    startRound();
  }

  /** Next pack drill: in place when it's another Convert It drill, else its own mode. */
  async function nextPackStep() {
    if (!packPlay) return;
    const next = nextPackDrill(packPlay.pack);
    const href = nextPackHref(packPlay.pack);
    if (next?.kind !== 'convert') { await goto(href); return; }
    replaceState(href, {});
    packPlay = { pack: packPlay.pack, drill: next, number: packPlay.pack.drills.indexOf(next) + 1 };
    await playPackRound();
  }

  function endRun() {
    finalizeRun();
    if (focusCategory) {
      recordFocusModeResult(focusCategory, {
        mode: 'convert-it', correct: convertedCount, attempted: roundResults.length, score: totalScore,
      });
    }
    track('activation_completed', { kind: 'arcade', mode: 'convert-it', score: totalScore });
    phase = 'results';
  }

  function finalizeRun() {
    saveStat();
    if (totalScore > 0) submitScore();
  }

  function saveStat() {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('convert-it-stats');
    const st = raw ? JSON.parse(raw) : { runsPlayed: 0, bestScore: 0, roundsPlayed: 0, convertedCount: 0, byType: {} };
    st.runsPlayed = (st.runsPlayed ?? 0) + 1;
    const isBest = totalScore > (st.bestScore ?? 0);
    isNewBest = isBest && totalScore > 0;
    if (isBest) st.bestScore = totalScore;

    // Per-archetype conversion rate, so the stats page can show which
    // winning-position type (queen vs rook, rook endings, the exchange...)
    // the player actually converts, not just an aggregate best-run number.
    st.roundsPlayed = (st.roundsPlayed ?? 0) + roundResults.length;
    st.convertedCount = (st.convertedCount ?? 0) + roundResults.filter((r) => r.outcome === 'converted').length;
    st.byType = st.byType ?? {};
    for (const r of roundResults) {
      const bucket = st.byType[r.type] ?? { converted: 0, total: 0 };
      bucket.total += 1;
      if (r.outcome === 'converted') bucket.converted += 1;
      st.byType[r.type] = bucket;
    }

    localStorage.setItem('convert-it-stats', JSON.stringify(st));
    bestScore = st.bestScore;
    recordModeScore('convert-it', totalScore);
    const gain = Math.min(45, Math.round(totalScore / 12));
    if (gain > 0) addRatingGain(gain);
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
          mode: 'convert-it',
          username: get(userName),
          avatarPiece: get(avatarPiece),
          score: totalScore,
          accuracy: Math.round((convertedCount / ROUNDS) * 100),
          bestCombo: null,
          sessionToken,
        }),
      });
      reloadKey += 1;
      void checkRankUpAndNotify('convert-it');
    } catch { /* leaderboard submission should never break the game */ }
  }

  function outcomeLabel(o: RoundOutcome): string {
    if (o === 'converted') return 'Converted!';
    if (o === 'blundered') return 'The win slipped away';
    if (o === 'mated') return 'Checkmated';
    return 'Out of time';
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
  <meta name="description" content="You're up material in a won endgame. Convert it cleanly against Stockfish before the moves run out." />
  <meta property="og:title" content="Convert It — ConvertChess" />
  <meta property="og:description" content="You're up material in a won endgame. Convert it cleanly against Stockfish." />
</svelte:head>

<div class="page-container">
  {#if phase === 'lobby' && !packDrillId && !focusAutoPending}
    <GameIntro
      game={ciGame}
      rules={ciGame.rules}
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
        <span class="header-label">{packPlay ? `${packDrillChapter(packPlay.drill)} · Convert It` : packDrillId ? 'Your focus · Convert It' : 'Convert It'}</span>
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
          You're winning. Convert it against Stockfish before the clock runs
          out. The number by the board is your advantage in pawns.
        </p>

      {:else if phase === 'playing' || phase === 'round-end'}
        {#if roundReady}
          <div class="ci-tag-row">
            <div class="ci-type-tag" title={roundStartCp !== null ? "Your starting advantage, in pawns, by the engine's count" : currentConfig?.label ?? ''}>
              {#if roundStartCp !== null}
                {#if phase === 'round-end' && analysisMode}
                  <!-- The live eval bar next to the board tracks whatever
                       position you've navigated/played to in the analysis
                       sandbox — a different number from this one on
                       purpose. Unlabeled, "+4.4" here and "+2.5" on the bar
                       reads as a bug (an inconsistent eval) rather than
                       what it is: the round's starting advantage vs the
                       current line's eval. -->
                  Started at {formatStartedEval(roundStartCp * povSign, roundStartMateInN === null ? null : roundStartMateInN * povSign)}
                {:else}
                  Advantage {formatEvalBarCp(roundStartCp * povSign)}
                {/if}
              {:else}
                {currentConfig?.label ?? "You're winning"}
              {/if}
            </div>
            <span class="ci-move-count">{rematch ? `Keep the win: ${Math.min(moveCount, REMATCH_CONVERT_MOVES)} / ${REMATCH_CONVERT_MOVES}` : `Move ${moveCount}`}</span>
          </div>
        {/if}

        {#if phase === 'playing'}
          <div class="ci-clock-hero">
            <svg class="ci-clock-icon" class:ci-timer-warning={timeRemainingSecs <= 20} class:ci-timer-critical={timeRemainingSecs <= 8} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3.2 3.2" />
              <path d="M12 2.5v1.2M12 20.3v1.2M2.5 12h1.2M20.3 12h1.2" />
            </svg>
            <div class="ci-clock-time" class:ci-timer-warning={timeRemainingSecs <= 20} class:ci-timer-critical={timeRemainingSecs <= 8}>
              {timeRemainingSecs}s
            </div>
            <div class="ci-clock-track">
              <div
                class="ci-clock-fill"
                class:ci-timer-warning={timeRemainingSecs <= 20}
                class:ci-timer-critical={timeRemainingSecs <= 8}
                style="width: {clockPct}%"
              ></div>
            </div>
            {#if boardLocked}
              <div class="ci-thinking">{awaitingOpeningMove ? `${roundPlayerColor === 'white' ? 'Black' : 'White'} moves first…` : 'Stockfish is defending…'}</div>
            {/if}
          </div>
        {:else if phase === 'round-end' && roundReady}
          {#if rematch && packPlay}
            <RematchVerdict drill={packPlay.drill} won={roundOutcome === 'converted'} firstSan={roundHistory[0]?.san ?? null} practice={retrying} />
          {:else}
          <div class="ci-outcome" class:good={roundOutcome === 'converted'} class:bad={roundOutcome !== 'converted'}>
            {outcomeLabel(roundOutcome!)}
          </div>
          {/if}
          {#if rematch}
            <!-- RematchVerdict says what happened. -->
          {:else if roundOutcome === 'timeout'}
            <p class="ci-slip">Still winning, just didn't finish in time.</p>
          {:else if roundOutcome === 'mated'}
            <p class="ci-slip">The defender turned it around. Step back through the game to find the moment.</p>
          {:else if roundOutcome === 'blundered'}
            <p class="ci-slip">You let the advantage go. See why here.</p>
          {/if}
          {#if analysisMode}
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
              <p class="ci-analysis-hint">Move either side to test another line.</p>
              {#if lichessUrl}
                <LichessButton href={lichessUrl} />
              {/if}
            </div>
          {/if}
          {#if packPlay && !rematch && packGameMoveNote(packPlay.drill)}
            <p class="ci-slip">{packGameMoveNote(packPlay.drill)}</p>
          {/if}
          {#if retrying && !rematch}
            <p class="ci-round-note">{roundOutcome === 'converted' ? 'Converted on the retry.' : ''} Retries are practice: no points.</p>
          {:else if !packPlay}
            {#if roundOutcome === 'converted'}
              <div class="ci-round-score">+{lastRoundScore} <span>pts</span></div>
            {:else}
              <p class="ci-round-note">No points: only converted rounds score.</p>
            {/if}
          {/if}
          {#if roundOutcome === 'blundered' && slipFen && timeRemainingSecs > 0}
            <button class="ci-secondary" on:click={retryFromSlip}>Retry</button>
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
      game={ciGame}
      title="{convertedCount} of {ROUNDS} converted"
      subtitle="{totalScore} total points"
      newBest={isNewBest}
      stats={[
        { label: 'Score', value: String(totalScore), sub: 'total points' },
        { label: 'Best', value: String(bestScore), sub: 'personal best' },
        { label: 'Converted', value: `${convertedCount}/${ROUNDS}`, sub: 'rounds' },
        { label: 'Rounds', value: String(roundResults.length), sub: 'played' },
      ]}
      primaryLabel={focusNextHref ? 'Continue to Hold the Draw' : 'Play again'}
      primaryLoading={focusNextHref ? false : startingRun}
      backHref={focusCategory ? '/pack' : '/#practice'}
      backLabel={focusCategory ? 'Back to your focus' : 'Back to training area'}
      shareText={`I converted ${convertedCount}/${ROUNDS} in Convert It on ConvertChess — ${totalScore} points. Beat it:`}
      sharePath="/convert-it"
      on:primary={() => focusNextHref ? goto(focusNextHref) : startRun()}
    >
      <svelte:fragment slot="extra">
        <div class="ci-result-table">
          {#each roundResults as r, i}
            <div class="ci-result-row">
              <span class="ci-rr-idx">{i + 1}</span>
              <span class="ci-rr-type">{CONVERT_CONFIGS[r.type].label}</span>
              <span class="ci-rr-outcome" class:good={r.outcome === 'converted'} class:bad={r.outcome !== 'converted'}>
                {outcomeLabel(r.outcome)}
              </span>
              <span class="ci-rr-score">+{r.score}</span>
            </div>
          {/each}
        </div>
        <ArcadeLeaderboard mode="convert-it" accent={ciGame.accent} {reloadKey} />
      </svelte:fragment>
    </GameResult>
  {/if}
</div>

<style>
  .page-container { min-height: 100vh; background: #0a0a09; display: flex; flex-direction: column; }
  .arena-grid { margin: auto; display: grid; grid-template-columns: auto 380px; background: #262421; border-radius: 4px; overflow: hidden; }
  .arena-board-container { position: relative; background: #161512; width: 85vh; height: 85vh; display: flex; align-items: center; justify-content: center; padding: 30px 24px; }
  /* Bar and board are one visual unit — stretched to the same height by
     the row, sitting flush with a deliberate gap, instead of the bar
     floating on top of the container as a separate absolutely-positioned
     afterthought. */
  .ci-board-row { display: flex; align-items: stretch; justify-content: center; gap: 14px; width: 100%; height: 100%; }
  .board-wrapper { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; justify-content: center; }
  .board-square { position: relative; aspect-ratio: 1/1; width: 100%; max-height: 100%; }
  .board-el { width: 100%; height: 100%; }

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

  .arena-panel { padding: 20px; display: flex; flex-direction: column; gap: 12px; font-family: 'Inter', sans-serif; }
  .panel-top { display: flex; align-items: center; justify-content: space-between; padding-bottom: 12px; border-bottom: 1px solid #1e1e1c; }
  .header-label { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #fb923c; }
  .ci-round-tag { font-size: 0.75rem; color: #888; font-weight: 700; }

  .ci-intro { font-size: 0.88rem; color: #b4b4bd; line-height: 1.5; }

  .ci-tag-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .ci-type-tag { display: inline-block; padding: 4px 10px; border-radius: 20px; background: rgba(251,146,60,0.12); border: 1px solid rgba(251,146,60,0.3); color: #fb923c; font-size: 0.75rem; font-weight: 800; width: fit-content; font-variant-numeric: tabular-nums; }
  .ci-move-count { font-size: 0.8rem; color: #9a978f; }

  /* The clock is the thing that actually ends the round unexpectedly, and
     it used to be a small "33s" tucked next to the move counter — easy to
     miss until it was nearly too late. It's now the dominant thing in the
     panel while a round is live, filling the space that otherwise sits
     empty once the intro copy and move/eval tag are done. */
  .ci-clock-hero { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; min-height: 0; }
  .ci-clock-icon { width: 44px; height: 44px; color: #5a584f; transition: color 0.2s; }
  .ci-clock-time { font-size: 4.6rem; font-weight: 900; color: #e8e6df; font-variant-numeric: tabular-nums; line-height: 1; transition: color 0.2s; }
  .ci-clock-track { width: 78%; height: 8px; border-radius: 999px; background: #1e1e1c; overflow: hidden; flex-shrink: 0; }
  .ci-clock-fill { height: 100%; width: 100%; border-radius: 999px; background: #fb923c; transition: width 0.2s linear, background 0.2s; }
  .ci-clock-icon.ci-timer-warning, .ci-clock-time.ci-timer-warning { color: #f5c542; }
  .ci-clock-icon.ci-timer-critical, .ci-clock-time.ci-timer-critical { color: #ef4444; }
  .ci-clock-fill.ci-timer-warning { background: #f5c542; }
  .ci-clock-fill.ci-timer-critical { background: #ef4444; }
  .ci-thinking { font-size: 0.85rem; color: #888; font-style: italic; }

  .ci-outcome { font-size: 1.4rem; font-weight: 900; text-align: center; }
  .ci-outcome.good { color: #44cc44; }
  .ci-outcome.bad { color: #ef4444; }
  .ci-slip { font-size: 0.8rem; color: #9a978f; text-align: center; margin: 6px 0 0; }

  .ci-seq-controls { display: flex; flex-direction: column; align-items: center; gap: 8px; margin-top: 10px; }
  .ci-seq-nav { display: flex; align-items: center; gap: 10px; background: #161614; border: 1px solid #2a2a28; border-radius: 8px; padding: 8px 12px; }
  .ci-seq-btn { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 6px; background: #222; border: 1px solid #333; color: #aaa; cursor: pointer; transition: background 0.15s, color 0.15s; flex-shrink: 0; }
  .ci-seq-btn:hover:not(:disabled) { background: #333; color: #fff; }
  .ci-seq-btn:disabled { opacity: 0.3; cursor: default; }
  .ci-seq-label { font-size: 0.8rem; color: #888; min-width: 160px; text-align: center; white-space: nowrap; }
  .ci-seq-label strong { color: #ddd; }
  .ci-analysis-hint { font-size: 0.76rem; color: #7a776f; text-align: center; margin: 0; }

  .ci-round-note { text-align: center; font-size: 0.8rem; color: #9a978f; margin: 8px 0 0; }
  .ci-secondary { margin-top: 10px; padding: 10px 14px; border-radius: 10px; border: 1px solid #fb923c66; background: none; color: #fdba74; font-weight: 800; font-size: 0.88rem; cursor: pointer; }
  .ci-secondary:hover { background: #fb923c14; }
  .ci-round-score { text-align: center; font-size: 2rem; font-weight: 900; color: #fb923c; margin-top: 8px; }
  .ci-round-score span { font-size: 0.9rem; color: #9a978f; }
  .ci-spacer { flex: 1; min-height: 8px; }

  .ci-primary { padding: 12px 16px; border-radius: 10px; border: none; cursor: pointer; background: #fb923c; color: #1a0f00; font-weight: 800; font-size: 0.95rem; }
  .ci-result-table { display: flex; flex-direction: column; gap: 6px; }
  .ci-result-row { display: grid; grid-template-columns: 20px 1fr auto auto; gap: 8px; align-items: center; padding: 6px 8px; border-radius: 8px; background: #17160f; font-size: 0.8rem; }
  .ci-rr-idx { color: #666; }
  .ci-rr-type { color: #e8e6df; font-weight: 700; }
  .ci-rr-outcome.good { color: #44cc44; }
  .ci-rr-outcome.bad { color: #ef4444; }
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
    .arena-panel:not(.round-end-panel) .ci-clock-icon { width: 32px; height: 32px; }
    .arena-panel:not(.round-end-panel) .ci-clock-time { font-size: 3.2rem; }
    .arena-panel:not(.round-end-panel) .ci-clock-track { height: 6px; }
    .arena-panel.round-end-panel {
      padding: 9px 12px;
      gap: 5px;
      overflow-y: hidden;
    }
    .round-end-panel .panel-top { display: none; }
    .round-end-panel .ci-type-tag { padding: 2px 7px; font-size: 0.66rem; }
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
  .pack-source { margin: 0 0 10px; color: #8f8c85; font-size: 0.8rem; line-height: 1.4; }
  .pack-source a { margin-left: 4px; color: #72f495; font-weight: 700; text-decoration: none; }
  .pack-source a:hover { text-decoration: underline; }
  /* Phones keep the board as big as the mode's own; the source line waits for the result. */
  @media (max-width: 640px) { .pack-source-playing { display: none; } }
</style>
