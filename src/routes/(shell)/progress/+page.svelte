<script lang="ts">
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import type { IconKey } from '$lib/components/redesign/ShellIcon.svelte';
  import { computeTotals, courseStats, resumeHref } from '$lib/redesign/progress';
  import { readMistakes, removeMistake, mistakeHref, type LessonMistake } from '$lib/learning/mistakes';
  import { loginStreak } from '$lib/stores/progress';
  import { onMount } from 'svelte';
  import { shellEvent } from '$lib/redesign/events';
  import { currentUser } from '$lib/stores/auth';
  import { latestEstimate } from '$lib/journey/estimateStore';
  import { fetchCommunity, fetchPlayerRating } from '$lib/journey/loader';
  import { percentileBeaten, type CommunityStats } from '$lib/journey/community';
  import { ratingLabel } from '$lib/journey/rating';
  import EloHistoryChart from '$lib/components/journey/EloHistoryChart.svelte';
  import type { PlayerRating } from '$lib/journey/playerRating';
  import { SUBJECTS } from '$lib/redesign/subjects';
  import { lessonDone, loadTacticsProgress, tacticsProgress, tacticsTotals } from '$lib/tactics/progress';
  import { PUZZLE_SUBJECTS } from '$lib/tactics/registry';
  import type { HomePageData } from '$lib/redesign/types';
  import { MODE_LABEL, PROVISIONAL_RUNS, RATED_MODES, ratingOf, readRatings, runsOf, type ModeRatings, type RatedMode } from '$lib/arcade/modeRating';
  import { achievements } from '$lib/redesign/achievements';
  import type { EstimatePoint } from '$lib/journey/estimate';

  export let data: HomePageData;
  const PUZZLE_IDS = ['tactics', 'openings', 'strategy'] as const;

  let mistakes: LessonMistake[] = [];
  $: mistakes = $currentUser ? readMistakes() : [];
  function dismissMistake(item: LessonMistake) { removeMistake(item); mistakes = readMistakes(); }
  // One level for all of chess. The server holds the full record (history for
  // the chart); this browser's own record fills in until it answers, or if it
  // cannot (a guest on a new device).
  let rating: PlayerRating | null = null;
  let level: number | null = null;
  let community: CommunityStats | null = null;
  async function readLevel() {
    level = level ?? latestEstimate();
    const server = await fetchPlayerRating();
    if (server) rating = server;
    // The estimate (tests and practice together) is the level shown elsewhere in the app.
    level = latestEstimate() ?? server?.rating ?? level;
  }
  // The rating of each practice mode: where it is now, and every run that moved it.
  let ratings: ModeRatings = {};
  let selectedMode: RatedMode | null = null;
  const refreshRatings = () => {
    ratings = readRatings();
    selectedMode = selectedMode && runsOf(ratings, selectedMode) ? selectedMode : RATED_MODES.find((m) => runsOf(ratings, m)) ?? null;
  };
  /** A mode's rating at the end of each day it was played, which is what the chart plots. */
  function dailyPoints(mode: RatedMode): EstimatePoint[] {
    const byDay = new Map<string, number>();
    for (const p of ratings[mode]?.points ?? []) byDay.set(p.t.slice(0, 10), p.r);
    return [...byDay].map(([date, elo]) => ({ date, elo, margin: 0, tested: false }));
  }
  $: lastChange = (mode: RatedMode) => ratings[mode]?.points.at(-1)?.d ?? 0;
  $: best = (mode: RatedMode) => Math.max(0, ...(ratings[mode]?.points.map((p) => p.r) ?? []));

  onMount(() => {
    refreshRatings();
    window.addEventListener('cc-progress-synced', refreshRatings);
    void readLevel();
    loadTacticsProgress();
    shellEvent('progress_viewed');
    void fetchCommunity().then((c) => { if (c) community = c; });
    window.addEventListener('cc-estimate-updated', readLevel);
    return () => { window.removeEventListener('cc-estimate-updated', readLevel); window.removeEventListener('cc-progress-synced', refreshRatings); };
  });

  $: history = rating?.history ?? [];
  const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '');

  $: totals = computeTotals(data.levels, $courseStats);
  $: endgamePct = totals.total ? (totals.learned / totals.total) * 100 : 0;
  $: tactics = tacticsTotals($tacticsProgress, PUZZLE_SUBJECTS.tactics.courses);
  $: openings = tacticsTotals($tacticsProgress, PUZZLE_SUBJECTS.openings.courses);
  $: strategy = tacticsTotals($tacticsProgress, PUZZLE_SUBJECTS.strategy.courses);
  // How far through each live subject, and the words under its name.
  $: byId = {
    endgames: { pct: endgamePct, text: `${totals.learned} / ${totals.total} positions` },
    tactics: { pct: tactics.puzzles ? (tactics.puzzlesSolved / tactics.puzzles) * 100 : 0, text: `${tactics.puzzlesSolved} / ${tactics.puzzles} puzzles` },
    strategy: { pct: strategy.lessons ? (strategy.lessonsDone / strategy.lessons) * 100 : 0, text: `${strategy.lessonsDone} / ${strategy.lessons} lessons` },
    openings: { pct: openings.lessons ? (openings.lessonsDone / openings.lessons) * 100 : 0, text: `${openings.lessonsDone} / ${openings.lessons} lessons` },
  } as Record<string, { pct: number; text: string }>;
  // Strongest and weakest live subject by how far through it the learner is, once they've started anything.
  $: ranked = SUBJECTS.filter((x) => x.live && byId[x.id]).map((x) => ({ subject: x, pct: byId[x.id].pct })).sort((a, b) => b.pct - a.pct);
  // Completion is how much has been done, not how well. Say nothing until there is enough done to compare.
  $: strongest = ranked.length > 1 && ranked[0].pct >= 10 ? ranked[0] : null;
  $: weakest = ranked.length > 1 && strongest && ranked.at(-1)!.subject.id !== strongest.subject.id ? ranked.at(-1)! : null;
  // Courses finished: every lesson done, in the endgame courses and the puzzle subjects alike.
  $: coursesCompleted = data.levels.reduce((n, l) => n + l.courses.filter((c) => c.lessons.length && ($courseStats[c.id]?.learnedLessons ?? 0) >= c.lessons.length).length, 0)
    + PUZZLE_IDS.reduce((n, id) => n + PUZZLE_SUBJECTS[id].courses.filter((c) => c.lessons.length && c.lessons.every((l) => lessonDone($tacticsProgress, c.id, l.id, l.count))).length, 0);
  $: badges = achievements({
    streak: $loginStreak, coursesCompleted, lessonsDone: totals.lessonsDone + tactics.lessonsDone + openings.lessonsDone + strategy.lessonsDone,
    settledBestRating: Math.max(0, ...RATED_MODES.filter((m) => runsOf(ratings, m) >= PROVISIONAL_RUNS).map(best)), runs: RATED_MODES.reduce((n, m) => n + runsOf(ratings, m), 0), modesPlayed: RATED_MODES.filter((m) => runsOf(ratings, m)).length,
  });
  $: stats = [
    { label: 'Day streak', value: $loginStreak, icon: 'flame' as IconKey },
    { label: 'Positions learned', value: totals.learned, icon: 'check' as IconKey },
    { label: 'Lessons finished', value: totals.lessonsDone, icon: 'learn' as IconKey },
    { label: 'Courses started', value: totals.started, icon: 'star' as IconKey },
  ];

</script>

<svelte:head><title>Your progress | ConvertChess</title><meta name="robots" content="noindex" /></svelte:head>

<div class="page">
  <header>
    <span class="ui-eyebrow">Your journey</span>
    <h1 class="ui-h1">Every move <span class="ui-accent-text">counts.</span></h1>
    <p class="ui-lede">A little progress each day adds up to better chess.</p>
  </header>

  <h2 class="group"><b>1</b> Your overview</h2>
  <section class="next ui-card">
    <div><span class="ui-eyebrow">YOUR NEXT MOVE</span><h2>{$resumeHref ? 'Pick up where you left off' : 'Start your first lesson'}</h2><p>Keep learning with a position on the board.</p></div>
    <a class="ui-btn" href={$resumeHref ?? '/'}>{$resumeHref ? 'Continue learning' : 'Explore lessons'} →</a>
  </section>

  <section class="stats" aria-label="Your numbers">
    {#each stats as stat (stat.label)}
      <div class="ui-card stat"><span class="icon"><ShellIcon name={stat.icon} size={20} fill={stat.icon === 'flame'} stroke={stat.icon === 'flame' ? 1.5 : 2} /></span><strong>{stat.value}</strong><small>{stat.label}</small></div>
    {/each}
  </section>

  <h2 class="group"><b>2</b> Your chess strength</h2>
  <section aria-labelledby="level-h">
    <h2 class="ui-h2" id="level-h">Your level over time</h2>
    <div class="chart-card ui-card">
      <p class="empty">An estimate from your rating tests and practice. It leans on endgames and tactics so far, so it is your level in what you have trained, not a full chess rating.</p>
      {#if history.length}
        <div class="level-head">
          <div><strong class="big">{level ? ratingLabel(level) : '—'}</strong><small>your level</small></div>
          <div class="meta">
            <span>{rating?.tests} {rating?.tests === 1 ? 'test' : 'tests'}</span>
            <span>last on {when(rating?.lastAt ?? null)}</span>
          </div>
        </div>
        <EloHistoryChart points={history} label="Level over time" />
        {#if community && level}
          <p class="vs">The average first test is <b>{community.average}</b>. Your level beats <b>{percentileBeaten(level, community)}%</b> of players.</p>
        {/if}
        <a class="retake" href="/rating-test">Test again</a>
      {:else}
        <p class="empty">No level yet. Take the test and your history starts here.</p>
        <a class="ui-btn" href="/rating-test" on:click={() => shellEvent('progress_find_level')}>Find your level</a>
      {/if}
    </div>
  </section>

  <section aria-labelledby="practice-h">
    <h2 class="ui-h2" id="practice-h">Your practice ratings</h2>
    <div class="chart-card ui-card">
      <p class="empty">Each practice mode has its own rating. It goes up when a run beats what a player of your rating should score, and down when it does not.</p>
      <div class="modes">
        {#each RATED_MODES as mode (mode)}
          {@const runs = runsOf(ratings, mode)}
          <button class="mode-rating" class:on={selectedMode === mode} class:empty-mode={!runs} disabled={!runs} on:click={() => (selectedMode = mode)} aria-pressed={selectedMode === mode}>
            <small>{MODE_LABEL[mode]}</small>
            <strong>{runs ? ratingOf(ratings, mode) : '—'}</strong>
            {#if runs}<span class:up={lastChange(mode) > 0} class:down={lastChange(mode) < 0}>{lastChange(mode) > 0 ? '+' : ''}{lastChange(mode)}</span>{:else}<span>not played</span>{/if}
          </button>
        {/each}
      </div>
      {#if selectedMode}
        <div class="level-head">
          <div><strong class="big">{ratingOf(ratings, selectedMode)}</strong><small>{MODE_LABEL[selectedMode]} rating</small></div>
          <div class="meta">
            <span>{runsOf(ratings, selectedMode)} {runsOf(ratings, selectedMode) === 1 ? 'run' : 'runs'}</span>
            <span>best {best(selectedMode)}</span>
          </div>
        </div>
        <EloHistoryChart points={dailyPoints(selectedMode)} label="{MODE_LABEL[selectedMode]} rating over time" />
      {:else}
        <p class="empty">Play a practice mode and your ratings start here.</p>
        <a class="ui-btn" href="/practice">Go to practice</a>
      {/if}
    </div>
  </section>

  <h2 class="group"><b>3</b> Your subjects</h2>
  <section>
    <h2 class="ui-h2">By subject</h2>
    <div class="subjects ui-card">
      {#each [...SUBJECTS].sort((a, b) => Number(b.live) - Number(a.live)) as subject (subject.id)}
        <a class="row s-{subject.id}" class:dim={!subject.live} href="/learn/{subject.id}">
          <span class="disc"><img src="/pieces/cburnett/{subject.piece}.svg" alt="" width="30" height="30" /></span>
          <div class="grow">
            <div class="line"><strong>{subject.name}</strong><small>{byId[subject.id]?.text ?? 'Coming soon'}</small></div>
            <span class="ui-bar"><i style="width:{byId[subject.id]?.pct ?? 0}%"></i></span>
          </div>
        </a>
      {/each}
    </div>
    {#if strongest && weakest}
      <p class="callout">Furthest along: <b>{strongest.subject.name}</b>. Least explored: <a href="/learn/{weakest.subject.id}"><b>{weakest.subject.name}</b> →</a> <small>Based on how much you have finished, not how well you played.</small></p>
    {/if}
  </section>

  <h2 class="group"><b>4</b> Your recent activity</h2>
  <section aria-labelledby="badges-h">
    <h2 class="ui-h2" id="badges-h">Milestones <small class="count">{badges.filter((b) => b.earned).length} / {badges.length}</small></h2>
    <div class="badges">
      {#each badges as b (b.id)}
        <div class="badge ui-card" class:earned={b.earned}>
          <strong>{b.title}</strong><small>{b.how}</small>
          {#if !b.earned}<span class="ui-bar"><i style="width:{b.progress * 100}%"></i></span>{:else}<span class="done">Earned</span>{/if}
        </div>
      {/each}
    </div>
  </section>

  <section>
    <h2 class="ui-h2">Review your mistakes</h2>
    {#if mistakes.length}
      <div class="review-list ui-card">{#each mistakes as item (`${item.courseId}:${item.lessonId}:${item.example}`)}<div class="review-row"><div><strong>{item.title}</strong><small>Revisit example {item.example}</small></div><a href={mistakeHref(item)}>Review →</a><button on:click={() => dismissMistake(item)} aria-label={`Remove ${item.title} example ${item.example} from review`}>×</button></div>{/each}</div>
      <p class="review-note">Mistakes are saved on this device for your account. Revisit the example, then remove it when you're ready.</p>
    {:else}<div class="review-empty ui-card"><strong>Nothing to review yet</strong><p>When you miss a move in a lesson, you can return to its example here. Sign in to save your list on this device.</p></div>{/if}
  </section>

  {#if !$currentUser}
    <section class="save ui-card">
      <span class="icon"><ShellIcon name="shield" size={24} /></span>
      <div><strong>Keep your progress safe</strong><p>Create a free profile to save your streak and lessons across devices.</p></div>
      <a class="ui-btn" href="/pricing">Create profile</a>
    </section>
  {/if}
</div>

<style>
  .page { display: grid; gap: 36px; }
  .group { display: flex; align-items: center; gap: 10px; margin: 8px 0 -14px; padding-top: 18px; border-top: 1px solid var(--line); color: var(--muted); font-size: 12px; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  .group b { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--accent); color: #12201a; letter-spacing: 0; }
  .count { margin-left: 8px; color: var(--faint); font-size: 13px; font-weight: 800; }
  .badges { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 10px; }
  @media (max-width: 640px) { .badges { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } .badge { padding: 11px 12px; } .badge small { font-size: 11px; } }
  .badge { display: grid; gap: 4px; padding: 14px; align-content: start; opacity: .6; }
  .badge.earned { opacity: 1; border-color: var(--accent); }
  .badge strong { font-size: 14px; }
  .badge small { color: var(--muted); font-size: 12px; }
  .badge .done { color: var(--accent); font-size: 11px; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; }
  .callout { margin-top: 12px; color: var(--muted); font-size: 14px; }
  .callout small { display: block; margin-top: 4px; color: var(--faint); font-size: 12px; }
  .callout b { color: var(--text); }
  .callout a { color: var(--accent); }
  header .ui-h1 { margin-top: 10px; }
  header .ui-lede { margin-top: 10px; }
  .next { display: flex; gap: 16px; align-items: center; justify-content: space-between; padding: 22px; background: var(--surface-2); }
  .next h2 { margin: 6px 0; font-size: 20px; }.next p, .review-note, .review-empty p { color: var(--muted); font-size: 13px; }
  .review-list { padding: 4px 16px; }.review-row { display: flex; align-items: center; gap: 16px; padding: 13px 0; }.review-row + .review-row { border-top: 1px solid var(--line); }.review-row div { flex: 1; }.review-row strong, .review-row small { display: block; }.review-row small { color: var(--muted); margin-top: 3px; }.review-row a { color: var(--accent); font-weight: 800; }.review-row button { border: 0; background: transparent; color: var(--muted); font-size: 22px; cursor: pointer; }.review-note { margin-top: 10px; }.review-empty { padding: 20px; }.review-empty p { margin-top: 6px; }
  .stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  .stat { display: grid; gap: 4px; padding: 18px; }
  .stat .icon { color: var(--accent); margin-bottom: 8px; }
  .stat:first-child .icon { color: var(--flame); }
  .stat strong { font-size: 30px; font-weight: 900; letter-spacing: -.04em; }
  .stat small { color: var(--muted); font-size: 12px; font-weight: 700; }
  .ui-h2 { margin-bottom: 16px; }
  .subjects { display: grid; padding: 8px; }
  .row.dim { opacity: .55; }
  .row { display: flex; align-items: center; gap: 14px; padding: 12px; border-radius: var(--r-md); }
  .row:hover { background: var(--surface-2); }
  .disc { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 14px; background: color-mix(in srgb, var(--c) 20%, var(--surface-2)); }
  .grow { flex: 1; min-width: 0; display: grid; gap: 9px; }
  .line { display: flex; justify-content: space-between; gap: 12px; }
  .chart-card { display: grid; gap: 16px; padding: 22px; }
  .level-head { display: flex; justify-content: space-between; align-items: end; gap: 16px; flex-wrap: wrap; }
  .level-head .big { display: block; font-size: 40px; font-weight: 900; letter-spacing: -.04em; line-height: 1; color: var(--accent); }
  .level-head small { display: block; margin-top: 6px; color: var(--muted); font-size: 12px; font-weight: 700; }
  .meta { display: flex; gap: 14px; color: var(--faint); font-size: 12px; font-weight: 700; }
  .vs { color: var(--muted); font-size: 13px; line-height: 1.5; }
  .vs b { color: var(--text); }
  .retake { justify-self: start; color: var(--accent); font-size: 12px; font-weight: 850; }
  .empty { color: var(--muted); font-size: 14px; }
  .chart-card .ui-btn { justify-self: start; }
  .line strong { font-size: 14px; }
  .line small { color: var(--faint); font-size: 11px; font-weight: 700; }
  .save { display: flex; align-items: center; gap: 16px; padding: 18px 22px; background: var(--surface-2); border-color: var(--line-strong); }
  .save .icon { color: var(--accent); }
  .save div { flex: 1; }
  .save p { margin-top: 3px; color: var(--muted); font-size: 12px; }
  @media (max-width: 800px) { .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } .save { flex-wrap: wrap; } }
  .modes { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 10px; }
  .mode-rating { display: grid; gap: 3px; padding: 12px; border: 1px solid var(--line); border-radius: var(--r-md); background: var(--surface-2); color: var(--text); text-align: left; cursor: pointer; font: inherit; }
  .mode-rating:hover:not(:disabled) { border-color: var(--line-strong); }
  .mode-rating.on { border-color: var(--accent); }
  .mode-rating.empty-mode { opacity: .5; cursor: default; }
  .mode-rating small { color: var(--muted); font-size: 11px; font-weight: 800; }
  .mode-rating strong { font-size: 24px; font-weight: 900; letter-spacing: -.03em; }
  .mode-rating span { color: var(--faint); font-size: 11px; font-weight: 800; }
  .mode-rating span.up { color: var(--accent); }
  .mode-rating span.down { color: #f08a6a; }
</style>
