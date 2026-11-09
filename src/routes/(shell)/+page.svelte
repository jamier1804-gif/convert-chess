<script lang="ts">
  import { onMount } from 'svelte';
  import { afterNavigate, goto } from '$app/navigation';
  import ResultCard from '$lib/components/journey/ResultCard.svelte';
  import CourseCard from '$lib/components/redesign/CourseCard.svelte';
  import Rail from '$lib/components/redesign/Rail.svelte';
  import { BRAND } from '$lib/brand';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { authedFetch } from '$lib/authedFetch';
  import { summarizeRatingTest } from '$lib/journey/ratingResult';
  import { clearChallenge, parseBeat, readChallenge, storeChallenge } from '$lib/journey/challenge';
  import { countStep } from '$lib/funnelCount';
  import { track } from '$lib/analytics';
  import { recordEstimate } from '$lib/journey/estimateStore';
  import { setAuthReturnPath, showSignInModal, authLoading, currentUser } from '$lib/stores/auth';
  import { courseStats, examplesIn, resumeHref, computeTotals } from '$lib/redesign/progress';
  import { PLACEHOLDER_COURSES, SUBJECTS, subjectById, type SubjectId } from '$lib/redesign/subjects';
  import SubjectTile from '$lib/components/redesign/SubjectTile.svelte';
  import { PUZZLE_SUBJECTS, lessonHref } from '$lib/tactics/registry';
  import { isFreeSkill } from '$lib/courses/entitlements';
  import { lessonDone, loadTacticsProgress, tacticsProgress, tacticsTotals } from '$lib/tactics/progress';
  import type { ExamPositionResult } from '$lib/exam';
  import type { SessionPosition } from '$lib/components/session/types';
  import type { HomePageData } from '$lib/redesign/types';

  export let data: HomePageData;

  type Filter = 'all' | 'free' | 'premium' | 'progress';
  const FILTERS: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'free', label: 'Free' },
    { id: 'premium', label: 'Premium' },
    { id: 'progress', label: 'In progress' },
  ];
  let filter: Filter = 'all';
  let query = '';
  // The subject tiles filter the courses below in place; `?subject=tactics` opens with one picked.
  let subjectFilter: 'all' | SubjectId = 'all';
  function pickSubject(event: CustomEvent<string>) {
    setSubject(subjectFilter === (event.detail as SubjectId) ? 'all' : (event.detail as SubjectId));
  }
  function setSubject(next: 'all' | SubjectId) {
    subjectFilter = next;
    const url = new URL(location.href);
    if (subjectFilter === 'all') url.searchParams.delete('subject'); else url.searchParams.set('subject', subjectFilter);
    history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }
  function readSubjectParam() {
    const id = new URLSearchParams(location.search).get('subject');
    subjectFilter = id && subjectById(id) ? (id as SubjectId) : 'all';
  }

  // Tactics and Openings have their own catalogue; their courses sit beside the endgame ones.
  const PUZZLE_IDS = ['tactics', 'openings', 'strategy'] as const;
  $: puzzleTotals = { tactics: tacticsTotals($tacticsProgress, PUZZLE_SUBJECTS.tactics.courses), openings: tacticsTotals($tacticsProgress, PUZZLE_SUBJECTS.openings.courses), strategy: tacticsTotals($tacticsProgress, PUZZLE_SUBJECTS.strategy.courses) };
  // Tactics counts puzzles; Openings mixes reading and puzzles, so it counts lessons.
  const cardProgress = (id: 'tactics' | 'openings' | 'strategy', course: (typeof PUZZLE_SUBJECTS)['tactics']['courses'][number], progress: typeof $tacticsProgress) => id === 'tactics'
    ? { done: course.lessons.reduce((n, l) => n + Math.min(progress[`${course.id}/${l.id}`]?.solved.length ?? 0, l.count), 0), total: course.lessons.reduce((n, l) => n + l.count, 0) }
    : { done: course.lessons.filter((l) => lessonDone(progress, course.id, l.id, l.count)).length, total: course.lessons.length };
  /** A rough time to finish: about 4 minutes a lesson, or half a minute a puzzle in Tactics, to the nearest 5. */
  const minutesFor = (lessons: number, puzzles = 0) => Math.max(5, Math.round((puzzles ? puzzles * 0.5 : lessons * 4) / 5) * 5);
  /** A course card opens the lesson to do next: the first not finished, or the first. */
  const nextLessonHref = (course: (typeof PUZZLE_SUBJECTS)['tactics']['courses'][number], progress: typeof $tacticsProgress) => {
    const next = course.lessons.find((l) => !lessonDone(progress, course.id, l.id, l.count)) ?? course.lessons[0];
    return lessonHref(course, next.id);
  };
  $: puzzleSections = PUZZLE_IDS.filter((id) => subjectFilter === 'all' || subjectFilter === id).map((id) => ({
    id, subject: subjectById(id)!,
    courses: PUZZLE_SUBJECTS[id].courses.filter((course) => {
      if (filter === 'premium' && isFreeSkill(course.id)) return false;
      if (filter === 'free' && !isFreeSkill(course.id)) return false;
      if (filter === 'progress') { const p = cardProgress(id, course, $tacticsProgress); if (!(p.done > 0 && p.done < p.total)) return false; }
      return !needle || `${course.title} ${course.description}`.toLowerCase().includes(needle);
    }),
  })).filter((section) => section.courses.length);

  $: courses = data.levels.flatMap((level) => level.courses.map((course) => ({ course, level })));
  $: featured = courses.find(({ course }) => course.free)?.course;
  $: needle = query.trim().toLowerCase();
  $: shown = (subjectFilter === 'all' || subjectFilter === 'endgames' ? data.levels : [])
    .map((level) => ({
      ...level,
      courses: level.courses.filter((course) => {
        const done = $courseStats[course.id]?.learned ?? 0;
        if (filter === 'free' && !course.free) return false;
        if (filter === 'premium' && course.free) return false;
        if (filter === 'progress' && !(done > 0 && ($courseStats[course.id]?.learnedLessons ?? 0) < course.lessons.length)) return false;
        return !needle || `${course.title} ${course.description}`.toLowerCase().includes(needle);
      }),
    }))
    .filter((level) => level.courses.length);
  // Courses already started and not finished, so the catalogue opens on what to carry on with.
  $: inProgress = [
    ...PUZZLE_IDS.flatMap((id) => PUZZLE_SUBJECTS[id].courses.map((course) => ({ id, course, p: cardProgress(id, course, $tacticsProgress) }))
      .filter(({ p }) => p.done > 0 && p.done < p.total)
      .map(({ id, course, p }) => ({ key: `${id}/${course.id}`, title: course.title, subject: id as string, href: nextLessonHref(course, $tacticsProgress), pct: (p.done / p.total) * 100 }))),
    ...courses.filter(({ course }) => { const d = $courseStats[course.id]?.learned ?? 0; return d > 0 && ($courseStats[course.id]?.learnedLessons ?? 0) < course.lessons.length; })
      .map(({ course }) => ({ key: `endgames/${course.id}`, title: course.title, subject: 'endgames', href: startHref(course), pct: Math.min(100, (($courseStats[course.id]?.learned ?? 0) / Math.max(1, examplesIn(course))) * 100) })),
  ].slice(0, 3);
  $: soon = subjectFilter === 'all' && (filter === 'all' || filter === 'free') ? PLACEHOLDER_COURSES.filter((c) => !subjectById(c.subject)?.live && (!needle || c.title.toLowerCase().includes(needle))) : [];

  // How far through each subject, for the subject row.
  $: endgamePct = (() => { const t = computeTotals(data.levels, $courseStats); return t.total ? (t.learned / t.total) * 100 : 0; })();
  $: subjectPct = (id: string) => id === 'endgames' ? endgamePct
    : id === 'tactics' && puzzleTotals.tactics.puzzles ? (puzzleTotals.tactics.puzzlesSolved / puzzleTotals.tactics.puzzles) * 100
    : id === 'openings' && puzzleTotals.openings.lessons ? (puzzleTotals.openings.lessonsDone / puzzleTotals.openings.lessons) * 100
    : id === 'strategy' && puzzleTotals.strategy.lessons ? (puzzleTotals.strategy.lessonsDone / puzzleTotals.strategy.lessons) * 100 : 0;

  const first = (text: string) => text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text;
  const startHref = (c: { lessons: { courseId: string; lessonId: string }[] }) => `/courses/${c.lessons[0].courseId}/${c.lessons[0].lessonId}/learn`;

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

  /** Open the recommended lesson with the test result needed for its sample. */
  function showRecommendedCourse() {
    finishResultCardPath();
    countStep('result_courses_clicked');
    const href = resultSummary?.recommendedHref ?? '/';
    const target = resultExamId && resultSummary?.recommendedAction === 'lesson'
      ? `${href}${href.includes('?') ? '&' : '?'}result=${encodeURIComponent(resultExamId)}&from=rating_result`
      : href;
    showResultCard = false;
    void goto(target);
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
  afterNavigate(() => { syncResultParam(); readSubjectParam(); });


  onMount(() => {
    loadTacticsProgress();
    readSubjectParam();
    track('journey_viewed', {});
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
    window.addEventListener('pagehide', pagehide);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('pagehide', pagehide);
      document.removeEventListener('click', click, true);
    };
  });
</script>

<svelte:head>
  <title>{BRAND.homeTitle}</title>
  <meta name="description" content={BRAND.description} />
</svelte:head>

{#if showResultCard && resultSummary}
  <ResultCard rating={resultRating} solved={resultSummary.solved} total={resultSummary.total} {recommendation}
    on:close={closeResultCard} on:courses={showRecommendedCourse} on:save={saveRatingResult}
    guest={!$authLoading && !$currentUser} />
{/if}

<div class="page">
  <div class="main">
    <header class="intro">
      <span class="ui-eyebrow">Learn · Practise · Analyse</span>
      <h1 class="ui-h1">Become a better <span class="ui-accent-text">chess player.</span></h1>
      <p class="ui-lede">36 bite-sized courses, plus practice games like Puzzle Rush and Guess the Elo, full games against Maia, game review and a rating test to find your level.</p>
    </header>

    {#if featured}
      <section class="hero ui-card" aria-label="Your next lesson">
        <div class="hero-copy">
          <span class="ui-eyebrow ui-accent-text"><ShellIcon name="spark" size={14} /> {$resumeHref ? 'Pick up where you left off' : 'Start here'}</span>
          <h2>{$resumeHref ? 'Continue your lesson' : featured.title}</h2>
          <p>{$resumeHref ? 'Your next position is waiting.' : first(featured.description)}</p>
          <div class="actions">
            <a class="ui-btn start" href={$resumeHref ?? startHref(featured)}>{$resumeHref ? 'Continue' : 'Start free lesson'} <ShellIcon name="arrow" size={18} stroke={2.5} /></a>
          </div>
          <p class="note">No account needed to start.</p>
        </div>
        <div class="hero-art" aria-hidden="true">
          <span class="hero-board"><MiniBoard fen={featured.startFen} size={168} /></span>
          <span class="hero-mascot"><img src="/logo-knight.png" alt="" /></span>
        </div>
      </section>
    {/if}

    <section class="catalogue" id="courses" aria-labelledby="courses-h">
      <div class="head">
        <div><span class="ui-eyebrow">All courses</span><h2 class="ui-h2" id="courses-h">Explore courses</h2></div>
        <a class="link" href="/rating-test">Not sure where to start? <ShellIcon name="arrow" size={14} stroke={2.5} /></a>
      </div>
      {#if inProgress.length && filter === 'all' && !needle && subjectFilter === 'all'}
        <div class="continue" aria-label="Continue where you left off">
          <span class="ui-eyebrow">Continue</span>
          <div class="continue-row">
            {#each inProgress as c (c.key)}
              <a class="ui-card cont s-{c.subject}" href={c.href}><small>{subjectById(c.subject)?.name}</small><strong>{c.title}</strong><span class="ui-bar"><i style="width:{c.pct}%"></i></span></a>
            {/each}
          </div>
        </div>
      {/if}
      <div class="subjects" aria-label="Subjects">
        {#each SUBJECTS as subject (subject.id)}<SubjectTile {subject} pct={subjectPct(subject.id)} selected={subjectFilter === subject.id} on:select={pickSubject} />{/each}
      </div>
      <div class="toolbar">
        <label class="search"><ShellIcon name="search" size={18} /><input type="search" placeholder="Search courses" aria-label="Search courses" bind:value={query} /></label>
        <div class="filters" role="group" aria-label="Filter courses">
          {#each FILTERS as f (f.id)}
            <button class:on={filter === f.id} aria-pressed={filter === f.id} on:click={() => (filter = f.id)}>{f.label}</button>
          {/each}
        </div>
      </div>

      {#each puzzleSections as section (section.id)}
        <div class="stage"><span class="ui-chip">{section.subject.name}</span><strong>{section.subject.tagline}</strong><i></i><small>{section.courses.length} {section.courses.length === 1 ? 'course' : 'courses'}</small></div>
        <div class="grid">
          {#each section.courses as course (course.id)}
            <CourseCard
              href={nextLessonHref(course, $tacticsProgress)} title={course.title} description={course.description} fen={course.fen}
              subject={section.id} kicker="{section.subject.name} · {course.lessons.length} {course.lessons.length === 1 ? 'lesson' : 'lessons'}" access={isFreeSkill(course.id) ? 'free' : 'premium'}
              unit={section.id === 'tactics' ? 'puzzles' : 'lessons'}
              minutes={minutesFor(course.lessons.length, section.id === 'tactics' ? course.lessons.reduce((n, l) => n + l.count, 0) : 0)}
              progress={cardProgress(section.id, course, $tacticsProgress)} />
          {/each}
        </div>
      {/each}

      {#each shown as level (level.id)}
        <div class="stage"><span class="ui-chip">{level.label}</span><strong>{level.name}</strong><i></i><small>{level.courses.length} courses</small></div>
        <div class="grid">
          {#each level.courses as course (course.id)}
            <CourseCard
              href={startHref(course)} title={course.title} description={first(course.description)} fen={course.startFen}
              subject="endgames" kicker="Endgames · {level.label} stage" access={course.free ? 'free' : 'premium'}
              minutes={minutesFor(course.lessons.length)}
              progress={{ done: $courseStats[course.id]?.learned ?? 0, total: examplesIn(course) }} />
          {/each}
        </div>
      {/each}

      {#if soon.length}
        <div class="stage"><span class="ui-chip soon">Soon</span><strong>More subjects on the way</strong><i></i></div>
        <div class="grid">
          {#each soon as course (course.id)}
            <CourseCard href={null} title={course.title} description={course.description} fen={course.fen} subject={course.subject}
              kicker="{course.subject} · coming soon" access="soon" />
          {/each}
        </div>
      {/if}

      {#if !shown.length && !soon.length && !puzzleSections.length}
        <div class="empty"><img src="/logo-knight.png" alt="" /><p>No courses match. Try a different search or filter.</p></div>
      {/if}
    </section>
  </div>

  <Rail />
</div>

<style>
  .continue { display: grid; gap: 10px; }
  .continue-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
  .cont { display: grid; gap: 6px; padding: 14px 16px; }
  .cont:hover { border-color: var(--c); }
  .cont small { color: var(--c); font-size: 10px; font-weight: 850; letter-spacing: .1em; text-transform: uppercase; }
  .cont strong { font-size: 15px; }
  .page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; align-items: start; }
  /* No side column: the streak and level cards sit in a row above, so the courses use the full width. */
  .page > :global(.rail) { order: -1; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
  /* Phones: the lesson to start comes first, then the streak and level cards, then the courses. */
  @media (max-width: 860px) {
    .page { gap: 24px; }
    .page > .main { display: contents; }
    .intro { order: 0; }
    .hero { order: 1; }
    .page > :global(.rail) { order: 2; }
    .catalogue { order: 3; }
  }
  .main { min-width: 0; display: grid; gap: 40px; }
  .intro .ui-h1 { margin-top: 10px; }
  /* Keep a short last line from sitting alone, without adding a line. */
  .intro .ui-lede { margin-top: 10px; text-wrap: pretty; }
  @media (max-width: 400px) { .intro .ui-lede { max-width: 22em; } }
  @media (min-width: 1100px) { .intro .ui-lede { max-width: 46em; } }

  .hero { display: grid; grid-template-columns: minmax(0, 1fr) 240px; overflow: hidden; background: var(--surface-2); border-color: var(--line-strong); }
  .hero-copy { padding: 28px 32px; }
  .hero-copy .ui-eyebrow { display: inline-flex; align-items: center; gap: 7px; }
  .hero h2 { margin-top: 12px; font-size: 28px; letter-spacing: -.035em; font-weight: 900; }
  .hero-copy > p:not(.note) { margin-top: 8px; color: var(--muted); font-size: 14px; line-height: 1.55; max-width: 480px; }
  .ui-btn.start { padding: 16px 28px; font-size: 16px; }
  .actions { display: flex; align-items: center; gap: 22px; margin-top: 22px; flex-wrap: wrap; }
  .note { margin-top: 16px; color: var(--faint); font-size: 11px; font-weight: 700; }
  .hero-art { position: relative; display: grid; place-items: center; overflow: hidden; background: radial-gradient(circle at 55% 40%, #34493a, #1e2a22 75%); }
  .hero-board { display: block; border: 5px solid #5d6f5f; border-radius: 10px; overflow: hidden; transform: rotate(-5deg); box-shadow: 0 9px 0 #20382a, 0 16px 30px #0004; }
  .hero-mascot { position: absolute; right: 15px; bottom: 16px; display: grid; place-items: center; width: 58px; height: 58px; border-radius: 18px; background: #2b3d31; border: 1px solid #46604d; box-shadow: 0 4px 0 #17231b; transform: rotate(8deg); }
  .hero-mascot img { width: 55px; height: 55px; object-fit: contain; }

  .head { display: flex; justify-content: space-between; align-items: end; gap: 16px; }
  .head .ui-h2 { margin-top: 6px; }
  .link { display: inline-flex; align-items: center; gap: 6px; color: var(--accent); font-size: 12px; font-weight: 850; }

  .toolbar { display: flex; gap: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap; margin-top: 18px; }
  .search { flex: 1 1 220px; display: flex; align-items: center; gap: 9px; padding: 0 13px; border: 1px solid var(--line); border-radius: var(--r-md); background: var(--surface); color: var(--muted); }
  .search input { flex: 1; min-width: 0; height: 44px; border: 0; outline: 0; background: none; color: var(--text); font-size: 13px; }
  .search:focus-within { border-color: var(--accent); }
  .subjects { display: grid; grid-template-columns: repeat(auto-fill, minmax(165px, 1fr)); gap: 12px; margin-bottom: 18px; }
  .filters { display: flex; gap: 6px; flex-wrap: wrap; }
  .filters button { padding: 10px 14px; border: 1px solid var(--line); border-radius: 999px; background: transparent; color: var(--muted); font-size: 12px; font-weight: 800; }
  .filters button:hover { color: var(--text); background: var(--surface); }
  .filters button.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }

  .stage { display: flex; align-items: center; gap: 10px; margin: 30px 0 14px; }
  .stage .ui-chip { background: var(--surface-3); color: var(--accent); }
  .stage strong { font-size: 13px; }
  .stage i { flex: 1; height: 1px; background: var(--line); }
  .stage small { color: var(--faint); font-size: 10px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  @media (min-width: 1200px) { .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  .empty { display: flex; align-items: center; gap: 12px; margin-top: 30px; color: var(--muted); }
  .empty img { width: 48px; height: 48px; object-fit: contain; }

  @media (max-width: 760px) {
    .grid { grid-template-columns: 1fr; }
    .hero { grid-template-columns: minmax(0, 1fr) 120px; }
    .hero-copy { padding: 22px 18px; }
    .hero h2 { font-size: 22px; }
    .hero-board { transform: scale(.57) rotate(-5deg); }
    .hero-mascot { width: 42px; height: 42px; right: 5px; bottom: 10px; }
    .hero-mascot img { width: 40px; height: 40px; }
  }
  @media (max-width: 520px) { .hero { grid-template-columns: 1fr; } .hero-art { display: none; } }
</style>
