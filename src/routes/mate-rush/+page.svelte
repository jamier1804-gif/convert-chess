<script lang="ts">
  import { localYmd } from '$lib/journey/rewards';
  import { onMount, onDestroy, tick } from 'svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { getSharedStockfish } from '$lib/engine/sharedStockfish';
  import type { StockfishClient } from '$lib/engine/stockfishClient';
  import { getTablebaseAll, type TablebaseCategory } from '$lib/engine/tablebase';
  import { chooseHumanMove, requestHumanProbabilities } from '$lib/engine/humanMove';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { Chess } from 'chess.js';
  import { boardTheme, pieceSet } from '$lib/stores/progress';
  import { evalPosition, type PositionEvalResult } from '$lib/engine/convertDefense';
  import { recordModeScore } from '$lib/skill/history';
  import { markArcadeRunPlayed, requestArcadeRun } from '$lib/arcadeSession';
  import { countStepOnce } from '$lib/funnelCount';
  import type { MateRushLog } from '$lib/arcade/runLog';
  import { track } from '$lib/analytics';
  import { recordSkillAttempt } from '$lib/skill/record';
  import { classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
  import { MATE_CONCEPT } from '$lib/endgame/concepts';
  import { celebratePersonalBest } from '$lib/confetti';
  import { checkRankUpAndNotify } from '$lib/utils/rankUp';
  import { popScore } from '$lib/juice';
  import { feelAfterRound, freshFeel, playFeel, type FeelState } from '$lib/arcadeFeel';
  import GameIntro from '$lib/components/GameIntro.svelte';
  import ArcadeLeaderboard from '$lib/components/ArcadeLeaderboard.svelte';
  import GameResult from '$lib/components/GameResult.svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import { weakestRunGroup } from '$lib/runInsight';
  import {
    ENDGAME_CONFIGS,
    buildLevelPlan,
    roundTimeLimitSecs,
    generateEndgamePosition,
    computeRoundScore,
    type EndgameType,
    type DefenderPiece,
    type RoundOutcome,
  } from '$lib/endgame/generate';
  import { goto } from '$app/navigation';
  import { CLEAR_RULES, ladderHref, ladderLabel, recordLadderRun, type LadderLevel, type LadderVerdict } from '$lib/arcade/ladder';
  import { runLadderLevel } from '$lib/arcade/ladderAccess';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/styles/board-theme.css';

  const mrGame = GAME_BY_KEY['mate-rush'];

  // A run is played at one ladder level: mate every king to clear it.
  const ROUNDS = CLEAR_RULES['mate-rush'].rounds;
  let ladderLevel: LadderLevel = 1000;
  let ladderVerdict: LadderVerdict | null = null;
  // Stockfish is only the fallback when the online tablebase is unavailable.
  // Keep its search short so that fallback still feels snappy in a speedrun.
  const BOT_MOVETIME_MS = 100;
  const DEFENDER_PIECE_LABEL: Record<DefenderPiece, string> = { n: 'knight', b: 'bishop', r: 'rook' };

  type Phase = 'lobby' | 'playing' | 'round-end' | 'results' | 'review';
  let phase: Phase = 'lobby';

  interface RoundResult {
    type: EndgameType;
    defenderPiece: DefenderPiece | null;
    outcome: RoundOutcome;
    elapsedMs: number;
    moveCount: number;
    score: number;
    // The round as played, for the review board: fens[0] is the start,
    // fens[i + 1] the position after history[i].
    history: HistoryMove[];
    fens: string[];
  }
  interface HistoryMove { san: string; uci: string; }

  const engine = createTrainerEngine();
  let boardEl: HTMLDivElement | null = null;
  let panelEl: HTMLDivElement | null = null;
  let stockfish: StockfishClient | null = null;
  let engineReady = false;

  async function resetPanelScroll() {
    await tick();
    if (panelEl) panelEl.scrollTop = 0;
  }

  $: if (phase === 'round-end') void resetPanelScroll();

  let roundIdx = 0;
  let roundPlan: { type: EndgameType; defenderPiece: DefenderPiece | null }[] = [];
  let roundResults: RoundResult[] = [];
  let totalScore = 0;
  // Combo and the "beat your best" line; visual only, never part of the score.
  let feel: FeelState = freshFeel();
  let bestAtStart = 0;
  let bestScore = 0;
  let isNewBest = false;
  $: matedCount = roundResults.filter((r) => r.outcome === 'mated').length;
  $: mateWeakSpot = weakestRunGroup(
    roundResults,
    (r) => r.defenderPiece ? 'defended' : r.type,
    (r) => r.outcome === 'mated',
    (key) => key === 'defended' ? 'Defended mates' : ENDGAME_CONFIGS[key as EndgameType].label,
  );
  let sessionToken: string | null = null;
  let startingRun = false; // true while the quota check on startRun() is in flight
  let reloadKey = 0;

  let currentType: EndgameType | null = null;
  let currentDefenderPiece: DefenderPiece | null = null;
  let moveCount = 0;
  let roundStartMs = 0;
  const READ_GRACE_MS = 1000;
  let elapsedMs = 0;
  let boardLocked = false;
  let awaitingOpeningMove = false;
  let roundOutcome: RoundOutcome | null = null;
  let lastRoundScore = 0;
  let roundHistory: HistoryMove[] = [];
  let roundFens: string[] = [];
  let roundContentId = '';
  let roundCategory: EndgameCategory | null = null;

  let liveTimer: ReturnType<typeof setInterval> | undefined;
  let botThinkStartMs = 0;
  let roundSeq = 0;

  $: currentConfig = currentType ? ENDGAME_CONFIGS[currentType] : null;

  onMount(async () => {
    // The intro shows the level this run will be played at.
    void runLadderLevel('mate-rush', new URLSearchParams(location.search)).then((level) => { if (phase === 'lobby') ladderLevel = level; });
    try {
      const raw = localStorage.getItem('mate-rush-stats');
      if (raw) bestScore = JSON.parse(raw).bestScore ?? 0;
    } catch { /* ignore */ }

    const shared = getSharedStockfish();
    stockfish = shared.client;
    shared.ready.then(() => { engineReady = true; }).catch(() => { /* stays disabled */ });

    await tick();
    if (boardEl) engine.mount(boardEl, (orig, dest) => onUserMove(orig, dest));
  });

  onDestroy(() => {
    clearInterval(liveTimer);
    // Leaving mid-run (nav away, browser back, tab close) shouldn't lose
    // whatever rounds were already completed — bank them now. Guarded so a
    // run that already finished normally (phase is 'results') never
    // double-saves.
    if ((phase === 'playing' || phase === 'round-end') && roundResults.length > 0) {
      finalizeRun();
    }
    engine.destroy();
    // Don't destroy the shared worker — it's reused by other routes and
    // stays warm across navigation.
  });

  $: roundLimitMs = currentType ? roundTimeLimitSecs(currentType, currentDefenderPiece) * 1000 : Infinity;
  $: remainingSecs = Math.max(0, (roundLimitMs - elapsedMs) / 1000);

  function clearLiveTimer() {
    if (liveTimer) clearInterval(liveTimer);
    liveTimer = undefined;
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
    const access = await markArcadeRunPlayed('mate-rush');
    if (access.token) sessionToken = access.token;
  }
  let autoStartTried = false;
  $: if (engineReady && phase === 'lobby' && !autoStartTried) {
    autoStartTried = true;
    void startRun();
  }

  async function startRun(): Promise<boolean> {
    if (!engineReady) return false;
    unlockAudio();
    sessionToken = null;

    startingRun = true;
    try {
      const access = await requestArcadeRun('mate-rush', {}, { chargeOnPlay: true });
      if (!access.allowed) return false;
      sessionToken = access.token;
      runCharged = false;
    } finally {
      startingRun = false;
    }

    ladderVerdict = null;
    ladderLevel = await runLadderLevel('mate-rush', new URLSearchParams(location.search));
    roundPlan = buildLevelPlan(ladderLevel, ROUNDS);
    roundIdx = 0;
    savedRoundCount = 0;
    runStatStarted = false;
    historyPointSaved = false;
    bestRunWasImproved = false;
    roundResults = [];
    totalScore = 0;
    feel = freshFeel();
    bestAtStart = bestScore;
    phase = 'playing';
    await tick();
    await startRound();
    return true;
  }

  async function startRound() {
    clearLiveTimer();
    const roundToken = ++roundSeq;

    currentType = roundPlan[roundIdx].type;
    currentDefenderPiece = roundPlan[roundIdx].defenderPiece;
    const { fen, playerColor } = generateEndgamePosition(currentType, currentDefenderPiece);
    let hash = 2166136261;
    for (let i = 0; i < fen.length; i++) hash = Math.imul(hash ^ fen.charCodeAt(i), 16777619);
    roundContentId = `${currentType}-${currentDefenderPiece ?? 'none'}-${(hash >>> 0).toString(36)}`;
    engine.cancelPremove(); // drop any premove left over from the previous round
    const preFenParts = fen.split(' ');
    preFenParts[1] = playerColor === 'white' ? 'b' : 'w';
    const preFen = preFenParts.join(' ');
    engine.loadFen(preFen);
    engine.setOrientation(playerColor);
    engine.syncBoard();
    engine.lockBoard();

    moveCount = 0;
    roundOutcome = null;
    roundHistory = [];
    roundFens = [];
    boardLocked = true;
    awaitingOpeningMove = true;

    // Show the opponent creating the puzzle before handing over control.
    // Prefer a tablebase-verified reply that preserves the player's win.
    let openingApplied = false;
    try {
      const tablebase = await getTablebaseAll(preFen);
      if (roundSeq !== roundToken || phase !== 'playing') return;
      const verified = tablebase?.moves.filter((move) => playerStillHasForcedWin(move.category, true) === true) ?? [];
      let openingUci: string | null = verified[Math.floor(Math.random() * verified.length)]?.uci ?? null;

      if (!openingUci) {
        const scratch = new Chess(preFen);
        const quietMoves = scratch.moves({ verbose: true }).filter((move) => {
          if (move.captured) return false;
          const child = new Chess(preFen);
          child.move({ from: move.from, to: move.to, promotion: move.promotion ?? 'q' });
          return !child.isGameOver() && whiteHasMatingPiece(child.fen());
        });
        const fallback = quietMoves[Math.floor(Math.random() * quietMoves.length)];
        openingUci = fallback ? `${fallback.from}${fallback.to}${fallback.promotion ?? ''}` : null;
      }

      if (openingUci) {
        await new Promise((resolve) => setTimeout(resolve, 240));
        if (roundSeq !== roundToken || phase !== 'playing') return;
        const from = openingUci.slice(0, 2);
        const to = openingUci.slice(2, 4);
        const promotion = openingUci[4] ?? 'q';
        if (engine.applyMoveToGame(from, to, promotion) && !engine.isGameOver()) {
          engine.syncBoard([from as any, to as any]);
          playMoveSound(preFen, from, to, promotion);
          openingApplied = true;
          await new Promise((resolve) => setTimeout(resolve, 420));
        }
      }
    } catch { /* fall through to the generated player-to-move position */ }

    if (roundSeq !== roundToken || phase !== 'playing') return;
    if (!openingApplied) {
      engine.loadFen(fen);
      engine.syncBoard();
    }

    roundCategory = classifyEndgame(engine.getFen());
    roundFens = [engine.getFen()];
    awaitingOpeningMove = false;
    boardLocked = false;
    engine.enableUserMoves();
    // A moment to read the position before the clock moves.
    roundStartMs = Date.now() + READ_GRACE_MS;
    elapsedMs = 0;
    liveTimer = setInterval(tickClock, 100);
  }

  function sanFor(fen: string, from: string, to: string): string {
    try { return new Chess(fen).move({ from, to, promotion: 'q' })?.san ?? ''; } catch { return ''; }
  }

  function onUserMove(orig: string, dest: string) {
    void chargeRunOnFirstMove();
    if (phase === 'review') { onAnalysisMove(orig, dest); return; }
    if (phase !== 'playing' || boardLocked || !currentConfig) return;

    const fenBefore = engine.getFen();
    const san = sanFor(fenBefore, orig, dest);
    const ok = engine.applyMoveToGame(orig, dest);
    if (!ok) return;
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(fenBefore, orig, dest);
    moveCount += 1;
    roundHistory = [...roundHistory, { san, uci: orig + dest }];
    roundFens = [...roundFens, engine.getFen()];

    if (engine.isCheckmate()) {
      finishRound('mated');
      return;
    }
    if (engine.isStalemate()) {
      finishRound('stalemate');
      return;
    }
    if (engine.isDraw()) {
      finishRound('drawn');
      return;
    }
    if (moveCount >= currentConfig.moveCap) {
      finishRound('capped');
      return;
    }

    boardLocked = true;
    engine.lockBoard();
    // The clock pauses for the whole "bot's turn" window — Stockfish's own
    // fixed-time search (BOT_MOVETIME_MS, see $lib/engine/stockfishClient)
    // — so engine latency never eats into the player's time. Resumed in
    // playBotMove once the search returns.
    clearLiveTimer();
    botThinkStartMs = Date.now();
    playBotMove();
  }

  function resumeClockAfterBotThink() {
    roundStartMs += Date.now() - botThinkStartMs;
    elapsedMs = Math.max(0, Date.now() - roundStartMs);
    liveTimer = setInterval(tickClock, 100);
  }

  /** The round's clock counts down: out of time is a lost round. */
  function tickClock() {
    elapsedMs = Math.max(0, Date.now() - roundStartMs);
    if (phase === 'playing' && !boardLocked && elapsedMs >= roundLimitMs) finishRound('capped');
  }

  // Tablebase categories are always from the side-to-move's point of view.
  // Before the bot moves, a forced player win therefore appears as a loss
  // for Black. After the bot moves it appears as a win for White.
  function playerStillHasForcedWin(category: TablebaseCategory, playerToMove: boolean): boolean | null {
    if (category === 'unknown') return null;
    const sideToMoveWins = category === 'win'
      || category === 'syzygy-win'
      || category === 'maybe-win'
      || category === 'cursed-win';
    const sideToMoveLoses = category === 'loss'
      || category === 'syzygy-loss'
      || category === 'maybe-loss'
      || category === 'blessed-loss';
    return playerToMove ? sideToMoveWins : sideToMoveLoses;
  }

  function whiteHasMatingPiece(fen: string): boolean {
    const board = fen.split(' ')[0] ?? '';
    return board.includes('Q') || board.includes('R');
  }

  async function playBotMove() {
    if (!stockfish) return;
    const fenAtRequest = engine.getFen();
    // Ask Maia alongside the tablebase; it only matters when moves tie.
    const humanProbabilities = requestHumanProbabilities(fenAtRequest);

    // The tablebase both chooses the best defence and tells us whether the
    // player's last move preserved a forced win. This matters in defended
    // rounds: losing a mating piece can make the position drawn or lost even
    // though normal chess play could continue for many more moves.
    const tablebase = await getTablebaseAll(fenAtRequest);
    if (phase !== 'playing' || engine.getFen() !== fenAtRequest) return;

    const beforeBotVerdict = tablebase
      ? playerStillHasForcedWin(tablebase.category, false)
      : null;
    if (beforeBotVerdict === false || !whiteHasMatingPiece(fenAtRequest)) {
      // The round ends before the reply is played, but the review should
      // still show the move that punishes the slip — record it off-board.
      const reply = tablebase?.moves?.[0]?.uci;
      if (reply) {
        const scratch = new Chess(fenAtRequest);
        try {
          const mv = scratch.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] ?? 'q' });
          if (mv) {
            roundHistory = [...roundHistory, { san: mv.san, uci: reply }];
            roundFens = [...roundFens, scratch.fen()];
          }
        } catch { /* review just ends on the player's move */ }
      }
      resumeClockAfterBotThink();
      finishRound('drawn');
      return;
    }

    // The defence stays perfect: only moves exactly as good as the best
    // (same result, same distances to zeroing and to mate, which is what the
    // run verifier checks). When several tie, the bot plays the one a human
    // at the player's rating would (Maia).
    const bestDefence = tablebase?.moves?.[0];
    const equallyBest = bestDefence && bestDefence.dtm != null
      ? tablebase!.moves.filter((m) => m.category === bestDefence.category && m.dtz === bestDefence.dtz && m.dtm === bestDefence.dtm).map((m) => m.uci)
      : [];
    let uci = bestDefence?.uci ?? null;
    if (equallyBest.length > 1) {
      uci = (await chooseHumanMove(fenAtRequest, equallyBest, humanProbabilities)) ?? uci;
      if (phase !== 'playing' || engine.getFen() !== fenAtRequest) return;
    }
    const afterBotCategory = bestDefence?.category ?? null;

    if (!uci) {
      let result;
      try {
        result = await stockfish.getBestMove(fenAtRequest, { movetimeMs: BOT_MOVETIME_MS });
      } catch {
        // Engine hiccup (or its own safety timeout) — never leave the board
        // locked forever.
        if (phase === 'playing' && engine.getFen() === fenAtRequest) {
          resumeClockAfterBotThink();
          boardLocked = false;
          engine.enableUserMoves();
        }
        return;
      }
      // The round may have ended (or a new one started) while the search
      // was in flight — don't apply a stale reply on top of a different position.
      if (phase !== 'playing' || engine.getFen() !== fenAtRequest) return;
      uci = result.uci || null;
    }

    resumeClockAfterBotThink();
    if (!uci) {
      // Bot has no legal move — a stalemate delivered by the player's last move.
      finishRound('stalemate');
      return;
    }
    const from = uci.slice(0, 2);
    const to = uci.slice(2, 4);
    const fenBefore = engine.getFen();
    const botSan = sanFor(fenBefore, from, to);
    const applied = engine.applyMoveToGame(from, to);
    if (!applied) {
      // A malformed/stale engine reply should never leave the board
      // soft-locked (game state still on the bot's turn, but nothing left
      // to advance it) — hand control back to the player instead.
      boardLocked = false;
      engine.enableUserMoves();
      return;
    }
    engine.syncBoard([from as any, to as any]);
    playMoveSound(fenBefore, from, to);
    roundHistory = [...roundHistory, { san: botSan, uci }];
    roundFens = [...roundFens, engine.getFen()];

    // The bot's best defensive move may be to grab an undefended piece —
    // a completely legitimate escape if it kills the forced win. The child
    // category is already part of the root tablebase response, so this check
    // adds no extra request or delay.
    const afterBotVerdict = afterBotCategory
      ? playerStillHasForcedWin(afterBotCategory, true)
      : null;
    if (engine.isDraw() || afterBotVerdict === false || !whiteHasMatingPiece(engine.getFen())) {
      finishRound('drawn');
      return;
    }

    boardLocked = false;
    engine.enableUserMoves();
    tryPlayQueuedPremove();
  }

  // If the player queued a premove while the bot was thinking, play it now
  // through the exact same path as a live move. We validate legality
  // ourselves (against the fresh post-bot-move position) rather than
  // trusting chessground's own playPremove(), since our premove visual
  // overlay (see $lib/trainer/engine.ts) already relocates the on-screen
  // piece to `dest`, which would make chessground's own check see no
  // piece left at `orig` and silently drop it.
  function tryPlayQueuedPremove() {
    const queued = engine.getQueuedPremove();
    if (!queued) return;
    const isLegal = engine.legalMoves().some((m) => m.from === queued.orig && m.to === queued.dest);
    engine.cancelPremove();
    if (isLegal) onUserMove(queued.orig, queued.dest);
  }

  function finishRound(outcome: RoundOutcome) {
    clearLiveTimer();
    const finalElapsed = Math.max(0, Date.now() - roundStartMs);
    elapsedMs = finalElapsed;
    engine.lockBoard();
    engine.cancelPremove();

    const score = currentConfig ? computeRoundScore(currentConfig, outcome, finalElapsed, moveCount) : 0;
    roundOutcome = outcome;
    lastRoundScore = score;
    roundResults = [
      ...roundResults,
      {
        type: currentType!, defenderPiece: currentDefenderPiece, outcome, elapsedMs: finalElapsed, moveCount, score,
        history: roundHistory, fens: roundFens,
      },
    ];
    totalScore += score;
    const feelNext = feelAfterRound(feel, { won: outcome === 'mated', score: totalScore, bestAtStart });
    feel = feelNext.state;
    playFeel(feelNext.pops);
    saveStat(); // Incrementally persist completed rounds so reloads do not lose them.

    if (roundContentId && roundCategory) {
      recordSkillAttempt({
        gameKey: 'mate-rush',
        contentId: roundContentId,
        answer: outcome === 'mated',
        correct: outcome === 'mated',
        category: roundCategory,
        concept: currentType ? MATE_CONCEPT[currentType] : null,
        responseMs: finalElapsed,
      });
    }

    playSound(outcome === 'mated' ? 'success' : 'fail');
    if (score > 0) popScore(`+${score}`, { color: mrGame.accent, big: score >= 90 });

    phase = 'round-end';
  }

  function nextRound() {
    if (roundIdx + 1 >= ROUNDS) { endRun(); return; }
    roundIdx += 1;
    phase = 'playing';
    void startRound();
  }

  /** Picked on the intro card: play that level instead. */
  async function pickLevel(event: CustomEvent<LadderLevel>) {
    ladderLevel = event.detail;
    await goto(ladderHref('mate-rush', event.detail), { replaceState: true, noScroll: true, keepFocus: true });
  }

  function endRun() {
    finalizeRun();
    ladderVerdict = recordLadderRun('mate-rush', ladderLevel, matedCount);
    track('activation_completed', { kind: 'arcade', mode: 'mate-rush', score: totalScore });
    phase = 'results';
  }

  // Shared by a normal full-run finish (endRun) and an early exit
  // (onDestroy, below) — banks whatever rounds were actually completed.
  // Only completed rounds ever reach totalScore/roundResults (a round in
  // progress hasn't finished, so it never contributed), so this never
  // credits an unfinished round.
  function finalizeRun() {
    saveStat(true);
    if (totalScore > 0) submitScore();
  }

  // The profile must reflect each completed round even if the player closes
  // the tab before finishing all rounds. Do not recount previously saved
  // rounds on a later checkpoint or the normal end-of-run save.
  let savedRoundCount = 0;
  let runStatStarted = false;
  let historyPointSaved = false;
  let bestRunWasImproved = false;

  function saveStat(final = false) {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('mate-rush-stats');
    const st = raw ? JSON.parse(raw) : { runsPlayed: 0, bestScore: 0, roundsPlayed: 0, matedCount: 0, byType: {} };
    const newRounds = roundResults.slice(savedRoundCount);
    if (newRounds.length && !runStatStarted) {
      st.runsPlayed = (st.runsPlayed ?? 0) + 1;
      runStatStarted = true;
    }
    const isBest = totalScore > (st.bestScore ?? 0);
    bestRunWasImproved ||= isBest && totalScore > 0;
    isNewBest = bestRunWasImproved;
    if (isBest) st.bestScore = totalScore;

    // Per-archetype mate rate, so the stats page can show which endgame
    // (K+Q, K+R, K+2R, K+R+Q) is actually giving the player trouble, not
    // just an aggregate best-run number.
    st.roundsPlayed = (st.roundsPlayed ?? 0) + newRounds.length;
    st.matedCount = (st.matedCount ?? 0) + newRounds.filter((r) => r.outcome === 'mated').length;
    st.byType = st.byType ?? {};
    for (const r of newRounds) {
      const bucket = st.byType[r.type] ?? { mated: 0, total: 0 };
      bucket.total += 1;
      if (r.outcome === 'mated') bucket.mated += 1;
      st.byType[r.type] = bucket;
    }

    localStorage.setItem('mate-rush-stats', JSON.stringify(st));
    savedRoundCount = roundResults.length;
    bestScore = st.bestScore;
    if (final && !historyPointSaved && runStatStarted) {
      historyPointSaved = true;
      recordModeScore('mate-rush', totalScore);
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
          mode: 'mate-rush',
          sessionToken,
          // The player's own date, so a finished run counts towards their training streak.
          localDate: localYmd(),
          log: {
            rounds: roundResults.map((r) => ({ fen: r.fens[0], moves: r.history.map((m) => m.uci), elapsedMs: r.elapsedMs })),
          } satisfies MateRushLog,
        }),
      });
      reloadKey += 1;
      void checkRankUpAndNotify('mate-rush');
    } catch {
      // fail silently — leaderboard submission should never break the game
    }
  }

  // ── Review: step through a finished round with engine analysis ──────
  // Same idea as Convert It's analysis board: the real game as played, an
  // eval for every position, badges on your moves, and both sides movable
  // to try other lines. Every position here is winning, so moves are graded
  // by how much longer they make the mate, not by a pawn score.
  type MoveQuality = 'blunder' | 'mistake' | 'inaccuracy' | 'good' | 'best';
  interface MoveAnnotation { origin: string; dest: string; quality: MoveQuality; bestUci: string | null }
  const QUALITY_LABEL: Record<MoveQuality, string> = {
    best: 'Best move',
    good: 'Good move',
    inaccuracy: 'Inaccuracy: a slower mate',
    mistake: 'Mistake: a much slower mate',
    blunder: 'Blunder: the mate is gone',
  };

  let reviewIdx: number | null = null;
  let reviewRound: RoundResult | null = null;
  let analysisFens: string[] = [];
  let analysisSans: string[] = [];
  let analysisIndex = 0;
  let analysisEval: PositionEvalResult | null = null;
  let analysisEvalPending = false;
  let analysisEvalToken = 0;
  let moveAnnotations: (MoveAnnotation | null)[] = [];
  let annotationToken = 0;
  const evalCache = new Map<string, PositionEvalResult>();

  $: currentAnnotation = phase === 'review' ? annotationAt(analysisIndex, moveAnnotations, analysisSans) : null;
  $: if (phase === 'review') showAnnotation(currentAnnotation);
  $: evalBarBlackHeightPct = analysisEval?.whiteCp == null ? 50 : Math.max(5, Math.min(95, 50 - analysisEval.whiteCp / 20));
  $: evalLabel = describeEval(analysisEval, analysisEvalPending);
  $: evalBarLabel = shortEval(analysisEval, analysisEvalPending);

  function describeEval(ev: PositionEvalResult | null, pending: boolean): string {
    if (pending) return 'Analysing…';
    if (!ev) return 'No evaluation';
    if (ev.mateInN === 0) return 'Checkmate';
    if (ev.mateInN != null) return ev.mateInN > 0 ? `White mates in ${ev.mateInN}` : `Black mates in ${-ev.mateInN}`;
    if (ev.exact && ev.whiteCp === 0) return 'Draw';
    if (ev.whiteCp == null) return 'No evaluation';
    return `${ev.whiteCp > 0 ? '+' : ''}${(ev.whiteCp / 100).toFixed(1)}`;
  }

  function shortEval(ev: PositionEvalResult | null, pending: boolean): string {
    if (pending) return '…';
    if (!ev) return '—';
    if (ev.mateInN === 0) return '#';
    if (ev.mateInN != null) return `${ev.mateInN < 0 ? '-' : ''}M${Math.abs(ev.mateInN)}`;
    if (ev.whiteCp == null) return '—';
    if (Math.abs(ev.whiteCp) >= 2000) return ev.whiteCp > 0 ? 'M' : '-M';
    return `${ev.whiteCp > 0 ? '+' : ''}${(ev.whiteCp / 100).toFixed(1)}`;
  }

  // Game-over positions have no engine move to ask about.
  async function evalFor(fen: string, movetimeMs: number): Promise<PositionEvalResult | null> {
    const game = new Chess(fen);
    if (game.isCheckmate()) return { uci: null, whiteCp: game.turn() === 'b' ? 100000 : -100000, exact: true, dtz: null, mateInN: 0 };
    if (game.isDraw() || game.isStalemate()) return { uci: null, whiteCp: 0, exact: true, dtz: null, mateInN: null };
    const cached = evalCache.get(fen);
    if (cached) return cached;
    if (!stockfish) return null;
    const ev = await evalPosition(fen, stockfish, { movetimeMs });
    evalCache.set(fen, ev);
    return ev;
  }

  function stillWinning(ev: PositionEvalResult): boolean {
    return ev.mateInN != null ? ev.mateInN >= 0 : (ev.whiteCp ?? 0) >= 300;
  }

  function gradeMove(uci: string, before: PositionEvalResult | null, after: PositionEvalResult | null): MoveAnnotation | null {
    if (!before || !after) return null;
    const origin = uci.slice(0, 2);
    const dest = uci.slice(2, 4);
    const bestUci = before.uci;
    if (!stillWinning(after)) return { origin, dest, quality: 'blunder', bestUci };
    if (uci === bestUci) return { origin, dest, quality: 'best', bestUci };
    if (before.mateInN != null && before.mateInN > 0 && after.mateInN != null) {
      // A perfect move takes the mate from N to N - 1.
      const slower = after.mateInN - (before.mateInN - 1);
      if (slower <= 0) return { origin, dest, quality: 'best', bestUci };
      if (slower <= 1) return { origin, dest, quality: 'good', bestUci };
      if (slower <= 3) return { origin, dest, quality: 'inaccuracy', bestUci };
      return { origin, dest, quality: 'mistake', bestUci };
    }
    return { origin, dest, quality: 'good', bestUci };
  }

  // Grades the player's moves (even plies), newest first so the end of the
  // round, where most slips happen, fills in first.
  async function classifyRound(round: RoundResult) {
    const token = ++annotationToken;
    moveAnnotations = round.history.map(() => null);
    const evals: (PositionEvalResult | null | undefined)[] = round.fens.map(() => undefined);
    const tryGrade = () => {
      let changed = false;
      for (let i = 0; i < round.history.length; i += 2) {
        if (moveAnnotations[i] || evals[i] === undefined || evals[i + 1] === undefined) continue;
        const a = gradeMove(round.history[i].uci, evals[i] ?? null, evals[i + 1] ?? null);
        if (a) { moveAnnotations[i] = a; changed = true; }
      }
      if (changed) moveAnnotations = moveAnnotations;
    };
    for (let i = round.fens.length - 1; i >= 0; i--) {
      if (token !== annotationToken) return;
      try { evals[i] = await evalFor(round.fens[i], 350); } catch { evals[i] = null; }
      if (token !== annotationToken) return;
      tryGrade();
    }
  }

  function annotationAt(index: number, annotations: (MoveAnnotation | null)[], sans: string[]): MoveAnnotation | null {
    const ply = index - 1;
    const history = reviewRound?.history ?? [];
    if (ply < 0 || ply >= history.length || sans[ply] !== history[ply].san) return null;
    return annotations[ply] ?? null;
  }

  function showAnnotation(a: MoveAnnotation | null) {
    engine.setMoveAnnotation(a?.origin ?? null, a?.dest ?? null, a?.quality ?? null);
    const best = a && a.bestUci && ['blunder', 'mistake', 'inaccuracy'].includes(a.quality) ? a.bestUci : null;
    engine.setAutoArrows(best ? [{ orig: best.slice(0, 2), dest: best.slice(2, 4), brush: 'g' }] as any : []);
  }

  async function refreshEval(fen: string) {
    const token = ++analysisEvalToken;
    analysisEvalPending = true;
    let ev: PositionEvalResult | null = null;
    try { ev = await evalFor(fen, 500); } catch { ev = null; }
    if (token !== analysisEvalToken) return;
    analysisEval = ev;
    analysisEvalPending = false;
  }

  function loadAnalysisPosition(index: number) {
    analysisIndex = Math.max(0, Math.min(index, analysisFens.length - 1));
    const fen = analysisFens[analysisIndex];
    engine.loadFen(fen);
    engine.syncBoard();
    void refreshEval(fen);
  }

  function onAnalysisMove(orig: string, dest: string) {
    const fenBefore = engine.getFen();
    const san = sanFor(fenBefore, orig, dest);
    if (!san || !engine.applyMoveToGame(orig, dest)) return;
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(fenBefore, orig, dest);
    const fen = engine.getFen();
    analysisFens = [...analysisFens.slice(0, analysisIndex + 1), fen];
    analysisSans = [...analysisSans.slice(0, analysisIndex), san];
    analysisIndex += 1;
    void refreshEval(fen);
  }

  async function openReview(i: number) {
    const round = roundResults[i];
    if (!round || round.fens.length === 0) return;
    reviewIdx = i;
    reviewRound = round;
    phase = 'review';
    await tick();
    analysisFens = [...round.fens];
    analysisSans = round.history.map((m) => m.san);
    engine.cancelPremove();
    engine.setOrientation('white');
    engine.setAnalysisMode(true);
    loadAnalysisPosition(analysisFens.length - 1);
    void classifyRound(round);
  }

  function closeReview() {
    annotationToken += 1;
    analysisEvalToken += 1;
    stockfish?.stop();
    engine.setAnalysisMode(false);
    engine.setMoveAnnotation(null, null, null);
    engine.setAutoArrows([]);
    engine.lockBoard();
    reviewIdx = null;
    reviewRound = null;
    analysisEval = null;
    phase = 'results';
  }

  function outcomeLabel(o: RoundOutcome): string {
    if (o === 'mated') return 'Checkmate!';
    if (o === 'capped') return 'Too slow';
    if (o === 'drawn') return 'Blundered — no mate left';
    return 'Stalemate';
  }

</script>

<svelte:head>
  <title>Mate Rush — ConvertChess</title>
  <meta name="description" content="Force mate against a defending king before the clock runs out. Five rounds a level, one shot each." />
  <meta property="og:title" content="Mate Rush — ConvertChess" />
  <meta property="og:description" content="Force mate against a random defending king before the clock runs out." />
  <link rel="preload" href="/engines/stockfish-nnue-16-single.wasm" as="fetch" type="application/wasm" crossorigin="anonymous" />
</svelte:head>

<div class="page-container">
  {#if phase === 'lobby' && autoStartTried && !startingRun}
    <GameIntro
      game={mrGame}
      freeRunsMode="mate-rush"
      rules={mrGame.rules}
      bestLabel={bestScore > 0 ? String(bestScore) : null}
      bestSubLabel="Best score"
      playLabel={engineReady ? 'Start' : 'Loading…'}
      disabled={!engineReady}
      loading={startingRun}
      ladderMode="mate-rush"
      {ladderLevel}
      on:level={pickLevel}
      on:start={startRun}
    >
      <a class="mate-course-link" href="/courses/basic-checkmates">Learn the mating techniques first →</a>
    </GameIntro>
  {/if}

  {#if phase === 'results'}
    <GameResult
      game={mrGame}
      ladder={ladderVerdict}
      title="{matedCount} of {ROUNDS} mated"
      subtitle="{totalScore} total points"
      newBest={isNewBest}
      stats={[
        { label: 'Score', value: String(totalScore), sub: 'total points' },
        { label: 'Best combo', value: String(feel.longest), sub: 'in a row' },
        { label: 'Best', value: String(bestScore), sub: 'personal best' },
      ]}
      primaryLabel="Play again"
      primaryLoading={startingRun}
      backHref="/practice"
      backLabel="Back to training area"
      insightTitle={mateWeakSpot ? `${mateWeakSpot.label} — ${mateWeakSpot.correct}/${mateWeakSpot.total} completed` : `${matedCount}/${roundResults.length} positions converted to mate`}
      insightBody={mateWeakSpot ? 'This was your lowest-converting mating pattern in this run.' : 'Complete more comparable positions to identify a reliable weak spot.'}
      offerBody={mateWeakSpot ? `${mateWeakSpot.label} needs work. Premium unlocks the mating lessons and unlimited Mate Rush runs.` : 'Premium unlocks every mating lesson and unlimited Mate Rush runs.'}
      insightCategory={mateWeakSpot?.label ?? null}
      insightAttempts={mateWeakSpot?.total ?? roundResults.length}
      evidenceSufficient={!!mateWeakSpot}
      on:primary={startRun}
    >
      <svelte:fragment slot="extra">
        <p class="mr-review-tip">Scoring: 100 points for mate, minus 2 per second past par time and 4 per extra move. A checkmate always scores at least 1 point; no mate scores 0. Tap a round to replay it with engine analysis.</p>
        <div class="mr-result-table">
          {#each roundResults as r, i}
            <button type="button" class="mr-result-row" on:click={() => openReview(i)} aria-label="Review round {i + 1}">
              <span class="mr-rr-idx">{i + 1}</span>
              <span class="mr-rr-type">
                {ENDGAME_CONFIGS[r.type].label}{r.defenderPiece ? ` + ${DEFENDER_PIECE_LABEL[r.defenderPiece]}` : ''}
              </span>
              <span class="mr-rr-outcome" class:good={r.outcome === 'mated'} class:bad={r.outcome !== 'mated'}>
                {outcomeLabel(r.outcome)}
              </span>
              <span class="mr-rr-score">+{r.score}</span>
              <span class="mr-rr-go" aria-hidden="true">›</span>
            </button>
          {/each}
        </div>
        <ArcadeLeaderboard mode="mate-rush" accent={mrGame.accent} {reloadKey} />
      </svelte:fragment>
    </GameResult>
  {/if}

  <Navbar showStreakAndProfile={true} inGame={true} />

  <div class="arena-grid">
    <div class="arena-board-container">
      {#if phase === 'review'}
        <div class="mr-eval-bar-wrap">
          <div class="mr-eval-bar-track">
            <div class="mr-eval-bar-mid"></div>
            <div class="mr-eval-bar-fill-black" style="height: {evalBarBlackHeightPct}%"></div>
          </div>
          <div class="mr-eval-bar-cp">{evalBarLabel}</div>
        </div>
      {/if}
      <div class="board-wrapper" class:reviewing={phase === 'review'}>
        <div
          class="board-square"
          class:pieces-custom={$pieceSet === 'custom'}
          class:board-brown={$boardTheme === 'brown'}
          class:board-blue={$boardTheme === 'blue'}
          class:board-pink={$boardTheme === 'pink'}
        >
          <Board bind:el={boardEl} />
        </div>
      </div>
    </div>

    <div bind:this={panelEl} class="arena-panel" class:round-end-panel={phase === 'round-end'}>
      <div class="panel-top">
        <!-- Just where you are: the level, and the round. -->
        <span class="header-label">{phase === 'playing' || phase === 'round-end' ? `Level ${ladderLabel(ladderLevel)}` : 'Mate Rush'}</span>
        {#if phase === 'playing' || phase === 'round-end'}
          <span class="mr-round-tag">Round {roundIdx + 1} of {ROUNDS}</span>
        {:else if phase === 'review' && reviewIdx !== null}
          <span class="mr-round-tag">Reviewing round {reviewIdx + 1}</span>
        {/if}
      </div>

      {#if phase === 'lobby'}
        <p class="mr-intro">
          Checkmate the king before the clock runs out. Five rounds; higher
          levels give it a piece to defend with.
        </p>
        {#if !(autoStartTried && !startingRun)}
          <p class="board-loading" role="status"><span class="board-loading-dot" aria-hidden="true"></span>Setting up the board…</p>
        {/if}
        {#if bestScore > 0}
          <div class="mr-best-row">Best run <strong>{bestScore}</strong></div>
        {/if}
        <div class="mr-spacer"></div>
        <button class="mr-primary" on:click={startRun} disabled={!engineReady}>
          {engineReady ? 'Start' : 'Loading the engine…'}
        </button>
        {#if !engineReady}<p class="engine-note" role="status">Usually takes 3–5 seconds the first time.</p>{/if}

      {:else if phase === 'playing' && currentConfig}
        <p class="mr-goal">Mate the king{currentDefenderPiece ? ` (it has a ${DEFENDER_PIECE_LABEL[currentDefenderPiece]})` : ''}</p>
        <div class="mr-clock">
          <div class="mr-timer" class:low={remainingSecs <= 10}>{remainingSecs.toFixed(1)}s</div>
          <!-- Always rendered so the clock doesn't shift each bot move. -->
          <div class="mr-thinking" class:hidden={!boardLocked}>{awaitingOpeningMove ? 'Opponent moves first…' : 'Opponent thinking…'}</div>
        </div>

      {:else if phase === 'round-end' && currentConfig}
        <div class="mr-outcome" class:good={roundOutcome === 'mated'} class:bad={roundOutcome !== 'mated'}>
          {outcomeLabel(roundOutcome!)}
        </div>
        <div class="mr-reveal-detail">
          <div class="mr-rd-row"><span>Type</span><strong>{currentConfig.label}</strong></div>
          {#if currentDefenderPiece}
            <div class="mr-rd-row"><span>Defender</span><strong>{DEFENDER_PIECE_LABEL[currentDefenderPiece]}</strong></div>
          {/if}
          <div class="mr-rd-row"><span>Time</span><strong>{(elapsedMs / 1000).toFixed(1)}s</strong></div>
          <div class="mr-rd-row"><span>Moves</span><strong>{moveCount}</strong></div>
        </div>
        <div class="mr-round-score">+{lastRoundScore} <span>pts</span></div>
        <div class="mr-spacer"></div>
        <button class="mr-primary" on:click={nextRound}>
          {roundIdx + 1 >= ROUNDS ? 'See results' : 'Next round'}
        </button>

      {:else if phase === 'review' && reviewRound}
        <div class="mr-outcome" class:good={reviewRound.outcome === 'mated'} class:bad={reviewRound.outcome !== 'mated'}>
          {outcomeLabel(reviewRound.outcome)}
        </div>
        <p class="mr-review-type">
          {ENDGAME_CONFIGS[reviewRound.type].label}{reviewRound.defenderPiece ? ` + ${DEFENDER_PIECE_LABEL[reviewRound.defenderPiece]}` : ''}
        </p>
        <div class="mr-eval-readout">{evalLabel}</div>
        {#if currentAnnotation}
          <p class="mr-quality mr-q-{currentAnnotation.quality}">{QUALITY_LABEL[currentAnnotation.quality]}</p>
        {/if}
        <div class="mr-seq-nav">
          <button class="mr-seq-btn" on:click={() => loadAnalysisPosition(analysisIndex - 1)} disabled={analysisIndex <= 0} aria-label="Previous move">‹</button>
          <span class="mr-seq-label">
            {#if analysisIndex === 0}
              Starting position
            {:else}
              Move {analysisIndex}/{analysisSans.length}: <strong>{analysisSans[analysisIndex - 1]}</strong>
            {/if}
          </span>
          <button class="mr-seq-btn" on:click={() => loadAnalysisPosition(analysisIndex + 1)} disabled={analysisIndex >= analysisFens.length - 1} aria-label="Next move">›</button>
        </div>
        <p class="mr-analysis-hint">Move either side to test another line.</p>
        <div class="mr-spacer"></div>
        <button class="mr-primary" on:click={closeReview}>Back to results</button>
      {/if}
    </div>
  </div>
</div>

<style>
  .page-container { min-height: 100vh; background: #0a0a09; display: flex; flex-direction: column; }
  .mate-course-link {
    display: block; color: #f8a4b1; font-size: 0.86rem; font-weight: 800;
    text-align: center; text-decoration: none;
  }
  .mate-course-link:hover { color: #ffd0d7; text-decoration: underline; }

  /* ── Shared arena layout (same pattern as guess-the-elo / TimeTrial) ── */
  .arena-grid {
    margin:auto;display:grid;grid-template-columns:auto 400px;
    border:1px solid #32282c;background:#1b1819;border-radius:14px;overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.48),0 0 0 1px rgba(255,255,255,.025);
  }
  .arena-board-container {
    background: #161512; width: 85vh; height: 85vh;
    display: flex; align-items: center; justify-content: center; padding: 20px 24px;
  }
  .board-wrapper { flex: 1; height: 100%; display: flex; align-items: center; justify-content: center; min-height: 0; }
  .board-square { height: 100%; aspect-ratio: 1 / 1; position: relative; }
  .board-el { position: absolute; inset: 0; }
  /* With the eval bar beside it, the board sizes by width so the pair fits. */
  .board-wrapper.reviewing { min-width: 0; }
  .board-wrapper.reviewing .board-square { height: auto; width: 100%; max-height: 100%; }
  .arena-panel {
    position:relative;background:radial-gradient(circle at 50% 46%,rgba(251,113,133,.05),transparent 40%),linear-gradient(180deg,#242022,#1c191a);display:flex;flex-direction:column;
    padding:22px 24px;gap:14px;overflow-y:auto;height:85vh;border-left:1px solid #332b2e;
  }
  .arena-panel::before{content:'';position:absolute;inset:0 0 auto;height:3px;background:linear-gradient(90deg,#fb7185,rgba(251,113,133,.16) 70%,transparent);pointer-events:none}
  .panel-top {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding-bottom: 12px; border-bottom: 1px solid #1e1e1c;
  }
  .header-label {
    font-size: 0.72rem; font-weight: 800; text-transform: uppercase;
    letter-spacing: 0.1em; color: var(--mr-accent, #fb7185);
  }
  .mr-round-tag {
    font-size: 0.66rem; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.05em; color: #7a776f;
  }
  .mr-spacer { flex: 1; min-height: 8px; }
  .mr-run-card{padding:2px 13px 10px;border:1px solid #3a3034;border-radius:11px;background:rgba(10,8,9,.25)}

  .board-loading { display: flex; align-items: center; gap: 8px; margin: 14px 0 0; color: #8f8b84; font-size: 0.82rem; font-weight: 600; }
  .board-loading-dot { width: 8px; height: 8px; border-radius: 50%; background: #44cc44; animation: board-loading-pulse 1s ease-in-out infinite; }
  @keyframes board-loading-pulse { 50% { opacity: 0.25; } }
  @media (prefers-reduced-motion: reduce) { .board-loading-dot { animation: none; } }
  .mr-intro { font-size: 0.85rem; color: #9a978f; line-height: 1.55; margin: 0; }
  .mr-best-row { font-size: 0.85rem; color: #9a978f; }
  .mr-best-row strong { color: #fb7185; font-weight: 900; }

  .mr-meta { display:flex;flex-wrap:wrap;gap:6px;padding:9px 10px;border:1px solid #3a3034;border-radius:10px;background:rgba(10,8,9,.2); }
  .mr-chip {
    font-size: 0.74rem; font-weight: 700; color: #fbc2cb;
    background: rgba(251, 113, 133, 0.12); border: 1px solid rgba(251, 113, 133, 0.3);
    border-radius: 999px; padding: 3px 11px;
  }
  .mr-chip-defender {
    color: #f2c94c;
    background: rgba(242, 201, 76, 0.12); border-color: rgba(242, 201, 76, 0.3);
  }

  .mr-timer {
    font-size: 3rem; font-weight: 900; color: #fff; line-height: 1;
    font-variant-numeric: tabular-nums; text-align: center; margin-top: 8px;
  }
  .mr-moves { font-size: 0.85rem; color: #9a978f; text-align: center; }
  .mr-clock { flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;border-radius:16px;background:radial-gradient(circle,rgba(251,113,133,.045),transparent 62%); }
  .mr-thinking { font-size: 0.8rem; color: #7a776f; text-align: center; font-style: italic; }
  .mr-thinking.hidden { visibility: hidden; }

  .mr-primary {
    border: none; background: #fb7185; color: #0a0a09;
    font-size: 1rem; font-weight: 900; padding: 14px; border-radius: 11px;
    cursor: pointer; transition: transform 0.1s, box-shadow 0.1s;
    box-shadow: 0 0 24px rgba(251, 113, 133, 0.18);
  }
  .mr-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 26px rgba(251, 113, 133, 0.3); }
  .mr-primary:disabled { opacity: 0.5; cursor: not-allowed; }

  .mr-outcome {
    font-size: 1.4rem; font-weight: 900; text-align: center;
    text-transform: uppercase; letter-spacing: 0.03em;
  }
  .mr-outcome.good { color: #6fce4f; }
  .mr-outcome.bad { color: #d84c4c; }
  .mr-reveal-detail {
    display: flex; flex-direction: column; gap: 2px;
    background: #100f0d; border: 1px solid #26241f; border-radius: 10px; padding: 6px 12px;
  }
  .mr-rd-row {
    display: flex; justify-content: space-between; padding: 6px 0;
    font-size: 0.85rem; color: #9a978f; border-bottom: 1px solid #1c1b18;
  }
  .mr-rd-row:last-child { border-bottom: none; }
  .mr-rd-row strong { color: #e8e6df; font-weight: 800; }
  .mr-round-score {
    text-align: center; font-size: 2rem; font-weight: 900; color: #fb7185;
    text-shadow: 0 0 18px rgba(251, 113, 133, 0.35);
  }
  .mr-round-score span { font-size: 0.9rem; color: #9a978f; }

  .mr-result-table { display: flex; flex-direction: column; gap: 4px; }
  .mr-result-row {
    display: grid; grid-template-columns: 20px 1fr auto auto 12px; gap: 8px; align-items: center;
    width: 100%; text-align: left; font-family: inherit; cursor: pointer;
    background: #100f0d; border: 1px solid #26241f; border-radius: 8px; padding: 8px 10px;
    font-size: 0.8rem; transition: border-color 0.15s, background 0.15s;
  }
  .mr-result-row:hover, .mr-result-row:focus-visible {
    outline: none; border-color: #fb718566; background: #17130f;
  }
  .mr-rr-go { color: #fb7185; font-size: 1rem; font-weight: 800; line-height: 1; }
  .mr-review-tip { margin: 0 0 8px; color: #9a978f; font-size: 0.78rem; text-align: center; }

  /* Review mode */
  .mr-review-type { margin: -4px 0 0; color: #9a978f; font-size: 0.82rem; text-align: center; }
  .mr-eval-readout {
    align-self: center; padding: 6px 14px; border-radius: 999px;
    background: #100f0d; border: 1px solid #2c2a25;
    color: #f2f0ec; font-size: 0.95rem; font-weight: 800;
  }
  .mr-quality { margin: 0; text-align: center; font-size: 0.85rem; font-weight: 800; }
  .mr-q-best, .mr-q-good { color: #6fce4f; }
  .mr-q-inaccuracy { color: #f5c542; }
  .mr-q-mistake { color: #fb923c; }
  .mr-q-blunder { color: #ef4444; }
  .mr-seq-nav {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    padding: 6px; border-radius: 10px; background: #100f0d; border: 1px solid #26241f;
  }
  .mr-seq-btn {
    width: 36px; height: 36px; border-radius: 8px; border: 1px solid #34322e;
    background: #1d1b18; color: #e6e3db; font-size: 1.2rem; cursor: pointer;
  }
  .mr-seq-btn:disabled { opacity: 0.35; cursor: default; }
  .mr-seq-label { color: #b5b1a8; font-size: 0.85rem; text-align: center; }
  .mr-seq-label strong { color: #fff; }
  .mr-analysis-hint { margin: 0; color: #7d7a73; font-size: 0.76rem; text-align: center; }

  /* Eval bar beside the board while reviewing (same look as Convert It). */
  .mr-eval-bar-wrap {
    flex-shrink: 0; align-self: stretch; display: flex; flex-direction: column; align-items: center;
    gap: 6px; width: 42px; padding: 4px 0; margin-right: 14px;
  }
  .mr-eval-bar-track {
    flex: 1; width: 100%; background: #f0ede8; border-radius: 4px; overflow: hidden;
    display: flex; flex-direction: column; position: relative; border: 1px solid #5a574c;
    box-shadow: 0 0 0 1px rgba(0,0,0,0.5), 0 0 8px rgba(0,0,0,0.4);
  }
  .mr-eval-bar-fill-black { background: #2b2a26; width: 100%; transition: height 0.5s cubic-bezier(0.4,0,0.2,1); }
  .mr-eval-bar-mid {
    position: absolute; left: 0; right: 0; top: 50%; height: 1px;
    background: rgba(251,113,133,0.6); z-index: 1; pointer-events: none;
  }
  .mr-eval-bar-cp { font-size: 0.72rem; font-weight: 800; color: #d8d6cf; white-space: nowrap; text-align: center; }
  .mr-rr-idx { color: #7a776f; font-weight: 700; }
  .mr-rr-type { color: #cfc9bb; }
  .mr-rr-outcome.good { color: #6fce4f; }
  .mr-rr-outcome.bad { color: #d84c4c; }
  .mr-rr-score { color: #fb7185; font-weight: 800; }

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
    /* margin: 0 auto, not the base rule's auto-on-all-sides — otherwise a
       panel height change between moves visibly shifts the board
       vertically to stay centered around the new total height. */
    .arena-grid {
      grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto;
      width: min(100%, var(--mobile-arena-size)); max-width: 480px;
      margin: 0 auto; overflow-anchor: none;
    }
    .arena-board-container {
      width: 100%; height: auto; aspect-ratio: 1; padding: 8px; order: 2;
      min-width: 0; touch-action: none; overflow-anchor: none;
    }
    .arena-panel {
      height: var(--mobile-panel-height);
      max-height: var(--mobile-panel-height);
      overflow-y: auto;
      overscroll-behavior: contain;
      overflow-anchor: none;
      order: 1;
    }
    .arena-panel:not(.round-end-panel) { padding: 9px 12px; gap: 5px; overflow-y: auto; }
    .arena-panel:not(.round-end-panel) .panel-top { padding-bottom: 5px; }
    .arena-panel:not(.round-end-panel) .mr-meta { gap: 4px; }
    .arena-panel:not(.round-end-panel) .mr-chip { padding: 2px 8px; font-size: 0.66rem; }
    .arena-panel:not(.round-end-panel) .mr-timer { font-size: 2.3rem; margin-top: 1px; }
    .arena-panel:not(.round-end-panel) .mr-moves { font-size: 0.72rem; }
    /* Centre the clock in the space under the chips instead of pinning it to the top. */
    .arena-panel:not(.round-end-panel) .mr-clock { margin: auto 0; gap: 6px; }
    .arena-panel:not(.round-end-panel) .mr-clock { position: relative; }
    .arena-panel:not(.round-end-panel) .mr-thinking { position: absolute; top: calc(100% + 6px); left: 0; right: 0; }
    .arena-panel.round-end-panel {
      padding: 9px 12px;
      gap: 5px;
      overflow-y: hidden;
    }
    .round-end-panel .panel-top { padding-bottom: 5px; }
    .round-end-panel .mr-outcome { font-size: 1.05rem; line-height: 1.1; }
    .round-end-panel .mr-reveal-detail {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 2px 10px;
      padding: 4px 8px;
    }
    .round-end-panel .mr-rd-row { padding: 2px 0; border: none; font-size: 0.72rem; gap: 5px; }
    .round-end-panel .mr-rd-row strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .round-end-panel .mr-round-score { font-size: 1.3rem; line-height: 1; }
    .round-end-panel .mr-spacer { display: none; }
    .round-end-panel .mr-primary { padding: 8px 12px; font-size: 0.82rem; }
    .mr-eval-bar-wrap { width: 26px; gap: 4px; margin-right: 8px; }
    .mr-eval-bar-cp { font-size: 0.62rem; }
    .mr-analysis-hint { display: none; }
    .mr-seq-btn { width: 32px; height: 32px; }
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
    .arena-panel.round-end-panel { width: 100%; height: auto; max-height: none; min-height: 0; overflow: visible; }
    .arena-board-container { width: 100%; height: auto; aspect-ratio: 1; padding: 6px; }
    .arena-panel:not(.round-end-panel) .mr-clock { flex: none; margin: 2px 0; gap: 4px; padding: 4px 0; }
    .arena-panel:not(.round-end-panel) .mr-timer { margin: 0; font-size: 2.55rem; }
    .arena-panel:not(.round-end-panel) .mr-thinking { position: static; }
  }

  @media (max-width: 640px) {
    .page-container { min-height: calc(100dvh - 48px); }
  }
  .engine-note { margin: 8px 0 0; color: #8f8b84; font-size: .8rem; text-align: center; }
  .mr-goal { margin: 4px 0 0; color: #d8d5ce; font-size: 1.05rem; font-weight: 800; }
  .mr-timer.low { color: #ef4444; }
</style>
