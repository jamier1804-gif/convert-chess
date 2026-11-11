<script lang="ts">
  import { onMount } from 'svelte';
  import { authLoading } from '$lib/stores/auth';
  import { afterNavigate, goto } from '$app/navigation';
  import CourseCard from '$lib/components/redesign/CourseCard.svelte';
  import { BRAND } from '$lib/brand';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { track } from '$lib/analytics';
  import { countStep } from '$lib/funnelCount';
  import { readReviewAccounts } from '$lib/review/accounts';
  import { courseStats, examplesIn, resumeHref, computeTotals } from '$lib/redesign/progress';
  import { loginStreak } from '$lib/stores/progress';
  import { PLACEHOLDER_COURSES, SUBJECTS, subjectById, type SubjectId } from '$lib/redesign/subjects';
  import { PUZZLE_SUBJECTS, lessonHref } from '$lib/tactics/registry';
  import { byDifficulty, courseElo, eloRange } from '$lib/tactics/difficulty';
  import { isFreeSkill } from '$lib/courses/entitlements';
  import { lessonDone, loadTacticsProgress, tacticsProgress, tacticsTotals } from '$lib/tactics/progress';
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
  /** A course card opens the lesson to do next: the first not finished, or the first. */
  const nextLessonHref = (course: (typeof PUZZLE_SUBJECTS)['tactics']['courses'][number], progress: typeof $tacticsProgress) => {
    const next = course.lessons.find((l) => !lessonDone(progress, course.id, l.id, l.count)) ?? course.lessons[0];
    return lessonHref(course, next.id);
  };
  // With every subject showing and nothing searched or filtered, the catalogue is a preview: a few courses per subject
  // and a way to see the rest. 54 cards in one column made the phone page eleven screens long.
  const PREVIEW = 3;
  $: overview = subjectFilter === 'all' && filter === 'all' && !needle;
  $: puzzleSections = PUZZLE_IDS.filter((id) => subjectFilter === 'all' || subjectFilter === id).map((id) => ({
    id, subject: subjectById(id)!,
    courses: byDifficulty(PUZZLE_SUBJECTS[id].courses).filter((course) => {
      if (filter === 'premium' && isFreeSkill(course.id)) return false;
      if (filter === 'free' && !isFreeSkill(course.id)) return false;
      if (filter === 'progress') { const p = cardProgress(id, course, $tacticsProgress); if (!(p.done > 0 && p.done < p.total)) return false; }
      return !needle || `${course.title} ${course.description}`.toLowerCase().includes(needle);
    }),
  })).filter((section) => section.courses.length);

  // The lesson a new visitor is handed first: Forks is free and engine-checked, and Knight forks is its first lesson
  // (the first scene's position is on the card). A player who has done it is handed the next Forks lesson instead.
  const KNIGHT_FORKS_FEN = 'r3kb2/pp3ppp/8/3N4/8/8/PPP2PPP/2KR4 w - - 0 1';
  const forksCourse = PUZZLE_SUBJECTS.tactics.courses.find((c) => c.id === 'forks');
  $: startLesson = forksCourse ? forksCourse.lessons.find((l) => !lessonDone($tacticsProgress, forksCourse.id, l.id, l.count)) ?? null : null;
  $: START_LESSON = startLesson && forksCourse ? {
    id: `tactics/forks/${startLesson.id}`,
    title: startLesson.title,
    blurb: startLesson.id === 'knight-forks' ? 'One move that attacks two pieces at once. You play it on the board, and every mistake is played out. A few minutes, no account needed.' : `${startLesson.summary} A few minutes, no account needed.`,
    href: lessonHref(forksCourse, startLesson.id),
    fen: startLesson.id === 'knight-forks' ? KNIGHT_FORKS_FEN : forksCourse.fen,
  } : null;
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
  // How many courses there are, counted from the catalogue so the line on the page never goes stale.
  $: courseTotal = courses.length + PUZZLE_IDS.reduce((n, id) => n + PUZZLE_SUBJECTS[id].courses.length, 0);
  $: countFor = { endgames: courses.length, tactics: PUZZLE_SUBJECTS.tactics.courses.length, openings: PUZZLE_SUBJECTS.openings.courses.length, strategy: PUZZLE_SUBJECTS.strategy.courses.length } as Record<string, number>;
  /** The Elo range a subject's courses cover, easiest to hardest. */
  $: rangeFor = {
    endgames: data.levels.length ? `${data.levels[0].label} to ${data.levels[data.levels.length - 1].label}` : '',
    tactics: eloRange(PUZZLE_SUBJECTS.tactics.courses) ?? '',
    openings: eloRange(PUZZLE_SUBJECTS.openings.courses) ?? '',
    strategy: eloRange(PUZZLE_SUBJECTS.strategy.courses) ?? '',
  } as Record<string, string>;
  /** "N courses": show just that subject in the catalogue and bring it into view. */
  function browse(id: SubjectId) {
    setSubject(id);
    document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // The hero's review form: a saved username is filled in.
  let reviewSite: 'lichess' | 'chesscom' = 'lichess';
  let reviewUser = '';
  /** Until sign-in is confirmed and this device's progress read, a returning learner's first-visit box is held back (see app.html). */
  let mounted = false;
  onMount(() => { mounted = true; });
  onMount(() => {
    try {
      const accounts = readReviewAccounts();
      const last = accounts.last;
      if (last === 'lichess' || last === 'chesscom') reviewSite = last;
      reviewUser = accounts[reviewSite] ?? '';
    } catch { /* storage unavailable */ }
  });
  function reviewGames(e: Event) {
    e.preventDefault();
    const name = reviewUser.trim();
    if (!name) return;
    track('home_review_submitted', { site: reviewSite });
    countStep('review_submitted');
    void goto(`/review?site=${reviewSite}&user=${encodeURIComponent(name)}`);
  }
  $: soon = subjectFilter === 'all' && (filter === 'all' || filter === 'free') ? PLACEHOLDER_COURSES.filter((c) => !subjectById(c.subject)?.live && (!needle || c.title.toLowerCase().includes(needle))) : [];

  // How far through each subject, for the subject row.
  $: endgamePct = (() => { const t = computeTotals(data.levels, $courseStats); return t.total ? (t.learned / t.total) * 100 : 0; })();
  $: subjectPct = (id: string) => id === 'endgames' ? endgamePct
    : id === 'tactics' && puzzleTotals.tactics.puzzles ? (puzzleTotals.tactics.puzzlesSolved / puzzleTotals.tactics.puzzles) * 100
    : id === 'openings' && puzzleTotals.openings.lessons ? (puzzleTotals.openings.lessonsDone / puzzleTotals.openings.lessons) * 100
    : id === 'strategy' && puzzleTotals.strategy.lessons ? (puzzleTotals.strategy.lessonsDone / puzzleTotals.strategy.lessons) * 100 : 0;

  const first = (text: string) => text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text;
  const startHref = (c: { lessons: { courseId: string; lessonId: string }[] }) => `/courses/${c.lessons[0].courseId}/${c.lessons[0].lessonId}/learn`;

  // Same route, so a client-side change of ?subject= is picked up too.
  afterNavigate(() => readSubjectParam());


  onMount(() => {
    loadTacticsProgress();
    readSubjectParam();
    track('journey_viewed', {});
  });
</script>

<svelte:head>
  <title>{BRAND.homeTitle}</title>
  <meta name="description" content={BRAND.description} />
  <meta property="og:title" content="The chess coach that reviews your games" />
  <meta property="og:description" content="Free: see where you lose games compared with players at your rating, then fix it in your own positions. Lichess and Chess.com." />
</svelte:head>


<div class="page">
  <div class="main">
    <header class="intro" class:first={!(featured && $resumeHref)}>
      <h1 class="ui-h1">The chess coach that <span class="ui-accent-text">reviews your games.</span></h1>
      <p class="ui-lede">A game review that names the mistakes you keep making, {courseTotal} courses you play on the board to fix them, and a human-like opponent to prove it against.</p>
    </header>

    {#if featured && $resumeHref}
      <section class="hero ui-card" aria-label="Your next lesson">
        <div class="hero-copy">
          <div class="hero-top">
            <span class="ui-eyebrow ui-accent-text"><ShellIcon name="spark" size={14} /> Your next step</span>
            {#if $loginStreak > 0}<span class="streak-chip" title="Days in a row you have practised"><ShellIcon name="flame" size={14} fill stroke={1.5} /> {$loginStreak} day streak</span>{/if}
          </div>
          <h2>Continue your lesson</h2>
          <p>Your next position is waiting.</p>
          <div class="actions">
            <a class="ui-btn start" href={$resumeHref}>Continue <ShellIcon name="arrow" size={18} stroke={2.5} /></a>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <span class="hero-board"><MiniBoard fen={featured.startFen} size={168} /></span>
          <span class="hero-mascot"><img src="/logo-knight.png" alt="" /></span>
        </div>
      </section>
    {:else}
      <!-- A first visit: one thing to do before the catalogue. The review is the front door: it turns a visitor's
           own games into a coach report, which is the reason to come back and the reason to pay. -->
      <section class="hero ui-card" class:held={!mounted || $authLoading} aria-label="Start here">
        <div class="hero-copy">
          <div class="hero-top">
            <span class="ui-eyebrow ui-accent-text"><ShellIcon name="spark" size={14} /> Start here</span>
          </div>
          <h2>See what is costing you games.</h2>
          <p>We grade your last 30 games and show you the mistake costing you most. Free, no account.</p>
          <form class="finder" on:submit={reviewGames}>
            <div class="sites" role="radiogroup" aria-label="Where you play">
              <button type="button" class:on={reviewSite === 'lichess'} aria-checked={reviewSite === 'lichess'} role="radio" on:click={() => (reviewSite = 'lichess')}>Lichess</button>
              <button type="button" class:on={reviewSite === 'chesscom'} aria-checked={reviewSite === 'chesscom'} role="radio" on:click={() => (reviewSite = 'chesscom')}>Chess.com</button>
            </div>
            <div class="row">
              <input type="text" bind:value={reviewUser} placeholder="Your {reviewSite === 'lichess' ? 'Lichess' : 'Chess.com'} username" aria-label="Your username" autocomplete="off" autocapitalize="off" spellcheck="false" />
              <button class="ui-btn start" type="submit" disabled={!reviewUser.trim()}>Review my games <ShellIcon name="arrow" size={18} stroke={2.5} /></button>
            </div>
          </form>
          {#if START_LESSON}<p class="note">No games online yet? <a href={START_LESSON.href} on:click={() => track('home_start_lesson_clicked', { lesson: START_LESSON?.id })}>Try a free lesson: {START_LESSON.title} →</a></p>{/if}
        </div>
        <div class="hero-art" aria-hidden="true">
          <span class="hero-board"><MiniBoard fen={START_LESSON?.fen ?? KNIGHT_FORKS_FEN} size={168} /></span>
          <span class="hero-mascot"><img src="/logo-knight.png" alt="" /></span>
        </div>
      </section>
    {/if}

    <section class="paths" aria-labelledby="paths-h">
      <h2 class="ui-h2" id="paths-h">{$resumeHref ? 'Or work on something new' : 'What do you want to improve?'}</h2>
      <div class="path-grid">
        {#each SUBJECTS.filter((x) => x.live) as subject (subject.id)}
          <button type="button" class="path ui-card s-{subject.id}" on:click={() => { track('home_subject_browse', { subject: subject.id }); browse(subject.id); }}>
            <span class="disc"><img src="/pieces/cburnett/{subject.piece}.svg" alt="" width="40" height="40" /></span>
            <span class="path-text"><strong>{subject.name}</strong><small>{subject.blurb}</small></span>
            <span class="path-meta">{countFor[subject.id]} courses · {rangeFor[subject.id]} Elo</span>
            {#if subjectPct(subject.id) > 0}<span class="ui-bar"><i style="width:{subjectPct(subject.id)}%"></i></span>{/if}
            <span class="path-go">See the courses <ShellIcon name="arrow" size={15} stroke={2.5} /></span>
          </button>
        {/each}
      </div>
      <p class="path-foot">No account needed to start.</p>
    </section>

    <section class="catalogue" id="courses" aria-labelledby="courses-h">
      <div class="head">
        <div><span class="ui-eyebrow">All courses</span><h2 class="ui-h2" id="courses-h">Explore courses</h2></div>

      </div>
      {#if inProgress.length > 1 && filter === 'all' && !needle && subjectFilter === 'all'}
        <div class="continue" aria-label="Continue where you left off">
          <span class="ui-eyebrow">Continue</span>
          <div class="continue-row">
            {#each inProgress as c (c.key)}
              <a class="ui-card cont s-{c.subject}" href={c.href}><small>{subjectById(c.subject)?.name}</small><strong>{c.title}</strong><span class="ui-bar"><i style="width:{c.pct}%"></i></span></a>
            {/each}
          </div>
        </div>
      {/if}
      {#if subjectFilter !== 'all'}
        <p class="showing">Showing {subjectById(subjectFilter)?.name} <button type="button" on:click={() => setSubject('all')}>Show all subjects ✕</button></p>
      {/if}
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
          {#each overview ? section.courses.slice(0, PREVIEW) : section.courses as course (course.id)}
            <CourseCard
              href={nextLessonHref(course, $tacticsProgress)} title={course.title} description={course.description} fen={course.fen}
              subject={section.id} kicker="{course.lessons.length} {course.lessons.length === 1 ? 'lesson' : 'lessons'} · ~{courseElo(course.id)} Elo" access={isFreeSkill(course.id) ? 'free' : 'premium'}
              unit={section.id === 'tactics' ? 'puzzles' : 'lessons'}
              progress={cardProgress(section.id, course, $tacticsProgress)} />
          {/each}
        </div>
        {#if !overview && filter === 'all' && !needle}
          {#each PUZZLE_SUBJECTS[section.id].planned as soonCourse (soonCourse.id)}
            <CourseCard href={null} title={soonCourse.title} description="Coming soon." fen={section.courses[0]?.fen ?? '8/8/8/8/8/8/8/8 w - - 0 1'} subject={section.id} kicker="{section.subject.name} · planned" access="soon" />
          {/each}
        {/if}
        {#if overview && section.courses.length > PREVIEW}
          <button type="button" class="see-all" on:click={() => { track('home_see_all', { subject: section.id }); browse(section.id); }}>See all {section.courses.length} {section.subject.name} courses <ShellIcon name="arrow" size={15} stroke={2.5} /></button>
        {/if}
      {/each}

      {#if overview && shown.length}
        {@const endgameCourses = shown.flatMap((level) => level.courses.map((course) => ({ course, level })))}
        <div class="stage"><span class="ui-chip">Endgames</span><strong>{subjectById('endgames')?.tagline}</strong><i></i><small>{endgameCourses.length} courses</small></div>
        <div class="grid">
          {#each endgameCourses.slice(0, PREVIEW) as { course, level } (course.id)}
            <CourseCard
              href={startHref(course)} title={course.title} description={first(course.description)} fen={course.startFen}
              subject="endgames" kicker="{course.lessons.length} {course.lessons.length === 1 ? 'lesson' : 'lessons'} · ~{level.label} Elo" access={course.free ? 'free' : 'premium'}
              progress={{ done: $courseStats[course.id]?.learned ?? 0, total: examplesIn(course) }} />
          {/each}
        </div>
        {#if endgameCourses.length > PREVIEW}
          <button type="button" class="see-all" on:click={() => { track('home_see_all', { subject: 'endgames' }); browse('endgames'); }}>See all {endgameCourses.length} Endgames courses <ShellIcon name="arrow" size={15} stroke={2.5} /></button>
        {/if}
      {/if}

      {#each overview ? [] : shown as level (level.id)}
        <div class="stage"><span class="ui-chip">{level.label}</span><strong>{level.name}</strong><i></i><small>{level.courses.length} courses</small></div>
        <div class="grid">
          {#each level.courses as course (course.id)}
            <CourseCard
              href={startHref(course)} title={course.title} description={first(course.description)} fen={course.startFen}
              subject="endgames" kicker="{course.lessons.length} {course.lessons.length === 1 ? 'lesson' : 'lessons'} · ~{level.label} Elo" access={course.free ? 'free' : 'premium'}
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

</div>

<style>
  :global(html[data-returning]) .hero.held { visibility: hidden; }
  .continue { display: grid; gap: 10px; }
  .continue-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
  .cont { display: grid; gap: 6px; padding: 14px 16px; }
  .cont:hover { border-color: var(--c); }
  .cont small { color: var(--c); font-size: 10px; font-weight: 850; letter-spacing: .1em; text-transform: uppercase; }
  .cont strong { font-size: 15px; }
  .page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; align-items: start; }
  .page > :global(*) { min-width: 0; }
  .main { min-width: 0; display: grid; gap: 40px; }
  .intro .ui-h1 { margin-top: 10px; }
  /* Keep a short last line from sitting alone, without adding a line. */
  .intro .ui-lede { margin-top: 10px; text-wrap: pretty; }
  @media (max-width: 400px) { .intro .ui-lede { max-width: 22em; } }
  @media (min-width: 1100px) { .intro .ui-lede { max-width: 46em; } }

  .hero { display: grid; grid-template-columns: minmax(0, 1fr) 240px; overflow: hidden; background: var(--surface-2); border-color: var(--line-strong); }
  .hero-copy { padding: 28px 32px; }
  .hero-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .streak-chip { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; background: color-mix(in srgb, var(--flame) 14%, transparent); color: var(--flame); font-size: 12px; font-weight: 850; }
  .paths { display: grid; gap: 16px; }
  .path-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  .path.ui-card { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; width: 100%; padding: 18px; overflow: hidden; font: inherit; color: inherit; text-align: left; cursor: pointer;
    background: linear-gradient(150deg, color-mix(in srgb, var(--c) 22%, var(--surface)), color-mix(in srgb, var(--c) 5%, var(--surface)) 90%);
    border-color: color-mix(in srgb, var(--c) 38%, var(--line)); box-shadow: 0 4px 0 color-mix(in srgb, var(--c) 26%, var(--bg)); transition: transform .1s, box-shadow .1s, border-color .15s; }
  .path.ui-card:hover { border-color: var(--c); }
  .path.ui-card:active { transform: translateY(3px); box-shadow: 0 1px 0 color-mix(in srgb, var(--c) 26%, var(--bg)); }
  .path .disc { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 16px; background: color-mix(in srgb, var(--c) 30%, var(--surface-2)); }
  .path .disc img { filter: drop-shadow(0 2px 0 rgba(0, 0, 0, .3)); }
  .path-text strong { display: block; font-size: 19px; letter-spacing: -.025em; }
  .path-text small { display: block; margin-top: 4px; color: var(--muted); font-size: 12.5px; line-height: 1.45; }
  .path-meta { color: var(--text); font-size: 12.5px; font-weight: 800; }
  .path .ui-bar { width: 100%; }
  .path-go { display: inline-flex; align-items: center; gap: 6px; margin-top: auto; color: var(--c); font-size: 13px; font-weight: 850; }
  .path-foot { margin: 0; color: var(--muted); font-size: 13px; }
  .path-foot small { color: var(--faint); font-weight: 800; }
  .showing { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; color: var(--muted); font-size: 13px; font-weight: 800; }
  .showing button { padding: 4px 10px; border: 1px solid var(--line); border-radius: 999px; background: none; color: var(--muted); font: inherit; font-size: 12px; cursor: pointer; }
  .showing button:hover { color: var(--text); border-color: var(--line-strong); }
  @media (max-width: 1100px) { .path-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 560px) {
    .path-grid { grid-template-columns: 1fr; gap: 10px; }
    /* One row per subject: icon, name and what it covers, and the arrow at the end. */
    .path.ui-card { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 4px 14px; padding: 12px 16px; }
    .path .disc { grid-row: span 2; width: 48px; height: 48px; }
    .path-text small { display: none; }
    .path-meta { grid-column: 2; }
    .path-go { grid-column: 3; grid-row: 1 / span 2; margin: 0; }
    .path-go { font-size: 0; }
    .path .ui-bar { grid-column: 1 / -1; }
  }
  .rec.ui-card { display: flex; align-items: center; gap: 14px; padding: 16px 18px; border-color: color-mix(in srgb, var(--accent) 45%, var(--line)); }
  .rec.ui-card:hover { border-color: var(--accent); }
  .rec-icon { display: grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 12px; background: #42395a; color: #d1b6ff; }
  .rec-text { display: grid; gap: 2px; }
  .rec-text small { color: var(--faint); font-size: 10px; font-weight: 850; letter-spacing: .1em; text-transform: uppercase; }
  .rec-text strong { font-size: 15px; letter-spacing: -.015em; }
  .rec-text > span { color: var(--accent); font-size: 13px; font-weight: 850; }
  .hero-copy .ui-eyebrow { display: inline-flex; align-items: center; gap: 7px; }
  .hero h2 { margin-top: 12px; font-size: 28px; letter-spacing: -.035em; font-weight: 900; }
  .hero-copy > p:not(.note) { margin-top: 8px; color: var(--muted); font-size: 14px; line-height: 1.55; max-width: 480px; }
  .ui-btn.start { padding: 16px 28px; font-size: 16px; }
  .finder { display: grid; gap: 10px; margin-top: 18px; max-width: 520px; }
  .sites { display: inline-flex; gap: 6px; }
  .sites button { padding: 7px 13px; border: 1px solid var(--line-strong); border-radius: 999px; background: transparent; color: var(--muted); font: inherit; font-size: 12.5px; font-weight: 850; cursor: pointer; }
  .sites button.on { background: var(--surface-3); border-color: var(--accent); color: var(--text); }
  .finder .row { display: flex; gap: 10px; }
  .finder input { flex: 1; min-width: 0; padding: 14px 16px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: var(--bg); color: var(--text); font: inherit; font-size: 15px; }
  .finder input:focus { outline: 2px solid var(--accent); outline-offset: 1px; }
  .finder .ui-btn.start { padding: 14px 20px; font-size: 15px; white-space: nowrap; }
  .finder .ui-btn.start:disabled { opacity: .55; cursor: not-allowed; }
  .note a { color: var(--accent); font-weight: 850; }
  @media (max-width: 560px) { .finder .row { flex-direction: column; } .finder .ui-btn.start { justify-content: center; } }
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
  .see-all { display: inline-flex; align-items: center; gap: 7px; margin-top: 14px; padding: 11px 16px; border: 1px solid var(--line-strong); border-radius: var(--r-md); background: transparent; color: var(--text); font: inherit; font-size: 13px; font-weight: 850; cursor: pointer; }
  .see-all:hover { background: var(--surface-2); border-color: var(--accent); }
  @media (max-width: 560px) { .see-all { width: 100%; justify-content: center; } }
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
  /* Phones, first visit: the headline and then straight to the username box, with no paragraph to read in between. */
  @media (max-width: 560px) {
    .intro.first .ui-lede { display: none; }
    .main { gap: 28px; }
    .intro.first { margin-top: -10px; }
    .intro.first + .hero .hero-copy { padding: 18px 16px; }
    .intro.first + .hero h2 { margin-top: 8px; font-size: 21px; }
    .intro.first + .hero .finder { margin-top: 14px; }
  }
</style>
