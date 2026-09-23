<script lang="ts">
  import { onMount } from 'svelte';
  import GameCard from '$lib/components/GameCard.svelte';
  import CourseCard from '$lib/components/CourseCard.svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { currentUser } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import { GAMES } from '$lib/data/skills';
  import { INTRO_TEST } from '$lib/data/introTest';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { isPremium } from '$lib/stores/tier';
  import { isFreeCourse } from '$lib/courses/entitlements';
  import { getSharedStockfish } from '$lib/engine/sharedStockfish';
  import { COURSE_PRACTICE_LINE_ID, courseLinesLearned, isCourseComplete, readLineProgress } from '$lib/courses/progress';
  import type { TracksFile, Course } from '$lib/courses/types';
  import '$lib/styles/theme.css';

  /* ───────────────────────── Tracks of courses ──────────────────────────── */

  interface CourseCardData {
    id: string; title: string; description: string; startFen: string;
    linesTotal: number; linesLearned: number; completed: boolean; href: string; ctaLabel: string;
  }
  interface TrackSection {
    id: string; title: string; description: string;
    courses: CourseCardData[];
    comingSoon: { id: string; title: string; description: string }[];
  }
  let trackSections: TrackSection[] = [];
  let tracksState: 'loading' | 'loaded' | 'error' = 'loading';
  let expandedTracks = new Set<string>();
  const introPosition = INTRO_TEST[0];
  let introAnswer: 'safe' | 'blunder' | null = null;

  function answerIntro(answer: 'safe' | 'blunder') {
    introAnswer = answer;
    track('homepage_sample_answered', {
      drill_id: introPosition.id,
      answer,
      correct: (answer === 'safe') === introPosition.isSafe,
    });
  }

  function toggleTrack(id: string) {
    if (expandedTracks.has(id)) expandedTracks.delete(id);
    else expandedTracks.add(id);
    expandedTracks = expandedTracks; // trigger reactivity
    track('home_track_toggled', { track_id: id, expanded: expandedTracks.has(id) });
  }

  async function loadTracks() {
    tracksState = 'loading';
    try {
      const res = await fetch('/tracks.json');
      if (!res.ok) throw new Error('tracks unavailable');
      const data: TracksFile = await res.json();
      // Course JSON used to load one file at a time. With 26 courses that made
      // a refresh sit on the placeholder for several seconds. Fetch every
      // course concurrently, while preserving the order from tracks.json.
      const sections = await Promise.all(data.tracks.map(async (t): Promise<TrackSection> => {
        const loaded = await Promise.all(t.courses.filter((c) => c.available).map(async (c) => {
          try {
            const cRes = await fetch(`/courses/${c.id}.json`);
            if (!cRes.ok) return null;
            const course: Course = await cRes.json();
            const firstLine = course.lines[0];
            const learned = courseLinesLearned(course.id, course.lines.map((l) => l.id));
            const completed = isCourseComplete(course.id, course.lines.map((l) => l.id));
            const practiceLearned = readLineProgress(course.id, COURSE_PRACTICE_LINE_ID).learnCompletedAt ? 1 : 0;
            return {
              id: course.id,
              title: course.title,
              description: course.description,
              startFen: firstLine?.startFen ?? 'start',
              linesTotal: course.lines.length + 1,
              linesLearned: learned + practiceLearned,
              completed,
              href: `/courses/${course.id}`,
              ctaLabel: completed ? 'Review course' : learned > 0 ? 'Continue' : 'Start learning',
            } satisfies CourseCardData;
          } catch { return null; }
        }));
        return {
          id: t.id,
          title: t.title,
          description: t.description,
          courses: loaded.filter((course): course is CourseCardData => course !== null),
          comingSoon: t.courses.filter((c) => !c.available),
        };
      }));
      trackSections = sections;
      // Collapsed by default, except the first track — gives a sense of
      // what a course card looks like without the page opening onto a
      // huge wall of them once there are several tracks.
      if (sections[0]) expandedTracks = new Set([sections[0].id]);
      tracksState = 'loaded';
    } catch {
      tracksState = 'error';
    }
  }

  /* ───────────────────────── Mode grid stat badges ─────────────────────── */

  let statByGame: Record<string, string | null> = {};
  function readJson(key: string): any {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
  }
  const STAT_UNIT: Record<string, string> = {
    countdown: 'solved',
    'safe-or-blunder': 'pts',
    'mate-rush': 'pts',
    'convert-it': 'pts',
    'hold-the-draw': 'pts',
  };
  function bestFor(gameKey: string): string | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      let n = 0;
      if (gameKey === 'countdown') {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('countdown-best-')) { const v = parseInt(localStorage.getItem(k) ?? ''); if (!Number.isNaN(v) && v > n) n = v; }
        }
      } else if (gameKey === 'safe-or-blunder') {
        n = parseInt(localStorage.getItem('sob-best-run') ?? '') || 0;
      } else if (gameKey === 'mate-rush' || gameKey === 'convert-it' || gameKey === 'hold-the-draw') {
        n = readJson(`${gameKey}-stats`)?.bestScore || 0;
      }
      return n > 0 ? `${n} ${STAT_UNIT[gameKey] ?? 'pts'}` : null;
    } catch { /* ignore */ }
    return null;
  }

  onMount(() => {
    track('home_viewed');
    const map: Record<string, string | null> = {};
    for (const g of GAMES) map[g.key] = bestFor(g.key);
    statByGame = map;
    void loadTracks();
    // Warm the shared Stockfish worker as early as possible from the hub
    // page everyone lands on before picking a mode — was previously warmed
    // from the root layout on EVERY route (Pricing, Privacy, Support...),
    // most of which never touch the engine at all. getSharedStockfish() is
    // a module-level singleton, so a mode page's own call later is a no-op
    // if this already finished (or just awaits the same in-flight init).
    getSharedStockfish();
  });
</script>

<svelte:head>
  <title>ConvertChess — Learn and drill chess endgames</title>
  <meta name="description" content="Structured endgame courses with step-by-step coaching, plus free practice modes for rook endgames, mating patterns, and more." />
  <meta property="og:title" content="ConvertChess — Learn and drill chess endgames" />
  <meta property="og:description" content="Structured endgame courses with step-by-step coaching, plus free practice modes for rook endgames, mating patterns, and more." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<div class="page-root">
  <section class="hero">
    <div class="hero-copy">
      <span class="connect-eyebrow">Endgames, actually explained</span>
      <h1>Stop throwing away winning endgames.</h1>
      <p>Learn the exact techniques that decide games, then prove them against an engine that fights back.</p>
      <div class="hero-actions">
        <a class="hero-cta" href="#quick-test">Test your instincts</a>
        <a class="hero-secondary" href="#courses">Browse courses</a>
      </div>
      <span class="hero-proof">26 guided courses · 5 specialized modes · Stockfish and tablebase verified</span>
    </div>
    <div class="quick-test" id="quick-test">
      <div class="quick-board"><MiniBoard fen={introPosition.fen} size={190} /></div>
      <div class="quick-copy">
        <span class="quick-label">30-second skill check</span>
        <h2>Is <strong>{introPosition.proposedSan}</strong> safe or a blunder?</h2>
        {#if !introAnswer}
          <div class="quick-actions">
            <button on:click={() => answerIntro('safe')}>Safe</button>
            <button on:click={() => answerIntro('blunder')}>Blunder</button>
          </div>
        {:else}
          <p class:correct={(introAnswer === 'safe') === introPosition.isSafe} class="quick-verdict">
            {(introAnswer === 'safe') === introPosition.isSafe ? 'Correct.' : 'Not quite.'} {introPosition.verdict}
          </p>
          <a class="quick-continue" href="/safe-or-blunder">Train this skill →</a>
        {/if}
      </div>
    </div>
  </section>

  <!-- ── Practice modes — free practice, not tied to any course ──────────── -->
  <section class="arcade" id="practice">
    <div class="arcade-head">
      <div class="arcade-head-text">
        <span class="arcade-label">Training area</span>
        <span class="arcade-sub">
          Free practice on random endgame positions — play any of these any time.
        </span>
      </div>
      {#if $currentUser}
        <a class="progress-link" href="/profile">Your stats →</a>
      {/if}
    </div>
    <div class="arcade-grid">
      {#each GAMES as game (game.key)}
        <GameCard {game} stat={statByGame[game.key]} />
      {/each}
    </div>
  </section>

  <!-- ── Courses ───────────────────────────────────────────────────────── -->
  <section class="courses" id="courses">
    <div class="arcade-head">
      <div class="arcade-head-text">
        <span class="arcade-label">Courses</span>
        <span class="arcade-sub">Guided lessons on the techniques that win and hold endgames.</span>
      </div>
    </div>
    {#if trackSections.length}
      {#each trackSections as t (t.id)}
        {@const expanded = expandedTracks.has(t.id)}
        {@const totalCourses = t.courses.length + t.comingSoon.length}
        <div class="track-section">
          <button
            type="button"
            class="track-head"
            aria-expanded={expanded}
            on:click={() => toggleTrack(t.id)}
          >
            <span class="track-chevron" class:open={expanded}>›</span>
            <h2 class="track-title">{t.title}</h2>
            <span class="track-count">{totalCourses} {totalCourses === 1 ? 'course' : 'courses'}</span>
          </button>
          {#if expanded}
            <div class="courses-grid">
              {#each t.courses as c (c.id)}
                <CourseCard
                  title={c.title}
                  description={c.description}
                  startFen={c.startFen}
                  linesTotal={c.linesTotal}
                  linesLearned={c.linesLearned}
                  completed={c.completed}
                  href={c.href}
                  ctaLabel={c.ctaLabel}
                  locked={!isFreeCourse(c.id) && !$isPremium}
                />
              {/each}
              {#each t.comingSoon as c (c.id)}
                <div class="course-card-soon">
                  <span class="course-card-badge">Coming soon</span>
                  <h3 class="course-card-title">{c.title}</h3>
                  <p class="course-card-desc">{c.description}</p>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      {/each}
    {:else if tracksState === 'loading'}
      <div class="course-loading" aria-live="polite" aria-label="Loading courses">
        <div class="course-loading-head skeleton"></div>
        <div class="courses-grid">
          <div class="course-loading-card skeleton"></div>
          <div class="course-loading-card skeleton"></div>
        </div>
      </div>
    {:else}
      <div class="course-load-error">
        <span>Courses couldn’t load.</span>
        <button type="button" on:click={() => void loadTracks()}>Try again</button>
      </div>
    {/if}
  </section>

  <footer class="app-footer">
    <div class="footer-links">
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Service</a>
      <a href="/support">Support</a>
    </div>
    <div class="footer-copy">© 2026 ConvertChess. All rights reserved.</div>
  </footer>
</div>

<style>
  .page-root {
    position: relative;
    max-width: 1120px; margin: 0 auto; padding: 0 40px;
    font-family: 'Inter', sans-serif; min-height: 100vh;
    display: flex; flex-direction: column;
  }
  .page-root::before {
    content: ''; position: fixed; inset: 0; z-index: -1; pointer-events: none;
    background:
      radial-gradient(80% 46% at 50% -8%, rgba(67, 199, 106, 0.07), transparent 62%),
      radial-gradient(120% 70% at 50% -18%, rgba(255, 255, 255, 0.035), transparent 60%);
  }

  .hero { padding: clamp(28px, 5vw, 64px) 0 34px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(420px, 0.9fr); align-items: center; gap: 56px; }

  /* ── Hero ──────────────────────────────────────────────────────────────── */
  .hero-copy { min-width: 0; }
  .connect-eyebrow { display: block; margin-bottom: 12px; color: #62db84; font-size: 0.78rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }
  .hero-copy h1 { margin: 0; max-width: 12ch; color: #f5f3ee; font-size: clamp(2.5rem, 5vw, 4.5rem); line-height: 0.98; letter-spacing: -0.055em; font-weight: 950; }
  .hero-copy > p { max-width: 52ch; margin: 20px 0 0; color: #b5b1a8; font-size: 1.08rem; line-height: 1.6; }
  .hero-actions { display: flex; gap: 12px; margin-top: 26px; flex-wrap: wrap; }
  .hero-cta, .hero-secondary { padding: 13px 18px; border-radius: 11px; font-size: 0.9rem; font-weight: 850; text-decoration: none; }
  .hero-cta { color: #071009; background: #44cc44; }
  .hero-secondary { color: #cbc8c0; border: 1px solid #34322e; background: #151412; }
  .hero-proof { display: block; margin-top: 18px; color: #747169; font-size: 0.76rem; line-height: 1.5; }
  .quick-test { min-width: 0; display: grid; grid-template-columns: 190px 1fr; gap: 20px; padding: 20px; border: 1px solid #2c3028; border-radius: 20px; background: radial-gradient(100% 120% at 0 0, rgba(67,199,106,.1), transparent 55%), #151412; box-shadow: 0 24px 70px rgba(0,0,0,.3); scroll-margin-top: 20px; }
  .quick-board { border-radius: 12px; overflow: hidden; align-self: center; }
  .quick-copy { display: flex; min-width: 0; flex-direction: column; justify-content: center; }
  .quick-label { color: #62db84; font-size: 0.68rem; font-weight: 850; letter-spacing: .11em; text-transform: uppercase; }
  .quick-copy h2 { margin: 10px 0 18px; color: #f0eee8; font-size: 1.14rem; line-height: 1.35; }
  .quick-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
  .quick-actions button { border: 1px solid #3c3a35; border-radius: 9px; padding: 11px; color: #e5e2da; background: #211f1c; font: inherit; font-weight: 800; cursor: pointer; }
  .quick-actions button:hover { border-color: #44cc44; }
  .quick-verdict { margin: 0; color: #e5a87e; font-size: .86rem; line-height: 1.5; }
  .quick-verdict.correct { color: #8dda9c; }
  .quick-continue { margin-top: 12px; color: #62db84; font-size: .85rem; font-weight: 800; text-decoration: none; }

  /* ── Courses ─────────────────────────────────────────────────────────── */
  .courses { width: 100%; max-width: 1120px; margin: 0 auto; padding: 18px 0 0; }
  .track-section { margin: 0 0 14px; }
  .track-section:last-child { margin-bottom: 0; }
  .track-head {
    display: flex; align-items: center; gap: 12px; width: 100%;
    margin: 0 0 18px; padding: 14px 4px; border: none; background: none; cursor: pointer;
    text-align: left; border-bottom: 1px solid #211f1c;
  }
  .track-head:hover .track-title { color: #ffffff; }
  .track-chevron {
    flex-shrink: 0; display: inline-block; font-size: 1.3rem; color: #6f6c66;
    transition: transform 0.18s ease;
  }
  .track-chevron.open { transform: rotate(90deg); }
  .track-title { flex: 1; font-size: 1.5rem; font-weight: 900; letter-spacing: -0.02em; color: #f2f0ec; margin: 0; transition: color 0.15s; }
  .track-count { flex-shrink: 0; font-size: 0.82rem; font-weight: 700; color: #6f6c66; }
  .courses-grid { display: flex; flex-wrap: wrap; gap: 22px; margin-bottom: 26px; }
  .courses-grid > :global(.course-card) { flex: 1 1 calc(50% - 11px); max-width: calc(50% - 11px); }
  .course-card-soon {
    flex: 1 1 calc(50% - 11px); max-width: calc(50% - 11px); min-height: 240px;
    border-radius: 18px; padding: 28px; opacity: 0.7;
    border: 1px solid #2b2925; background: linear-gradient(158deg, #1d1c19, #151310);
    display: flex; flex-direction: column; gap: 10px;
  }
  .course-card-badge {
    align-self: flex-start; font-size: 0.68rem; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase;
    color: #a8b4c2; padding: 5px 12px; border-radius: 999px;
    background: color-mix(in srgb, #60a5fa 13%, transparent);
    border: 1px solid color-mix(in srgb, #60a5fa 30%, transparent);
  }
  .course-card-title { margin: 4px 0 0; font-size: 1.3rem; font-weight: 800; color: #f2f0ec; }
  .course-card-desc { margin: 0; color: #8f8c85; font-size: 0.95rem; line-height: 1.5; }
  .course-loading { min-height: 330px; }
  .skeleton {
    position: relative; overflow: hidden; background: #191816; border: 1px solid #24221f;
  }
  .skeleton::after {
    content: ''; position: absolute; inset: 0; transform: translateX(-100%);
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.035), transparent);
    animation: course-shimmer 1.25s infinite;
  }
  .course-loading-head { width: 100%; height: 64px; margin-bottom: 18px; border-radius: 10px; }
  .course-loading-card {
    flex: 1 1 calc(50% - 11px); max-width: calc(50% - 11px); min-height: 240px; border-radius: 18px;
  }
  .course-load-error {
    min-height: 160px; display: flex; align-items: center; justify-content: center; gap: 12px;
    color: #8f8c85; font-size: 0.9rem;
  }
  .course-load-error button {
    border: 1px solid #34312c; border-radius: 9px; padding: 8px 12px; cursor: pointer;
    background: #1d1b18; color: #d8d5cd; font: inherit; font-weight: 700;
  }
  .course-load-error button:hover { border-color: #4a4640; color: #fff; }
  @keyframes course-shimmer { to { transform: translateX(100%); } }
  @media (max-width: 700px) {
    .courses-grid > :global(.course-card),
    .course-card-soon,
    .course-loading-card { flex-basis: 100%; max-width: 100%; }
    .course-loading-card:nth-child(2) { display: none; }
  }

  /* ── Modes grid ──────────────────────────────────────────────────────── */
  .arcade { flex-grow: 1; width: 100%; max-width: 1040px; margin: 0 auto; padding: 18px 0 0; scroll-margin-top: 16px; }
  .arcade-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin: 0 0 14px; }
  .arcade-head-text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .arcade-label {
    font-size: 0.7rem; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: #77746d;
  }
  .arcade-sub { font-size: 0.86rem; color: #918e86; line-height: 1.45; }
  .arcade-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 18px; }
  .arcade-grid > :global(*) { flex: 1 1 calc(33.333% - 12px); max-width: calc(33.333% - 12px); }
  .arcade-grid > :global(.game-card) { min-height: 196px; padding: 22px; opacity: 0.88; }
  .arcade-grid > :global(.game-card:hover) { opacity: 1; }
  @media (max-width: 900px) { .arcade-grid > :global(*) { flex-basis: calc(50% - 9px); max-width: calc(50% - 9px); } }
  @media (max-width: 560px) { .arcade-grid > :global(*) { flex-basis: 100%; max-width: 100%; } }

  .progress-link { font-size: 0.82rem; font-weight: 700; color: #a8a49c; text-decoration: none; }
  .progress-link:hover { color: #e6e3db; }

  .app-footer {
    border-top: 1px solid #1a1917; padding: 26px 4px; margin-top: 44px;
    display: flex; justify-content: space-between; align-items: center;
    color: #747169; font-size: 0.8rem; font-weight: 500;
  }
  .footer-links { display: flex; gap: 24px; }
  .footer-links a { color: inherit; text-decoration: none; }
  .footer-links a:hover { color: #8f8c85; }

  @media (max-width: 900px) {
    .hero { grid-template-columns: 1fr; gap: 34px; }
    .hero-copy h1 { max-width: 15ch; }
  }

  @media (max-width: 640px) {
    .page-root { padding: 0 16px; }
    .hero { grid-template-columns: 1fr; gap: 28px; padding-top: 30px; }
    .hero-copy h1 { font-size: clamp(2.35rem, 13vw, 3.5rem); }
    .quick-test { grid-template-columns: 1fr; }
    .quick-board { justify-self: center; }
    .arcade-grid { gap: 14px; }
    .app-footer { flex-direction: column; gap: 18px; text-align: center; }
    .footer-links { justify-content: center; flex-wrap: wrap; gap: 16px; }
  }
</style>
