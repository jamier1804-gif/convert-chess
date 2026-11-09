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
  import { loadTacticsProgress, tacticsProgress, tacticsTotals } from '$lib/tactics/progress';
  import { PUZZLE_SUBJECTS } from '$lib/tactics/registry';
  import type { HomePageData } from '$lib/redesign/types';
  import { MODE_LABEL, RATED_MODES, ratingOf, readRatings, runsOf, type ModeRatings, type RatedMode } from '$lib/arcade/modeRating';
  import type { EstimatePoint } from '$lib/journey/estimate';

  export let data: HomePageData;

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
  $: stats = [
    { label: 'Day streak', value: $loginStreak, icon: 'flame' as IconKey },
    { label: 'Positions learned', value: totals.learned, icon: 'check' as IconKey },
    { label: 'Lessons finished', value: totals.lessonsDone, icon: 'learn' as IconKey },
    { label: 'Courses started', value: totals.started, icon: 'star' as IconKey },
  ];

  // Badges are placeholders: names and rules come with the achievements work.
  const badges: { name: string; hint: string; icon: IconKey }[] = [
    { name: 'First move', hint: 'Finish your first lesson', icon: 'play' },
    { name: 'On a roll', hint: 'Reach a 3 day streak', icon: 'flame' },
    { name: 'Sharp eye', hint: 'Solve 10 positions first try', icon: 'target' },
    { name: 'Well rounded', hint: 'Start a course in every subject', icon: 'spark' },
    { name: 'Closer', hint: 'Win 5 positions in Convert It', icon: 'sword' },
    { name: 'Wall', hint: 'Hold 5 draws', icon: 'shield' },
    { name: 'Finisher', hint: 'Complete a whole course', icon: 'check' },
    { name: 'Regular', hint: 'Reach a 30 day streak', icon: 'crown' },
  ];
</script>

<svelte:head><title>Progress | ConvertChess</title></svelte:head>

<div class="page">
  <header>
    <span class="ui-eyebrow">Your journey</span>
    <h1 class="ui-h1">Every move <span class="ui-accent-text">counts.</span></h1>
    <p class="ui-lede">A little progress each day adds up to better chess.</p>
  </header>

  <section class="next ui-card">
    <div><span class="ui-eyebrow">YOUR NEXT MOVE</span><h2>{$resumeHref ? 'Pick up where you left off' : 'Start your first lesson'}</h2><p>Keep learning with a position on the board.</p></div>
    <a class="ui-btn" href={$resumeHref ?? '/'}>{$resumeHref ? 'Continue learning' : 'Explore lessons'} →</a>
  </section>

  <section class="stats" aria-label="Your numbers">
    {#each stats as stat (stat.label)}
      <div class="ui-card stat"><span class="icon"><ShellIcon name={stat.icon} size={20} fill={stat.icon === 'flame'} stroke={stat.icon === 'flame' ? 1.5 : 2} /></span><strong>{stat.value}</strong><small>{stat.label}</small></div>
    {/each}
  </section>

  <section aria-labelledby="level-h">
    <h2 class="ui-h2" id="level-h">Your level over time</h2>
    <div class="chart-card ui-card">
      <p class="empty">An experimental estimate based mainly on endgames and some tactics, not an overall chess rating.</p>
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
  </section>

  <section>
    <h2 class="ui-h2">Review your mistakes</h2>
    {#if mistakes.length}
      <div class="review-list ui-card">{#each mistakes as item (`${item.courseId}:${item.lessonId}:${item.example}`)}<div class="review-row"><div><strong>{item.title}</strong><small>Revisit example {item.example}</small></div><a href={mistakeHref(item)}>Review →</a><button on:click={() => dismissMistake(item)} aria-label={`Remove ${item.title} example ${item.example} from review`}>×</button></div>{/each}</div>
      <p class="review-note">Mistakes are saved on this device for your account. Revisit the example, then remove it when you're ready.</p>
    {:else}<div class="review-empty ui-card"><strong>Nothing to review yet</strong><p>When you miss a move in a lesson, you can return to its example here. Sign in to save your list on this device.</p></div>{/if}
  </section>

  <section>
    <h2 class="ui-h2">Badges</h2>
    <div class="badges">
      {#each badges as badge (badge.name)}
        <div class="badge ui-card" title={badge.hint}>
          <span class="icon"><ShellIcon name={badge.icon} size={26} /></span>
          <strong>{badge.name}</strong>
          <small>{badge.hint}</small>
        </div>
      {/each}
    </div>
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
  .badges { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  .badge { display: grid; justify-items: center; gap: 6px; padding: 20px 12px; text-align: center; }
  .badge .icon { display: grid; place-items: center; width: 60px; height: 60px; margin-bottom: 4px; border-radius: 50%; background: var(--surface-3); color: var(--faint); border: 2px dashed var(--line-strong); }
  .badge strong { font-size: 13px; }
  .badge small { color: var(--faint); font-size: 11px; line-height: 1.4; }
  .save { display: flex; align-items: center; gap: 16px; padding: 18px 22px; background: var(--surface-2); border-color: var(--line-strong); }
  .save .icon { color: var(--accent); }
  .save div { flex: 1; }
  .save p { margin-top: 3px; color: var(--muted); font-size: 12px; }
  @media (max-width: 800px) { .stats, .badges { grid-template-columns: repeat(2, minmax(0, 1fr)); } .save { flex-wrap: wrap; } }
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
