<script lang="ts">
  // /train?category=rook — the endless themed drill session.
  //
  // One continuous run of drills, each lifted from a different mode's pool but
  // all locked to the player's weak endgame type. Every drill keeps its home
  // mode's mechanic; what's shared is the grading — one pass/fail per drill,
  // feeding a single mastery bar (see training/mastery.ts).
  //
  // Two runners cover the four kinds:
  //   scripted  — judge (call it, then punish it) and solve (play the line)
  //   engine    — convert and hold (play it out vs Stockfish, tight move cap)
  import { onMount, onDestroy, tick } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import { goto } from '$app/navigation';
  import { Chess } from 'chess.js';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { getSharedStockfish } from '$lib/engine/sharedStockfish';
  import type { StockfishClient } from '$lib/engine/stockfishClient';
  import { evalPosition } from '$lib/engine/convertDefense';
  import { getTablebaseAll } from '$lib/engine/tablebase';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { track } from '$lib/analytics';
  import { CATEGORY_LABEL, asEndgameCategory, classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
  import { CONCEPT_INFO, asEndgameConcept, type EndgameConcept } from '$lib/endgame/concepts';
  import { currentUser } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { recordSkillAttempt } from '$lib/skill/record';
  import { loadPools, loadPoolsForConcepts, createStream, KIND_LABEL, KIND_PROMPT, type Drill } from '$lib/training/drills';
  import { mastery, masteryFor, recordDrill, MASTERY_TARGET, isMastered } from '$lib/training/mastery';
  import { REVIEW_PACK_SIZE, recordReviewPackOutcome } from '$lib/training/spacedRepetition';
  import { celebratePersonalBest } from '$lib/confetti';
  import { fetchCurrentPack, recordPackResult } from '$lib/pack/client';
  import { describeWhen, packProgress } from '$lib/pack/build';
  import { packDrillChapter, packDrillHref, warmupTargetFrom } from '$lib/pack/play';
  import { WARMUP_SIZE, type PackDrill, type TrainingPack } from '$lib/pack/types';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  const ENGINE_MOVETIME_MS = 600;
  const STILL_WINNING_CP = 150;
  const ACCENT = '#43c76a';

  type Phase = 'loading' | 'empty' | 'prompt' | 'playing' | 'thinking' | 'verdict' | 'mastered' | 'pack-done';

  const category: EndgameCategory =
    asEndgameCategory(get(page).url.searchParams.get('category')) ?? 'rook';

  // ?concepts=philidor,opposition — a spaced-repetition review session:
  // locked to specific weak concepts across every category, instead of one
  // category's full mix. See ReviewDue.svelte for where this link comes from.
  const reviewConcepts = (get(page).url.searchParams.get('concepts') ?? '')
    .split(',')
    .map((v) => asEndgameConcept(v.trim()))
    .filter((v): v is NonNullable<typeof v> => v != null);
  const isReview = reviewConcepts.length > 0;

  // ?pack=current — the player's weekly pack: a fixed list of drills played
  // in order, each result saved to the pack instead of the mastery bar.
  // Only Endgame Puzzle Rush drills play here; every other kind opens on its
  // own mode's page (see $lib/pack/play.ts).
  const isPack = get(page).url.searchParams.get('pack') === 'current';
  const packStartId = get(page).url.searchParams.get('drill');
  let pack: TrainingPack | null = null;
  $: packDone = pack ? packProgress(pack) : null;
  $: packMeta = isPack && drill ? (drill as PackDrill).meta ?? null : null;
  const reviewLabel = reviewConcepts.map((c) => CONCEPT_INFO[c].label).join(', ');

  // ?category=rook&warmup=<rematch page> — a few quick drills in the same
  // ending before a rematch from the player's own game, then straight into
  // it. Quick kinds only (judge, solve), so the warm-up stays a minute long.
  const warmupTarget = isPack || isReview ? null : warmupTargetFrom(get(page).url);
  const isWarmup = !!warmupTarget;
  $: warmupDone = isWarmup && sessionAttempts >= WARMUP_SIZE;

  function startRematch() {
    track('rematch_warmup_finished', { category, attempts: sessionAttempts, correct: sessionCorrect });
    if (warmupTarget) void goto(warmupTarget);
  }

  let phase: Phase = 'loading';

  let boardEl: HTMLDivElement | null = null;
  const engine = createTrainerEngine();
  let stockfish: StockfishClient | null = null;
  let engineReady = false;

  let stream: ReturnType<typeof createStream> | null = null;
  let drill: Drill | null = null;
  let poolSize = 0;

  // Per-drill state
  let playerColor: 'white' | 'black' = 'white';
  let plies = 0;
  let stepIndex = 0;            // solve: which scripted step we're on
  let boardSuccess = false;
  let boardFailed = false;
  let lastCorrect: boolean | null = null;
  let verdictText = '';
  let hintSan = '';             // the move that would have been right
  let judgeStage: 'call' | 'punish' = 'call';
  let busy = false;             // guards double-submits while the engine works
  let seq = 0;                  // stale-async guard across drill changes

  // Session
  let sessionAttempts = 0;
  let sessionCorrect = 0;
  let streak = 0;
  let bestStreak = 0;
  let reviewPackSaved = false;

  const since = 'anon';
  $: bar = masteryFor($mastery, category, since);
  $: pct = Math.round((bar.score / MASTERY_TARGET) * 100);
  $: sessionAcc = sessionAttempts ? Math.round((sessionCorrect / sessionAttempts) * 100) : 0;

  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  /* ───────────────────────────── drill lifecycle ────────────────────────── */

  async function finishReviewPack() {
    if (!isReview || reviewPackSaved) return;
    reviewPackSaved = true;
    recordReviewPackOutcome(reviewConcepts, sessionCorrect, sessionAttempts);
    track('train_review_pack_completed', {
      reviewConcepts,
      correct: sessionCorrect,
      attempts: sessionAttempts,
    });
    await goto('/profile?review=complete');
  }

  function savePackResult(packId: string, drillId: string, correct: boolean) {
    if (pack && !pack.results[drillId]) {
      pack = { ...pack, results: { ...pack.results, [drillId]: { correct, at: new Date().toISOString() } } };
    }
    void recordPackResult(packId, drillId, correct).then((results) => {
      if (results && pack?.id === packId) pack = { ...pack, results };
    });
  }

  function nextDrill() {
    if (isPack && pack && packProgress(pack).finished) {
      phase = 'pack-done';
      track('pack_completed', { correct: packProgress(pack).correct, total: pack.drills.length });
      return;
    }
    if (isReview && sessionAttempts >= REVIEW_PACK_SIZE) {
      void finishReviewPack();
      return;
    }
    if (isWarmup && sessionAttempts >= WARMUP_SIZE) { startRematch(); return; }
    const s = ++seq;
    const d = stream?.next() ?? null;
    if (!d) { phase = 'empty'; return; }
    if (isPack && d.kind !== 'solve') { void goto(packDrillHref(d), { replaceState: true }); return; }
    drill = d;
    plies = 0;
    stepIndex = 0;
    busy = false;
    boardSuccess = false;
    boardFailed = false;
    lastCorrect = null;
    verdictText = '';
    hintSan = '';
    judgeStage = 'call';
    engine.setAutoArrowsAndSquares([], []);

    const turn = d.fen.split(' ')[1] === 'b' ? 'black' : 'white';
    playerColor = d.kind === 'solve' ? (d as any).orientation ?? turn : turn;

    engine.loadFen(d.fen);
    engine.setOrientation(playerColor);

    if (d.kind === 'judge') {
      // Show the move under judgement as an arrow; no board interaction yet.
      engine.setAutoArrowsAndSquares(
        [{ orig: d.uci.slice(0, 2), dest: d.uci.slice(2, 4), brush: 'y' }],
        [],
      );
      engine.disableUserMoves();
      engine.syncBoard();
      phase = 'prompt';
      return;
    }

    engine.syncBoard();
    void openDrill(s);
  }

  /**
   * Every drill opens with the OPPONENT having just moved, the same way the
   * standalone modes do — a static never-moved position makes it unclear which
   * side you are and what they were going for.
   *   solve   → play any leading scripted `auto` steps
   *   convert → play the defender's reply from `preFen`
   *   hold    → play the winning side's press from `preFen`
   */
  async function openDrill(s: number) {
    if (!drill) return;
    busy = true;
    phase = 'thinking';
    engine.disableUserMoves();

    if (drill.kind === 'solve') {
      // Leading auto steps are the opponent's setup move(s).
      while (stepIndex < drill.steps.length && drill.steps[stepIndex].auto) {
        await delay(300);
        if (s !== seq) return;
        const result = engine.playStep({ move: drill.steps[stepIndex].move });
        playSound(result.capture ? 'capture' : 'move');
        stepIndex += 1;
      }
    } else if ((drill.kind === 'convert' || drill.kind === 'hold') && drill.preFen) {
      engine.loadFen(drill.preFen);
      engine.setOrientation(playerColor);
      engine.syncBoard();
      await delay(320);
      if (s !== seq) return;
      let applied = false;
      try {
        if (stockfish || drill.openingUci) {
          // A position from the player's own game opens with the move their
          // opponent actually played; pool positions let the engine choose.
          const opening = drill.openingUci
            ? { uci: drill.openingUci }
            : await stockfish!.getBestMove(drill.preFen, { movetimeMs: 400 });
          if (s !== seq) return;
          if (opening?.uci) {
            const from = opening.uci.slice(0, 2);
            const to = opening.uci.slice(2, 4);
            if (engine.applyMoveToGame(from, to, opening.uci.length > 4 ? opening.uci[4] : 'q')
                && !engine.isCheckmate() && !engine.isStalemate()) {
              engine.syncBoard([from as any, to as any]);
              playMoveSound(drill.preFen, from, to, opening.uci.length > 4 ? opening.uci[4] : 'q');
              applied = true;
              await delay(520);
            }
          }
        }
      } catch { /* fall through to the plain position */ }
      if (s !== seq) return;
      if (!applied) {
        // Engine hiccup — land straight on the verified position instead.
        engine.loadFen(drill.fen);
        engine.syncBoard();
      }
    }

    if (s !== seq) return;
    busy = false;
    engine.enableUserMoves();
    phase = 'playing';
  }

  /** Grade the drill, update the bar, and show the verdict. */
  function settle(correct: boolean, text: string) {
    if (phase === 'verdict') return;
    lastCorrect = correct;
    verdictText = text;
    boardSuccess = correct;
    boardFailed = !correct;
    phase = 'verdict';
    engine.disableUserMoves();
    engine.lockBoard();

    sessionAttempts += 1;
    if (correct) { sessionCorrect += 1; streak += 1; bestStreak = Math.max(bestStreak, streak); }
    else streak = 0;

    playSound(correct ? 'success' : 'fail');

    // Review and pack sessions span every category and aren't scored
    // against any single category's mastery bar.
    const scoresBar = !isReview && !isPack && !isWarmup;
    const wasMastered = scoresBar && isMastered(bar);
    const next = scoresBar ? recordDrill(category, since, correct) : bar;
    if (isPack && pack && drill) savePackResult(pack.id, drill.id, correct);
    track(isReview ? 'train_review_drill_graded' : 'train_drill_graded', {
      category, kind: drill?.kind, correct, score: next.score,
    });

    // Judge drills are the only kind with server-side ground truth to grade
    // against, so they're the only ones that write an authoritative attempt.
    if (drill?.kind === 'judge') {
      const numericId = Number(drill.id.replace('judge-', ''));
      if (Number.isFinite(numericId)) {
        recordSkillAttempt({
          gameKey: 'safe-or-blunder',
          contentId: numericId,
          answer: judgeAnswer,
          correct,
          category,
        });
      }
    } else if (drill && drill.concept) {
      // Convert/hold/solve drills have no DB ground-truth row (client-graded,
      // same as their standalone modes) but DO carry a concept — this is what
      // feeds the spaced-repetition scheduler (see recordSkillAttempt).
      const gameKeyForKind = { convert: 'convert-it', hold: 'hold-the-draw', solve: 'countdown' } as const;
      recordSkillAttempt({
        gameKey: gameKeyForKind[drill.kind],
        contentId: drill.id,
        answer: correct,
        correct,
        category: classifyEndgame(drill.fen),
        concept: drill.concept,
        updateReviewSchedule: !isReview,
      });
    }

    if (scoresBar && !wasMastered && isMastered(next)) {
      celebratePersonalBest();
      track('train_category_mastered', { category, attempts: next.attempts });
      phase = 'mastered';
    }
  }

  /* ───────────────────────────── judge ──────────────────────────────────── */

  let judgeAnswer = false; // what the player called ("is it safe?")

  function judgeRefutationSan(d: Extract<Drill, { kind: 'judge' }>): string {
    if (!d.refutationUci) return '';
    try {
      const c = new Chess(d.fen);
      c.move({ from: d.uci.slice(0, 2), to: d.uci.slice(2, 4), promotion: 'q' });
      return c.move({
        from: d.refutationUci.slice(0, 2),
        to: d.refutationUci.slice(2, 4),
        promotion: 'q',
      })?.san ?? '';
    } catch {
      return '';
    }
  }

  function verdictHeading(): string {
    if (!drill || drill.kind !== 'judge') return lastCorrect ? '✓ Correct' : '✗ Missed';
    if (lastCorrect) return '✓ Correct!';
    if (drill.isSafe) return '✗ This move is safe!';
    return judgeAnswer ? "✗ It's a blunder!" : '✗ Refutation missed';
  }

  async function onJudge(guessSafe: boolean) {
    if (phase !== 'prompt' || !drill || drill.kind !== 'judge' || busy) return;
    unlockAudio();
    judgeAnswer = guessSafe;
    const right = guessSafe === drill.isSafe;

    if (!right) {
      await revealJudge();
      const refutation = judgeRefutationSan(drill);
      settle(false, drill.isSafe
        ? 'This move is safe.'
        : refutation ? `The refutation is ${refutation}.` : "It's a blunder.");
      return;
    }
    if (drill.isSafe) {
      await revealJudge();
      settle(true, 'Correct — this move is safe.');
      return;
    }
    // Called the blunder correctly: now prove it by playing the punishment.
    busy = true;
    engine.setAutoArrowsAndSquares([], []);
    const c = new Chess(drill.fen);
    const mv = c.move({ from: drill.uci.slice(0, 2), to: drill.uci.slice(2, 4), promotion: 'q' });
    if (mv) {
      engine.playStep({ move: mv.san, uci: drill.uci });
      await delay(650);
    }
    if (!drill.refutationUci) { settle(true, `Right — ${drill.san} is a blunder.`); return; }
    playerColor = engine.turn();
    engine.setOrientation(playerColor);
    engine.syncBoard();
    engine.enableUserMoves();
    judgeStage = 'punish';
    busy = false;
    phase = 'playing';
  }

  /** Play the blunder onto the board so the verdict shows the consequence. */
  async function revealJudge() {
    if (!drill || drill.kind !== 'judge') return;
    engine.setAutoArrowsAndSquares([], []);
    try {
      const c = new Chess(drill.fen);
      const mv = c.move({ from: drill.uci.slice(0, 2), to: drill.uci.slice(2, 4), promotion: 'q' });
      if (mv) { engine.playStep({ move: mv.san, uci: drill.uci }); await delay(500); }
      if (!drill.isSafe && drill.refutationUci) {
        const r = c.move({
          from: drill.refutationUci.slice(0, 2),
          to: drill.refutationUci.slice(2, 4),
          promotion: 'q',
        });
        if (r) { engine.playStep({ move: r.san, uci: drill.refutationUci }); await delay(450); }
      }
    } catch { /* board already shows enough */ }
  }

  /* ───────────────────────────── user moves ─────────────────────────────── */

  async function onUserMove(orig: string, dest: string) {
    if (phase !== 'playing' || !drill || busy) return;
    unlockAudio();

    if (drill.kind === 'judge') return onPunishMove(orig, dest);
    if (drill.kind === 'solve') return onSolveMove(orig, dest);
    return onEngineDrillMove(orig, dest);
  }

  function onPunishMove(orig: string, dest: string) {
    if (!drill || drill.kind !== 'judge' || !drill.refutationUci) return;
    const want = drill.refutationUci.slice(0, 4);
    if (orig + dest !== want) {
      engine.revertToCurrent();
      const c = new Chess(engine.getFen());
      const best = c.move({ from: want.slice(0, 2), to: want.slice(2, 4), promotion: 'q' });
      hintSan = best?.san ?? '';
      engine.setAutoArrowsAndSquares([{ orig: want.slice(0, 2), dest: want.slice(2, 4), brush: 'g' }], []);
      engine.syncBoard();
      settle(false, hintSan ? `The refutation was ${hintSan}.` : 'Refutation missed.');
      return;
    }
    const fenBeforeMove = engine.getFen();
    engine.applyMoveToGame(orig, dest);
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(fenBeforeMove, orig, dest);
    const refutation = judgeRefutationSan(drill);
    settle(true, refutation ? `The refutation is ${refutation}.` : 'Correct!');
  }

  function onSolveMove(orig: string, dest: string) {
    if (!drill || drill.kind !== 'solve') return;
    const step = drill.steps[stepIndex];
    if (!step) return;
    const before = engine.getFen();
    let played: string | null = null;
    try {
      const c = new Chess(before);
      played = c.move({ from: orig, to: dest, promotion: 'q' })?.san ?? null;
    } catch { played = null; }

    const want = step.move.replace(/[+#]/g, '');
    if (!played || played.replace(/[+#]/g, '') !== want) {
      engine.revertToCurrent();
      hintSan = step.move;
      settle(false, 'Not the winning move.');
      return;
    }

    engine.applyMoveToGame(orig, dest);
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(before, orig, dest);
    stepIndex += 1;
    void advanceSolve();
  }

  /** Play any scripted opponent replies, then check whether the line is done. */
  async function advanceSolve() {
    if (!drill || drill.kind !== 'solve') return;
    const s = seq;
    busy = true;
    while (stepIndex < drill.steps.length && drill.steps[stepIndex].auto) {
      await delay(420);
      if (s !== seq) return;
      const result = engine.playStep({ move: drill.steps[stepIndex].move });
      playSound(result.capture ? 'capture' : 'move');
      stepIndex += 1;
    }
    busy = false;
    if (s !== seq) return;
    if (stepIndex >= drill.steps.length) {
      settle(true, 'Solved — that\'s the winning line.');
    }
  }

  /* ─────────────────────── convert / hold (vs engine) ───────────────────── */

  async function onEngineDrillMove(orig: string, dest: string) {
    if (!drill) return;
    const fenBefore = engine.getFen();
    if (!engine.applyMoveToGame(orig, dest)) return;
    engine.syncBoard([orig as any, dest as any]);
    plies += 1;
    playMoveSound(fenBefore, orig, dest);

    const done = terminalOutcome();
    if (done) return finishEngineDrill(done);

    busy = true;
    phase = 'thinking';
    engine.lockBoard();

    // Did that move throw it away? Same live check the Rematch mode uses.
    if (await checkSlip(fenBefore)) return;
    if (plies >= (drill as any).moveCap) return finishEngineDrill(null);

    await engineReply();
  }

  function terminalOutcome(): 'win' | 'draw' | 'loss' | null {
    if (engine.isCheckmate()) return engine.turn() === playerColor ? 'loss' : 'win';
    if (engine.isStalemate() || engine.isDraw()) return 'draw';
    return null;
  }

  async function checkSlip(fenBefore: string): Promise<boolean> {
    if (!drill || !stockfish) return false;
    const s = seq;
    const fenNow = engine.getFen();

    if (drill.kind === 'hold') {
      let cat: string | null = null;
      try { cat = (await getTablebaseAll(fenNow, 2500))?.category ?? null; } catch { /* offline */ }
      if (s !== seq) return true;
      if (cat === 'win') { await failEngineDrill(fenBefore, 'You let the draw go.'); return true; }
      return false;
    }
    if (drill.kind === 'convert') {
      let cp: number | null = null;
      try {
        const ev = await evalPosition(fenNow, stockfish, { movetimeMs: 350 });
        cp = ev.whiteCp == null ? null : playerColor === 'white' ? ev.whiteCp : -ev.whiteCp;
      } catch { /* keep going */ }
      if (s !== seq) return true;
      if (cp != null && cp < STILL_WINNING_CP) {
        await failEngineDrill(fenBefore, 'The win slipped away.');
        return true;
      }
    }
    return false;
  }

  /** Rewind to just before the losing move and show what held instead. */
  async function failEngineDrill(fenBefore: string, text: string) {
    try {
      const best = stockfish ? await stockfish.getBestMove(fenBefore, { movetimeMs: 450 }) : null;
      if (best?.uci) {
        const c = new Chess(fenBefore);
        hintSan = c.move({
          from: best.uci.slice(0, 2), to: best.uci.slice(2, 4),
          promotion: best.uci.length > 4 ? best.uci[4] : 'q',
        })?.san ?? '';
        engine.loadFen(fenBefore);
        engine.setOrientation(playerColor);
        engine.setAutoArrowsAndSquares(
          [{ orig: best.uci.slice(0, 2), dest: best.uci.slice(2, 4), brush: 'g' }], [],
        );
        engine.syncBoard();
      }
    } catch { /* no hint available */ }
    settle(false, text);
  }

  async function engineReply() {
    const s = seq;
    if (!stockfish || !drill) return finishEngineDrill(null);
    const fen = engine.getFen();
    let uci: string | null = null;
    try {
      uci = (await stockfish.getBestMove(fen, { movetimeMs: ENGINE_MOVETIME_MS }))?.uci ?? null;
    } catch { return finishEngineDrill(null); }
    if (s !== seq || engine.getFen() !== fen) return;
    if (!uci) return finishEngineDrill(null);

    engine.applyMoveToGame(uci.slice(0, 2), uci.slice(2, 4));
    engine.syncBoard([uci.slice(0, 2) as any, uci.slice(2, 4) as any]);
    plies += 1;
    playMoveSound(fen, uci.slice(0, 2), uci.slice(2, 4), uci[4]);

    const done = terminalOutcome();
    if (done) return finishEngineDrill(done);
    if (plies >= (drill as any).moveCap) return finishEngineDrill(null);

    busy = false;
    phase = 'playing';
    engine.enableUserMoves();
  }

  /** Natural end, or the move cap — adjudicate on the drill's own goal. */
  async function finishEngineDrill(known: 'win' | 'draw' | 'loss' | null) {
    if (!drill) return;
    let outcome = known;
    if (!outcome) {
      // Survived the cap. For a hold that's a success; for a convert we ask
      // the engine whether it's still winning.
      if (drill.kind === 'hold') return settle(true, 'Held it — the draw stands.');
      let cp: number | null = null;
      try {
        if (stockfish) {
          const ev = await evalPosition(engine.getFen(), stockfish, { movetimeMs: 500 });
          cp = ev.whiteCp == null ? null : playerColor === 'white' ? ev.whiteCp : -ev.whiteCp;
        }
      } catch { /* null */ }
      const stillWinning = cp != null && cp >= STILL_WINNING_CP;
      return settle(stillWinning, stillWinning
        ? 'Still winning at the cap — good technique.'
        : 'Ran out of moves without converting.');
    }
    if (drill.kind === 'hold') {
      settle(outcome !== 'loss', outcome === 'loss' ? 'Lost the draw.' : 'Held it.');
    } else {
      settle(outcome === 'win', outcome === 'win' ? 'Converted it.' : 'Didn\'t convert.');
    }
  }

  /* ───────────────────────────── mount ──────────────────────────────────── */

  // Mount the board and load the requested drill pool immediately.
  async function beginSession() {
    phase = 'loading';
    await tick();
    if (boardEl) engine.mount(boardEl, (o, d) => void onUserMove(o, d));

    if (isPack) {
      try {
        pack = await fetchCurrentPack();
      } catch {
        pack = null;
      }
      if (!pack) { await goto('/pack'); return; }
      // Drills not yet attempted, in pack order; picks up where they left off.
      // A ?drill= link starts on that drill, even one already played.
      const unplayed = pack.drills.filter((d) => !pack!.results[d.id]);
      const start = packStartId ? pack.drills.find((d) => d.id === packStartId) : undefined;
      const remaining = start ? [start, ...unplayed.filter((d) => d !== start)] : unplayed;
      let cursor = 0;
      stream = { kinds: [], size: remaining.length, next: () => remaining[cursor++] ?? null };
      poolSize = pack.drills.length;
      if (!remaining.length) { phase = 'pack-done'; return; }
      nextDrill();
      return;
    }
    const pools = isReview ? await loadPoolsForConcepts(reviewConcepts) : await loadPools(category);
    stream = isWarmup ? createStream(pools, ['judge', 'solve']) : createStream(pools);
    if (isWarmup && !stream.size) stream = createStream(pools);
    poolSize = stream.size;
    if (!poolSize && warmupTarget) { await goto(warmupTarget, { replaceState: true }); return; }
    if (!poolSize) { phase = 'empty'; return; }
    nextDrill();
  }

  onMount(async () => {
    track(isPack ? 'pack_session_opened' : isReview ? 'train_review_session_opened' : isWarmup ? 'rematch_warmup_opened' : 'train_session_opened', { category, reviewConcepts });

    const shared = getSharedStockfish();
    stockfish = shared.client;
    shared.ready.then(() => { engineReady = true; }).catch(() => { engineReady = false; });

    await beginSession();
  });

  onDestroy(() => { seq++; engine.destroy(); });

  function keydown(e: KeyboardEvent) {
    if (phase === 'verdict' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); nextDrill(); }
  }
</script>

<svelte:head>
  {#if isPack}
    <title>Your endgame focus — ConvertChess</title>
  {:else if isWarmup}
    <title>Rematch warm-up — ConvertChess</title>
  {:else if isReview}
    <title>Review: {reviewLabel} — ConvertChess</title>
    <meta name="description" content="A short review session for concepts you've been missing: {reviewLabel}." />
  {:else}
    <title>{CATEGORY_LABEL[category]} training — ConvertChess</title>
    <meta name="description" content="An endless themed drill session mixing judge, solve, convert, and hold rounds until you master {CATEGORY_LABEL[category].toLowerCase()}." />
  {/if}
</svelte:head>
<svelte:window on:keydown={keydown} />

<div class="page">
  <Navbar showStreakAndProfile={true} inGame={true} />

  {#if phase === 'empty'}
    <div class="wrap">
      <div class="empty">
        <h1>Nothing to drill here yet</h1>
        <p>
          {#if isReview}
            We don&rsquo;t have enough drills for {reviewLabel} yet. Try the training area instead.
          {:else}
            We don&rsquo;t have {CATEGORY_LABEL[category].toLowerCase()} content in the pools yet.
            Try the training area instead.
          {/if}
        </p>
        <a class="empty-cta" href="/#practice">Back to training →</a>
      </div>
    </div>
  {:else}
    <div class="arena-grid">
      <div class="arena-board-container">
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

      <div class="arena-panel">
        {#if isPack}
          <div class="mastery">
            <div class="m-top">
              <span class="m-label">{drill && isPack ? packDrillChapter(drill as PackDrill) : "Your focus"}</span>
              <span class="m-count">{packDone?.done ?? 0} / {packDone?.total ?? 0}</span>
            </div>
            <div class="m-track">
              <span class="m-fill" style="width: {packDone?.total ? Math.round((packDone.done / packDone.total) * 100) : 0}%"></span>
            </div>
          </div>
        {:else if isWarmup}
          <div class="mastery">
            <div class="m-top">
              <span class="m-label">Rematch warm-up</span>
              <span class="m-count">{Math.min(sessionAttempts, WARMUP_SIZE)} / {WARMUP_SIZE}</span>
            </div>
            <div class="m-track"><span class="m-fill" style="width: {Math.round((Math.min(sessionAttempts, WARMUP_SIZE) / WARMUP_SIZE) * 100)}%"></span></div>
            <p class="m-hint">
              {CATEGORY_LABEL[category]}, like your game. Then the real thing.
              <button type="button" class="skip-link" on:click={startRematch}>Skip to the rematch</button>
            </p>
          </div>
        {:else if isReview}
          <div class="mastery">
            <div class="m-top">
              <span class="m-label">Review: {reviewLabel}</span>
              <span class="m-count">{sessionAttempts} / {REVIEW_PACK_SIZE}</span>
            </div>
          </div>
        {:else}
          <div class="mastery">
            <div class="m-top">
              <span class="m-label">{CATEGORY_LABEL[category]} mastery</span>
              <span class="m-count" class:m-done={isMastered(bar)}>
                {bar.score} / {MASTERY_TARGET}
              </span>
            </div>
            <div class="m-track"><span class="m-fill" style="width: {pct}%"></span></div>
            <p class="m-hint">
              {#if isMastered(bar)}
                Mastered. Keep going to stay sharp, or switch categories for a new focus.
              {:else}
                Correct drill +1 · missed drill −1. Reach {MASTERY_TARGET} to master it.
              {/if}
            </p>
          </div>
        {/if}

        {#if drill}
          <div class="kind-row">
            <span class="kind-tag">{KIND_LABEL[drill.kind]}</span>
            {#if streak > 1}<span class="streak-tag">{streak} in a row</span>{/if}
          </div>
          {#if packMeta}
            <p class="pack-source">
              {#if packMeta.source === 'game'}
                From your {packMeta.speed ? `${packMeta.speed} ` : ''}game.
                {#if packMeta.gameUrl}<a href={packMeta.gameUrl} target="_blank" rel="noopener">See the game</a>{/if}
              {:else if packMeta.source === 'site'}
                You missed this in {packMeta.mode ?? 'a training mode'}.
              {:else}
                {CATEGORY_LABEL[packMeta.category]}, your current focus.
              {/if}
            </p>
          {/if}
        {/if}

        {#if phase === 'loading'}
          <p class="prompt">
            {#if isPack}Loading your next position…{:else if isReview}Loading your review session…{:else}Loading your {CATEGORY_LABEL[category].toLowerCase()} drills…{/if}
          </p>

        {:else if phase === 'pack-done'}
          <div class="mastered-note">
            <strong>Focus session complete.</strong>
            {packDone?.correct ?? 0} of {packDone?.total ?? 0} right.
            {#if pack}Your focus is checked again {describeWhen(pack.expiresAt)}.{/if}
          </div>
          <a class="btn btn-primary" href="/pack">See your plan →</a>
          <a class="btn btn-ghost" href="/">Back to home</a>

        {:else if phase === 'verdict' || phase === 'mastered'}
          <div class="verdict" class:ok={lastCorrect} class:bad={!lastCorrect}>
            <span class="v-head">{verdictHeading()}</span>
            <p class="v-body">{verdictText}</p>
            {#if hintSan && drill?.kind !== 'judge'}<p class="v-hint">Best was <strong>{hintSan}</strong> (shown).</p>{/if}
            {#if drill?.kind !== 'judge' && packMeta?.source === 'game' && packMeta.playedSan}
              <p class="v-hint">In your game you played <strong>{packMeta.playedSan}</strong>{#if packMeta.bestSan && packMeta.bestSan !== packMeta.playedSan}, and <strong>{packMeta.bestSan}</strong> kept it{/if}.</p>
            {/if}
          </div>
          {#if phase === 'mastered'}
            <div class="mastered-note">
              <strong>{CATEGORY_LABEL[category]} mastered.</strong>
              {bar.correct} of {bar.attempts} drills correct.
            </div>
            <a class="btn btn-primary" href="/#practice">Back to training →</a>
            <button class="btn btn-ghost" on:click={nextDrill}>Keep drilling</button>
          {:else}
            <button class="btn btn-primary" on:click={nextDrill}>
              {warmupDone
                ? 'Start the rematch →'
                : isReview && sessionAttempts >= REVIEW_PACK_SIZE
                ? 'Finish review →'
                : isPack && packDone?.finished ? 'Finish plan →' : 'Next position →'}
            </button>
            <p class="kbd-hint">or press Enter</p>
          {/if}

        {:else if drill?.kind === 'judge' && phase === 'prompt'}
          <p class="prompt">
            {playerColor === 'white' ? 'White' : 'Black'} plays <strong>{drill.san}</strong>.
          </p>
          <p class="sub-prompt">Is this move safe?</p>
          <div class="answer-row">
            <button class="ans safe" on:click={() => onJudge(true)}>
              <span class="answer-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg>
              </span>
              Safe
            </button>
            <button class="ans blunder" on:click={() => onJudge(false)}>
              <span class="answer-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>
              </span>
              Blunder
            </button>
          </div>

        {:else}
          <p class="prompt">
            {#if drill?.kind === 'judge' && judgeStage === 'punish'}
              Correct — now punish it.
            {:else if drill}
              {KIND_PROMPT[drill.kind]}
            {/if}
          </p>
          <p class="sub-prompt">
            {#if phase === 'thinking'}Stockfish is thinking…
            {:else if !engineReady && (drill?.kind === 'convert' || drill?.kind === 'hold')}Loading engine…
            {:else}Your move.{/if}
          </p>
        {/if}

        <div class="session">
          <span>{sessionCorrect}/{sessionAttempts} this session{#if sessionAttempts} · {sessionAcc}%{/if}</span>
          {#if bestStreak > 1}<span>best streak {bestStreak}</span>{/if}
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .page { min-height: 100vh; background: #0a0a09; display: flex; flex-direction: column; }
  .wrap { max-width: 1040px; margin: 0 auto; padding: 28px 32px 48px; font-family: 'Inter', sans-serif; }

  .empty { max-width: 44ch; margin: 10vh auto 0; text-align: center; }
  .empty h1 { font-size: 1.8rem; font-weight: 900; color: #f2f0ec; margin: 0 0 12px; }
  .empty p { color: #9a978f; line-height: 1.6; margin: 0 0 22px; }
  .empty-cta {
    display: inline-block; background: #43c76a; color: #06140a; font-weight: 800;
    text-decoration: none; padding: 11px 20px; border-radius: 12px;
  }

  /* Same arena shell as every other mode. */
  .arena-grid {
    margin: auto; display: grid; grid-template-columns: auto 380px;
    background: #262421; border-radius: 4px; overflow: hidden;
  }
  .arena-board-container {
    position: relative; background: #161512; width: 85vh; height: 85vh;
    display: flex; align-items: center; justify-content: center; padding: 30px 24px;
  }
  .board-square { position: relative; aspect-ratio: 1/1; width: 100%; max-height: 100%; }

  .arena-panel {
    padding: 20px; display: flex; flex-direction: column; gap: 14px;
    font-family: 'Inter', sans-serif;
  }

  /* Mastery bar */
  .mastery {
    padding-bottom: 14px; border-bottom: 1px solid #1e1e1c;
    display: flex; flex-direction: column; gap: 7px;
  }
  .m-top { display: flex; align-items: baseline; justify-content: space-between; }
  .m-label {
    font-size: 0.68rem; font-weight: 800; text-transform: uppercase;
    letter-spacing: 0.1em; color: #43c76a;
  }
  .m-count { font-size: 0.82rem; font-weight: 800; color: #b7b4ac; font-variant-numeric: tabular-nums; }
  .m-count.m-done { color: #43c76a; }
  .m-track { height: 8px; border-radius: 999px; background: #26252280; overflow: hidden; }
  .m-fill {
    display: block; height: 100%; border-radius: 999px; background: #43c76a;
    transition: width 0.45s cubic-bezier(0.2, 0.7, 0.3, 1);
  }
  .m-hint { margin: 0; font-size: 0.72rem; color: #6f6c66; line-height: 1.45; }

  .kind-row { display: flex; align-items: center; gap: 8px; }
  .kind-tag {
    font-size: 0.7rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;
    color: #f5c542; background: rgba(245,197,66,0.1); border: 1px solid rgba(245,197,66,0.3);
    border-radius: 999px; padding: 3px 10px;
  }
  .streak-tag { font-size: 0.72rem; font-weight: 800; color: #43c76a; }
  .pack-source { margin: -4px 0 0; font-size: 0.82rem; color: #8f8c85; line-height: 1.45; }
  .pack-source a { color: #b7b4ac; }

  .prompt { font-size: 1rem; color: #e6e3db; line-height: 1.5; margin: 0; }
  .prompt strong { color: #fff; }
  .sub-prompt { font-size: 0.88rem; color: #8f8c85; margin: 0; }

  .answer-row { display: flex; flex-direction: column; gap: 10px; margin-top: 4px; }
  .ans {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    padding: 15px 0; border-radius: 12px; font: inherit; font-size: 1rem; font-weight: 800;
    cursor: pointer; border: 1px solid transparent; transition: transform 0.12s, filter 0.15s;
  }
  .answer-icon { display: grid; place-items: center; width: 21px; height: 21px; border: 2px solid currentColor; border-radius: 50%; }
  .answer-icon svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
  .ans:hover { transform: translateY(-2px); filter: brightness(1.1); }
  .ans.safe { background: rgba(68,204,68,0.14); border-color: rgba(68,204,68,0.4); color: #6ee66e; }
  .ans.blunder { background: rgba(239,68,68,0.14); border-color: rgba(239,68,68,0.4); color: #ff7b7b; }

  .verdict { padding: 14px 16px; border-radius: 12px; border: 1px solid; }
  .verdict.ok { background: rgba(68,204,68,0.08); border-color: rgba(68,204,68,0.28); }
  .verdict.bad { background: rgba(239,68,68,0.08); border-color: rgba(239,68,68,0.28); }
  .v-head { font-size: 0.95rem; font-weight: 900; color: #fff; }
  .v-body { font-size: 0.9rem; color: #cfcfcf; line-height: 1.5; margin: 6px 0 0; }
  .v-hint { font-size: 0.82rem; color: #9a978f; line-height: 1.5; margin: 6px 0 0; }
  .v-hint strong { color: #e6e3db; }

  .mastered-note {
    padding: 12px 14px; border-radius: 12px; font-size: 0.86rem; line-height: 1.5;
    color: #cfe9d6; background: rgba(67,199,106,0.1); border: 1px solid rgba(67,199,106,0.35);
  }
  .mastered-note strong { color: #43c76a; }

  .btn {
    width: 100%; padding: 13px; border-radius: 12px; border: none; cursor: pointer;
    font: inherit; font-size: 0.95rem; font-weight: 800; text-align: center;
    text-decoration: none; display: block;
  }
  .btn-primary { background: #43c76a; color: #06140a; }
  .btn-primary:hover { background: #56d67d; }
  .btn-ghost { background: none; color: #8f8c85; border: 1px solid #2f2d29; }
  .btn-ghost:hover { color: #d8d4cb; }
  .kbd-hint { margin: -6px 0 0; font-size: 0.72rem; color: #5c5a55; text-align: center; }

  .session {
    margin-top: auto; display: flex; justify-content: space-between; gap: 10px;
    font-size: 0.76rem; font-weight: 700; color: #5c5a55;
  }

  /* Board size/position on mobile matches every other mode exactly (same
     constants as TimeTrial.svelte's Endgame Puzzle Rush, the reference) —
     same breakpoint, same viewport-height math — so the board doesn't jump
     around between modes, and (via the fixed panel height) doesn't move
     within a mode when a round/drill ends either. */
  @media (max-width: 900px) {
    .page {
      --mobile-bottom-space: max(12px, env(safe-area-inset-bottom, 0px));
      --mobile-board-lift: 8px;
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100vh - 58px - 12px - var(--mobile-bottom-space) - 270px)));
      --mobile-panel-height: max(230px, min(270px, calc(100vh - 58px - 12px - var(--mobile-bottom-space) - var(--mobile-board-lift) - var(--mobile-arena-size))));
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100svh - 58px - 12px - var(--mobile-bottom-space) - 270px)));
      --mobile-panel-height: max(230px, min(270px, calc(100svh - 58px - 12px - var(--mobile-bottom-space) - var(--mobile-board-lift) - var(--mobile-arena-size))));
      min-height: calc(100vh - 58px);
      min-height: calc(100dvh - 58px);
      align-items: flex-start;
      padding: 12px 0 var(--mobile-bottom-space);
      overflow-anchor: none;
    }
    /* margin: 0 auto, not the base rule's auto-on-all-sides — otherwise the
       panel changing height between drills visibly shifts the board
       vertically to stay centered around the new total height. Same fix
       as every other mode's mobile layout (see convert-it/+page.svelte). */
    .arena-grid {
      grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto;
      width: min(100%, var(--mobile-arena-size)); max-width: 480px; margin: 0 auto;
      overflow-anchor: none;
    }
    .arena-board-container {
      width: 100%; height: auto; aspect-ratio: 1 / 1; padding: 16px; order: 2;
      min-width: 0; touch-action: none; overflow-anchor: none;
    }
    /* Fixed height + internal scroll — NOT auto — so a taller verdict
       (e.g. a judge explanation) can't grow the panel and shove the board
       down beneath it. This was the reported "board jitters" bug. */
    .arena-panel {
      height: var(--mobile-panel-height); max-height: var(--mobile-panel-height);
      overflow-y: auto; overscroll-behavior: contain; overflow-anchor: none; order: 1;
    }
  }

  @media (max-width: 640px) {
    .page {
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100vh - 48px - 12px - var(--mobile-bottom-space) - 270px)));
      --mobile-panel-height: max(230px, min(270px, calc(100vh - 48px - 12px - var(--mobile-bottom-space) - var(--mobile-board-lift) - var(--mobile-arena-size))));
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100svh - 48px - 12px - var(--mobile-bottom-space) - 270px)));
      --mobile-panel-height: max(230px, min(270px, calc(100svh - 48px - 12px - var(--mobile-bottom-space) - var(--mobile-board-lift) - var(--mobile-arena-size))));
      min-height: calc(100vh - 48px);
      min-height: calc(100dvh - 48px);
    }
  }
  .skip-link {
    margin-left: 6px; padding: 0; border: 0; background: none; color: #a8a49c;
    font: inherit; text-decoration: underline; text-underline-offset: 3px; cursor: pointer;
  }
  .skip-link:hover { color: #e6e3db; }
</style>
