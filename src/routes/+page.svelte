<script lang="ts">
  import { onMount } from 'svelte';
  import CourseCard from '$lib/components/CourseCard.svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { courses } from '$lib/data/courses';
  import { goto } from '$app/navigation';
  import { completedDrills, lastVisited, userId } from '$lib/stores/progress';
  import { get } from 'svelte/store';
  import '$lib/styles/theme.css';
  import '$lib/styles/board-theme.css';

  // Mixed countdown personal best (120s) and its leaderboard percentile, if any.
  let mixedPb: number | null = null;
  let mixedPercentile: string | null = null;

  function formatTopPercent(rank: number, total: number): string {
    const pct = Math.ceil((rank / total) * 100);
    if (pct <= 1)  return 'top 1%';
    if (pct <= 5)  return 'top 5%';
    if (pct <= 10) return 'top 10%';
    if (pct <= 25) return 'top 25%';
    return 'top 50%';
  }

  onMount(async () => {
    const val = localStorage.getItem('countdown-best-mixed--120');
    mixedPb = val ? parseInt(val) : null;

    // Fetch the real percentile from the leaderboard if the user has a Mixed PB
    const uid = get(userId);
    if (uid && mixedPb != null) {
      try {
        const res = await fetch(`/api/leaderboard?courseId=mixed&userId=${encodeURIComponent(uid)}&period=alltime`);
        if (res.ok) {
          const data = await res.json();
          if (data?.userRank && data?.total) {
            mixedPercentile = formatTopPercent(data.userRank, data.total);
          }
        }
      } catch { /* offline / guest → keep null */ }
    }
  });

  function startTraining() {
    goto($lastVisited || '/train/king-pawn/level-1');
  }

  $: ctaLabel = $lastVisited ? 'Resume Training →' : 'Start Training →';

  const categoryOrder = ['Endgames', 'Tactics', 'Checkmates'];

  function getCourseProgress(course: typeof courses[0]): number {
    const learnDrillIds = (course.levels ?? [])
      .filter(l => !l.id.endsWith('-practice'))
      .flatMap(l => l.drills.map((d: any) => d.id));
    return learnDrillIds.filter(id => $completedDrills.includes(id)).length;
  }

  $: enrichedCourses = courses.map(c => ({ ...c, progress: getCourseProgress(c) }));

  $: grouped = categoryOrder.reduce((acc: Record<string, typeof enrichedCourses>, cat) => {
    acc[cat] = enrichedCourses.filter(c => c.category === cat);
    return acc;
  }, {});

  let activeTab: 'all' | 'inProgress' = 'all';

  function courseHasProgress(course: typeof enrichedCourses[0]): boolean {
    return course.progress > 0;
  }

  $: filteredGrouped = categoryOrder.reduce((acc: Record<string, typeof enrichedCourses>, cat) => {
    const list = grouped[cat] ?? [];
    acc[cat] = activeTab === 'inProgress' ? list.filter(courseHasProgress) : list;
    return acc;
  }, {});

  // Piece map for hero mockup: 'row-col' → symbol (row 0 = rank 8, col 0 = file a)
  // Position: white Qf3 just blundered into black Be4 — the coach explains why
  const pieces: Record<string, { sym: string; white: boolean }> = {
    '0-3': { sym: '♜', white: false }, // Rd8
    '0-4': { sym: '♚', white: false }, // Ke8
    '1-5': { sym: '♟', white: false }, // f7 pawn
    '1-6': { sym: '♟', white: false }, // g7 pawn
    '2-5': { sym: '♞', white: false }, // Nf6 (the setup piece)
    '3-3': { sym: '♟', white: false }, // d5 pawn (engine wanted Rxd5)
    '4-4': { sym: '♝', white: false }, // Be4 — eyes the f3 square
    '5-5': { sym: '♕', white: true  }, // Qf3 — the blunder
    '6-4': { sym: '♙', white: true  }, // e2 pawn
    '6-6': { sym: '♙', white: true  }, // g2 pawn
    '6-7': { sym: '♙', white: true  }, // h2 pawn
    '7-3': { sym: '♖', white: true  }, // Rd1
    '7-6': { sym: '♔', white: true  }, // Kg1
  };
</script>

<Navbar showStreakAndProfile={true} />

<div class="page-root">

  <section class="hero">
    <div class="hero-left">
      <h1 class="hero-title">Don't Draw.<br/><span class="cg">Convert.</span></h1>
      <p class="hero-subtitle">
        Diagnose the patterns costing you rating, drill 11 training courses, race the clock in countdown mode and sharpen your eye with minigames — all powered by Stockfish and an AI coach.
      </p>
      <div class="hero-pills">
        <!-- AI ANALYSIS — purple sparkles -->
        <div class="pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="pill-icon"><path d="M12 3v3M12 18v3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M3 12h3M18 12h3M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/></svg>
          AI Analysis
        </div>
        <!-- TROPHY / COURSES — yellow -->
        <div class="pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2.5" class="pill-icon"><path d="M8 21h8M12 17v4M7 4h10c0 5-1 7-5 7S7 9 7 4zM6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/></svg>
          {courses.length} Training Courses
        </div>
        <!-- CHECKMARK — green (unchanged) -->
        <div class="pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" class="pill-icon"><polyline points="20 6 9 17 4 12"/></svg>
          Free to Start
        </div>
      </div>
      <div class="hero-ctas">
        <a href="/my-blunders" class="cta-blunder">Analyse My Games →</a>
        <a href="/diagnosis" class="cta-secondary-btn">Diagnose My Chess →</a>
      </div>
    </div>

    <div class="hero-right">
      <div class="product-mockup">
        <div class="mockup-header">
          <div class="mockup-logo">
            <img src="/logo1.png" alt="" class="mockup-logo-img"/>
            <span class="mockup-logo-text">Convert<span class="cg">Chess</span></span>
          </div>
          <div class="mockup-review-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2.5" width="11" height="11" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><polyline points="8 21 12 17 16 21"/></svg>
            GAME REVIEW
          </div>
        </div>
        <div class="mockup-body">
          <div class="mini-board">
            {#each Array(64) as _, i}
              {@const row = Math.floor(i / 8)}
              {@const col = i % 8}
              {@const p = pieces[`${row}-${col}`]}
              <div class="sq {(row + col) % 2 === 0 ? 'sq-l' : 'sq-d'}">
                {#if p}
                  <span class="piece {p.white ? 'wp' : 'bp'}">{p.sym}</span>
                {/if}
              </div>
            {/each}
          </div>

          <div class="coach-panel">
            <div class="game-meta">
              <span class="game-meta-vs">vs <strong>Magnus_24</strong></span>
            </div>
            <div class="drill-label">MOVE 24</div>
            <div class="drill-title mockup-blunder-title">Qf3?? — Walks into the bishop</div>
            <div class="coach-row">
              <div class="coach-avatar coach-avatar-red">
                <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2" class="coach-icon">
                  <circle cx="12" cy="8" r="4"/><path d="M6 20c0-3.31 2.69-6 6-6s6 2.69 6 6"/>
                  <circle cx="12" cy="12" r="10" stroke-width="1.5"/>
                </svg>
              </div>
              <span class="coach-name coach-name-red">AI Coach</span>
            </div>
            <div class="coach-bubble">
              <p>You played <strong>Qf3</strong> trying to pressure the knight on f6. But the bishop on e4 was already pointing at that exact square.</p>
              <p><strong>Bxf3</strong> just takes the queen. Even after exf3 recapture, you've traded a queen for a bishop — down 6 points.</p>
              <p>Be4 is defended by the d5 pawn — you can't take it. Address the bishop first (kick it, block it, trade it) before any active move.</p>
            </div>
            <div class="mockup-actions">
              <div class="action-nav">
                <div class="action-btn">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="13" height="13"><polyline points="15 18 9 12 15 6"/></svg>
                </div>
                <div class="action-btn nav-next">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2.5" width="13" height="13"><polyline points="9 18 15 12 9 6"/></svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="hero-glow"></div>
  </section>

  <section class="mg-section">
    <div class="mg-header">
      <div class="mg-eyebrow">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="13" height="13" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><polyline points="8 21 12 17 16 21"/></svg>
        BLUNDER COACH
      </div>
      <h2 class="mg-title">Turn your games into training</h2>
      <p class="mg-subtitle">Review a game move by move, get a diagnosis across all of them, then drill the exact mistakes you made.</p>
    </div>

    <div class="coach-cards">
      <a class="mg-card" href="/my-blunders">
        <div class="mg-icon-wrap">
          <!-- replay / history icon — step back through past games -->
          <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2" width="30" height="30" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8"/>
            <path d="M3 3v5h5"/>
            <path d="M12 7v5l4 2"/>
          </svg>
        </div>
        <div class="mg-name">Review my games</div>
        <div class="mg-desc">Pull your last 50 games and let the AI coach walk you through every blunder.</div>
        <div class="mg-cta">Review →</div>
      </a>

      <a href="/diagnosis" class="dx-card">
        <div class="dx-icon-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2" width="32" height="32" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        </div>
        <div class="dx-name">Diagnose &amp; drill</div>
        <div class="dx-desc">Find the pattern costing you rating — then train it away with daily drills from your own games.</div>
        <div class="dx-play">Start →</div>
      </a>
    </div>
  </section>


  <section class="practice-tools-section">
    <div class="pt-header">
      <span class="pt-eyebrow">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="13" height="13" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="11" x2="10" y2="11"/><line x1="8" y1="9" x2="8" y2="13"/><line x1="15" y1="12" x2="15.01" y2="12"/><line x1="18" y1="10" x2="18.01" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/></svg>
        MINIGAMES
      </span>
      <h2 class="pt-title">Practice Tools</h2>
      <p class="pt-subtitle">Bite-sized drills that train the habits behind every good move — pattern recognition, threat awareness, position sense.</p>
    </div>
    <div class="pt-grid">
      <a href="/safe-or-blunder" class="pt-card pt-card-amber">
        <div class="pt-icon-wrap pt-icon-amber">
          <svg viewBox="0 0 24 24" fill="none" stroke="#f5c542" stroke-width="2" width="32" height="32" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
        </div>
        <div class="pt-name">Safe or Blunder?</div>
        <div class="pt-desc">See a position and a proposed move — call it safe or a blunder, then prove it with the refutation. Tartakower said "the blunders are all there on the board, waiting to be made"; the trained eye spots them before you commit.</div>
        <div class="pt-play">Play →</div>
      </a>
      <a href="/survive" class="pt-card pt-card-red">
        <div class="pt-icon-wrap pt-icon-red">
          <svg viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2" width="32" height="32" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        </div>
        <div class="pt-name">Survive</div>
        <div class="pt-desc">You're under fire — find the one precise move that holds the position. Defence wins games too: Petrosian built a world title on it. Rapid-fire defensive puzzles that train the save you'd otherwise miss under pressure.</div>
        <div class="pt-play">Play →</div>
      </a>
      <a href="/position-evaluation" class="pt-card pt-card-blue">
        <div class="pt-icon-wrap pt-icon-blue">
          <svg viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2" width="32" height="32" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
        </div>
        <div class="pt-name">Position Evaluation</div>
        <div class="pt-desc">See a fresh position — call white, black, or equal, then justify it with the right reason. Capablanca said you should know the verdict in seconds before calculating a single line; the static skill behind every confident move.</div>
        <div class="pt-play">Play →</div>
      </a>
      <a href="/pattern-hunter" class="pt-card pt-card-purple">
        <div class="pt-icon-wrap pt-icon-purple">
          <svg viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2" width="32" height="32" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
        </div>
        <div class="pt-name">Pattern Hunter</div>
        <div class="pt-desc">Memorise a scatter of pieces on the board, then rebuild it from a tray after it's wiped clean. Koltanowski carried entire boards in his head; this is the raw recall behind that trick.</div>
        <div class="pt-play">Play →</div>
      </a>
      <a href="/countdown/mixed?time=120" class="pt-card pt-card-green">
        <div class="pt-icon-wrap pt-icon-green">
          <svg viewBox="0 0 24 24" fill="none" stroke="#44cc44" stroke-width="2" width="32" height="32" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        </div>
        <div class="pt-name">Countdown</div>
        <div class="pt-desc">Every endgame type, mixed and randomised, against the clock. No hints, no coaching — just you, the position, and the timer, sharpening the speed behind your technique.</div>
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
        <div class="pt-play">Play →</div>
      </a>
    </div>
  </section>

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
        <button class="tab-btn" class:active={activeTab === 'all'} on:click={() => activeTab = 'all'}>All Courses</button>
        <button class="tab-btn" class:active={activeTab === 'inProgress'} on:click={() => activeTab = 'inProgress'}>In Progress</button>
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
        {:else if activeTab === 'inProgress'}
          <!-- empty state for in-progress filter -->
        {/if}
      {/each}
      {#if activeTab === 'inProgress' && categoryOrder.every(cat => (filteredGrouped[cat] ?? []).length === 0)}
        <div class="empty-progress">
          <p>No courses started yet. <button class="link-btn" on:click={() => activeTab = 'all'}>Browse all courses →</button></p>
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
    <div class="footer-copy">© 2026 ConvertChess. All rights reserved.</div>
  </footer>

</div>

<style>
  .page-root { max-width: 1400px; margin: 0 auto; padding: 0 40px; font-family: 'Inter', sans-serif; min-height: 100vh; display: flex; flex-direction: column; }
  .cg { color: #44cc44; }

  /* HERO */
  .hero { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 60px; align-items: center; padding: 60px 0 40px; }
  .hero-left { position: relative; z-index: 10; }
  .hero-title { font-size: 5rem; font-weight: 900; line-height: 1; margin: 0 0 1.2rem; letter-spacing: -3px; color: #fff; }
  .hero-subtitle { color: #888; font-size: 1.1rem; margin: 0 0 2rem; line-height: 1.7; max-width: 480px; }

  .hero-pills { display: flex; gap: 12px; margin-bottom: 2.5rem; flex-wrap: wrap; }
  .pill { display: flex; align-items: center; gap: 8px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); padding: 9px 20px; border-radius: 30px; font-size: 0.85rem; font-weight: 700; color: #ccc; height: 38px; box-sizing: border-box; }
  .pill-icon { width: 15px; height: 15px; flex-shrink: 0; }
  .hero-ctas { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .cta-blunder { background: #44cc44; color: #0a0a09; border: none; padding: 16px 32px; font-size: 1.1rem; font-weight: 900; border-radius: 14px; cursor: pointer; transition: all 0.3s cubic-bezier(0.175,0.885,0.32,1.275); box-shadow: 0 0 12px rgba(68,204,68,0.35); text-decoration: none; display: inline-block; animation: breathe-green 4s infinite ease-in-out; }
  .cta-blunder:hover { transform: scale(1.05) translateY(-4px); box-shadow: 0 8px 24px rgba(68,204,68,0.5); background: #33bb33; }
  @keyframes breathe-green { 0%,100%{box-shadow:0 0 10px rgba(68,204,68,0.25)} 50%{box-shadow:0 0 22px rgba(68,204,68,0.55)} }
  .cta-secondary-btn { background: rgba(96,165,250,0.06); color: #60a5fa; border: 1px solid rgba(96,165,250,0.35); padding: 16px 28px; font-size: 1rem; font-weight: 800; border-radius: 14px; cursor: pointer; transition: background 0.2s, border-color 0.2s, color 0.2s, box-shadow 0.2s; text-decoration: none; display: inline-block; }
  .cta-secondary-btn:hover { background: rgba(96,165,250,0.14); border-color: #60a5fa; color: #93c5fd; box-shadow: 0 0 18px rgba(96,165,250,0.25); }
  .hero-glow { position: absolute; top: 10%; right: -5%; width: 600px; height: 600px; background: radial-gradient(circle, rgba(68,204,68,0.07) 0%, transparent 70%); pointer-events: none; z-index: 0; }

  /* MOCKUP */
  .hero-right { position: relative; z-index: 10; display: flex; justify-content: center; align-items: center; }
  .product-mockup { background: #111110; border: 1px solid #2a2a28; border-radius: 20px; overflow: hidden; width: 100%; max-width: 520px; box-shadow: 0 30px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(68,204,68,0.08); transform: perspective(1200px) rotateY(-5deg) rotateX(2deg); transition: transform 0.5s ease; }
  .product-mockup:hover { transform: perspective(1200px) rotateY(-1deg) rotateX(0deg); }
  .mockup-header { display: flex; justify-content: space-between; align-items: center; padding: 12px 18px; background: #0d0d0c; border-bottom: 1px solid #222; }
  .mockup-logo { display: flex; align-items: center; gap: 8px; }
  .mockup-logo-img { width: 22px; height: 22px; object-fit: contain; }
  .mockup-logo-text { font-size: 0.9rem; font-weight: 900; color: #fff; letter-spacing: -0.5px; }
  .mockup-review-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: rgba(68,204,68,0.08); border: 1px solid rgba(68,204,68,0.22); font-size: 0.68rem; font-weight: 800; letter-spacing: 1.2px; color: #44cc44; text-transform: uppercase; }
  .mockup-blunder-title { color: #e05252 !important; }
  /* game-meta strip */
  .game-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 0.7rem; color: #888; }
  .game-meta strong { color: #ddd; font-weight: 800; }
  .coach-avatar-red { background: rgba(68,204,68,0.12) !important; border-color: rgba(68,204,68,0.3) !important; }
  .coach-name-red { color: #44cc44 !important; }
  .mockup-body { display: grid; grid-template-columns: auto 1fr; }

  /* MINI BOARD */
  .mini-board { display: grid; grid-template-columns: repeat(8, 27.5px); grid-template-rows: repeat(8, 27.5px); width: 220px; height: 220px; flex-shrink: 0; border-right: 1px solid #1a1a18; }
  .sq { display: flex; align-items: center; justify-content: center; }
  .sq-l { background: #d4c9a8; }
  .sq-d { background: #5a7a4a; }
  .piece { font-size: 24px; line-height: 1; user-select: none; }
  .wp { color: #fff; text-shadow: 0 0 3px #000; }
  .bp { color: #111; }

  /* COACH PANEL */
  .coach-panel { padding: 16px 14px; display: flex; flex-direction: column; gap: 10px; background: #111110; overflow: hidden; }
  .drill-label { font-size: 0.62rem; font-weight: 700; letter-spacing: 2px; color: #44cc44; text-transform: uppercase; }
  .drill-title { font-size: 0.95rem; font-weight: 900; color: #fff; line-height: 1.2; }
  .coach-row { display: flex; align-items: center; gap: 8px; }
  .coach-avatar { width: 28px; height: 28px; border-radius: 50%; background: rgba(68,204,68,0.12); border: 1px solid rgba(68,204,68,0.3); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .coach-icon { width: 16px; height: 16px; }
  .coach-name { font-size: 0.72rem; font-weight: 700; color: #44cc44; }
  .coach-bubble { background: #1a1917; border: 1px solid #2a2a28; border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }
  .coach-bubble p { margin: 0; color: #aaa; font-size: 0.74rem; line-height: 1.5; }
  .coach-bubble strong { color: #fff; }
  .mockup-actions { display: flex; align-items: center; gap: 6px; margin-top: 2px; }
  .action-btn { width: 30px; height: 30px; border-radius: 8px; background: #1a1917; border: 1px solid #2a2a28; display: flex; align-items: center; justify-content: center; color: #555; cursor: pointer; flex-shrink: 0; }
  .nav-next { background: #44cc44; border-color: #44cc44; }
  .action-nav { display: flex; gap: 5px; margin-left: auto; }


  /* PRACTICE TOOLS */
  .practice-tools-section { padding: 80px 0 0; }
  .pt-header { margin-bottom: 36px; }
  .pt-eyebrow { display: inline-flex; align-items: center; gap: 7px; font-size: 0.7rem; font-weight: 800; letter-spacing: 2px; color: #a78bfa; text-transform: uppercase; margin-bottom: 10px; }
  .pt-title { font-size: 2.5rem; font-weight: 900; color: #fff; margin: 0 0 8px; letter-spacing: -1px; }
  .pt-subtitle { font-size: 0.95rem; color: #666; margin: 0; max-width: 560px; }
  .pt-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .pt-card {
    display: flex; flex-direction: column;
    background: linear-gradient(145deg, #1c1b18, #161512);
    border: 1px solid #2a2928;
    border-radius: 16px; padding: 24px 22px 20px; text-decoration: none;
    transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
  }
  .pt-icon-wrap {
    width: 60px; height: 60px; border-radius: 14px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    margin-bottom: 16px;
  }
  .pt-icon-amber { background: rgba(245,197,66,0.1);  border: 1px solid rgba(245,197,66,0.25);  box-shadow: 0 0 24px rgba(245,197,66,0.12); }
  .pt-icon-red   { background: rgba(248,113,113,0.1); border: 1px solid rgba(248,113,113,0.25); box-shadow: 0 0 24px rgba(248,113,113,0.12); }
  .pt-icon-blue  { background: rgba(96,165,250,0.1);  border: 1px solid rgba(96,165,250,0.25);  box-shadow: 0 0 24px rgba(96,165,250,0.12); }
  .pt-icon-green { background: rgba(68,204,68,0.1);   border: 1px solid rgba(68,204,68,0.25);   box-shadow: 0 0 24px rgba(68,204,68,0.12); }
  .pt-icon-purple { background: rgba(167,139,250,0.1); border: 1px solid rgba(167,139,250,0.25); box-shadow: 0 0 24px rgba(167,139,250,0.12); }
  .pt-name { font-size: 1.05rem; font-weight: 900; color: #fff; letter-spacing: -0.3px; margin-bottom: 4px; }
  .pt-desc { font-size: 0.83rem; color: #888; line-height: 1.5; }
  .pt-stats {
    display: flex; gap: 10px; margin-top: 14px;
  }
  .pt-stat {
    flex: 1;
    display: flex; flex-direction: column; gap: 2px;
    padding: 8px 10px; border-radius: 10px;
    background: rgba(68,204,68,0.06);
    border: 1px solid rgba(68,204,68,0.16);
  }
  .pt-stat-val { font-size: 1.25rem; font-weight: 900; color: #44cc44; line-height: 1; }
  .pt-stat-label {
    font-size: 0.66rem; font-weight: 700; letter-spacing: 0.06em;
    text-transform: uppercase; color: #7a8a7a;
  }
  .pt-play {
    display: inline-flex; align-items: center; gap: 6px;
    margin-top: 16px; align-self: flex-start;
    padding: 6px 12px; border-radius: 20px;
    background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07);
    font-size: 0.78rem; font-weight: 700; color: #555;
    transition: all 0.2s;
  }

  /* Per-card accent hover */
  .pt-card-amber:hover { border-color: rgba(245,197,66,0.35); transform: translateY(-4px); box-shadow: 0 14px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(245,197,66,0.08); }
  .pt-card-amber:hover .pt-play { color: #f5c542; background: rgba(245,197,66,0.08); border-color: rgba(245,197,66,0.2); }

  .pt-card-red:hover { border-color: rgba(248,113,113,0.35); transform: translateY(-4px); box-shadow: 0 14px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(248,113,113,0.08); }
  .pt-card-red:hover .pt-play { color: #f87171; background: rgba(248,113,113,0.08); border-color: rgba(248,113,113,0.2); }

  .pt-card-blue:hover { border-color: rgba(96,165,250,0.35); transform: translateY(-4px); box-shadow: 0 14px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(96,165,250,0.08); }
  .pt-card-blue:hover .pt-play { color: #60a5fa; background: rgba(96,165,250,0.08); border-color: rgba(96,165,250,0.2); }

  .pt-card-green:hover { border-color: rgba(68,204,68,0.35); transform: translateY(-4px); box-shadow: 0 14px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(68,204,68,0.08); }
  .pt-card-green:hover .pt-play { color: #44cc44; background: rgba(68,204,68,0.08); border-color: rgba(68,204,68,0.2); }

  .pt-card-purple:hover { border-color: rgba(167,139,250,0.35); transform: translateY(-4px); box-shadow: 0 14px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(167,139,250,0.08); }
  .pt-card-purple:hover .pt-play { color: #a78bfa; background: rgba(167,139,250,0.08); border-color: rgba(167,139,250,0.2); }

  @media (max-width: 640px) { .pt-grid { grid-template-columns: 1fr; } }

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

  /* ── My Games section ── */
  .mg-section { padding: 80px 0 0; }
  .mg-header { margin-bottom: 36px; }
  .mg-eyebrow {
    display: flex; align-items: center; gap: 7px;
    font-size: 0.7rem; font-weight: 800; letter-spacing: 2px;
    color: #44cc44; text-transform: uppercase; margin-bottom: 10px;
  }
  .mg-title { font-size: 2.5rem; font-weight: 900; color: #fff; margin: 0 0 8px; letter-spacing: -1px; }
  .mg-subtitle { font-size: 0.95rem; color: #666; margin: 0; max-width: 560px; }

  .mg-card {
    display: flex; flex-direction: column;
    background: linear-gradient(145deg, #1c1b18, #161512);
    border: 1px solid #2a2928; border-radius: 16px;
    padding: 24px 22px 20px;
    transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
    /* Whole card is now a link — kill anchor defaults so the inner
       elements keep their existing typography. */
    text-decoration: none;
    color: inherit;
  }
  .mg-card:hover {
    border-color: rgba(68,204,68,0.35);
    transform: translateY(-4px);
    box-shadow: 0 14px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(68,204,68,0.08);
  }
  .mg-card:hover .mg-cta { color: #55dd55; }
  .mg-icon-wrap {
    width: 60px; height: 60px; border-radius: 14px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    margin-bottom: 16px;
    background: rgba(68,204,68,0.1); border: 1px solid rgba(68,204,68,0.25); box-shadow: 0 0 24px rgba(68,204,68,0.12);
  }
  .mg-name { font-size: 1.05rem; font-weight: 900; color: #fff; letter-spacing: -0.3px; margin-bottom: 4px; }
  .mg-desc { font-size: 0.83rem; color: #888; line-height: 1.5; margin-bottom: 16px; }
  .mg-cta {
    align-self: flex-start;
    color: #44cc44; font-size: 0.9rem; font-weight: 800;
    letter-spacing: 0.2px;
    transition: color 0.15s;
  }

  /* ── Blunder coach cards (review + diagnose side by side) ── */
  .coach-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 16px;
  }
  .dx-card {
    display: flex; flex-direction: column;
    background: linear-gradient(145deg, #1c1b18, #161512);
    border: 1px solid #2a2928; border-radius: 16px;
    padding: 24px 22px 20px;
    text-decoration: none; color: inherit;
    transition: border-color 0.25s, transform 0.25s, box-shadow 0.25s;
  }
  .dx-card:hover {
    border-color: rgba(96,165,250,0.35);
    transform: translateY(-4px);
    box-shadow: 0 14px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(96,165,250,0.08);
  }
  .dx-icon-wrap {
    width: 60px; height: 60px; border-radius: 14px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    margin-bottom: 16px;
    background: rgba(96,165,250,0.1); border: 1px solid rgba(96,165,250,0.25);
    box-shadow: 0 0 24px rgba(96,165,250,0.12);
  }
  .dx-name { font-size: 1.05rem; font-weight: 900; color: #fff; letter-spacing: -0.3px; margin-bottom: 4px; }
  .dx-desc { font-size: 0.83rem; color: #888; line-height: 1.5; }
  .dx-play {
    display: inline-flex; align-items: center; gap: 6px;
    margin-top: 16px; align-self: flex-start;
    padding: 6px 12px; border-radius: 20px;
    background: rgba(96,165,250,0.06); border: 1px solid rgba(96,165,250,0.2);
    font-size: 0.78rem; font-weight: 700; color: #60a5fa;
    transition: background 0.2s;
  }
  .dx-card:hover .dx-play { background: rgba(96,165,250,0.14); }

  /* FOOTER */
  .empty-progress { padding: 48px 0; text-align: center; color: #555; font-size: 0.95rem; }
  .link-btn { background: none; border: none; color: #44cc44; font-weight: 700; cursor: pointer; font-size: inherit; padding: 0; }
  .link-btn:hover { text-decoration: underline; }
  .app-footer { border-top: 1px solid #1a1917; padding: 40px 0; margin-top: 40px; display: flex; justify-content: space-between; align-items: center; color: #444; font-size: 1rem; font-weight: 600; }
  .footer-links { display: flex; gap: 30px; }

  /* MOBILE */
  @media (max-width: 1024px) {
    .hero { grid-template-columns: 1fr; padding: 40px 0 60px; }
    .hero-right { display: none; }
    .hero-title { font-size: 3.5rem; }
    .grid { grid-template-columns: 1fr; }
  }

  @media (max-width: 640px) {
    .page-root { padding: 0 16px; }
    .hero-title { font-size: 2.6rem; letter-spacing: -2px; }
    .hero-subtitle { font-size: 1rem; }
    .section-header { flex-direction: column; gap: 12px; align-items: flex-start; }
    .section-header h2 { font-size: 1.8rem; }
    .filter-tabs { gap: 20px; }
    .app-footer { flex-direction: column; gap: 20px; text-align: center; }
    .footer-links { justify-content: center; flex-wrap: wrap; gap: 16px; }
    .cta-blunder, .cta-secondary-btn { padding: 14px 24px; font-size: 0.95rem; }
    .categories { gap: 36px; padding-bottom: 60px; }
    .category-label { margin-bottom: 16px; }
    .cat-name, .cat-count { font-size: 1.2rem; }
  }
</style>