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
  import { RATING_SOURCES } from '$lib/journey/startLevel';
  import type { JourneyProfile } from '$lib/journey/profile';
  import { EXAM_SIZE, LEVEL_DISCLAIMER, levelById } from '$lib/levels';

  let journey: Journey | null = null;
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
  $: start = profile?.startLevel ? levelById(profile.startLevel) : null;
  $: sourceLabel = RATING_SOURCES.find((source) => source.id === profile?.ratingSource)?.label;
</script>

<section class="summary" aria-labelledby="journey-summary-title">
  <div class="head">
    <h2 id="journey-summary-title">Your journey</h2>
    <a href="/journey">Open journey →</a>
  </div>

  {#if !journey || !totals}
    <div class="skeleton" aria-hidden="true"></div>
  {:else}
    <div class="focus">
      <div>
        <span class="label">{journey.graduated ? 'All levels cleared' : 'Working on'}</span>
        <strong>{journey.graduated ? 'Endgame Master' : `Level ${focus?.label} · ${focus?.name}`}</strong>
        {#if start}
          <span class="start">
            Started at Level {start.label}{#if profile?.ratingValue}{` · from a ${sourceLabel ?? ''} rating of ${profile.ratingValue}`}{profile.ratingType && profile.ratingType !== 'unknown' ? ` (${profile.ratingType})` : ''}{/if}.
            <a href="/onboarding">Change</a>
          </span>
        {:else}
          <span class="start"><a href="/onboarding">Set your starting level</a></span>
        {/if}
      </div>
      <dl class="nums">
        <div><dt>Lessons</dt><dd>{totals.lessonsDone}/{totals.lessons}</dd></div>
        <div><dt>Mastered</dt><dd>{totals.mastered}/{totals.skills}</dd></div>
        <div><dt>Cleared</dt><dd>{totals.cleared}/{totals.chaptersWithContent}</dd></div>
      </dl>
    </div>

    <ol class="chapters" aria-label="Levels">
      {#each journey.chapters as chapter (chapter.level.id)}
        <li class:cleared={chapter.cleared} class:soon={!chapter.hasContent}>
          <a href={`/journey#chapter-${chapter.level.id}`}>
            <span class="num">{chapter.level.label}</span>
            <span class="status">
              {#if chapter.exam?.perfect}Cleared · perfect
              {:else if chapter.cleared}Cleared
              {:else if !chapter.hasContent}Being built
              {:else if chapter.exam}Best {chapter.exam.best}/{EXAM_SIZE}
              {:else}Not tested{/if}
            </span>
          </a>
        </li>
      {/each}
    </ol>

    <div class="skills">
      {#each [
        { key: 'mastered', label: SKILL_STATE_LABEL.mastered },
        { key: 'practising', label: SKILL_STATE_LABEL.practising },
        { key: 'learning', label: SKILL_STATE_LABEL.learning },
        { key: 'needs_review', label: SKILL_STATE_LABEL.needs_review },
        { key: 'untested', label: 'Not tested' },
      ] as group}
        {@const list = byState(group.key as SkillState | 'untested')}
        <div class="group g-{group.key}">
          <span class="g-label">{group.label}</span>
          <strong>{list.length}</strong>
        </div>
      {/each}
    </div>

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
    <p class="note">{LEVEL_DISCLAIMER}</p>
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
  .start { color: #8f8b84; font-size: .82rem; }
  .start a { color: #62db84; font-weight: 800; }
  .nums { display: flex; gap: 8px; margin: 0; }
  .nums div { padding: 8px 12px; border: 1px solid #24221e; border-radius: 12px; background: #151410; }
  .nums dt { color: #8f8b84; font-size: .62rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .nums dd { margin: 2px 0 0; color: #f5f3ee; font-weight: 950; font-variant-numeric: tabular-nums; }
  .chapters { list-style: none; margin: 16px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 6px; }
  .chapters a { display: flex; flex-direction: column; gap: 2px; padding: 10px; border: 1px solid #24221e; border-radius: 12px; background: #151410; color: inherit; text-decoration: none; }
  .chapters a:hover { border-color: #3d3a33; }
  .chapters a:focus-visible, .weak a:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 2px; }
  .num { color: #62db84; font-weight: 950; font-variant-numeric: tabular-nums; }
  .status { color: #8f8b84; font-size: .72rem; font-weight: 800; }
  .cleared a { border-color: #5c4a17; background: #1c170b; }
  .cleared .num, .cleared .status { color: #f2c94c; }
  .soon .num { color: #6f6b64; }
  .skills { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 6px; margin-top: 12px; }
  .group { display: flex; flex-direction: column; gap: 2px; padding: 10px; border-radius: 12px; background: #151410; border-left: 3px solid #34322c; }
  .g-label { color: #8f8b84; font-size: .7rem; font-weight: 800; }
  .group strong { color: #f5f3ee; font-size: 1.1rem; font-variant-numeric: tabular-nums; }
  .g-mastered { border-left-color: #62db84; }
  .g-practising, .g-learning { border-left-color: #2d6b3d; }
  .g-needs_review { border-left-color: #f2c94c; }
  h3 { margin: 16px 0 8px; color: #d6d2ca; font-size: .9rem; }
  .weak ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .weak a { display: flex; justify-content: space-between; gap: 10px; padding: 10px 12px; border: 1px solid #5a4520; border-radius: 12px; color: #eeeae3; text-decoration: none; font-size: .9rem; }
  .weak em { color: #f2c94c; font-style: normal; font-size: .76rem; font-weight: 800; }
  .strong p { margin: 0; color: #b5b1a8; font-size: .88rem; line-height: 1.5; }
  .note { margin: 14px 0 0; color: #6f6b64; font-size: .72rem; }
</style>
