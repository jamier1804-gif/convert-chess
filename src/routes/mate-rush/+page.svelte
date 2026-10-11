<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { get } from 'svelte/store';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { getSharedStockfish } from '$lib/engine/sharedStockfish';
  import type { StockfishClient } from '$lib/engine/stockfishClient';
  import { getTablebaseAll, type TablebaseCategory } from '$lib/engine/tablebase';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { userName, avatarPiece, boardTheme, pieceSet, addRatingGain } from '$lib/stores/progress';
  import { recordModeScore } from '$lib/skill/history';
  import { requestArcadeRun } from '$lib/arcadeSession';
  import { track } from '$lib/analytics';
  import { recordSkillAttempt } from '$lib/skill/record';
  import { classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
  import { MATE_CONCEPT } from '$lib/endgame/concepts';
  import { celebratePersonalBest } from '$lib/confetti';
  import { checkRankUpAndNotify } from '$lib/utils/rankUp';
  import { popScore } from '$lib/juice';
  import GameIntro from '$lib/components/GameIntro.svelte';
  import ArcadeLeaderboard from '$lib/components/ArcadeLeaderboard.svelte';
  import GameResult from '$lib/components/GameResult.svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { GAME_BY_KEY } from '$lib/data/skills';
  import {
    ENDGAME_CONFIGS,
    buildRoundPlan,
    generateEndgamePosition,
    computeRoundScore,
    type EndgameType,
    type DefenderPiece,
    type RoundOutcome,
  } from '$lib/endgame/generate';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/styles/board-theme.css';

  const mrGame = GAME_BY_KEY['mate-rush'];

  const ROUNDS = 10;
  // Stockfish is only the fallback when the online tablebase is unavailable.
  // Keep its search short so that fallback still feels snappy in a speedrun.
  const BOT_MOVETIME_MS = 100;
  const DEFENDER_PIECE_LABEL: Record<DefenderPiece, string> = { n: 'knight', b: 'bishop', r: 'rook' };

  type Phase = 'lobby' | 'playing' | 'round-end' | 'results';
  let phase: Phase = 'lobby';

  interface RoundResult {
    type: EndgameType;
    defenderPiece: DefenderPiece | null;
    outcome: RoundOutcome;
    elapsedMs: number;
    moveCount: number;
    score: number;
  }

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
  let bestScore = 0;
  let lastGain = 0;
  let isNewBest = false;
  $: matedCount = roundResults.filter((r) => r.outcome === 'mated').length;
  let sessionToken: string | null = null;
  let startingRun = false; // true while the quota check on startRun() is in flight
  let reloadKey = 0;

  let currentType: EndgameType | null = null;
  let currentDefenderPiece: DefenderPiece | null = null;
  let moveCount = 0;
  let roundStartMs = 0;
  let elapsedMs = 0;
  let boardLocked = false;
  let roundOutcome: RoundOutcome | null = null;
  let lastRoundScore = 0;
  let roundContentId = '';
  let roundCategory: EndgameCategory | null = null;

  let liveTimer: ReturnType<typeof setInterval> | undefined;
  let botThinkStartMs = 0;

  $: currentConfig = currentType ? ENDGAME_CONFIGS[currentType] : null;

  onMount(async () => {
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

  function clearLiveTimer() {
    if (liveTimer) clearInterval(liveTimer);
    liveTimer = undefined;
  }

  async function startRun() {
    if (!engineReady) return;
    unlockAudio();
    sessionToken = null;

    startingRun = true;
    try {
      const access = await requestArcadeRun('mate-rush');
      if (!access.allowed) return;
      sessionToken = access.token;
    } finally {
      startingRun = false;
    }

    roundPlan = buildRoundPlan(ROUNDS);
    roundIdx = 0;
    roundResults = [];
    totalScore = 0;
    phase = 'playing';
    await tick();
    startRound();
  }

  function startRound() {
    clearLiveTimer();

    currentType = roundPlan[roundIdx].type;
    currentDefenderPiece = roundPlan[roundIdx].defenderPiece;
    const { fen, playerColor } = generateEndgamePosition(currentType, currentDefenderPiece);
    let hash = 2166136261;
    for (let i = 0; i < fen.length; i++) hash = Math.imul(hash ^ fen.charCodeAt(i), 16777619);
    roundContentId = `${currentType}-${currentDefenderPiece ?? 'none'}-${(hash >>> 0).toString(36)}`;
    roundCategory = classifyEndgame(fen);

    engine.cancelPremove(); // drop any premove left over from the previous round
    engine.loadFen(fen);
    engine.setOrientation(playerColor);
    engine.syncBoard();

    moveCount = 0;
    roundOutcome = null;
    boardLocked = false;
    roundStartMs = Date.now();
    elapsedMs = 0;
    liveTimer = setInterval(() => { elapsedMs = Date.now() - roundStartMs; }, 100);
  }

  function onUserMove(orig: string, dest: string) {
    if (phase !== 'playing' || boardLocked || !currentConfig) return;

    const fenBefore = engine.getFen();
    const ok = engine.applyMoveToGame(orig, dest);
    if (!ok) return;
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(fenBefore, orig, dest);
    moveCount += 1;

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
    elapsedMs = Date.now() - roundStartMs;
    liveTimer = setInterval(() => { elapsedMs = Date.now() - roundStartMs; }, 100);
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
      resumeClockAfterBotThink();
      finishRound('drawn');
      return;
    }

    let uci = tablebase?.moves?.[0]?.uci ?? null;
    const afterBotCategory = tablebase?.moves?.[0]?.category ?? null;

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
    const finalElapsed = Date.now() - roundStartMs;
    elapsedMs = finalElapsed;
    engine.lockBoard();
    engine.cancelPremove();

    const score = currentConfig ? computeRoundScore(currentConfig, outcome, finalElapsed, moveCount) : 0;
    roundOutcome = outcome;
    lastRoundScore = score;
    roundResults = [
      ...roundResults,
      { type: currentType!, defenderPiece: currentDefenderPiece, outcome, elapsedMs: finalElapsed, moveCount, score },
    ];
    totalScore += score;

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
    startRound();
  }

  function endRun() {
    finalizeRun();
    track('activation_completed', { kind: 'arcade', mode: 'mate-rush', score: totalScore });
    phase = 'results';
  }

  // Shared by a normal full-run finish (endRun) and an early exit
  // (onDestroy, below) — banks whatever rounds were actually completed.
  // Only completed rounds ever reach totalScore/roundResults (a round in
  // progress hasn't finished, so it never contributed), so this never
  // credits an unfinished round.
  function finalizeRun() {
    lastGain = Math.min(45, Math.round(totalScore / 24));
    if (lastGain > 0) addRatingGain(lastGain);
    saveStat();
    if (totalScore > 0) submitScore();
  }

  function saveStat() {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem('mate-rush-stats');
    const st = raw ? JSON.parse(raw) : { runsPlayed: 0, bestScore: 0, roundsPlayed: 0, matedCount: 0, byType: {} };
    st.runsPlayed = (st.runsPlayed ?? 0) + 1;
    const isBest = totalScore > (st.bestScore ?? 0);
    isNewBest = isBest && totalScore > 0;
    if (isBest) st.bestScore = totalScore;

    // Per-archetype mate rate, so the stats page can show which endgame
    // (K+Q, K+R, K+2R, K+R+Q) is actually giving the player trouble, not
    // just an aggregate best-run number.
    st.roundsPlayed = (st.roundsPlayed ?? 0) + roundResults.length;
    st.matedCount = (st.matedCount ?? 0) + roundResults.filter((r) => r.outcome === 'mated').length;
    st.byType = st.byType ?? {};
    for (const r of roundResults) {
      const bucket = st.byType[r.type] ?? { mated: 0, total: 0 };
      bucket.total += 1;
      if (r.outcome === 'mated') bucket.mated += 1;
      st.byType[r.type] = bucket;
    }

    localStorage.setItem('mate-rush-stats', JSON.stringify(st));
    bestScore = st.bestScore;
    recordModeScore('mate-rush', totalScore);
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
          mode: 'mate-rush',
          username: get(userName),
          avatarPiece: get(avatarPiece),
          score: totalScore,
          accuracy: null,
          bestCombo: null,
          sessionToken,
        }),
      });
      reloadKey += 1;
      void checkRankUpAndNotify('mate-rush');
    } catch {
      // fail silently — leaderboard submission should never break the game
    }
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
  <meta name="description" content="Force mate against a random defending king before the clock runs out. Ten rounds, one shot each." />
  <meta property="og:title" content="Mate Rush — ConvertChess" />
  <meta property="og:description" content="Force mate against a random defending king before the clock runs out." />
</svelte:head>

<div class="page-container">
  {#if phase === 'lobby'}
    <GameIntro
      game={mrGame}
      rules={mrGame.rules}
      bestLabel={bestScore > 0 ? String(bestScore) : null}
      bestSubLabel="Best score"
      playLabel={engineReady ? 'Start' : 'Loading…'}
      disabled={!engineReady}
      loading={startingRun}
      on:start={startRun}
    >
      <a class="mate-course-link" href="/courses/basic-checkmates">Learn the mating techniques first →</a>
    </GameIntro>
  {/if}

  {#if phase === 'results'}
    <GameResult
      game={mrGame}
      title="{matedCount} of {ROUNDS} mated"
      subtitle="{totalScore} total points{lastGain > 0 ? ` · +${lastGain} rating` : ''}"
      newBest={isNewBest}
      stats={[
        { label: 'Score', value: String(totalScore), sub: 'total points' },
        { label: 'Best', value: String(bestScore), sub: 'personal best' },
        { label: 'Mated', value: `${matedCount}/${ROUNDS}`, sub: 'rounds' },
        { label: 'Rating', value: lastGain > 0 ? `+${lastGain}` : '—', sub: 'this run' },
      ]}
      primaryLabel="Play again"
      primaryLoading={startingRun}
      shareText={`I mated ${matedCount}/${ROUNDS} in Mate Rush on ConvertChess — ${totalScore} points. Beat it:`}
      sharePath="/mate-rush"
      on:primary={startRun}
    >
      <svelte:fragment slot="extra">
        <div class="mr-result-table">
          {#each roundResults as r, i}
            <div class="mr-result-row">
              <span class="mr-rr-idx">{i + 1}</span>
              <span class="mr-rr-type">
                {ENDGAME_CONFIGS[r.type].label}{r.defenderPiece ? ` + ${DEFENDER_PIECE_LABEL[r.defenderPiece]}` : ''}
              </span>
              <span class="mr-rr-outcome" class:good={r.outcome === 'mated'} class:bad={r.outcome !== 'mated'}>
                {outcomeLabel(r.outcome)}
              </span>
              <span class="mr-rr-score">+{r.score}</span>
            </div>
          {/each}
        </div>
        <ArcadeLeaderboard mode="mate-rush" accent={mrGame.accent} {reloadKey} />
      </svelte:fragment>
    </GameResult>
  {/if}

  <Navbar showStreakAndProfile={true} inGame={true} />

  <div class="arena-grid">
    <div class="arena-board-container">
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

    <div bind:this={panelEl} class="arena-panel" class:round-end-panel={phase === 'round-end'}>
      <div class="panel-top">
        <span class="header-label">Mate Rush</span>
        {#if phase === 'playing' || phase === 'round-end'}
          <span class="mr-round-tag">Round {roundIdx + 1} / {ROUNDS}</span>
        {/if}
      </div>

      {#if phase === 'lobby'}
        <p class="mr-intro">
          Checkmate the lone king as fast as you can. Ten rounds, no two
          alike — queen, rook, two rooks, or rook and queen together.
          Rounds 1-5 it's just the lone king; from round 6 it isn't alone
          anymore — a knight, bishop, or rook of its own to hide behind and
          block checks with. Dawdle past the move cap and the round scores
          zero.
        </p>
        {#if bestScore > 0}
          <div class="mr-best-row">Best run <strong>{bestScore}</strong></div>
        {/if}
        <div class="mr-spacer"></div>
        <button class="mr-primary" on:click={startRun} disabled={!engineReady}>
          {engineReady ? 'Start' : 'Loading engine…'}
        </button>

      {:else if phase === 'playing' && currentConfig}
        <div class="mr-meta">
          <span class="mr-chip">{currentConfig.label}</span>
          {#if currentDefenderPiece}
            <span class="mr-chip mr-chip-defender">+ defending {DEFENDER_PIECE_LABEL[currentDefenderPiece]}</span>
          {/if}
        </div>
        <div class="mr-clock">
          <div class="mr-timer">{(elapsedMs / 1000).toFixed(1)}s</div>
          <div class="mr-moves">Move {moveCount} / {currentConfig.moveCap}</div>
          <!-- Always rendered so the clock doesn't shift each bot move. -->
          <div class="mr-thinking" class:hidden={!boardLocked}>Bot is thinking…</div>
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
    margin: auto; display: grid; grid-template-columns: auto 380px;
    background: #262421; border-radius: 4px; overflow: hidden;
  }
  .arena-board-container {
    background: #161512; width: 85vh; height: 85vh;
    display: flex; align-items: center; justify-content: center; padding: 20px 24px;
  }
  .board-wrapper { flex: 1; height: 100%; display: flex; align-items: center; justify-content: center; min-height: 0; }
  .board-square { height: 100%; aspect-ratio: 1 / 1; position: relative; }
  .board-el { position: absolute; inset: 0; }
  .arena-panel {
    background: #161512; display: flex; flex-direction: column;
    padding: 20px; gap: 14px; overflow-y: auto; height: 85vh;
  }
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

  .mr-intro { font-size: 0.85rem; color: #9a978f; line-height: 1.55; margin: 0; }
  .mr-best-row { font-size: 0.85rem; color: #9a978f; }
  .mr-best-row strong { color: #fb7185; font-weight: 900; }

  .mr-meta { display: flex; flex-wrap: wrap; gap: 6px; }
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
  .mr-clock { display: flex; flex-direction: column; gap: 14px; }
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
    display: grid; grid-template-columns: 20px 1fr auto auto; gap: 8px; align-items: center;
    background: #100f0d; border: 1px solid #26241f; border-radius: 8px; padding: 8px 10px;
    font-size: 0.8rem;
  }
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
</style>
