<script lang="ts">
  import '$lib/styles/board-size.css';
  // Course puzzles: find the best move, the opponent answers, find the next
  // one, a few moves in all, like chess.com's. A course's own pool
  // (static/pools/course-puzzle-pool.json), every move checked against the
  // tablebase when the pool was built. Like the other course games it
  // plays the whole set: a miss goes to the back of the queue and each solve
  // is saved as it happens.
  import { onMount, onDestroy } from 'svelte';
  import { Chess } from 'chess.js';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import Navbar from '$lib/components/Navbar.svelte';
  import ModeExit from '$lib/components/ModeExit.svelte';
  import { beforeNavigate } from '$app/navigation';
  import CourseModeChrome from '$lib/components/CourseModeChrome.svelte';
  import { promptSaveCourseProgress } from '$lib/courses/saveProgressPrompt';
  let quitOpen = false;
  // Leaving part-way (the logo, a link, the back arrow) shows the result card first.
  beforeNavigate((nav) => {
    if (nav.type === 'leave' || !nav.to || quitOpen || !(!!courseId && (phase === 'asking' || phase === 'replying' || phase === 'right' || phase === 'wrong'))) return;
    nav.cancel();
    quitOpen = true;
    promptSaveCourseProgress(solvedCount, 'puzzles');
  });
  import Board from '$lib/components/Board.svelte';
  import MoveEffect from '$lib/components/MoveEffect.svelte';
  import CourseGameComplete from '$lib/components/CourseGameComplete.svelte';
  import { boardTheme, pieceSet } from '$lib/stores/progress';
  import { playMoveSound, playVerdictSound, unlockAudio } from '$lib/sound';
  import { courseFromSearch, courseTheme, MIN_COURSE_POSITIONS } from '$lib/arcade/courseGames';
  import { skillById } from '$lib/levels';
  import { isFreeSkill } from '$lib/courses/entitlements';
  import { courseGameSolvedIds, recordCourseGameSolve } from '$lib/courses/gameProgress';
  import { courseBackHref } from '$lib/courses/gameSet';
  import { noteResult, practiceFromEntries, puzzleLineDifficulty, remainingCount, takeNext, type PracticeRun } from '$lib/practice/adaptivePractice';
  import { premiumNow } from '$lib/arcadeSession';
  import { opponentThinkMs } from '$lib/opponentPause';
  import { showFeaturePaywall } from '$lib/stores/paywall';
  import { track } from '$lib/analytics';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';
  import '$lib/styles/arcade-stage.css';
  import '$lib/styles/course-chrome.css';

  interface Step { answers: string[]; sans: string[]; reply: string | null; replySan: string | null; why: string }
  interface Puzzle { id: string; theme: string; fen: string; result: 'win' | 'draw'; steps: Step[]; setup: { fen: string; uci: string } }

  const engine = createTrainerEngine();
  let boardEl: HTMLDivElement | null = null;

  let courseId: string | null = null;
  let courseName = '';
  let courseBack = '/';
  let all: Puzzle[] = [];
  let puzzlePractice: PracticeRun | null = null;
  let current: Puzzle | null = null;
  let solvedIds = new Set<string>();
  let phase: 'loading' | 'locked' | 'missing' | 'asking' | 'replying' | 'right' | 'wrong' | 'done' = 'loading';
  let game = new Chess();
  let step = 0;
  let replyTimer: ReturnType<typeof setTimeout> | undefined;
  let orientation: 'white' | 'black' = 'white';
  let isSuccess = false;
  let isFailed = false;

  $: total = all.length;
  $: solvedCount = solvedIds.size;
  $: toMove = current ? (current.fen.split(' ')[1] === 'w' ? 'White' : 'Black') : '';

  /** Start a puzzle: the opponent moves first, then it's the player's turn. */
  function show(puzzle: Puzzle) {
    clearTimeout(replyTimer);
    current = puzzle;
    game = new Chess(puzzle.setup.fen);
    step = 0;
    isSuccess = false;
    isFailed = false;
    orientation = puzzle.fen.split(' ')[1] === 'w' ? 'white' : 'black';
    engine.setOrientation(orientation);
    engine.loadFen(puzzle.setup.fen);
    engine.setAutoArrowsAndSquares([], []);
    engine.syncBoard();
    engine.lockBoard();
    phase = 'replying';
    replyTimer = setTimeout(() => {
      const move = game.move({ from: puzzle.setup.uci.slice(0, 2), to: puzzle.setup.uci.slice(2, 4), promotion: puzzle.setup.uci[4] });
      engine.loadFen(game.fen());
      engine.syncBoard([move.from as never, move.to as never]);
      playMoveSound(puzzle.setup.fen, move.from, move.to);
      phase = 'asking';
      engine.enableUserMoves();
    }, opponentThinkMs() + 150);
  }

  function next() {
    if (!puzzlePractice) { phase = 'done'; promptSaveCourseProgress(solvedCount, 'puzzles'); return; }
    const taken = takeNext(puzzlePractice);
    puzzlePractice = taken.run;
    const puzzle = taken.id ? all.find((row) => row.id === taken.id) ?? null : null;
    if (!puzzle) { phase = 'done'; promptSaveCourseProgress(solvedCount, 'puzzles'); return; }
    show(puzzle);
  }

  // The green or red sparkle on the square a move lands on.
  let moveEffect: { dest: string; ok: boolean; id: number } | null = null;
  let effectTimer: ReturnType<typeof setTimeout> | undefined;
  function flash(dest: string, ok: boolean) {
    clearTimeout(effectTimer);
    moveEffect = { dest, ok, id: Date.now() };
    effectTimer = setTimeout(() => { moveEffect = null; }, 600);
  }

  function onUserMove(orig: string, dest: string) {
    if (!current || phase !== 'asking') return;
    const puzzle = current;
    const now = puzzle.steps[step];
    const piece = game.get(orig as never);
    const promotes = piece?.type === 'p' && (dest[1] === '8' || dest[1] === '1');
    const uci = `${orig}${dest}${promotes ? 'q' : ''}`;
    const right = now.answers.some((a) => a.slice(0, 4) === uci.slice(0, 4) && (a.length < 5 || a[4] === 'q'));
    const before = game.fen();
    let played;
    try { played = game.move({ from: orig, to: dest, promotion: promotes ? 'q' : undefined }); } catch { return; }
    engine.lockBoard();
    flash(dest, right);
    if (right) {
      engine.loadFen(game.fen());
      engine.syncBoard([orig as never, dest as never]);
      playMoveSound(before, orig, dest, promotes ? 'q' : undefined);
      if (now.reply) {
        phase = 'replying';
        replyTimer = setTimeout(() => {
          const answer = game.move({ from: now.reply!.slice(0, 2), to: now.reply!.slice(2, 4), promotion: now.reply![4] });
          engine.loadFen(game.fen());
          engine.syncBoard([answer.from as never, answer.to as never]);
          playMoveSound(game.fen(), answer.from, answer.to);
          step += 1;
          phase = 'asking';
          engine.enableUserMoves();
        }, opponentThinkMs() - 150);
        return;
      }
      playVerdictSound(true);
      isSuccess = true;
      solvedIds = new Set([...solvedIds, puzzle.id]);
      if (puzzlePractice) puzzlePractice = noteResult(puzzlePractice, puzzle.id, true);
      if (courseId) recordCourseGameSolve('puzzles', courseId, puzzle.id);
      track('course_puzzle', { course: courseId, id: puzzle.id, solved: true });
      phase = 'right';
    } else {
      // Put the position back and show the move that was needed.
      game.undo();
      engine.loadFen(game.fen());
      engine.syncBoard();
      const answer = now.answers[0];
      engine.setAutoArrowsAndSquares([{ orig: answer.slice(0, 2), dest: answer.slice(2, 4), brush: 'g' }], []);
      playVerdictSound(false);
      isFailed = true;
      if (puzzlePractice) puzzlePractice = noteResult(puzzlePractice, puzzle.id, false);
      track('course_puzzle', { course: courseId, id: puzzle.id, solved: false, step });
      phase = 'wrong';
    }
  }

  onMount(async () => {
    window.addEventListener('pointerdown', () => unlockAudio(), { once: true, capture: true });
    engine.mount(boardEl!, (orig, dest) => onUserMove(orig, dest));
    const search = new URLSearchParams(location.search);
    courseId = courseFromSearch(search);
    courseBack = courseBackHref(search);
    if (!courseId) { phase = 'missing'; return; }
    courseName = skillById(courseId)?.skill.name ?? '';
    if (!isFreeSkill(courseId) && !(await premiumNow())) {
      showFeaturePaywall('premium_course');
      phase = 'locked';
      return;
    }
    try {
      const pool = (await (await fetch('/pools/course-puzzle-pool.json')).json()) as Puzzle[];
      const theme = courseTheme(courseId);
      all = pool.filter((p) => p.theme === theme);
    } catch { all = []; }
    if (all.length < MIN_COURSE_POSITIONS) { phase = 'missing'; return; }
    solvedIds = courseGameSolvedIds('puzzles', courseId);
    const unsolved = all.filter((puzzle) => !solvedIds.has(puzzle.id));
    puzzlePractice = unsolved.length ? practiceFromEntries(unsolved, puzzleLineDifficulty, true) : null;
    next();
  });

  onDestroy(() => { clearTimeout(replyTimer); engine.destroy(); });
</script>

<svelte:head>
  <title>Puzzles — ConvertChess</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="page-container arcade-stage mode-safe" class:course-chrome={!!courseId}>
  {#if phase === 'done'}
    <CourseGameComplete game="Puzzles" course={courseName} {total} backHref={courseBack} verb="solved" />
  {/if}

  <div class="game-nav" class:chrome-hide={!!courseId}><Navbar showStreakAndProfile={true} inGame={true} /></div>
  {#if courseId}
    <CourseModeChrome skillId={courseId} current="puzzles" backHref={courseBack} solved={solvedCount} {total} fen={engine.getFen()} quit on:quit={() => { quitOpen = true; promptSaveCourseProgress(solvedCount, 'puzzles'); }} on:flip={() => engine.flipBoard()} />
  {/if}
  {#if quitOpen && courseId}
    <CourseGameComplete partial game="Puzzles" verb="solved" done={solvedCount} total={total} course={courseName} backHref={courseBack} on:keep={() => (quitOpen = false)} />
  {/if}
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
          <Board bind:el={boardEl} success={isSuccess} failed={isFailed} />
          {#if moveEffect}{#key moveEffect.id}<MoveEffect dest={moveEffect.dest} correct={moveEffect.ok} {orientation} />{/key}{/if}
        </div>
      </div>
    </div>

    <div class="arena-panel arcade-panel">
      <div class="panel-top">
        <span class="header-label">{courseName ? `${courseName} puzzles` : 'Puzzles'}</span>
        {#if courseId && total}<span class="position-count">{solvedCount} / {total} solved</span><ModeExit href={courseBack} />{/if}
      </div>

      {#if phase === 'loading'}
        <p class="note">Setting up the board…</p>
      {:else if phase === 'locked'}
        <h2 class="heading">Puzzles on this course are part of Premium.</h2>
        <p class="note">The free courses’ puzzles are open to everyone.</p>
        <a class="primary" href="/pricing">See Premium</a>
      {:else if phase === 'missing'}
        <h2 class="heading">No puzzles for this course yet.</h2>
        <a class="primary" href={courseBack} data-sveltekit-reload>Back to course</a>
      {:else if current}
        <div class="question" class:answered={phase === 'right' || phase === 'wrong'}>
          <p class="eyebrow">{toMove} to move</p>
          <h2 class="heading">Find the best move.</h2>
          <p class="note">{current.result === 'win' ? 'You’re winning: keep it that way.' : 'You’re holding a draw: don’t let it slip.'}</p>
        </div>
        {#if phase === 'right'}
          <div class="verdict good"><strong>Puzzle solved.</strong><span>{current.steps.length === 1 ? 'You found the move.' : `You found all ${current.steps.length} moves.`}</span></div>
          <button class="primary" on:click={next}>{puzzlePractice && remainingCount(puzzlePractice) ? 'Next puzzle' : 'Finish'}</button>
        {:else if phase === 'wrong'}
          <div class="verdict bad"><strong>Not that one.</strong><span>{current.steps[step].why}</span></div>
          <button class="primary" on:click={next}>Next puzzle</button>
        {/if}
      {/if}
    </div>
  </div>
</div>

<style>
  .page-container { min-height: 100vh; background: #16241c; display: flex; flex-direction: column; }
  .arena-grid { margin: auto; display: grid; grid-template-columns: auto 380px; border: 1px solid #2a4233; background: #243a2c; border-radius: 14px; overflow: hidden; box-shadow: 0 24px 70px rgba(0,0,0,.48), 0 0 0 1px rgba(255,255,255,.025); }
  .arena-board-container { background: #1e3225; width: calc(var(--board-d) + 48px); height: calc(var(--board-d) + 40px); display: flex; flex-direction: column; }
  .board-wrapper { flex: 1; padding: 20px 24px; display: flex; align-items: center; justify-content: center; min-height: 0; }
  .board-square { height: 100%; aspect-ratio: 1 / 1; position: relative; }
  .arena-panel { position: relative; display: flex; flex-direction: column; padding: 20px; gap: 14px; overflow-y: auto; height: calc(var(--board-d) + 40px); border-left: 1px solid #2a4233; background: linear-gradient(180deg, #2b4234, #243a2c); }
  .panel-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding-bottom: 10px; border-bottom: 1px solid #284132; }
  .header-label { color: var(--stage-accent); font-size: .7rem; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; }
  .position-count { margin-left: auto; color: #c9c6be; font-size: .85rem; font-weight: 800; }
  .question { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; }
  .question.answered { display: none; }
  .eyebrow { margin: 0; color: #8d8a82; font-size: .72rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .heading { margin: 0; color: #fff; font-size: 1.35rem; font-weight: 850; line-height: 1.25; }
  .note { margin: 0; color: #a9a59d; font-size: .95rem; line-height: 1.5; }
  .verdict { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border-radius: 12px; font-size: .95rem; line-height: 1.45; color: #d8d5cd; }
  .verdict strong { font-size: 1.05rem; }
  .verdict.good { background: rgba(182, 235, 136,.1); border: 1px solid rgba(182, 235, 136,.35); }
  .verdict.good strong { color: #b6eb88; }
  .verdict.bad { background: rgba(248,113,113,.09); border: 1px solid rgba(248,113,113,.35); }
  .verdict.bad strong { color: #f87171; }
  .primary { display: block; box-sizing: border-box; width: 100%; min-height: 48px; padding: 13px 15px; border: 0; border-radius: 13px; background: #b6eb88; color: #1e3225; font: inherit; font-weight: 900; text-align: center; text-decoration: none; cursor: pointer; margin-top: auto; }

  @media (max-width: 900px) {
    .page-container {
      --mobile-bottom-space: max(12px, env(safe-area-inset-bottom, 0px));
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100svh - 58px - 12px - var(--mobile-bottom-space) - 300px)));
      --mobile-panel-height: max(266px, min(300px, calc(100svh - 58px - 12px - var(--mobile-bottom-space) - 26px - var(--mobile-arena-size))));
      min-height: calc(100dvh - 58px);
      align-items: flex-start;
      padding: 12px 0 var(--mobile-bottom-space);
    }
    .arena-grid { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto; width: min(100%, var(--mobile-arena-size)); max-width: 480px; margin: 0 auto; }
    .arena-board-container { width: 100%; height: auto; aspect-ratio: 1 / 1; order: 2; min-width: 0; touch-action: none; }
    .board-wrapper { padding: 6px; }
    .arena-panel { height: var(--mobile-panel-height); max-height: var(--mobile-panel-height); order: 1; padding: 10px 12px; gap: 8px; overscroll-behavior: contain; }
    .heading { font-size: 1.1rem; }
    .note, .verdict { font-size: .88rem; }
    .primary { min-height: 44px; padding: 10px 14px; }
  }

  /* Phones: course runs use the lesson player's frame (CourseModeChrome): the
     site navbar goes, a slim bar sits on top and the controls under the board. */
  @media (max-width: 640px) {
    .chrome-hide { display: none; }
  }
</style>
