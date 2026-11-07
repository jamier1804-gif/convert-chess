<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import '$lib/styles/theme.css';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import EmojiText from '$lib/components/EmojiText.svelte';
  import { currentUser, authLoading, setAuthReturnPath, showSignInModal } from '$lib/stores/auth';
  import ResultCard from '$lib/components/journey/ResultCard.svelte';
  import { authedFetch } from '$lib/authedFetch';
  import { summarizeRatingTest } from '$lib/journey/ratingResult';
  import { clearChallenge, parseBeat, readChallenge, storeChallenge } from '$lib/journey/challenge';
  import { promptSignup } from '$lib/signupPrompt';
  import { countStep } from '$lib/funnelCount';
  import type { ExamPositionResult } from '$lib/exam';
  import type { SessionPosition } from '$lib/components/session/types';
  import { isPremium } from '$lib/stores/tier';
  import { track } from '$lib/analytics';
  import { latestEstimate, recordEstimate } from '$lib/journey/estimateStore';
  import { masteryEvidenceMatches } from '$lib/journey/masterySets';
  import { readLineProgress, readExamplesInProgress, readResumeHref } from '$lib/courses/progress';
  import type { HomeCourse, HomePageData } from './+page.server';

  export let data: HomePageData;

  // Per course: examples learned and lessons finished (from local progress).
  let stats: Record<string, { learned: number; learnedLessons: number }> = {};
  // Mastery Test positions passed per course, from the server's graded results.
  let masteredBy: Record<string, number> = {};
  let resumeHref: string | null = null;
  let loadedFor: string | null | undefined = undefined;
  type Progress = 'all' | 'progress' | 'new' | 'practice';
  type Access = 'all' | 'free' | 'premium';
  let progressFilter: Progress = 'all';
  let accessFilter: Access = 'all';
  // Chapters (Elo levels) to show; empty means all of them.
  let levelFilter: number[] = [];
  let menuOpen = false;
  let menuEl: HTMLElement;
  const PROGRESS_OPTIONS: { id: Progress; label: string }[] = [
    { id: 'all', label: 'All courses' },
    { id: 'progress', label: 'In progress' },
    { id: 'new', label: 'Not started' },
    { id: 'practice', label: 'Ready to practise' },
  ];
  const ACCESS_OPTIONS: { id: Access; label: string }[] = [
    { id: 'all', label: 'Free and Premium' },
    { id: 'free', label: 'Free' },
    { id: 'premium', label: 'Premium' },
  ];
  $: activeFilters = (progressFilter !== 'all' ? 1 : 0) + (accessFilter !== 'all' ? 1 : 0) + (levelFilter.length ? 1 : 0);
  // Emoji below must exist in $lib/data/emojiAssets.json, so they render as
  // our hosted cartoon art and never as the device's default set.
  // One colour per Elo chapter, taken from the site's neon palette.
  const LEVEL_COLOUR: Record<number, string> = { 1000: '#5ee36a', 1200: '#5ee36a', 1400: '#4de3ff', 1600: '#f8c24a', 1800: '#ff8a3d', 2000: '#ff4fa3' };

  function refreshProgress() {
    const partial = readExamplesInProgress();
    const next: typeof stats = {};
    for (const level of data.levels) {
      for (const c of level.courses) {
        let learned = 0, learnedLessons = 0;
        for (const l of c.lessons) {
          const p = readLineProgress(l.courseId, l.lessonId);
          if (p.learnCompletedAt) { learned += l.examples; learnedLessons++; }
          else learned += Math.min(l.examples, partial[`${l.courseId}.${l.lessonId}`] ?? 0);
        }
        next[c.id] = { learned, learnedLessons };
      }
    }
    stats = next;
    resumeHref = readResumeHref();
    void loadMastery();
  }

  async function loadMastery() {
    const res = await fetch('/api/journey/progress', { cache: 'no-store' }).catch(() => null);
    if (!res?.ok) return;
    const body = (await res.json()) as { evidence?: { skillId: string; positionId: string; passed: boolean }[] };
    const next: Record<string, number> = {};
    for (const level of data.levels) {
      for (const c of level.courses) {
        next[c.id] = new Set((body.evidence ?? [])
          .filter((item) => item.passed && masteryEvidenceMatches(c.id, item))
          .map((item) => item.positionId)).size;
      }
    }
    masteredBy = next;
  }

  // Progress is unreadable until Auth confirms a user, so read it then, and
  // again whenever a server sync brings in progress from another device.
  $: if (!$authLoading && loadedFor !== ($currentUser?.id ?? null)) {
    loadedFor = $currentUser?.id ?? null;
    refreshProgress();
  }

  // ── Endgame Rating Test result ─────────────────────────────────────────────
  // The rating test sends people here with ?result=<examId> when it finishes.
  // The card shows over the courses, with one way on: the course it recommends,
  // brought into view and lit up on the page behind.
  let resultExamId: string | null = null;
  let resultExam: { positions: SessionPosition[]; results: (ExamPositionResult | null)[]; rating: number | null } | null = null;
  let showResultCard = false;
  let resultCardTracked = false;
  let resultCardShownAt = 0;
  let resultCardExitTracked = false;
  let postCloseAwaitingEngagement = false;
  let challenge: number | null = null; // a friend's rating from a ?beat= link
  let highlightSkillId: string | null = null;

  $: resultRating = resultExam?.rating ?? null;
  $: resultSummary = resultExam
    ? summarizeRatingTest({ positions: resultExam.positions, results: resultExam.results, rating: resultRating })
    : null;
  // What the card recommends and why: the course, and what the test showed.
  $: recommendation = (() => {
    const skill = resultSummary?.recommendedSkill;
    if (!resultSummary || !skill) return null;
    const item = resultSummary.breakdown.find((entry) => entry.name === skill.name);
    const missed = item && item.solved < item.total
      ? `You solved ${item.solved} of ${item.total} ${skill.name} ${item.total === 1 ? 'position' : 'positions'} in the test.`
      : 'You solved everything, so this is the next step up for your level.';
    return { name: skill.name, why: [missed, resultSummary.gapNote].filter(Boolean).join(' ') };
  })();
  $: if (showResultCard && resultSummary && !resultCardTracked) {
    resultCardTracked = true;
    resultCardShownAt = performance.now();
    resultCardExitTracked = false;
    if (challenge) clearChallenge(); // one challenge, one answer
    track('result_card_shown', { challenge, rating: resultRating, tier: resultSummary.recommendedTier?.id ?? null, skill: resultSummary.recommendedSkill?.id ?? null });
    countStep('result_card_shown');
  }

  async function loadResult(examId: string) {
    resultExamId = examId;
    resultCardTracked = false;
    const response = await authedFetch(`/api/levels/exam/${examId}`, { cache: 'no-store' }).catch(() => null);
    if (!response?.ok) return;
    const body = (await response.json()) as { positions: SessionPosition[]; results: (ExamPositionResult | null)[]; finished: boolean; rating: number | null };
    if (!body.finished) return; // an unfinished or unknown session: nothing to show
    resultExam = { positions: body.positions, results: body.results, rating: body.rating };
    if (body.rating != null) recordEstimate(body.rating);
    showResultCard = true;
  }

  function syncResultParam() {
    const id = new URLSearchParams(location.search).get('result');
    if (id && id !== resultExamId) void loadResult(id);
  }

  function removeResultParam() {
    const url = new URL(location.href);
    url.searchParams.delete('result');
    history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }

  function finishResultCardPath() {
    if (resultCardExitTracked || !resultCardShownAt) return;
    resultCardExitTracked = true;
    const seconds = (performance.now() - resultCardShownAt) / 1000;
    countStep(seconds < 3 ? 'result_card_dwell_lt3' : seconds < 10 ? 'result_card_dwell_3_10' : seconds < 30 ? 'result_card_dwell_10_30' : 'result_card_dwell_30_plus');
  }

  function abandonResultCard() {
    if (!showResultCard || resultCardExitTracked) return;
    finishResultCardPath();
    countStep('result_card_abandoned');
  }

  function closeResultCard() {
    finishResultCardPath();
    track('result_card_closed', { rating: resultRating, tier: resultSummary?.recommendedTier?.id ?? null, skill: resultSummary?.recommendedSkill?.id ?? null });
    countStep('result_card_closed');
    showResultCard = false;
    postCloseAwaitingEngagement = true;
    removeResultParam();
  }

  /** "View recommended courses": close the card and bring that course into view, lit up. */
  async function showRecommendedCourse() {
    finishResultCardPath();
    countStep('result_courses_clicked');
    const skillId = resultSummary?.recommendedSkill?.id ?? null;
    const tier = resultSummary?.recommendedTier?.id ?? null;
    showResultCard = false;
    postCloseAwaitingEngagement = true;
    removeResultParam();
    // Filters could be hiding it: show everything so it is there to find.
    progressFilter = 'all'; accessFilter = 'all'; levelFilter = [];
    await tick();
    const target = (skillId && document.getElementById(`skill-${skillId}`)) || (tier && document.getElementById(`chapter-${tier}`));
    highlightSkillId = skillId;
    // After the result card has gone and the layout has settled, so the scroll isn't cut short.
    await new Promise((resolve) => setTimeout(resolve, 120));
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    promptSignup('rating-save', 'rating_result', { delayMs: 2600 });
    setTimeout(() => { if (highlightSkillId === skillId) highlightSkillId = null; }, 6000);
  }

  /** A guest's save link: a free account keeps this result (guest tests are claimed on sign-up). */
  function saveRatingResult() {
    countStep('rating_test_save_clicked');
    setAuthReturnPath('/');
    showSignInModal('rating-save');
  }

  function trackPostCloseEngagement(event: MouseEvent) {
    if (!postCloseAwaitingEngagement) return;
    const target = event.target as Element | null;
    if (!target?.closest('main a, main button')) return;
    postCloseAwaitingEngagement = false;
    countStep('result_card_post_close_engaged');
  }

  // Same route, so client-side arrivals from the rating test are picked up too.
  afterNavigate(() => syncResultParam());

  // One segment per chapter on the Elo ladder (each is the 200 points below its number).
  const LADDER_TIERS = [1000, 1200, 1400, 1600, 1800, 2000];
  // The player's latest endgame Elo, when this browser has one (signed-in players).
  let elo: number | null = null;
  const readElo = () => { elo = latestEstimate(); };

  onMount(() => {
    track('journey_viewed', {});
    readElo();
    window.addEventListener('cc-estimate-updated', readElo);
    // A friend's rating from a ?beat= link, kept so it survives the test.
    const linked = parseBeat(new URLSearchParams(location.search).get('beat'));
    if (linked) {
      storeChallenge(linked);
      track('challenge_landed', { beat: linked });
    }
    challenge = linked ?? readChallenge();
    syncResultParam();
    const pagehide = () => abandonResultCard();
    const click = (event: MouseEvent) => trackPostCloseEngagement(event);
    window.addEventListener('cc-progress-synced', refreshProgress);
    window.addEventListener('pagehide', pagehide);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('cc-estimate-updated', readElo);
      window.removeEventListener('cc-progress-synced', refreshProgress);
      window.removeEventListener('pagehide', pagehide);
      document.removeEventListener('click', click, true);
    };
  });

  /** The status sticker in a card's corner, if it has one. */
  function badge(c: HomeCourse, s: typeof stats, m: typeof masteredBy): { emoji?: string; label: string; tone: string; lock?: boolean } | null {
    const x = st(c, s, m);
    if (x.learnedLessons >= c.lessons.length) {
      return x.mastered >= c.masteryTotal ? { emoji: '🏅', label: 'Mastered', tone: 'gold' } : { emoji: '✅', label: 'Learned', tone: 'green' };
    }
    return c.free ? { label: 'Free', tone: 'green', lock: false } : { label: 'Premium', tone: 'grey', lock: true };
  }

  const total = (c: HomeCourse) => c.lessons.reduce((n, l) => n + l.examples, 0);
  /** Everything a learner can complete in a course: examples to learn plus Mastery Test positions. */
  const steps = (c: HomeCourse) => total(c) + c.masteryTotal || 1;
  const st = (c: HomeCourse, s: typeof stats, m: typeof masteredBy) => ({
    ...(s[c.id] ?? { learned: 0, learnedLessons: 0 }),
    mastered: Math.min(c.masteryTotal, m[c.id] ?? 0),
  });

  function visible(c: HomeCourse, f: Progress, a: Access, s: typeof stats, m: typeof masteredBy): boolean {
    if (a === 'free' && !c.free) return false;
    if (a === 'premium' && c.free) return false;
    const x = st(c, s, m);
    if (f === 'progress') return x.learned > 0 && x.learnedLessons < c.lessons.length;
    if (f === 'new') return x.learned === 0;
    if (f === 'practice') return x.learnedLessons > 0 && x.mastered < c.masteryTotal;
    return true;
  }

  $: levels = data.levels
    .filter((lv) => !levelFilter.length || levelFilter.includes(lv.id))
    .map((lv) => ({ ...lv, courses: lv.courses.filter((c) => visible(c, progressFilter, accessFilter, stats, masteredBy)) }))
    .filter((lv) => lv.courses.length);
  $: all = data.levels.flatMap((lv) => lv.courses);
  $: totalLearned = all.reduce((n, c) => n + st(c, stats, masteredBy).learned, 0);
  $: totalExamples = all.reduce((n, c) => n + total(c), 0);
  $: totalMastered = all.reduce((n, c) => n + st(c, stats, masteredBy).mastered, 0);
  $: totalMasteryPositions = all.reduce((n, c) => n + c.masteryTotal, 0);

  /** First sentence only, so a card never ends mid-thought. */
  function blurb(text: string): string {
    const m = text.match(/^.+?[.!?](?=\s|$)/);
    return m ? m[0] : text;
  }

  /** Straight into the course: the first lesson not yet learned. */
  function courseHref(c: HomeCourse, s: typeof stats): string {
    void s; // re-evaluate once progress has loaded
    const next = c.lessons.find((l) => !readLineProgress(l.courseId, l.lessonId).learnCompletedAt) ?? c.lessons[0];
    return `/courses/${next.courseId}/${next.lessonId}/learn`;
  }
</script>

<svelte:window
  on:click={(e) => { if (menuOpen && menuEl && !menuEl.contains(e.target as Node)) menuOpen = false; }}
  on:keydown={(e) => { if (e.key === 'Escape') menuOpen = false; }}
/>

<svelte:head>
  <title>Chess Endgame Courses | ConvertChess</title>
  <meta name="description" content="Interactive chess endgame courses. Learn each technique, practise it against a human-like opponent, and master it until you can convert." />
</svelte:head>

{#if showResultCard && resultSummary}
  <ResultCard
    rating={resultRating}
    solved={resultSummary.solved}
    total={resultSummary.total}
    {recommendation}
    on:close={closeResultCard}
    on:courses={showRecommendedCourse}
    on:save={saveRatingResult}
    guest={!$authLoading && !$currentUser}
  />
{/if}

<Navbar showStreakAndProfile={true} />

<main class="home">
  <header class="hero">
    <h1>Chess Endgame Courses</h1>
    <p>Learn the endgames that win games. Then practise each one until it's automatic.</p>
  </header>

  {#if elo === null}
    <!-- New players: the one thing to do first. -->
    <a class="start-card" href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'courses' })}>
      <span class="sc-icon"><EmojiText text="🎯" /></span>
      <span class="sc-text"><strong><span class="sc-long">Not sure where to start?</span><span class="sc-short">Find your level</span></strong><small>A 3-minute test picks the right course for you.</small></span>
      <span class="sc-go"><span class="sc-long">Find your level →</span><span class="sc-short">Take the test →</span></span>
    </a>
  {:else}
    <div class="elo-bar">
      <div class="eb-top">
        <span class="eb-label">Your endgame Elo</span><b class="eb-elo">{elo}</b>
        <a class="eb-retake" href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'courses_retake' })}>Retake test</a>
      </div>
      <!-- Where that sits on the 800 to 2000+ ladder: one segment per chapter. -->
      <div class="eb-track" role="img" aria-label={`Elo ${elo} on the ladder from 800 to 2000 and above`}>
        {#each LADDER_TIERS as tier, i (tier)}
          <span class="seg"><i style:width={`${Math.round(Math.max(0, Math.min(1, (elo - (800 + i * 200)) / 200)) * 100)}%`}></i></span>
        {/each}
        <span class="eb-marker" style:left={`${Math.max(0, Math.min(100, ((elo - 800) / 1200) * 100))}%`}></span>
      </div>
      <div class="eb-ticks" aria-hidden="true">{#each [800, 1000, 1200, 1400, 1600, 1800, '2000+'] as tick}<span>{tick}</span>{/each}</div>
    </div>
  {/if}

  <div class="toolbar">
    <div class="filter" bind:this={menuEl}>
      <button type="button" class="filter-btn" class:on={activeFilters > 0} aria-haspopup="true" aria-expanded={menuOpen} on:click={() => (menuOpen = !menuOpen)}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
        <span class="btn-label">Filters</span>{#if activeFilters > 0}<b class="count">{activeFilters}</b>{/if}
      </button>
      {#if menuOpen}
        <div class="menu" role="group" aria-label="Filter courses">
          <h4>Progress</h4>
          {#each PROGRESS_OPTIONS as o}
            <label class="opt"><input type="radio" name="progress" value={o.id} bind:group={progressFilter} /><span>{o.label}</span></label>
          {/each}
          <h4>Elo</h4>
          {#each data.levels as lv (lv.id)}
            <label class="opt"><input type="checkbox" value={lv.id} bind:group={levelFilter} /><span>{lv.label} Elo</span></label>
          {/each}
          <h4>Access</h4>
          {#each ACCESS_OPTIONS as o}
            <label class="opt"><input type="radio" name="access" value={o.id} bind:group={accessFilter} /><span>{o.label}</span></label>
          {/each}
          {#if activeFilters > 0}<button type="button" class="reset" on:click={() => { progressFilter = 'all'; accessFilter = 'all'; levelFilter = []; }}>Clear filters</button>{/if}
        </div>
      {/if}
    </div>
    <div class="pills">
      <span class="total"><EmojiText text="📖" /> {totalLearned}/{totalExamples}<span class="long">{' '}lessons learned</span></span>
      <span class="total"><EmojiText text="🎯" /> {totalMastered}/{totalMasteryPositions}<span class="long">{' '}mastered</span></span>
    </div>
  </div>
  {#if resumeHref}<a class="continue" href={resumeHref} data-sveltekit-reload>Continue learning →</a>{/if}

  {#each levels as lv (lv.id)}
    <section class="level" id={`chapter-${lv.id}`}>
      <h2 class="level-head" style={`--level: ${LEVEL_COLOUR[lv.id] ?? '#5ee36a'}`}><span>{lv.label} Elo</span> {lv.name}</h2>
      <div class="grid">
        {#each lv.courses as c (c.id)}
          {@const x = st(c, stats, masteredBy)}
          {@const b = badge(c, stats, masteredBy)}
          <a class="card" class:hl={highlightSkillId === c.id} id={`skill-${c.id}`} href={courseHref(c, stats)} data-sveltekit-reload>
            <div class="board"><MiniBoard fen={c.startFen} size={164} /></div>
            <div class="info">
              <div class="title-row">
                <h3>{c.title}</h3>
                {#if highlightSkillId === c.id}<span class="rec-tag">Start here</span>{/if}
                {#if b}<span class={`sticker ${b.tone}`}>{#if b.lock}<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>{:else if b.emoji}<EmojiText text={b.emoji} />{/if} {b.label}</span>{/if}
              </div>
              <p>{blurb(c.description)}</p>
              <div class="foot">
              <div class="meta">
                <span><b class="n-learn">{x.learned}/{total(c)}</b> lessons learned{' · '}<b class="n-master">{x.mastered}/{c.masteryTotal}</b> mastered</span>
              </div>
              <div class="bar" aria-hidden="true">
                <i class="prac" style={`left:0;width:${(x.mastered / steps(c)) * 100}%`}></i>
                <i class="learn" style={`left:${(x.mastered / steps(c)) * 100}%;width:${(x.learned / steps(c)) * 100}%`}></i>
              </div>
              <span class="cta">
                {#if x.learnedLessons >= c.lessons.length && c.lessons.length > 0}{x.mastered < c.masteryTotal ? "Learned. Now practise it →" : 'Mastered →'}
                {:else if x.learned > 0}Continue →
                {:else if !c.free && !$isPremium}Preview the first lesson →
                {:else}Start course →{/if}
              </span>
              </div>
            </div>
          </a>
        {/each}
      </div>
    </section>
  {:else}
    <p class="empty">No courses match.</p>
  {/each}

  <Footer />
</main>

<style>
  .home { max-width: 1240px; margin: 0 auto; padding: 28px 28px 72px; font-family: 'Inter', sans-serif; min-height: 100vh; }
  .hero { text-align: center; margin: 8px 0 28px; }
  h1 { font-size: clamp(2.2rem, 5.4vw, 3.6rem); font-weight: 800; letter-spacing: -0.03em; line-height: 1.08; margin: 0 0 10px; color: #fff; }
  .hero p { margin: 0; color: #8d8a83; font-size: 1.08rem; }
  .toolbar { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 26px; }
  .filter { position: relative; }
  .filter-btn { display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 16px; border-radius: 14px; border: 1px solid #272725; background: #121211; color: #e7e4dd; font: inherit; font-size: 0.92rem; font-weight: 600; cursor: pointer; }
  .filter-btn:hover, .filter-btn.on { border-color: #44cc44; }
  .count { display: inline-grid; place-items: center; min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: #44cc44; color: #07130a; font-size: 0.75rem; }
  .menu { position: absolute; z-index: 20; top: calc(100% + 8px); left: 0; width: 240px; padding: 14px 16px 16px; border-radius: 14px; border: 1px solid #2e2e2b; background: #161615; box-shadow: 0 14px 40px rgba(0, 0, 0, .55); }
  .menu h4 { margin: 12px 0 6px; font-size: 0.78rem; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: #77736c; }
  .menu h4:first-child { margin-top: 0; }
  .opt { display: flex; align-items: center; gap: 10px; padding: 6px 0; color: #d7d4cd; font-size: 0.92rem; cursor: pointer; }
  .menu { max-height: min(80vh, 560px); overflow-y: auto; }
  .opt input { accent-color: #44cc44; width: 16px; height: 16px; margin: 0; }
  .reset { margin-top: 12px; padding: 0; border: 0; background: none; color: #7ee29a; font: inherit; font-size: 0.85rem; font-weight: 600; cursor: pointer; }
  .pills { display: flex; flex-wrap: wrap; gap: 8px; margin-left: auto; }
  .total { display: inline-flex; align-items: center; gap: 7px; height: 44px; padding: 0 16px; text-decoration: none; border-radius: 14px; background: #121211; border: 1px solid #272725; color: #e7e4dd; font-size: 0.92rem; font-weight: 600; }
  .continue { display: flex; width: fit-content; align-items: center; height: 44px; margin: -10px auto 22px; padding: 0 18px; border-radius: 14px; background: #44cc44; color: #07130a; font-weight: 800; text-decoration: none; font-size: 0.92rem; }
  .foot { margin-top: auto; }
  .sticker.grey { color: #9a968e; }
  .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
  .card { display: flex; gap: 16px; padding: 12px; border-radius: 20px; border: 1px solid #2e2e2b; background: linear-gradient(180deg, #1c1c1a, #161615); color: inherit; text-decoration: none; transition: border-color .18s, transform .18s, box-shadow .18s; }
  .card.hl { border-color: #44cc44; box-shadow: 0 0 0 2px #44cc44, 0 0 30px rgba(68, 204, 68, .4); animation: rec-pulse 1.3s ease-in-out 3; }
  @keyframes rec-pulse { 50% { box-shadow: 0 0 0 3px #7ee29a, 0 0 46px rgba(68, 204, 68, .75); } }
  .rec-tag { flex: none; margin: 2px 0 0 auto; padding: 3px 9px; border-radius: 999px; background: #44cc44; color: #07130a; font-size: .72rem; font-weight: 850; white-space: nowrap; }
  .card:hover { border-color: #3b8f45; transform: translateY(-2px); box-shadow: 0 10px 30px rgba(0, 0, 0, .35); }
  .board { flex: none; width: 164px; height: 164px; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 10px rgba(0, 0, 0, .45); }
  .info { display: flex; flex-direction: column; min-width: 0; flex: 1; padding: 4px 4px 2px 0; }
  .level { margin-bottom: 34px; }
  .level-head { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; font-size: 1.05rem; font-weight: 700; color: #a9a59d; }
  .level-head span { color: var(--level); font-weight: 800; letter-spacing: .02em; }
  h3 { margin: 0 0 6px; font-size: 1.2rem; font-weight: 800; letter-spacing: -0.02em; color: #fff; }
  .info p { margin: 0; color: #a9a59d; font-size: 0.88rem; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .meta { display: flex; justify-content: flex-end; gap: 10px; padding-top: 8px; color: #6c6962; font-size: 0.8rem; }
  /* Like ChessReps': the filled part is yellow (mastered) then green (learned). */
  .bar .learn { background: #44cc44; }
  .bar .prac { background: #f5c542; }
  .n-learn { color: #6ee07a; font-weight: 700; }
  .n-master { color: #f5c542; font-weight: 700; }
  .title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
  .sticker { flex: none; display: inline-flex; align-items: center; gap: 5px; margin-top: 3px; font-size: 0.82rem; font-weight: 800; white-space: nowrap; }
  .sticker svg { flex: none; }
  .sticker.green { color: #7ee29a; }
  .sticker.gold { color: #f8c24a; }
  .sticker.orange { color: #ff9d5c; }
  .bar { position: relative; height: 8px; border-radius: 4px; background: #2b2b28; margin: 6px 0 8px; overflow: hidden; }
  .bar i { position: absolute; top: 0; height: 100%; }
  .cta { display: block; margin-top: 6px; color: #e7e4dd; font-size: 0.88rem; font-weight: 700; }
  .card:hover .cta { color: #7ee29a; }
  .empty { grid-column: 1 / -1; text-align: center; color: #77736c; }
  .start-card { display: flex; align-items: center; gap: 12px; margin: 0 0 16px; padding: 12px 16px; border-radius: 14px; border: 1px solid #272725; background: #121211; color: inherit; text-decoration: none; transition: border-color .15s, background .15s; }
  .start-card:hover { border-color: #3a3a37; background: #181817; }
  .sc-short { display: none; }
  .sc-icon { flex: none; font-size: 1.3rem; line-height: 1; }
  .sc-text { display: flex; flex-direction: column; gap: 1px; min-width: 0; flex: 1; }
  .sc-text strong { color: #fff; font-size: .98rem; font-weight: 750; }
  .sc-text small { color: #8d8a82; font-size: .82rem; line-height: 1.3; }
  .sc-go { flex: none; color: #7ee29a; font-size: .9rem; font-weight: 750; white-space: nowrap; }
  .elo-bar { margin: 0 0 14px; padding: 9px 14px 8px; border-radius: 14px; border: 1px solid #272725; background: #121211; }
  .eb-top { display: flex; align-items: baseline; gap: 8px; }
  .eb-label { color: #a9a59d; font-size: .8rem; font-weight: 600; }
  .eb-elo { color: #7ee29a; font-size: 1.05rem; font-weight: 850; font-variant-numeric: tabular-nums; }
  .eb-retake { margin-left: auto; color: #8d8a82; font-size: .76rem; font-weight: 600; text-decoration: underline; }
  .eb-track { position: relative; display: grid; grid-template-columns: repeat(6, 1fr); gap: 3px; height: 6px; margin-top: 7px; }
  .seg { position: relative; overflow: hidden; border-radius: 2px; background: #2a2a27; }
  .seg:first-child { border-radius: 999px 2px 2px 999px; }
  .seg:nth-child(6) { border-radius: 2px 999px 999px 2px; }
  .seg i { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg, #39ba5f, #73e690); }
  .eb-marker { position: absolute; top: -3px; width: 3px; height: 12px; margin-left: -1.5px; border-radius: 2px; background: #fff; box-shadow: 0 0 8px rgba(255, 255, 255, .6); }
  .eb-ticks { display: flex; justify-content: space-between; margin-top: 4px; color: #6f6d67; font-size: .58rem; font-weight: 700; font-variant-numeric: tabular-nums; }
  @media (max-width: 900px) { .grid { grid-template-columns: 1fr; } }
  /* Phones, laid out like ChessReps': one compact row of controls, then horizontal
     cards with the board on the left. */
  @media (max-width: 640px) {
    .home { padding: 8px 14px 56px; }
    .hero { margin: 4px 0 18px; }
    h1 { font-size: 1.95rem; margin-bottom: 8px; }
    .hero p { font-size: .95rem; }
    .toolbar { gap: 8px; margin-bottom: 20px; }
    .pills { display: contents; }
    .filter-btn { height: 40px; padding: 0 12px; }
    .btn-label, .long { display: none; }
    .total { height: 40px; padding: 0 12px; font-size: .85rem; }
    .start-card { padding: 10px 14px; margin-bottom: 12px; }
    .sc-text small { display: none; }
    .sc-long { display: none; }
    .sc-short { display: inline; }
    .sc-text strong { font-size: .95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sc-text { overflow: hidden; }
    .sc-go { font-size: .85rem; }
    .start-card { gap: 10px; }
    .menu { width: min(260px, calc(100vw - 28px)); }
    .level { margin-bottom: 24px; }
    .level-head { gap: 8px; margin-bottom: 10px; font-size: .92rem; }
    .level-head span { white-space: nowrap; }
    .grid { gap: 12px; }
    .card { flex-direction: row; gap: 12px; padding: 10px; border-radius: 16px; }
    .board, .board :global(.mini-board) { width: 112px !important; height: 112px !important; }
    .board { border-radius: 10px; }
    .info { padding: 0; }
    .title-row { gap: 8px; }
    h3 { margin-bottom: 4px; font-size: 1.02rem; }
    .info p { font-size: .8rem; line-height: 1.4; }
    .meta { flex-direction: column; align-items: flex-start; gap: 0; padding-top: 6px; font-size: .74rem; }
    .meta span:first-child { display: none; }
    .bar { height: 6px; margin: 5px 0 6px; }
    .cta { margin-top: 0; font-size: .82rem; }
    .sticker { margin-top: 1px; font-size: .72rem; }
  }
</style>
