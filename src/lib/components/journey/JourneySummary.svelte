<script lang="ts">
  // The profile's view of the Endgame Journey: where the player is, what
  // each chapter's status is, and which skills are strong or need work.
  // Untouched chapters read as "not tested", never as failed.
  import { onMount } from 'svelte';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { readCompletedLessonKeys, readResumeHref } from '$lib/courses/progress';
  import { fetchServerJourney } from '$lib/journey/loader';
  import { loadJourneyProfile } from '$lib/journey/profileStore';
  import { buildJourney, journeyTotals, type Journey } from '$lib/journey/journey';
  import { SKILL_STATE_LABEL, type SkillState } from '$lib/journey/mastery';
  import type { JourneyProfile } from '$lib/journey/profile';
  import { EXAM_SIZE, levelById } from '$lib/levels';
  import { estimateEndgameElo, type EndgameEstimate } from '$lib/journey/estimate';
  import { recordEstimate } from '$lib/journey/estimateStore';

  let journey: Journey | null = null;
  let estimate: EndgameEstimate | null = null;
  let profile: JourneyProfile | null = null;
  let loadedFor: string | null | undefined = undefined;

  async function load() {
    const [server, loadedProfile] = await Promise.all([fetchServerJourney(), loadJourneyProfile(!!$currentUser)]);
    profile = loadedProfile;
    journey = buildJourney({
      completedLessons: readCompletedLessonKeys(),
      resumeHref: readResumeHref(),
      evidence: server.evidence,
      exams: server.exams,
      focusLevel: loadedProfile.focusLevel ?? loadedProfile.startLevel,
    });
    estimate = estimateEndgameElo({ evidence: server.evidence, exams: server.exams, tests: server.tests, ratingValue: loadedProfile.ratingValue });
    if (estimate && !server.partial) recordEstimate(estimate.elo);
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

  $: totals = journey ? journeyTotals(journey) : null;
  $: skills = journey?.chapters.flatMap((chapter) => chapter.skills) ?? [];
  $: byState = (state: SkillState | 'untested') => state === 'untested'
    ? skills.filter((skill) => skill.status.state === 'not_started')
    : skills.filter((skill) => skill.status.state === state);
  $: weak = [...byState('needs_review'), ...skills.filter((skill) => skill.status.state === 'practising' && skill.status.recentAccuracy !== null && skill.status.recentAccuracy < 0.5)];
  $: focus = journey ? levelById(journey.focusLevel) : null;
</script>

<section class="summary" aria-labelledby="journey-summary-title">
  <div class="head">
    <h2 id="journey-summary-title">Your journey</h2>
    <a href="/">Open journey →</a>
  </div>

  {#if !journey || !totals}
    <div class="skeleton" aria-hidden="true"></div>
  {:else}
    <div class="focus">
      <div>
        <span class="label">{journey.graduated ? 'All levels cleared' : 'Working on'}</span>
        <strong>{journey.graduated ? 'Endgame Master' : `${focus?.label} Elo · ${focus?.name}`}</strong>
      </div>
      <dl class="nums">
        <div class="est" title={estimate ? `±${estimate.margin}` : 'Pass a Mastery Test to get an estimate'}><dt>Endgame Elo</dt><dd>{estimate ? `≈${estimate.elo}` : '—'}</dd></div>
        <div><dt>Lessons</dt><dd>{totals.lessonsDone}/{totals.lessons}</dd></div>
        <div><dt>Courses mastered</dt><dd>{totals.mastered}/{totals.skills}</dd></div>
        <div><dt>Tiers cleared</dt><dd>{totals.cleared}/{totals.chaptersWithContent}</dd></div>
      </dl>
    </div>

    <ol class="chapters" aria-label="Levels">
      {#each journey.chapters as chapter (chapter.level.id)}
        <li class:cleared={chapter.cleared} class:soon={!chapter.hasContent}>
          <a href={`/#chapter-${chapter.level.id}`}>
            <span class="num">{chapter.level.label} Elo</span>
            <span class="status">
              {#if chapter.exam?.perfect}Perfect score
              {:else if chapter.cleared}Passed
              {:else if !chapter.hasContent}Coming soon
              {:else if chapter.exam}Best {chapter.exam.best}/{EXAM_SIZE}
              {:else}Not started{/if}
            </span>
          </a>
        </li>
      {/each}
    </ol>

    {#if weak.length}
      <div class="weak">
        <h3>Skills to work on</h3>
        <ul>
          {#each weak as skill (skill.id)}
            <li><a href={skill.href}><span>{skill.name}</span><em>{SKILL_STATE_LABEL[skill.status.state]}</em></a></li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if byState('mastered').length}
      <div class="strong">
        <h3>Strongest endgames</h3>
        <p>{byState('mastered').map((skill) => skill.name).join(' · ')}</p>
      </div>
    {/if}
  {/if}
</section>

<style>
  .summary { margin: 0 0 28px; padding: 20px; border: 1px solid #2c2a25; border-radius: 20px; background: #12110e; font-family: Inter, sans-serif; color: #eeeae3; }
  .head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 14px; }
  h2 { margin: 0; color: #f5f3ee; font-size: 1.25rem; }
  .head a { color: #62db84; font-size: .86rem; font-weight: 800; text-decoration: none; }
  .skeleton { height: 220px; border-radius: 14px; background: #1b1a17; }
  .focus { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 14px; }
  .focus > div { display: flex; flex-direction: column; gap: 3px; }
  .label { color: #8f8b84; font-size: .7rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; }
  .focus strong { color: #f5f3ee; font-size: 1.1rem; }
  .nums { display: flex; gap: 8px; margin: 0; }
  .nums div { padding: 8px 12px; border: 1px solid #24221e; border-radius: 12px; background: #151410; }
  .nums dt { color: #8f8b84; font-size: .62rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .nums dd { margin: 2px 0 0; color: #f5f3ee; font-weight: 950; font-variant-numeric: tabular-nums; }
  .nums .est { border-color: rgba(68, 204, 68, .35); background: #10180f; }
  .nums .est dd { color: #8ce88f; }
  .chapters { list-style: none; margin: 16px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 6px; }
  .chapters a { display: flex; flex-direction: column; gap: 2px; padding: 10px; border: 1px solid #24221e; border-radius: 12px; background: #151410; color: inherit; text-decoration: none; }
  .chapters a:hover { border-color: #3d3a33; }
  .chapters a:focus-visible, .weak a:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 2px; }
  .num { color: #62db84; font-weight: 950; font-variant-numeric: tabular-nums; }
  .status { color: #8f8b84; font-size: .72rem; font-weight: 800; }
  .cleared a { border-color: #5c4a17; background: #1c170b; }
  .cleared .num, .cleared .status { color: #f2c94c; }
  .soon .num { color: #6f6b64; }
  h3 { margin: 16px 0 8px; color: #d6d2ca; font-size: .9rem; }
  .weak ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .weak a { display: flex; justify-content: space-between; gap: 10px; padding: 10px 12px; border: 1px solid #5a4520; border-radius: 12px; color: #eeeae3; text-decoration: none; font-size: .9rem; }
  .weak em { color: #f2c94c; font-style: normal; font-size: .76rem; font-weight: 800; }
  .strong p { margin: 0; color: #b5b1a8; font-size: .88rem; line-height: 1.5; }
</style>
