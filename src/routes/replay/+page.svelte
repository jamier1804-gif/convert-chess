<script lang="ts">
  // "Replay your lost endgames." Load one endgame the player didn't win in a
  // real game, play it out against Stockfish, and judge whether they BEAT
  // THEIR OWN RESULT — hold a draw they lost, win one they drew.
  //
  // Phase 0: the position comes from the in-memory replay session (populated
  // on /profile after a Lichess import) or, as a fallback for testing /
  // sharing, from ?fen=&color=&from= URL params. No diagnosis, no scoring —
  // just "do better than you did." See docs/game-import-scoping.md.
  import { onMount, onDestroy, tick } from 'svelte';
  import { page } from '$app/stores';
  import { Chess } from 'chess.js';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import GameIntro from '$lib/components/GameIntro.svelte';
  import GameResult from '$lib/components/GameResult.svelte';
  import type { GameDef } from '$lib/data/skills';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { getSharedStockfish } from '$lib/engine/sharedStockfish';
  import type { StockfishClient } from '$lib/engine/stockfishClient';
  import { evalPosition } from '$lib/engine/convertDefense';
  import { getTablebaseAll } from '$lib/engine/tablebase';
  import { playSound, unlockAudio } from '$lib/sound';
  import { boardTheme, pieceSet } from '$lib/stores/progress';
  import { track } from '$lib/analytics';
  import { CATEGORY_LABEL, classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
  import { currentReplay, replayProgress, replayScore, replaySession, advanceReplay, markReplayBeaten } from '$lib/import/replayStore';
  import { recordReplayComplete } from '$lib/training/packRuns';
  import { diagnosis } from '$lib/import/diagnosisStore';
  import { gameUrlAtPly } from '$lib/import';
  import { buildPack, trainHref } from '$lib/training/pack';
  import type { Platform } from '$lib/import/types';
  import { playerOutcome, judgeReplay, judgeVsTarget, type OriginalResult, type ReplayVerdict } from '$lib/import/replayCore';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  const ENGINE_MOVETIME_MS = 700;
  const MOVE_CAP = 80; // plies from the start position before we adjudicate
  // 'win' drills: player-POV cp below this after your move = you let it slip.
  const STILL_WINNING_CP = 150;

  type Phase = 'loading' | 'empty' | 'intro' | 'playing' | 'thinking' | 'result';
  let phase: Phase = 'loading';

  // 'empty' means two very different things: arrived with no session at all,
  // vs finished every position. Only the latter shows the "what to drill next"
  // recommendation.
  let sessionComplete = false;

  // The stored diagnosis (if the session came from the homepage flow) → the
  // training pack we point the player at once they've replayed everything.
  $: pack = $diagnosis?.diagnosis?.weakest ? buildPack($diagnosis.diagnosis.weakest) : null;
  $: weakLabel = $diagnosis?.diagnosis?.weakest ? CATEGORY_LABEL[$diagnosis.diagnosis.weakest] : null;

  // Rematch has no entry in the shared mode registry (it's a personalised
  // feature with a setup step, not a grid card), but it still gets the same
  // start screen as every other mode. This is a GameDef-shaped literal fed to
  // the shared <GameIntro>; the accent matches the violet homepage band.
  const REMATCH_ICON =
    '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>';
  const REMATCH_RULES = [
    'One position lifted straight from your own games — the move right before an endgame you threw away.',
    'You were winning or holding here. In the real game your next move blew it; this time, find a better one.',
    'Play it to the finish against full-strength Stockfish, with the colour you had. Win the ones you were winning, hold the ones you were holding.',
    "If neither side forces a result by move 40, it's adjudicated on the engine's evaluation.",
  ];

  let boardEl: HTMLDivElement | null = null;
  const engine = createTrainerEngine();
  let stockfish: StockfishClient | null = null;
  let engineReady = false;

  // The position being replayed.
  let startFen = '';
  let startFenBefore = '';         // one ply earlier (for the "just played" animation)
  let lastMoveUci = '';            // the move that led into startFen
  let lastMoveSan = '';
  let originalMoveNumber = 0;      // move number that position had in the original game
  let originalPly = 0;             // half-moves in (deep-link anchor)
  let platform: Platform = 'lichess';
  // Blunder-mode fields — set only for sweep-derived positions.
  let target: 'win' | 'draw' | null = null;
  let blunderSan = '';
  let cpBefore: number | null = null;
  let playerColor: 'white' | 'black' = 'white';
  let originalResult: OriginalResult = 'loss';
  let tier: 'lost' | 'long-win' = 'lost';
  let sourceUrl: string | null = null;
  let category: EndgameCategory = 'other';
  let originalPlies = 0;

  let plies = 0;
  let endedNaturally = false;
  let boardSuccess = false;
  let boardFailed = false;
  let verdict: ReplayVerdict | null = null;
  let evalText = '';
  let replayingLastMove = false;   // true while the lead-in move animates

  // Live "are you still holding it" state — checked after every move of yours,
  // and the round ends the instant you drop it (like Finish It / Hold the Draw).
  let liveCp: number | null = null;      // player-POV cp, drives the eval bar ('win' drills)
  let drawHolding = true;                // 'draw' drills: tablebase still says draw
  let checkSeq = 0;                      // guards the async slip check against retry/next
  let checkingSlip = false;             // true only while the post-move eval runs
  let failBestSan = '';                  // the move that would have held it
  let failPlayerSan = '';                // what you actually played

  $: barOppHeightPct = liveCp == null ? 50 : Math.max(6, Math.min(94, 50 - liveCp / 20));
  $: barLabel =
    liveCp == null ? '—'
    : Math.abs(liveCp) >= 20000 ? (liveCp > 0 ? '+M' : '−M')
    : `${liveCp > 0 ? '+' : ''}${(liveCp / 100).toFixed(1)}`;

  // Deep link that lands on the endgame-entry position, not move 1.
  $: originalGameUrl = sourceUrl
    ? gameUrlAtPly(platform, sourceUrl, originalPly)
    : null;
  // Whose move led into this position (the FEN before it is theirs to move).
  $: leadMover = startFenBefore
    ? (startFenBefore.split(' ')[1] === (playerColor === 'white' ? 'w' : 'b') ? 'you' : 'opponent')
    : null;

  // Move comparison shown only when the game ended by rule (not the move cap)
  // and the player cleared the bar — it's context, not a score.
  $: showMoveCompare =
    !target && verdict?.success && endedNaturally && originalPlies > 0 && plies > 0;
  $: myMoves = Math.ceil(plies / 2);
  $: originalMoves = Math.ceil(originalPlies / 2);

  $: progress = $replayProgress;
  // Player-POV eval — only shown for 'win' drills, where it's a real number.
  $: cpStr =
    cpBefore != null && Math.abs(cpBefore) < 9000
      ? ` (${cpBefore > 0 ? '+' : ''}${(cpBefore / 100).toFixed(1)})`
      : '';
  $: taskLine = target
    ? target === 'win'
      ? `You were winning here${cpStr}. In the game you played ${blunderSan} and let it slip — win it from here.`
      : `This is a drawn position. In the game you played ${blunderSan}, which loses — hold the draw from here.`
    : tier === 'long-win'
      ? `You had ${playerColor} and won this endgame last time — replay it, and win it cleaner.`
      : originalResult === 'loss'
        ? `You had ${playerColor}. Last time this was a loss — this time, hold a draw.`
        : `You had ${playerColor}. Last time this was a draw — this time, win it.`;

  // The intro stays generic — the specific "you were winning (+2.1), you played
  // Bf4" line only shows in the board panel once play starts, so the start
  // screen doesn't spoil the position or the move to avoid.
  $: introObjective = target
    ? target === 'win'
      ? 'You had this endgame won, then let it slip. Convert it this time.'
      : 'You had a drawn endgame, then played a losing move. Hold the draw this time.'
    : taskLine;

  // Title matches the in-play header ("Rematch · Rook ending").
  $: introGame = {
    key: 'rematch',
    name: category && category !== 'other' ? `Rematch — ${CATEGORY_LABEL[category]}` : 'Rematch',
    route: '/replay',
    accent: '#a78bfa',
    icon: REMATCH_ICON,
    description: '',
    objective: introObjective,
    format: 'Single position',
    rules: REMATCH_RULES,
    available: true,
    producesReliableEvidence: false,
    gameType: 'training',
    statKey: null,
  } as unknown as GameDef;

  function resolvePosition() {
    const q = $page.url.searchParams;
    const rep = $currentReplay;
    if (rep) {
      startFen = rep.fen;
      startFenBefore = rep.fenBefore ?? '';
      lastMoveUci = rep.lastMoveUci ?? '';
      lastMoveSan = rep.lastMoveSan ?? '';
      originalMoveNumber = rep.moveNumber ?? 0;
      originalPly = rep.ply ?? 0;
      platform = rep.platform ?? 'lichess';
      target = rep.target ?? null;
      blunderSan = rep.blunderSan ?? '';
      cpBefore = rep.cpBefore ?? null;
      playerColor = rep.playerColor;
      originalResult = rep.originalResult;
      tier = rep.tier;
      originalPlies = rep.originalPlies;
      sourceUrl = rep.sourceUrl;
      category = rep.category;
      return true;
    }
    const fen = q.get('fen');
    if (fen) {
      try {
        new Chess(fen); // validate
      } catch {
        return false;
      }
      startFen = fen;
      startFenBefore = '';
      lastMoveUci = '';
      lastMoveSan = '';
      originalMoveNumber = 0;
      originalPly = 0;
      platform = 'lichess';
      target = null;
      blunderSan = '';
      cpBefore = null;
      playerColor = q.get('color') === 'b' ? 'black' : 'white';
      const from = q.get('from');
      originalResult = from === 'draw' ? 'draw' : from === 'win' ? 'win' : 'loss';
      tier = from === 'win' ? 'long-win' : 'lost';
      originalPlies = Number(q.get('plies')) || 0;
      sourceUrl = q.get('src');
      category = classifyEndgame(fen);
      return true;
    }
    return false;
  }

  // Guards the session "reclaimed" tally against a retry double-count: a
  // position can only be banked once, on the first successful finish.
  let bankedThisPosition = false;

  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  // Bumped every startPosition() so a stale animation (retry / next before the
  // lead-in finished) bails instead of fighting the new position.
  let startSeq = 0;

  async function startPosition() {
    const seq = ++startSeq;
    checkSeq++;
    verdict = null;
    boardSuccess = false;
    boardFailed = false;
    endedNaturally = false;
    bankedThisPosition = false;
    plies = 0;
    liveCp = null;
    drawHolding = true;
    failBestSan = '';
    failPlayerSan = '';
    engine.setAutoArrowsAndSquares([], []);
    engine.setOrientation(playerColor);

    // Play the move that led into this position onto the board, so you see it
    // land like the opponent just made it — then pick up from there.
    if (startFenBefore && lastMoveUci) {
      replayingLastMove = true;
      phase = 'thinking';
      engine.loadFen(startFenBefore);
      engine.disableUserMoves();
      engine.syncBoard();
      await delay(500);
      if (seq !== startSeq) return;
      const c = new Chess(startFenBefore);
      const mv = c.move({
        from: lastMoveUci.slice(0, 2),
        to: lastMoveUci.slice(2, 4),
        promotion: lastMoveUci.length > 4 ? lastMoveUci[4] : undefined,
      });
      if (mv) {
        engine.playStep({ move: mv.san, uci: lastMoveUci });
        await delay(760);
      } else {
        engine.loadFen(startFen);
        engine.syncBoard();
      }
      replayingLastMove = false;
      if (seq !== startSeq) return;
    } else {
      engine.loadFen(startFen);
      engine.syncBoard();
    }

    const sideToMove = startFen.split(' ')[1] === 'b' ? 'black' : 'white';
    if (sideToMove === playerColor) {
      phase = 'playing';
      engine.enableUserMoves();
    } else {
      // Opponent moves first from this position.
      phase = 'thinking';
      engine.lockBoard();
      await engineMove();
    }
  }

  function terminalOutcome(): 'win' | 'draw' | 'loss' | null {
    if (engine.isCheckmate()) {
      // engine.turn() is 'white' | 'black' — the side to move, i.e. the mated side.
      return engine.turn() === playerColor ? 'loss' : 'win';
    }
    if (engine.isStalemate() || engine.isDraw()) return 'draw';
    return null;
  }

  async function onUserMove(orig: string, dest: string) {
    if (phase !== 'playing') return;
    unlockAudio();
    const fenBeforeMove = engine.getFen();
    if (!engine.applyMoveToGame(orig, dest)) return;
    try {
      failPlayerSan =
        new Chess(fenBeforeMove).move({ from: orig, to: dest, promotion: 'q' })?.san ?? '';
    } catch { failPlayerSan = ''; }
    engine.syncBoard([orig as any, dest as any]);
    plies += 1;
    playSound('move');

    const done = terminalOutcome();
    if (done) return finish(done);

    phase = 'thinking';
    engine.lockBoard();

    // Did that move drop the win / the draw? If so, end the round here.
    if (await checkSlip(fenBeforeMove)) return;
    if (plies >= MOVE_CAP) return finish(null);

    await engineMove();
  }

  /**
   * After the player's move: for a 'win' drill, has the eval fallen out of a
   * clear win? For a 'draw' drill, has the tablebase flipped draw → loss?
   * Returns true (and ends the round) when they've dropped it.
   */
  async function checkSlip(fenBefore: string): Promise<boolean> {
    if (!target || !stockfish) return false;
    const seq = ++checkSeq;
    const fenNow = engine.getFen();
    checkingSlip = true;
    try {
      return await runSlipCheck(seq, fenNow, fenBefore);
    } finally {
      checkingSlip = false;
    }
  }

  async function runSlipCheck(seq: number, fenNow: string, fenBefore: string): Promise<boolean> {
    const sf = stockfish;
    if (!sf) return false;

    if (target === 'draw') {
      let cat: string | null = null;
      try {
        const tb = await getTablebaseAll(fenNow, 2500);
        cat = tb?.category ?? null;
      } catch { /* network — let it play out */ }
      if (seq !== checkSeq) return false;
      // Category is from the side to move (the opponent). 'win' for them = you
      // lost the draw. Anything else, you're still holding.
      if (cat === 'win') { await failWith(fenBefore); return true; }
      drawHolding = true;
      return false;
    }

    let playerCp: number | null = null;
    try {
      const ev = await evalPosition(fenNow, sf, { movetimeMs: 400 });
      playerCp = ev.whiteCp == null ? null : playerColor === 'white' ? ev.whiteCp : -ev.whiteCp;
    } catch { /* keep going */ }
    if (seq !== checkSeq) return false;
    if (playerCp != null) liveCp = playerCp;
    if (playerCp != null && playerCp < STILL_WINNING_CP) { await failWith(fenBefore); return true; }
    return false;
  }

  /** End the round on a slip: show the position before it with the move that held it. */
  async function failWith(fenBefore: string) {
    try {
      const best = stockfish ? await stockfish.getBestMove(fenBefore, { movetimeMs: 500 }) : null;
      if (best?.uci) {
        try {
          const mv = new Chess(fenBefore).move({
            from: best.uci.slice(0, 2),
            to: best.uci.slice(2, 4),
            promotion: best.uci.length > 4 ? best.uci[4] : 'q',
          });
          failBestSan = mv?.san ?? '';
        } catch { failBestSan = ''; }
        engine.loadFen(fenBefore);
        engine.setOrientation(playerColor);
        engine.setAutoArrowsAndSquares(
          [{ orig: best.uci.slice(0, 2), dest: best.uci.slice(2, 4), brush: 'g' }],
          [],
        );
        engine.syncBoard();
      }
    } catch { /* no better-move hint — still fail the round */ }
    await finish('loss');
  }

  async function engineMove() {
    if (!stockfish) return finish(null);
    const fen = engine.getFen();
    let uci: string | null = null;
    try {
      uci = (await stockfish.getBestMove(fen, { movetimeMs: ENGINE_MOVETIME_MS }))?.uci ?? null;
    } catch {
      return finish(null);
    }
    if (phase !== 'thinking' || engine.getFen() !== fen) return; // navigated away
    if (!uci) return finish(null);

    engine.applyMoveToGame(uci.slice(0, 2), uci.slice(2, 4));
    engine.syncBoard([uci.slice(0, 2) as any, uci.slice(2, 4) as any]);
    plies += 1;
    playSound('move');

    const done = terminalOutcome();
    if (done) return finish(done);
    if (plies >= MOVE_CAP) return finish(null);

    phase = 'playing';
    engine.enableUserMoves();
  }

  async function finish(known: 'win' | 'draw' | 'loss' | null) {
    engine.lockBoard();
    engine.disableUserMoves();
    phase = 'result';
    endedNaturally = known != null;

    let outcome = known;
    if (!outcome) {
      // Hit the move cap with the game still going — adjudicate on eval.
      let whiteCp: number | null = null;
      try {
        if (stockfish) {
          const ev = await evalPosition(engine.getFen(), stockfish, { movetimeMs: 600 });
          whiteCp = ev.whiteCp;
        }
      } catch { /* fall through with null */ }
      outcome = playerOutcome(engine.getFen(), playerColor, whiteCp);
      evalText = whiteCp == null ? '' : `eval ${(whiteCp >= 0 ? '+' : '') + (whiteCp / 100).toFixed(1)}`;
    }

    verdict = target ? judgeVsTarget(target, outcome) : judgeReplay(originalResult, outcome);
    boardSuccess = verdict.success;
    boardFailed = !verdict.success && !verdict.unchanged;
    if (verdict.success && !bankedThisPosition) {
      bankedThisPosition = true;
      markReplayBeaten();
    }
    playSound(verdict.success ? 'success' : 'fail');
    track('replay_finished', {
      original: originalResult, outcome, success: verdict.success, category, plies,
    });
  }

  function tryAgain() {
    track('replay_retry', { category });
    void startPosition();
  }

  function nextPosition() {
    if (advanceReplay()) {
      resolvePosition();
      void startPosition();
    } else {
      sessionComplete = true;
      phase = 'empty';
      // Ticks the homepage's "Replay your mistakes" card green.
      const uname = $replaySession?.username ?? $diagnosis?.username;
      if (uname) recordReplayComplete(uname);
      track('replay_session_completed', {
        total: $replayScore.total,
        beaten: $replayScore.beaten,
        weakest: $diagnosis?.diagnosis?.weakest ?? null,
      });
    }
  }

  onMount(async () => {
    track('replay_opened');
    const shared = getSharedStockfish();
    stockfish = shared.client;
    shared.ready.then(() => { engineReady = true; }).catch(() => { engineReady = false; });

    await tick();
    if (boardEl) engine.mount(boardEl, (o, d) => void onUserMove(o, d));

    if (!resolvePosition()) { phase = 'empty'; return; }
    // Every other mode shows an intro screen before the board loads — Rematch
    // now does too. startPosition() runs on the Start button, not on mount.
    phase = 'intro';
  });

  onDestroy(() => engine.destroy());
</script>

<svelte:head>
  <title>Rematch — ConvertChess</title>
  <meta name="description" content="Replay the endgame you let slip, starting from the move before it went wrong." />
</svelte:head>

<div class="page-container">
<Navbar showStreakAndProfile={true} />

{#if phase === 'intro'}
  <GameIntro
    game={introGame}
    rules={REMATCH_RULES}
    playLabel={engineReady ? 'Start' : 'Loading…'}
    disabled={!engineReady}
    note={$replayScore.focusCategory
      ? `Starting with your weakest area — ${CATEGORY_LABEL[$replayScore.focusCategory]}.`
      : null}
    on:start={() => void startPosition()}
  />
{/if}

{#if phase === 'result' && verdict}
  <GameResult
    game={introGame}
    title={verdict.outcome === 'win' ? 'You won it' : verdict.outcome === 'draw' ? 'Draw held' : 'Not this time'}
    subtitle={verdict.headline}
    stats={[
      ...($replayScore.total > 1
        ? [{ label: 'Reclaimed', value: `${$replayScore.beaten}/${$replayScore.total}`, sub: 'this session' }]
        : []),
      ...(showMoveCompare
        ? [
            { label: 'Your moves', value: String(myMoves), sub: 'this time' },
            { label: 'Original', value: String(originalMoves), sub: 'last time' },
          ]
        : evalText
          ? [{ label: 'Adjudicated', value: evalText, sub: 'at the move cap' }]
          : []),
    ]}
    primaryLabel="Try again"
    on:primary={tryAgain}
  >
    <svelte:fragment slot="actions">
      {#if progress.done + 1 < progress.total}
        <button class="result-secondary" on:click={nextPosition}>Next position →</button>
      {:else}
        <button class="result-secondary strong" on:click={nextPosition}>
          {pack ? 'Done — see what to drill →' : 'Finish →'}
        </button>
      {/if}
      {#if sourceUrl}
        <a class="result-secondary" href={originalGameUrl} target="_blank" rel="noopener">
          View the original game{#if originalMoveNumber} — from move {originalMoveNumber}{/if} ↗
        </a>
      {/if}
    </svelte:fragment>
  </GameResult>
{/if}

{#if phase === 'empty'}
  <div class="wrap">
    {#if sessionComplete}
      <div class="empty">
        <span class="empty-step">Step 2 of 2</span>
        <h1>That&rsquo;s all {$replayScore.total} replayed</h1>
        {#if pack}
          <p>
            Your biggest leak in real games was <strong>{weakLabel?.toLowerCase()}</strong>. Now drill it:
            non-stop {weakLabel?.toLowerCase()} pulled from every mode, until you clear the benchmark.
          </p>
          <a class="empty-cta" href={trainHref(pack.category)}>Start {pack.label.toLowerCase()} →</a>
          <a class="empty-back" href="/">Back to your plan</a>
        {:else}
          <p>You reclaimed {$replayScore.beaten} of {$replayScore.total}. Keep the momentum going.</p>
          <a class="empty-cta" href="/">Back home →</a>
        {/if}
      </div>
    {:else}
      <div class="empty">
        <h1>Rematch your endgames</h1>
        <p>
          Link your Lichess or Chess.com account on the homepage and we'll pull the
          endgames you lost or drew — then you can play them again and try to beat
          your own result.
        </p>
        <a class="empty-cta" href="/">Go to the homepage →</a>
      </div>
    {/if}
  </div>
{:else}
  <div class="arena-grid">
    <div class="arena-board-container">
      <div class="board-row">
        {#if target === 'win'}
          <div class="eb-wrap" aria-hidden="true">
            <div class="eb-track">
              <div class="eb-mid"></div>
              <div class="eb-fill-black" style="height: {barOppHeightPct}%"></div>
            </div>
            <div class="eb-cp">{barLabel}</div>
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
            <Board bind:el={boardEl} success={boardSuccess} failed={boardFailed} />
          </div>
        </div>
      </div>
    </div>

    <div class="arena-panel">
      <div class="panel-top">
        <span class="header-label">Rematch</span>
        <span class="round-tag">
          {CATEGORY_LABEL[category]}{#if progress.total > 1} · {progress.done + 1} / {progress.total}{/if}
        </span>
      </div>

      <p class="task">{taskLine}</p>
      <div class="status">
        {#if replayingLastMove}
          {leadMover === 'you' ? 'You had just played' : 'Your opponent just played'}
          <strong>{lastMoveSan}</strong>…
        {:else if phase === 'result' && verdict && !verdict.success}
          {#if failBestSan}
            You played <strong>{failPlayerSan}</strong>. The move that {target === 'draw' ? 'held' : 'kept'} it: <strong>{failBestSan}</strong> (shown).
          {:else}
            That let it go.
          {/if}
        {:else if phase === 'loading' || (!engineReady && phase !== 'playing')}
          Loading engine…
        {:else if checkingSlip}
          Checking your move…
        {:else if phase === 'thinking'}
          Stockfish is thinking…
        {:else}
          Your move.
        {/if}
      </div>
      {#if (phase === 'playing' || phase === 'thinking') && target === 'draw'}
        <div class="hold-tag">Tablebase: still a draw ✓</div>
      {/if}
      {#if progress.total > 1}
        <div class="reclaimed">{$replayScore.beaten} reclaimed this session</div>
      {/if}
      <div class="ply">Move {Math.floor(plies / 2) + 1} · adjudicated at move {Math.floor(MOVE_CAP / 2)}</div>
      {#if sourceUrl}
        <a class="src-link" href={originalGameUrl} target="_blank" rel="noopener">
          View the original game{#if originalMoveNumber} — from move {originalMoveNumber}{/if} ↗
        </a>
      {/if}
    </div>
  </div>
{/if}
</div>

<style>
  .wrap { max-width: 1040px; margin: 0 auto; padding: 28px 32px 48px; font-family: 'Inter', sans-serif; }

  .empty { max-width: 46ch; margin: 8vh auto 0; text-align: center; }
  .empty h1 { font-size: 1.9rem; font-weight: 900; letter-spacing: -0.02em; color: #f2f0ec; margin: 0 0 12px; }
  .empty p { color: #9a978f; line-height: 1.6; margin: 0 0 22px; }
  .empty p strong { color: #d8d4cb; }
  .empty-step {
    display: inline-block; margin-bottom: 14px;
    font-size: 0.64rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase;
    color: #43c76a; background: rgba(67,199,106,0.1); border: 1px solid rgba(67,199,106,0.28);
    border-radius: 999px; padding: 3px 10px;
  }
  .empty-cta {
    display: inline-block; color: #06140a; background: #43c76a;
    font-weight: 800; text-decoration: none; padding: 11px 20px; border-radius: 12px;
    box-shadow: 0 10px 26px -12px rgba(67, 199, 106, 0.6);
  }
  .empty-cta:hover { background: #56d67d; }
  .empty-back { display: block; margin-top: 16px; color: #6f6c66; font-size: 0.85rem; font-weight: 600; text-decoration: none; }
  .empty-back:hover { color: #a8a49c; text-decoration: underline; }
  .result-secondary.strong { color: #43c76a; font-weight: 800; }

  /* Shared arcade arena layout — matches Finish It / Hold the Draw / etc. */
  .page-container { min-height: 100vh; background: #0a0a09; display: flex; flex-direction: column; }
  .arena-grid {
    margin: auto; display: grid; grid-template-columns: auto 380px;
    background: #262421; border-radius: 4px; overflow: hidden;
  }
  .arena-board-container {
    position: relative; background: #161512; width: 85vh; height: 85vh;
    display: flex; align-items: center; justify-content: center; padding: 30px 24px;
  }
  .board-row { display: flex; align-items: stretch; justify-content: center; gap: 14px; width: 100%; height: 100%; }
  .board-wrapper { flex: 1; min-width: 0; height: 100%; display: flex; align-items: center; justify-content: center; }
  .board-square { position: relative; aspect-ratio: 1/1; width: 100%; max-height: 100%; }

  /* Live eval bar — lifted from Finish It, player-POV: the black fill is the
     opponent's share, so it shrinks as you're winning. */
  .eb-wrap { flex-shrink: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; width: 40px; padding: 4px 0; }
  .eb-track {
    flex: 1; width: 100%; background: #f0ede8; border-radius: 4px; overflow: hidden;
    display: flex; flex-direction: column; position: relative;
    border: 1px solid #5a574c; box-shadow: 0 0 0 1px rgba(0,0,0,0.5), 0 0 8px rgba(0,0,0,0.4);
  }
  .eb-fill-black { background: #2b2a26; width: 100%; transition: height 0.5s cubic-bezier(0.4,0,0.2,1); }
  .eb-mid { position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: rgba(167,139,250,0.6); z-index: 1; pointer-events: none; }
  .eb-cp { font-size: 0.72rem; font-weight: 800; color: #d8d6cf; white-space: nowrap; text-align: center; flex-shrink: 0; }

  .arena-panel { padding: 20px; display: flex; flex-direction: column; gap: 12px; font-family: 'Inter', sans-serif; }
  .panel-top { display: flex; align-items: center; justify-content: space-between; padding-bottom: 12px; border-bottom: 1px solid #1e1e1c; }
  .header-label { font-size: 0.68rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: #a78bfa; }
  .round-tag { font-size: 0.75rem; color: #888; font-weight: 700; }

  .task { font-size: 0.95rem; color: #e6e3db; line-height: 1.5; margin: 4px 0 0; }
  .status { font-size: 0.88rem; color: #8f8c85; }
  .status strong { color: #e6e3db; }
  .hold-tag {
    align-self: flex-start; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.02em;
    color: #43c76a; background: rgba(67,199,106,0.1); border: 1px solid rgba(67,199,106,0.3);
    border-radius: 999px; padding: 3px 10px;
  }
  .reclaimed { font-size: 0.78rem; font-weight: 800; color: #6a6660; }
  .ply { font-size: 0.78rem; color: #5c5a55; margin-top: auto; }

  .src-link { font-size: 0.8rem; font-weight: 600; color: #8f8c85; text-decoration: none; margin-top: 4px; }
  .src-link:hover { color: #ccc; }
</style>
