<script lang="ts">
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import type { IconKey } from '$lib/components/redesign/ShellIcon.svelte';
  import { computeTotals, courseStats, resumeHref } from '$lib/redesign/progress';
  import { readMistakes, removeMistake, mistakeHref, type LessonMistake } from '$lib/learning/mistakes';
  import { SUBJECTS } from '$lib/redesign/subjects';
  import { loginStreak } from '$lib/stores/progress';
  import { onMount } from 'svelte';
  import { currentUser } from '$lib/stores/auth';
  import { latestEstimate } from '$lib/journey/estimateStore';
  import { fetchSubjectRatings } from '$lib/journey/loader';
  import type { HomePageData } from '$lib/redesign/types';

  export let data: HomePageData;

  // A level per subject. The server knows them all; this browser's own record
  // fills in until it answers, or if it cannot (a guest on a new device).
  let mistakes: LessonMistake[] = [];
  $: mistakes = $currentUser ? readMistakes() : [];
  function dismissMistake(item: LessonMistake) { removeMistake(item); mistakes = readMistakes(); }
  let levels: Partial<Record<string, number | null>> = {};
  const readLocal = () => { levels = { ...levels, endgames: levels.endgames ?? latestEstimate('endgames') }; };
  async function readLevels() {
    readLocal();
    const server = await fetchSubjectRatings();
    if (server) levels = Object.fromEntries(server.map((s) => [s.subject,
      // Endgames' own estimate (tests and practice together) is the level shown elsewhere in the app.
      s.subject === 'endgames' ? latestEstimate('endgames') ?? s.rating : s.rating]));
  }
  onMount(() => {
    void readLevels();
    window.addEventListener('cc-estimate-updated', readLevels);
    return () => window.removeEventListener('cc-estimate-updated', readLevels);
  });

  $: totals = computeTotals(data.levels, $courseStats);
  $: endgamePct = totals.total ? (totals.learned / totals.total) * 100 : 0;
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

  <section>
    <h2 class="ui-h2">By subject</h2>
    <div class="subjects ui-card">
      {#each SUBJECTS as subject (subject.id)}
        <a class="row s-{subject.id}" href="/learn/{subject.id}">
          <span class="disc"><img src="/pieces/cburnett/{subject.piece}.svg" alt="" width="30" height="30" /></span>
          <div class="grow">
            <div class="line"><strong>{subject.name}</strong><span class="level" class:rated={!!levels[subject.id]}>{levels[subject.id] ? `Level ${levels[subject.id]}` : subject.live ? 'Not rated' : ''}</span><small>{subject.live ? `${totals.learned} / ${totals.total} positions` : subject.id === 'tactics' ? 'Starter available' : 'Coming soon'}</small></div>
            <span class="ui-bar"><i style="width:{subject.live ? endgamePct : 0}%"></i></span>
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
  .row { display: flex; align-items: center; gap: 14px; padding: 12px; border-radius: var(--r-md); }
  .row:hover { background: var(--surface-2); }
  .disc { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 14px; background: color-mix(in srgb, var(--c) 20%, var(--surface-2)); }
  .grow { flex: 1; min-width: 0; display: grid; gap: 9px; }
  .line { display: flex; justify-content: space-between; gap: 12px; }
  .line strong { font-size: 14px; }
  .level { margin-right: auto; margin-left: 10px; padding: 2px 8px; border-radius: 6px; background: var(--surface-3); color: var(--faint); font-size: 10px; font-weight: 800; letter-spacing: .04em; }
  .level.rated { background: color-mix(in srgb, var(--c) 18%, var(--surface-2)); color: var(--c); }
  .level:empty { display: none; }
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
</style>
