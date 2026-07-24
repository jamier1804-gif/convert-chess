<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { Chess } from 'chess.js';
  import CourseCard from '$lib/components/CourseCard.svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { courses } from '$lib/data/courses';
  import { goto } from '$app/navigation';
  import { completedDrills, userId, pieceSet, boardTheme } from '$lib/stores/progress';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { homeIntro } from '$lib/stores/homeIntro';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { INTRO_TEST, type IntroCategory } from '$lib/data/introTest';
  import { track } from '$lib/analytics';
  import { get } from 'svelte/store';
  import '$lib/styles/theme.css';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  /* ─────────────────────────── Cold-open Safe-or-Blunder test ─────────────── */

  interface Answer {
    index: number;
    category: IntroCategory;
    isSafe: boolean;
    guessedSafe: boolean;
    correct: boolean;
    responseMs: number;
  }

  type Phase = 'question' | 'revealed' | 'result';

  let boardEl: HTMLDivElement | null = null;
  const engine = createTrainerEngine();

  let phase: Phase = 'question';
  let qIndex = 0;
  let answers: Answer[] = [];
  let lastCorrect: boolean | null = null;
  let boardSuccess = false;
  let boardFailed = false;
  let questionStart = 0;
  let revealing = false;

  $: pos = INTRO_TEST[qIndex];
  $: sideToMove = pos ? (new Chess(pos.fen).turn() === 'w' ? 'White' : 'Black') : 'White';
  $: score = answers.filter((a) => a.correct).length;
  $: buckets = (['tactical-safety', 'threat-awareness'] as IntroCategory[]).map((cat) => {
    const rows = answers.filter((a) => a.category === cat);
    return {
      cat,
      label: cat === 'tactical-safety' ? 'Tactical safety' : 'Threat awareness',
      correct: rows.filter((a) => a.correct).length,
      total: rows.length
    };
  });

  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  function showQuestion(i: number) {
    const p = INTRO_TEST[i];
    if (!p) return;
    phase = 'question';
    lastCorrect = null;
    boardSuccess = false;
    boardFailed = false;

    const chess = new Chess(p.fen);
    const side = chess.turn() === 'w' ? 'white' : 'black';
    engine.setOrientation(side);
    engine.loadFen(p.fen);
    engine.setAutoArrowsAndSquares(
      [{ orig: p.proposedUci.slice(0, 2), dest: p.proposedUci.slice(2, 4), brush: 'y' }],
      []
    );
    engine.disableUserMoves();
    engine.syncBoard();
    questionStart = Date.now();
  }

  async function playReveal(p: (typeof INTRO_TEST)[number]) {
    revealing = true;
    boardSuccess = lastCorrect === true;
    boardFailed = lastCorrect === false;
    const chess = new Chess(p.fen);
    await delay(450);
    for (const uci of p.reveal) {
      engine.loadFen(chess.fen());
      engine.setAutoArrowsAndSquares([], []);
      engine.syncBoard();
      const mv = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.length > 4 ? uci[4] : undefined
      });
      if (!mv) break;
      engine.playStep({ move: mv.san, uci });
      await delay(760);
    }
    engine.lockBoard();
    revealing = false;
  }

  function onAnswer(guessedSafe: boolean) {
    if (phase !== 'question') return;
    const p = pos;
    const responseMs = Date.now() - questionStart;
    const correct = guessedSafe === p.isSafe;
    answers = [
      ...answers,
      { index: qIndex, category: p.category, isSafe: p.isSafe, guessedSafe, correct, responseMs }
    ];

    if (answers.length === 1) track('first_answer_submitted');
    track('intro_answer', {
      index: qIndex,
      source_id: p.id,
      category: p.category,
      class: p.isSafe ? 'safe' : 'blunder',
      guessed: guessedSafe ? 'safe' : 'blunder',
      correct,
      response_ms: responseMs
    });

    lastCorrect = correct;
    phase = 'revealed';
    void playReveal(p);
  }

  function next() {
    if (revealing) return;
    if (qIndex < INTRO_TEST.length - 1) {
      qIndex += 1;
      showQuestion(qIndex);
    } else {
      phase = 'result';
      track('intro_test_completed', {
        score,
        total: INTRO_TEST.length,
        by_category: buckets.map((b) => ({ category: b.cat, correct: b.correct, total: b.total }))
      });
      track('intro_result_viewed');
      track('signup_prompt_shown');
    }
  }

  function onSaveResults() {
    track('signup_prompt_clicked');
    homeIntro.complete(); // let the global auth modal show on the homepage
    showSignInModal();
  }

  function keepTraining() {
    track('another_session_started', { destination: '/safe-or-blunder' });
    homeIntro.complete();
    goto('/safe-or-blunder');
  }

  /* ─────────────────────────── Curriculum (unchanged) ────────────────────── */

  const categoryOrder = ['Endgames', 'Tactics', 'Checkmates'];

  function getCourseProgress(course: (typeof courses)[0]): number {
    const learnDrillIds = (course.levels ?? [])
      .filter((l) => !l.id.endsWith('-practice'))
      .flatMap((l) => l.drills.map((d: any) => d.id));
    return learnDrillIds.filter((id) => $completedDrills.includes(id)).length;
  }

  $: enrichedCourses = courses.map((c) => ({ ...c, progress: getCourseProgress(c) }));
  $: grouped = categoryOrder.reduce((acc: Record<string, typeof enrichedCourses>, cat) => {
    acc[cat] = enrichedCourses.filter((c) => c.category === cat);
    return acc;
  }, {});

  let activeTab: 'all' | 'inProgress' = 'all';
  $: filteredGrouped = categoryOrder.reduce((acc: Record<string, typeof enrichedCourses>, cat) => {
    const list = grouped[cat] ?? [];
    acc[cat] = activeTab === 'inProgress' ? list.filter((c) => c.progress > 0) : list;
    return acc;
  }, {});

  /* Mixed-countdown personal best + percentile (kept from before). */
  let mixedPb: number | null = null;
  let mixedPercentile: string | null = null;
  function formatTopPercent(rank: number, total: number): string {
    const pct = Math.ceil((rank / total) * 100);
    if (pct <= 1) return 'top 1%';
    if (pct <= 5) return 'top 5%';
    if (pct <= 10) return 'top 10%';
    if (pct <= 25) return 'top 25%';
    return 'top 50%';
  }

  onMount(async () => {
    track('home_viewed');
    engine.mount(boardEl!);
    showQuestion(0);

    const val = localStorage.getItem('countdown-best-mixed--120');
    mixedPb = val ? parseInt(val) : null;
    const uid = get(userId);
    if (uid && mixedPb != null) {
      try {
        const res = await fetch(
          `/api/leaderboard?courseId=mixed&userId=${encodeURIComponent(uid)}&period=alltime`
        );
        if (res.ok) {
          const data = await res.json();
          if (data?.userRank && data?.total) mixedPercentile = formatTopPercent(data.userRank, data.total);
        }
      } catch {
        /* offline / guest → keep null */
      }
    }
  });

  onDestroy(() => engine.destroy());
</script>

<Navbar showStreakAndProfile={true} />

<div class="page-root">
  <!-- ───────────────────────── HERO: cold-open judgment test ─────────────── -->
  <section class="hero">
    <div class="hero-copy">
      <h1 class="hero-title">Stop making the moves that lose your games.</h1>
      <p class="hero-subtitle">
        Judge a real move before you see the answer — is it safe, or does it hang to something?
        Guess, then watch the exact punishment play out. No sign-up to start.
      </p>
    </div>

    <div class="arena">
      <!-- Board -->
      <div class="board-col">
        <div class="cold-board">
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

      <!-- Panel -->
      <div class="panel">
        {#if phase !== 'result'}
          <div class="panel-progress">
            <span class="panel-eyebrow">Blunder test</span>
            <span class="panel-count">{Math.min(qIndex + 1, INTRO_TEST.length)} / {INTRO_TEST.length}</span>
          </div>
          <div class="dots">
            {#each INTRO_TEST as _, i}
              <span
                class="dot"
                class:done={i < answers.length}
                class:right={answers[i]?.correct === true}
                class:wrong={answers[i]?.correct === false}
                class:current={i === qIndex}
              ></span>
            {/each}
          </div>
        {/if}

        {#if phase === 'question'}
          <p class="panel-q">
            {sideToMove} wants to play <strong>{pos.proposedSan}</strong> (shown by the arrow).
          </p>
          <p class="panel-ask">Is it safe — or a blunder?</p>
          <div class="answer-row">
            <button class="ans ans-safe" on:click={() => onAnswer(true)}>Safe</button>
            <button class="ans ans-blunder" on:click={() => onAnswer(false)}>Blunder</button>
          </div>

        {:else if phase === 'revealed'}
          <div class="verdict" class:ok={lastCorrect} class:bad={!lastCorrect}>
            <div class="verdict-head">
              {#if lastCorrect}✓ Correct{:else}✗ Not this time{/if}
              <span class="verdict-truth">— {pos.isSafe ? 'this move is safe' : `${pos.proposedSan} is a blunder`}</span>
            </div>
            <p class="verdict-body">{pos.verdict}</p>
          </div>
          <button class="next-btn" on:click={next} disabled={revealing}>
            {revealing ? 'Showing…' : qIndex < INTRO_TEST.length - 1 ? 'Next position →' : 'See your result →'}
          </button>

        {:else}
          <!-- RESULT -->
          <div class="result">
            <div class="result-score">
              <span class="result-score-num">{score}<span class="result-score-den">/{INTRO_TEST.length}</span></span>
              <span class="result-score-label">calls correct</span>
            </div>

            <div class="result-buckets">
              {#each buckets as b}
                <div class="bucket">
                  <div class="bucket-top">
                    <span class="bucket-label">{b.label}</span>
                    <span class="bucket-frac">{b.correct}/{b.total}</span>
                  </div>
                  <div class="bucket-bar">
                    <span
                      class="bucket-fill"
                      style="width: {b.total ? (b.correct / b.total) * 100 : 0}%"
                    ></span>
                  </div>
                </div>
              {/each}
            </div>

            <p class="result-caution">
              Early signal only — five positions isn't enough to know your real weaknesses yet.
              Keep playing and we'll learn which mistakes actually cost you games.
            </p>

            <div class="result-cta">
              {#if $currentUser}
                <button class="cta-primary" on:click={keepTraining}>Continue training →</button>
              {:else}
                <p class="cta-pitch">Save your results and track which mistakes keep costing you games.</p>
                <button class="cta-primary" on:click={onSaveResults}>Create a free account →</button>
                <button class="cta-secondary" on:click={keepTraining}>Keep training without an account</button>
              {/if}
            </div>
          </div>
        {/if}
      </div>
    </div>
  </section>

  <!-- ───────────────────────── CORE: judgment training ───────────────────── -->
  <section class="games-section">
    <div class="sec-head">
      <span class="sec-eyebrow sec-eyebrow-amber">Train your judgment</span>
      <h2>The two calls that decide most games</h2>
      <p class="sec-sub">Is this move safe, and who's actually better? Drill the decisions, not just the tactics.</p>
    </div>
    <div class="pt-grid pt-grid-2">
      <a href="/safe-or-blunder" class="pt-card pt-card-amber">
        <div class="pt-icon-wrap pt-icon-amber">
          <svg viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" width="32" height="32" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
        </div>
        <div class="pt-name">Safe or Blunder?</div>
        <div class="pt-desc">Call a proposed move safe or a blunder, then prove it by finding the refutation yourself.</div>
      </a>
      <a href="/position-evaluation" class="pt-card pt-card-blue">
        <div class="pt-icon-wrap pt-icon-blue">
          <svg viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2" width="32" height="32" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
        </div>
        <div class="pt-name">Position Evaluation</div>
        <div class="pt-desc">See a fresh position — call white, black, or equal, then justify it with the right reason.</div>
      </a>
    </div>
  </section>

  <!-- ───────────────────────── PLAY & SHARE ──────────────────────────────── -->
  <section class="games-section">
    <div class="sec-head">
      <span class="sec-eyebrow sec-eyebrow-orange">Play &amp; share</span>
      <h2>Test your eye, then challenge a friend</h2>
    </div>
    <div class="pt-grid pt-grid-2">
      <a href="/guess-the-elo" class="pt-card pt-card-orange pt-card-feature">
        <div class="pt-icon-wrap pt-icon-orange">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fb923c" stroke-width="2" width="32" height="32" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20a8 8 0 1 0-8-8"/><path d="M12 12l4-3"/><path d="M4 12H2M6.3 6.3 4.9 4.9"/><circle cx="12" cy="12" r="1.4" fill="#fb923c" stroke="none"/></svg>
        </div>
        <div class="pt-name">Guess the Elo</div>
        <div class="pt-desc">Watch a real game and guess the players' rating. The closer you land, the more you score — and the more you learn what every level actually looks like.</div>
      </a>
      <a href="/countdown/mixed?time=120" class="pt-card pt-card-green">
        <div class="pt-icon-wrap pt-icon-green">
          <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2" width="32" height="32" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        </div>
        <div class="pt-name">Countdown</div>
        <div class="pt-desc">Every endgame type, mixed and randomised, against the clock. Race the global leaderboard.</div>
        {#if mixedPb != null}
          <div class="pt-stats">
            <div class="pt-stat">
              <span class="pt-stat-val">{mixedPb}</span>
              <span class="pt-stat-label">best score</span>
            </div>
            {#if mixedPercentile}
              <div class="pt-stat">
                <span class="pt-stat-val">{mixedPercentile}</span>
                <span class="pt-stat-label">percentile</span>
              </div>
            {/if}
          </div>
        {/if}
      </a>
    </div>
  </section>

  <!-- ───────────────────────── MORE GAMES (secondary) ────────────────────── -->
  <section class="games-section more-games">
    <div class="sec-head sec-head-sm">
      <span class="sec-eyebrow sec-eyebrow-muted">More games</span>
      <p class="sec-sub">Quick board-vision warm-ups.</p>
    </div>
    <div class="more-grid">
      <a href="/pattern-hunter" class="more-card">
        <span class="more-name">Pattern Hunter</span>
        <span class="more-desc">Memorise a piece layout, then rebuild it from memory.</span>
      </a>
      <a href="/coordinate-trainer" class="more-card">
        <span class="more-name">Coordinate Trainer</span>
        <span class="more-desc">A square is called — find it before the clock runs out.</span>
      </a>
      <a href="/solitaire-chess" class="more-card">
        <span class="more-name">Solitaire Chess</span>
        <span class="more-desc">Every move a capture — whittle the cluster to one piece.</span>
      </a>
    </div>
  </section>

  <!-- ───────────────────────── CURRICULUM ────────────────────────────────── -->
  <section class="courses-section">
    <div class="section-header">
      <div class="section-header-left">
        <div class="cs-eyebrow">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="13" height="13" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          TRAINING
        </div>
        <h2>Your Curriculum</h2>
        <p class="cs-subtitle">Structured courses on endgames, tactics and checkmating patterns — work through them at your own pace.</p>
      </div>
      <div class="filter-tabs">
        <button class="tab-btn" class:active={activeTab === 'all'} on:click={() => (activeTab = 'all')}>All Courses</button>
        <button class="tab-btn" class:active={activeTab === 'inProgress'} on:click={() => (activeTab = 'inProgress')}>In Progress</button>
      </div>
    </div>

    <div class="categories">
      {#each categoryOrder as cat}
        {@const catCourses = filteredGrouped[cat] ?? []}
        {#if catCourses.length > 0}
          <div class="category-section">
            <div class="category-label">
              <span class="cat-name">{cat}</span>
              <span class="cat-count">({catCourses.length})</span>
            </div>
            <div class="grid">
              {#each catCourses as course (course.id)}
                <CourseCard {course} />
              {/each}
            </div>
          </div>
        {/if}
      {/each}
      {#if activeTab === 'inProgress' && categoryOrder.every((cat) => (filteredGrouped[cat] ?? []).length === 0)}
        <div class="empty-progress">
          <p>No courses started yet. <button class="link-btn" on:click={() => (activeTab = 'all')}>Browse all courses →</button></p>
        </div>
      {/if}
    </div>
  </section>

  <footer class="app-footer">
    <div class="footer-links">
      <span>Privacy Policy</span>
      <span>Terms of Service</span>
      <span>Support</span>
    </div>
    <div class="footer-copy">© 2026 Chesscade. All rights reserved.</div>
  </footer>
</div>

<style>
  .page-root { max-width: 1400px; margin: 0 auto; padding: 0 40px; font-family: 'Inter', sans-serif; min-height: 100vh; display: flex; flex-direction: column; }

  /* HERO */
  .hero { padding: 44px 0 40px; border-bottom: 1px solid #1a1917; }
  .hero-copy { text-align: center; max-width: 720px; margin: 0 auto 32px; }
  .hero-title { font-size: 2.7rem; font-weight: 900; line-height: 1.08; margin: 0 0 14px; letter-spacing: -1.2px; color: #fff; }
  .hero-subtitle { color: #999; font-size: 1.02rem; margin: 0; line-height: 1.6; }

  .arena { display: grid; grid-template-columns: minmax(300px, 400px) 1fr; gap: 32px; align-items: center; max-width: 980px; margin: 0 auto; }
  .board-col { width: 100%; }
  .cold-board { position: relative; width: 100%; aspect-ratio: 1 / 1; }
  .board-square { width: 100%; height: 100%; }

  /* PANEL */
  .panel {
    background: linear-gradient(145deg, #1c1b18, #161512);
    border: 1px solid #2a2928; border-radius: 18px; padding: 26px 26px 24px;
    min-height: 320px; display: flex; flex-direction: column;
  }
  .panel-progress { display: flex; justify-content: space-between; align-items: baseline; }
  .panel-eyebrow { font-size: 0.7rem; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; color: #f5c542; }
  .panel-count { font-size: 0.8rem; font-weight: 800; color: #666; }
  .dots { display: flex; gap: 7px; margin: 14px 0 20px; }
  .dot { width: 100%; height: 4px; border-radius: 4px; background: #2c2b28; transition: background 0.2s; }
  .dot.current { background: #4b4a45; }
  .dot.right { background: #44cc44; }
  .dot.wrong { background: #ef4444; }

  .panel-q { font-size: 1.05rem; color: #ddd; line-height: 1.5; margin: 8px 0 4px; }
  .panel-q strong { color: #fff; }
  .panel-ask { font-size: 0.9rem; color: #888; margin: 0 0 auto; }
  .answer-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 24px; }
  .ans { padding: 16px 0; border-radius: 12px; font-size: 1.05rem; font-weight: 800; cursor: pointer; border: 1px solid transparent; transition: transform 0.12s, filter 0.15s; }
  .ans:hover { transform: translateY(-2px); filter: brightness(1.08); }
  .ans-safe { background: rgba(68,204,68,0.14); border-color: rgba(68,204,68,0.4); color: #6ee66e; }
  .ans-blunder { background: rgba(239,68,68,0.14); border-color: rgba(239,68,68,0.4); color: #ff7b7b; }

  .verdict { margin: 4px 0 auto; padding: 16px 18px; border-radius: 12px; border: 1px solid; }
  .verdict.ok { background: rgba(68,204,68,0.08); border-color: rgba(68,204,68,0.25); }
  .verdict.bad { background: rgba(239,68,68,0.08); border-color: rgba(239,68,68,0.25); }
  .verdict-head { font-size: 1rem; font-weight: 900; color: #fff; margin-bottom: 8px; }
  .verdict-truth { font-weight: 600; color: #aaa; }
  .verdict-body { font-size: 0.92rem; color: #cfcfcf; line-height: 1.55; margin: 0; }
  .next-btn { margin-top: 22px; padding: 14px 0; border-radius: 12px; border: none; background: #44cc44; color: #0a0a0a; font-size: 1rem; font-weight: 800; cursor: pointer; transition: background 0.15s; }
  .next-btn:hover:not(:disabled) { background: #5ad95a; }
  .next-btn:disabled { opacity: 0.5; cursor: default; }

  /* RESULT */
  .result { display: flex; flex-direction: column; height: 100%; }
  .result-score { display: flex; align-items: baseline; gap: 10px; margin-bottom: 20px; }
  .result-score-num { font-size: 2.6rem; font-weight: 900; color: #fff; line-height: 1; }
  .result-score-den { font-size: 1.4rem; color: #666; }
  .result-score-label { font-size: 0.85rem; font-weight: 700; color: #888; text-transform: uppercase; letter-spacing: 0.06em; }
  .result-buckets { display: flex; flex-direction: column; gap: 12px; margin-bottom: 18px; }
  .bucket-top { display: flex; justify-content: space-between; font-size: 0.82rem; margin-bottom: 5px; }
  .bucket-label { color: #bbb; font-weight: 700; }
  .bucket-frac { color: #888; font-weight: 800; }
  .bucket-bar { height: 6px; background: #2c2b28; border-radius: 6px; overflow: hidden; }
  .bucket-fill { display: block; height: 100%; background: #f5c542; border-radius: 6px; }
  .result-caution { font-size: 0.82rem; color: #7d7d7d; line-height: 1.55; margin: 0 0 auto; padding-bottom: 18px; border-bottom: 1px solid #242320; }
  .result-cta { margin-top: 18px; display: flex; flex-direction: column; gap: 10px; }
  .cta-pitch { font-size: 0.9rem; color: #ddd; margin: 0 0 2px; line-height: 1.45; }
  .cta-primary { padding: 14px 0; border-radius: 12px; border: none; background: #44cc44; color: #0a0a0a; font-size: 1rem; font-weight: 800; cursor: pointer; transition: background 0.15s; }
  .cta-primary:hover { background: #5ad95a; }
  .cta-secondary { background: none; border: none; color: #888; font-size: 0.85rem; font-weight: 700; cursor: pointer; padding: 4px; }
  .cta-secondary:hover { color: #bbb; text-decoration: underline; }

  /* GAME SECTIONS */
  .games-section { padding: 72px 0 0; }
  .sec-head { margin-bottom: 28px; }
  .sec-head-sm { margin-bottom: 18px; }
  .sec-eyebrow { display: inline-block; font-size: 0.7rem; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 10px; }
  .sec-eyebrow-amber { color: #f5c542; }
  .sec-eyebrow-orange { color: #fb923c; }
  .sec-eyebrow-muted { color: #666; }
  .sec-head h2 { font-size: 2rem; font-weight: 900; color: #fff; margin: 0 0 8px; letter-spacing: -0.8px; }
  .sec-sub { font-size: 0.95rem; color: #666; margin: 0; max-width: 620px; }

  .pt-grid { display: grid; gap: 14px; }
  .pt-grid-2 { grid-template-columns: repeat(2, 1fr); }
  .pt-card {
    display: flex; flex-direction: column;
    background: linear-gradient(145deg, #1c1b18, #161512);
    border: 1px solid #2a2928; border-radius: 16px; padding: 24px 22px 20px; text-decoration: none;
    transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
  }
  .pt-icon-wrap { width: 56px; height: 56px; border-radius: 14px; display: flex; align-items: center; justify-content: center; margin-bottom: 16px; }
  .pt-icon-amber { background: rgba(245,197,66,0.1); border: 1px solid rgba(245,197,66,0.25); box-shadow: 0 0 24px rgba(245,197,66,0.12); }
  .pt-icon-blue { background: rgba(96,165,250,0.1); border: 1px solid rgba(96,165,250,0.25); box-shadow: 0 0 24px rgba(96,165,250,0.12); }
  .pt-icon-green { background: rgba(68,204,68,0.1); border: 1px solid rgba(68,204,68,0.25); box-shadow: 0 0 24px rgba(68,204,68,0.12); }
  .pt-icon-orange { background: rgba(251,146,60,0.1); border: 1px solid rgba(251,146,60,0.25); box-shadow: 0 0 24px rgba(251,146,60,0.12); }
  .pt-name { font-size: 1.1rem; font-weight: 900; color: #fff; letter-spacing: -0.3px; margin-bottom: 4px; }
  .pt-desc { font-size: 0.86rem; color: #8c8c8c; line-height: 1.5; }
  .pt-stats { display: flex; gap: 10px; margin-top: 14px; }
  .pt-stat { flex: 1; display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; border-radius: 10px; background: rgba(68,204,68,0.06); border: 1px solid rgba(68,204,68,0.16); }
  .pt-stat-val { font-size: 1.25rem; font-weight: 900; color: #44cc44; line-height: 1; }
  .pt-stat-label { font-size: 0.66rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #7a8a7a; }
  .pt-card-amber:hover { border-color: rgba(245,197,66,0.35); transform: translateY(-4px); box-shadow: 0 14px 40px rgba(0,0,0,0.5); }
  .pt-card-blue:hover { border-color: rgba(96,165,250,0.35); transform: translateY(-4px); box-shadow: 0 14px 40px rgba(0,0,0,0.5); }
  .pt-card-green:hover { border-color: rgba(68,204,68,0.35); transform: translateY(-4px); box-shadow: 0 14px 40px rgba(0,0,0,0.5); }
  .pt-card-orange:hover { border-color: rgba(251,146,60,0.35); transform: translateY(-4px); box-shadow: 0 14px 40px rgba(0,0,0,0.5); }

  /* MORE GAMES (de-emphasised) */
  .more-games { padding-top: 56px; }
  .more-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
  .more-card { display: flex; flex-direction: column; gap: 4px; padding: 16px 18px; border-radius: 12px; border: 1px solid #232220; background: #131210; text-decoration: none; transition: border-color 0.2s; }
  .more-card:hover { border-color: #34332f; }
  .more-name { font-size: 0.95rem; font-weight: 800; color: #cfcfcf; }
  .more-desc { font-size: 0.78rem; color: #6f6f6f; line-height: 1.45; }

  /* CURRICULUM */
  .courses-section { flex-grow: 1; padding: 80px 0 0; }
  .section-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; margin-bottom: 40px; }
  .section-header-left { display: flex; flex-direction: column; }
  .cs-eyebrow { display: inline-flex; align-items: center; gap: 7px; font-size: 0.7rem; font-weight: 800; letter-spacing: 2px; color: #fb923c; text-transform: uppercase; margin-bottom: 10px; }
  .section-header h2 { font-size: 2.5rem; font-weight: 900; color: #fff; margin: 0 0 8px; letter-spacing: -1px; }
  .cs-subtitle { font-size: 0.95rem; color: #666; margin: 0; max-width: 560px; }
  .filter-tabs { display: flex; gap: 30px; }
  .tab-btn { background: none; border: none; color: #555; font-size: 1.1rem; font-weight: 800; cursor: pointer; padding: 10px 0; position: relative; transition: color 0.2s; }
  .tab-btn.active { color: #fff; }
  .tab-btn.active::after { content: ''; position: absolute; bottom: -5px; left: 0; width: 100%; height: 4px; background: #44cc44; border-radius: 4px; }
  .categories { display: flex; flex-direction: column; gap: 60px; padding-bottom: 100px; }
  .category-label { display: flex; align-items: baseline; gap: 10px; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #1e1e1c; }
  .cat-name { font-size: 1.5rem; font-weight: 900; color: #fff; letter-spacing: -0.5px; }
  .cat-count { font-size: 1.5rem; font-weight: 900; color: #44cc44; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(560px, 1fr)); gap: 28px; }

  .empty-progress { padding: 48px 0; text-align: center; color: #555; font-size: 0.95rem; }
  .link-btn { background: none; border: none; color: #44cc44; font-weight: 700; cursor: pointer; font-size: inherit; padding: 0; }
  .link-btn:hover { text-decoration: underline; }
  .app-footer { border-top: 1px solid #1a1917; padding: 40px 0; margin-top: 40px; display: flex; justify-content: space-between; align-items: center; color: #444; font-size: 1rem; font-weight: 600; }
  .footer-links { display: flex; gap: 30px; }

  /* MOBILE */
  @media (max-width: 900px) {
    .pt-grid-2 { grid-template-columns: 1fr; }
    .more-grid { grid-template-columns: 1fr; }
    .grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 820px) {
    .arena { grid-template-columns: 1fr; gap: 22px; }
    .cold-board { max-width: 420px; margin: 0 auto; }
    .panel { min-height: 0; }
  }
  @media (max-width: 640px) {
    .page-root { padding: 0 16px; }
    .hero { padding: 32px 0; }
    .hero-title { font-size: 1.95rem; }
    .section-header { flex-direction: column; gap: 12px; align-items: flex-start; }
    .section-header h2 { font-size: 1.8rem; }
    .sec-head h2 { font-size: 1.6rem; }
    .app-footer { flex-direction: column; gap: 20px; text-align: center; }
    .footer-links { justify-content: center; flex-wrap: wrap; gap: 16px; }
    .categories { gap: 36px; padding-bottom: 60px; }
    .cat-name, .cat-count { font-size: 1.2rem; }
  }
</style>
