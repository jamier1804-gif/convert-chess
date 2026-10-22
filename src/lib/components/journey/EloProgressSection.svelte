<script lang="ts">
  // The profile's endgame Elo section: the estimate and how it moved, its
  // history as a chart, which skills would raise it most, and where the
  // player is strong or leaking points. Everything is built from
  // server-graded positions, so it's the same on every device.
  import { onMount } from 'svelte';
  import Icon from '$lib/components/Icon.svelte';
  import EloHistoryChart from './EloHistoryChart.svelte';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { readCompletedLessonKeys, readResumeHref } from '$lib/courses/progress';
  import { fetchServerJourney } from '$lib/journey/loader';
  import { loadJourneyProfile } from '$lib/journey/profileStore';
  import { buildJourney } from '$lib/journey/journey';
  import { eloGains, estimateEndgameElo, estimateHistory, historyChange, skillRecords, type EloGain, type EndgameEstimate, type EstimatePoint, type SkillRecord } from '$lib/journey/estimate';
  import { recordEstimate } from '$lib/journey/estimateStore';
  import { ratingLabel, tierForElo } from '$lib/journey/rating';
  import { skillById, LEVEL_DISCLAIMER } from '$lib/levels';
  import { track } from '$lib/analytics';

  let loaded = false;
  let estimate: EndgameEstimate | null = null;
  let history: EstimatePoint[] = [];
  let gains: EloGain[] = [];
  let strong: SkillRecord[] = [];
  let weak: SkillRecord[] = [];
  let loadedFor: string | null | undefined = undefined;

  async function load() {
    const [server, profile] = await Promise.all([fetchServerJourney(), loadJourneyProfile(!!$currentUser)]);
    const inputs = { evidence: server.evidence, exams: server.exams, tests: server.tests, ratingValue: profile.ratingValue };
    estimate = estimateEndgameElo(inputs);
    history = estimateHistory(inputs);
    if (estimate && !server.partial) recordEstimate(estimate.elo);
    const journey = buildJourney({
      completedLessons: readCompletedLessonKeys(), resumeHref: readResumeHref(),
      evidence: server.evidence, exams: server.exams, focusLevel: profile.focusLevel ?? profile.startLevel,
    });
    const unmastered = journey.chapters.flatMap((c) => c.skills)
      .filter((s) => s.status.measurable && s.status.state !== 'mastered' && s.status.state !== 'needs_review');
    // Suggest what's next at their level, not techniques far above it: the
    // current tier and below, reaching up a tier only when those are done.
    const tier = tierForElo(estimate?.elo ?? 900);
    const atLevel = unmastered.filter((s) => s.levelId <= tier);
    const candidates = atLevel.length ? atLevel : unmastered.filter((s) => s.levelId <= tier + 200);
    gains = eloGains(inputs, candidates.map((s) => s.id)).slice(0, 3);
    const records = [...skillRecords(server.evidence).values()].filter((r) => r.attempted >= 2);
    const rate = (r: SkillRecord) => r.solved / r.attempted;
    strong = records.filter((r) => rate(r) >= 0.8).sort((a, b) => rate(b) - rate(a) || b.attempted - a.attempted).slice(0, 3);
    weak = records.filter((r) => rate(r) <= 0.5).sort((a, b) => rate(a) - rate(b) || b.attempted - a.attempted).slice(0, 3);
    loaded = true;
  }

  $: if (!$authLoading && loadedFor !== ($currentUser?.id ?? null)) {
    loadedFor = $currentUser?.id ?? null;
    void load();
  }
  onMount(() => {
    const refresh = () => { if (loadedFor !== undefined) void load(); };
    window.addEventListener('cc-progress-synced', refresh);
    return () => window.removeEventListener('cc-progress-synced', refresh);
  });

  $: week = historyChange(history, new Date(), 7);
  $: month = historyChange(history, new Date(), 30);
  const nameOf = (id: string) => skillById(id)?.skill.name ?? id;
  const tierOf = (id: string) => skillById(id)?.level.label ?? '';
  const lessonOf = (id: string) => {
    const lesson = skillById(id)?.skill.lessons[0];
    return lesson ? `/courses/${lesson.courseId}/${lesson.lessonId}/learn` : '/';
  };
  const pct = (r: SkillRecord) => Math.round((r.solved / r.attempted) * 100);
</script>

<section class="elo" aria-labelledby="elo-title">
  <div class="head">
    <div>
      <h2 id="elo-title">Your endgame Elo</h2>
      {#if loaded && estimate}
        <div class="now">
          <strong>≈{ratingLabel(estimate.elo)}</strong>
          {#if week}<span class="delta" class:down={week < 0}>{week > 0 ? '▲' : '▼'} {Math.abs(week)} this week</span>{/if}
          {#if month && month !== week}<span class="delta" class:down={month < 0}>{month > 0 ? '▲' : '▼'} {Math.abs(month)} this month</span>{/if}
        </div>
      {/if}
    </div>
    <a class="test" href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'profile', retake: !!estimate?.lastTestAt })}>
      <Icon name="bolt" size={14} tone="inherit" glow={false} />{estimate?.lastTestAt ? 'Retake the rating test' : 'Take the rating test'}
    </a>
  </div>

  {#if !loaded}
    <div class="skeleton" aria-hidden="true"></div>
  {:else if history.length >= 3}
    <EloHistoryChart points={history} />
    <p class="legend"><span class="key-line" aria-hidden="true"></span>Your estimate, by day{#if history.some((p) => p.tested)} <span class="key-dot" aria-hidden="true"></span>Rating test{/if}</p>
  {:else}
    <div class="empty">
      <p>{history.length ? `Your history starts here (${history.length} day${history.length === 1 ? '' : 's'} so far). Play on a few more days and your Elo line fills in.` : 'Take the rating test or pass a Mastery Test, and your Elo history starts here.'}</p>
    </div>
  {/if}

  {#if loaded && (gains.length || strong.length || weak.length)}
    <div class="cols">
      {#if gains.length}
        <div class="col">
          <h3>What raises your Elo next</h3>
          <ul>
            {#each gains as g (g.skillId)}
              <li><a href={lessonOf(g.skillId)}><span class="name">{nameOf(g.skillId)}<small>{tierOf(g.skillId)} Elo</small></span><span class="gain">+{g.gain}</span></a></li>
            {/each}
          </ul>
          <p class="hint">If you mastered it today.</p>
        </div>
      {/if}
      {#if strong.length || weak.length}
        <div class="col">
          <h3>Strengths and leaks</h3>
          <ul>
            {#each strong as r (r.skillId)}
              <li><span class="name">{nameOf(r.skillId)}<small>{r.solved}/{r.attempted} solved</small></span><span class="rate good">{pct(r)}%</span></li>
            {/each}
            {#each weak as r (r.skillId)}
              <li><a href={lessonOf(r.skillId)}><span class="name">{nameOf(r.skillId)}<small>{r.solved}/{r.attempted} solved · review it</small></span><span class="rate leak">{pct(r)}%</span></a></li>
            {/each}
          </ul>
        </div>
      {/if}
    </div>
  {/if}
  <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
</section>

<style>
  .elo { margin: 28px 0; padding: 22px 24px; border: 1px solid #24221e; border-radius: 20px; background: #12110e; font-family: Inter, sans-serif; }
  .head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 18px; flex-wrap: wrap; }
  h2 { margin: 0; color: #f5f3ee; font-size: 1.25rem; }
  .now { display: flex; align-items: baseline; flex-wrap: wrap; gap: 10px; margin-top: 6px; }
  .now strong { color: #fff; font-size: 2.4rem; font-weight: 950; letter-spacing: -.04em; font-variant-numeric: tabular-nums; line-height: 1; }
  .delta { padding: 3px 9px; border-radius: 999px; background: #132a19; color: #7fdc84; font-size: .75rem; font-weight: 850; }
  .delta.down { background: #2e1414; color: #ff7b7b; }
  .test { display: inline-flex; align-items: center; gap: 6px; padding: 8px 13px; border: 1px solid rgba(68, 204, 68, .45); border-radius: 999px; color: #8ce88f; font-size: .8rem; font-weight: 850; text-decoration: none; white-space: nowrap; }
  .test:hover { border-color: rgba(68, 204, 68, .8); background: rgba(68, 204, 68, .08); }
  .skeleton { height: 220px; border-radius: 12px; background: #1a1915; }
  .legend { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; margin: 10px 0 0; color: #8f8b84; font-size: .72rem; font-weight: 700; }
  .key-line { width: 16px; height: 2px; border-radius: 2px; background: #44cc44; }
  .key-dot { width: 9px; height: 9px; border: 2px solid #44cc44; border-radius: 50%; background: #fff; box-sizing: border-box; margin-left: 6px; }
  .empty { display: grid; place-items: center; min-height: 120px; padding: 16px; border: 1px dashed #34322c; border-radius: 12px; text-align: center; }
  .empty p { margin: 0; max-width: 46ch; color: #9a978f; font-size: .88rem; line-height: 1.5; }
  .cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 20px; }
  .col { padding: 14px; border: 1px solid #24221e; border-radius: 14px; background: #151410; }
  h3 { margin: 0 0 10px; color: #8fc95f; font-size: .72rem; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; }
  ul { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }
  li, li a { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  li { padding: 8px 10px; border-radius: 10px; background: #1a1915; }
  li a { flex: 1; color: inherit; text-decoration: none; }
  li:has(a):hover { background: #201f1a; }
  .name { display: flex; flex-direction: column; color: #eeeae3; font-size: .88rem; font-weight: 750; }
  .name small { color: #8f8b84; font-size: .7rem; font-weight: 700; }
  .gain { color: #8ce88f; font-weight: 900; font-variant-numeric: tabular-nums; }
  .rate { font-weight: 900; font-variant-numeric: tabular-nums; }
  .rate.good { color: #8ce88f; }
  .rate.leak { color: #f8b84a; }
  .hint { margin: 8px 0 0; color: #74776f; font-size: .7rem; }
  .disclaimer { margin: 16px 0 0; color: #74776f; font-size: .68rem; }
  @media (max-width: 720px) { .cols { grid-template-columns: 1fr; } .elo { padding: 18px 16px; } }
</style>
