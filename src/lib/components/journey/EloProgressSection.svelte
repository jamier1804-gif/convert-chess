<script lang="ts">
  import EmojiText from '$lib/components/EmojiText.svelte';
  // The profile's endgame Elo section: the estimate and how it moved, its
  // history as a chart and one focused set of recommended next steps.
  // Everything is built from
  // server-graded positions, so it's the same on every device.
  import { onMount } from 'svelte';
  import Icon from '$lib/components/Icon.svelte';
  import EloHistoryChart from './EloHistoryChart.svelte';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { coachTone } from '$lib/stores/progress';
  import { readCompletedLessonKeys, readResumeHref } from '$lib/courses/progress';
  import { fetchServerJourney } from '$lib/journey/loader';
  import { loadJourneyProfile } from '$lib/journey/profileStore';
  import { buildJourney } from '$lib/journey/journey';
  import { eloGains, estimateEndgameElo, estimateHistory, historyChange, revisitSkills, skillRecords, type EloGain, type RevisitSkill, type EndgameEstimate, type EstimatePoint, type SkillRecord } from '$lib/journey/estimate';
  import { recordEstimate } from '$lib/journey/estimateStore';
  import { ratingLabel, tierForElo } from '$lib/journey/rating';
  import { skillById, LEVEL_DISCLAIMER } from '$lib/levels';
  import { track } from '$lib/analytics';

  let loaded = false;
  let estimate: EndgameEstimate | null = null;
  let history: EstimatePoint[] = [];
  let weak: SkillRecord[] = [];
  let revisit: RevisitSkill[] = [];
  let loadedFor: string | null | undefined = undefined;
  let boosts: EloGain[] = [];
  /** Rating-test record per technique the player missed positions in, weakest first. */
  let testWeak: SkillRecord[] = [];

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
    const records = [...skillRecords(server.evidence).values()].filter((r) => r.attempted >= 2);
    const rate = (r: SkillRecord) => r.solved / r.attempted;
    // Finished skills that aren't holding up in rating tests come first; the
    // general weak list then skips them so nothing is listed twice.
    revisit = revisitSkills(
      journey.chapters.flatMap((c) => c.skills).map((s) => ({ id: s.id, state: s.status.state })),
      server.evidence,
    ).slice(0, 3);
    const revisiting = new Set(revisit.map((r) => r.skillId));
    weak = records.filter((r) => rate(r) <= 0.5 && !revisiting.has(r.skillId)).sort((a, b) => rate(a) - rate(b) || b.attempted - a.attempted).slice(0, 3);
    // Their weakest techniques in the rating test lead: most positions
    // missed (by rate, then count). Mastered ones are only listed via revisit.
    const mastered = new Set(journey.chapters.flatMap((c) => c.skills).filter((s) => s.status.state === 'mastered').map((s) => s.id));
    testWeak = [...skillRecords(server.evidence.filter((e) => e.source === 'rating')).values()]
      .filter((r) => r.solved < r.attempted && !mastered.has(r.skillId))
      .sort((a, b) => rate(a) - rate(b) || (b.attempted - b.solved) - (a.attempted - a.solved));
    // What mastering each would add to their Elo. Rating-test weaknesses
    // keep their weakest-first order; the rest fill in by biggest gain.
    const gainOf = new Map(eloGains(inputs, [...new Set([
      ...testWeak.map((r) => r.skillId), ...revisit.map((r) => r.skillId), ...weak.map((r) => r.skillId), ...candidates.map((c) => c.id),
    ])]).map((g) => [g.skillId, g.gain]));
    const fromTest = testWeak.filter((r) => gainOf.has(r.skillId)).map((r) => r.skillId);
    const rest = [...gainOf.keys()].filter((id) => !fromTest.includes(id)).sort((a, b) => gainOf.get(b)! - gainOf.get(a)!);
    boosts = [...fromTest, ...rest].slice(0, 3).map((skillId) => ({ skillId, gain: gainOf.get(skillId)! }));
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
  // Practise what's slipping (the Mastery Test), otherwise learn it.
  $: practise = new Set(revisit.map((r) => r.skillId));
  $: testRecord = new Map(testWeak.map((r) => [r.skillId, r]));
  $: steps = boosts.map((g) => {
    const record = testRecord.get(g.skillId);
    return {
      skillId: g.skillId,
      name: nameOf(g.skillId),
      gain: g.gain,
      why: record
        ? `Your rating test: ${record.solved} of ${record.attempted} solved`
        : practise.has(g.skillId) ? 'Slipping since you mastered it' : '',
      href: practise.has(g.skillId) ? `/practice/skill/${g.skillId}` : lessonOf(g.skillId),
    };
  });

  const lessonOf = (id: string) => {
    const lesson = skillById(id)?.skill.lessons[0];
    return lesson ? `/courses/${lesson.courseId}/${lesson.lessonId}/learn` : '/';
  };
</script>

<section class="elo" aria-labelledby="elo-title">
  <div class="head">
    <div>
      <h2 id="elo-title">Your level</h2>
      {#if loaded && estimate}
        <div class="now">
          <strong>{ratingLabel(estimate.elo)}</strong>
          {#if week}<span class="delta" class:down={week < 0}>{week > 0 ? '▲' : '▼'} {Math.abs(week)} this week</span>{/if}
          {#if month && month !== week}<span class="delta" class:down={month < 0}>{month > 0 ? '▲' : '▼'} {Math.abs(month)} this month</span>{/if}
        </div>
      {/if}
    </div>
    <a class="test" href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'profile', retake: !!estimate?.lastTestAt })}>
      <Icon name="bolt" size={14} tone="inherit" glow={false} />{estimate?.lastTestAt ? 'Retake the test' : 'Take the test'}
    </a>
  </div>

  {#if !loaded}
    <div class="skeleton" aria-hidden="true"></div>
  {:else if history.length >= 3}
    <EloHistoryChart points={history} />
    <p class="legend"><span class="key-line" aria-hidden="true"></span>Your estimate, by day{#if history.some((p) => p.tested)} <span class="key-dot" aria-hidden="true"></span>Rating test{/if}</p>
  {:else}
    <div class="empty">
      <p>{history.length ? `Your history starts here (${history.length} day${history.length === 1 ? '' : 's'} so far). Play on a few more days and your Elo line fills in.` : 'Take the rating test or pass a Mastery Test, and your Elo history starts here.'}{#if $coachTone === 'funny' && !history.length}<br /><span class="empty-quip">Nothing here yet. Your endgame adventures will be recorded here. <EmojiText text="💀" /></span>{/if}</p>
    </div>
  {/if}

  {#if loaded && steps.length}
    <!-- Three recommendations, each with what it would add to their Elo. -->
    <div class="insights">
      <h3>{testWeak.length ? 'Fix your weakest topics' : 'Your next steps'}</h3>
      <ul class="steps">
        {#each steps as step, i (step.skillId)}
          <li class:top={i === 0}><a href={step.href}>
            <span class="step-copy"><span class="name">{step.name}</span>{#if step.why}<small>{step.why}</small>{/if}</span>
            <span class="boost"><b>≈ +{step.gain}</b><small>Elo if mastered</small></span>
          </a></li>
        {/each}
      </ul>
    </div>
  {/if}
  <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
</section>

<style>
  .elo { position:relative;margin:20px 0;padding:24px;overflow:hidden;border:1px solid #284132;border-radius:20px;background:radial-gradient(95% 65% at 0% 0%,rgba(182, 235, 136,.1),transparent 62%),linear-gradient(150deg,#1f3326,#1b2c21);box-shadow:0 16px 44px rgba(0,0,0,.16),inset 0 1px 0 rgba(255,255,255,.022);font-family:'Nunito Variable',sans-serif; }
  .elo::before{content:'';position:absolute;top:0;left:24px;width:76px;height:2px;border-radius:0 0 999px 999px;background:#b6eb88;box-shadow:0 0 16px rgba(182, 235, 136,.65)}
  .head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 18px; flex-wrap: wrap; }
  h2 { margin: 0; color: #f5f3ee; font-size: 1.2rem;letter-spacing:-.02em }
  .now { display: flex; align-items: baseline; flex-wrap: wrap; gap: 10px; margin-top: 6px; }
  .now strong { color: #fff; font-size:2.35rem; font-weight: 950; letter-spacing: -.05em; font-variant-numeric: tabular-nums; line-height: 1; text-shadow:0 2px 0 rgba(255,255,255,.05)}
  .delta { padding: 3px 9px; border-radius: 999px; background: #263e2f; color: #b6eb88; font-size: .75rem; font-weight: 850; }
  .delta.down { background: #2e1414; color: #ff7b7b; }
  .test { display: inline-flex; align-items: center; gap: 6px; padding:9px 13px;border:1px solid rgba(182, 235, 136,.42);border-radius:10px;background:rgba(182, 235, 136,.055);color:#b6eb88;font-size:.78rem;font-weight:850;text-decoration:none;white-space:nowrap;transition:border-color .15s,background .15s,transform .15s }
  .test:hover { border-color:rgba(182, 235, 136,.76);background:rgba(182, 235, 136,.1);transform:translateY(-1px) }
  .skeleton { height: 160px; border-radius: 12px; background: #1e3225; }
  .legend { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; margin: 10px 0 0; color: #8f8b84; font-size: .72rem; font-weight: 700; }
  .key-line { width: 16px; height: 2px; border-radius: 2px; background: #b6eb88; }
  .key-dot { width: 9px; height: 9px; border: 2px solid #b6eb88; border-radius: 50%; background: #fff; box-sizing: border-box; margin-left: 6px; }
  .empty { display: grid; place-items: center; min-height: 120px; padding: 16px; border: 1px dashed #253c2e; border-radius: 12px; text-align: center; }
  .empty p { margin: 0; max-width: 46ch; color: #9a978f; font-size: .88rem; line-height: 1.5; }
  .empty-quip { display:inline-block; margin-top:8px; color:#b4b1a9; }
  .insights { margin-top:20px;padding-top:18px;border-top:1px solid #284132; }
  h3 { margin:0;color:#dcd9d1;font-size:.86rem;font-weight:900; }
  .name { color: #eeeae3; font-size: .92rem; font-weight: 800; }
  .insights h3 { margin:0 0 10px; }
  .steps { display:grid;gap:6px;margin:0;padding:0;list-style:none; }
  .steps li { border:1px solid #22382a;border-radius:11px;background:rgba(23, 37, 29,.38);transition:background .15s,border-color .15s,transform .15s; }
  .steps li:hover { border-color:#36553d;background:#22382a;transform:translateY(-1px) }
  .steps a { display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 13px;color:inherit;text-decoration:none; }
  .steps li.top { border-color:rgba(182, 235, 136,.32);background:#203528; }
  .steps li.top:hover { border-color:rgba(182, 235, 136,.5);background:#294132; }
  .step-copy { display:flex;min-width:0;flex-direction:column;gap:3px; }
  .step-copy small { color:#7d7a74;font-size:.74rem;font-weight:700; }
  .boost { display:flex;flex:none;flex-direction:column;align-items:flex-end;gap:2px;color:#b6eb88;font-variant-numeric:tabular-nums; }
  .boost b { font-size:.95rem;font-weight:900; }
  .boost small { color:#6f8f72;font-size:.66rem;font-weight:800; }
  .disclaimer { margin: 16px 0 0; color: #54785a; font-size: .68rem; }
  @media (max-width: 720px) { .elo { padding:18px 16px; } }
</style>
