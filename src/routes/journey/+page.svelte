<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import SkillNode from '$lib/components/journey/SkillNode.svelte';
  import ExamNode from '$lib/components/journey/ExamNode.svelte';
  import WorkoutCard from '$lib/components/journey/WorkoutCard.svelte';
  import SkillSheet from '$lib/components/journey/SkillSheet.svelte';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { track } from '$lib/analytics';
  import { claimGuestLevelsOnce } from '$lib/levelClaim';
  import { readCompletedLessonKeys, readResumeHref } from '$lib/courses/progress';
  import { goto } from '$app/navigation';
  import { loadJourneyProfile, readLocalProfile, updateJourneyProfile } from '$lib/journey/profileStore';
  import { needsOnboarding } from '$lib/journey/profile';
  import { loadStats, type ActivityResult } from '$lib/journey/activity';
  import { fetchServerJourney } from '$lib/journey/loader';
  import { buildJourney, journeyTotals, type ExamRecord, type Journey, type JourneySkill } from '$lib/journey/journey';
  import type { SkillEvidence } from '$lib/journey/mastery';
  import { LEVEL_DISCLAIMER, EXAM_SIZE, type LevelId } from '$lib/levels';
  import type { LessonInfo } from './+page.server';
  import '$lib/styles/theme.css';

  export let data: { lessonInfo: LessonInfo };

  let completed = new Set<string>();
  let resumeHref: string | null = null;
  let focusLevel: LevelId | null = null;
  let selectedLevel: LevelId | null = null;
  let hasBrowsed = false;
  let evidence: SkillEvidence[] = [];
  let exams = new Map<number, ExamRecord>();
  let serverLoaded = false;
  let serverPartial = false;
  let loadedFor: string | null | undefined = undefined;
  let profileLoaded = false;
  let stats: Omit<ActivityResult, 'awarded'> | null = null;
  let onboardingChecked = false;

  function readLocal() {
    completed = readCompletedLessonKeys();
    resumeHref = readResumeHref();
    const local = readLocalProfile();
    if (!profileLoaded) {
      focusLevel = local.focusLevel ?? local.startLevel;
      if (!hasBrowsed) selectedLevel = focusLevel;
    }
  }

  async function loadProfile(signedIn: boolean) {
    const profile = await loadJourneyProfile(signedIn);
    focusLevel = profile.focusLevel ?? profile.startLevel;
    if (!hasBrowsed) selectedLevel = focusLevel;
    profileLoaded = true;
    return profile;
  }

  async function loadServer() {
    const server = await fetchServerJourney();
    evidence = server.evidence;
    exams = server.exams;
    serverPartial = server.partial;
    serverLoaded = true;
  }

  $: if (!$authLoading && loadedFor !== ($currentUser?.id ?? null)) {
    loadedFor = $currentUser?.id ?? null;
    const user = $currentUser;
    stats = null;
    if (user) void loadStats().then((result) => { stats = result; });
    void Promise.all([
      (user ? claimGuestLevelsOnce(user.id) : Promise.resolve()).then(loadServer),
      loadProfile(!!user),
    ]).then(([, profile]) => {
      if (onboardingChecked) return;
      onboardingChecked = true;
      const hasProgress = completed.size > 0 || exams.size > 0 || evidence.length > 0 || !!resumeHref;
      if (needsOnboarding(profile, hasProgress)) void goto('/onboarding', { replaceState: true });
    });
  }

  $: hasPremium = $isPremium;
  $: canOpenLesson = (key: string) => hasPremium || !!data.lessonInfo[key]?.isFree;
  let journey: Journey = buildJourney({ completedLessons: completed, resumeHref, evidence, exams, focusLevel });
  $: journey = buildJourney({ completedLessons: completed, resumeHref, evidence, exams, focusLevel, canOpenLesson });
  $: totals = journeyTotals(journey);
  $: focusChapter = journey.chapters.find((chapter) => chapter.level.id === journey.focusLevel) ?? journey.chapters[0];
  $: selectedChapter = journey.chapters.find((chapter) => chapter.level.id === (selectedLevel ?? journey.focusLevel)) ?? focusChapter;
  $: selectedIndex = journey.chapters.findIndex((chapter) => chapter.level.id === selectedChapter.level.id);
  $: chapterDone = selectedChapter.skills.filter((skill) => skill.status.state !== 'not_started' && skill.status.state !== 'learning').length;
  $: chapterPercent = selectedChapter.skills.length ? Math.round((chapterDone / selectedChapter.skills.length) * 100) : 0;
  $: focusDone = focusChapter.skills.filter((skill) => skill.status.state !== 'not_started' && skill.status.state !== 'learning').length;
  $: recommendedSkillId = journey.next.kind !== 'exam' && journey.next.kind !== 'graduated' && journey.next.levelId === selectedChapter.level.id ? journey.next.skillId : null;
  $: recommendedExam = journey.next.kind === 'exam' && journey.next.levelId === selectedChapter.level.id;
  $: reviewSkill = journey.chapters.flatMap((chapter) => chapter.skills).find((skill) => skill.status.state === 'needs_review') ?? null;
  $: cue = journey.next.kind === 'resume' ? 'Continue' : journey.next.kind === 'review' ? 'Review' : journey.next.kind === 'prove' ? 'Prove it' : 'Start';

  let openSkill: JourneySkill | null = null;
  $: openSkillLevel = openSkill ? journey.chapters.find((chapter) => chapter.level.id === openSkill?.levelId)?.level ?? null : null;

  function openSheet(skill: JourneySkill) {
    openSkill = skill;
    track('journey_skill_opened', { skill: skill.id, level: skill.levelId, state: skill.status.state });
  }

  function selectChapter(levelId: LevelId) {
    hasBrowsed = true;
    selectedLevel = levelId;
    track('journey_level_browsed', { level: levelId, focus: journey.focusLevel });
  }

  function focusOn(levelId: LevelId) {
    focusLevel = levelId;
    selectedLevel = levelId;
    void updateJourneyProfile({ focusLevel: levelId }, !!$currentUser);
    track('journey_focus_changed', { level: levelId });
  }

  onMount(() => {
    readLocal();
    const resync = () => readLocal();
    window.addEventListener('cc-progress-synced', resync);
    window.addEventListener('storage', resync);
    track('journey_viewed', {});
    return () => {
      window.removeEventListener('cc-progress-synced', resync);
      window.removeEventListener('storage', resync);
    };
  });
</script>

<svelte:head>
  <title>Your endgame journey — ConvertChess</title>
  <meta name="description" content="Your ConvertChess Endgame Journey: focused chapters, clear progress, and the next endgame skill to learn." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="journey-shell">
  <header class="page-head">
    <div>
      <span class="overline">Endgame curriculum</span>
      <h1>Your journey</h1>
      <p>One chapter at a time. Master the technique, then prove it.</p>
    </div>
    {#if stats}
      <div class="vitals" aria-label="Training activity">
        <span class:lit={stats.activeToday} title={stats.activeToday ? 'Trained today' : 'Train today to keep your streak'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5 .2 1.8 1 2.8 2 3.2C11 8.5 11.5 5 12 2Z" /></svg>
          <strong>{stats.current}</strong><small>day streak</small>
        </span>
        <span><strong>{stats.xp}</strong><small>XP</small></span>
      </div>
    {/if}
  </header>

  <nav class="chapter-switcher" aria-label="Choose a chapter">
    {#each journey.chapters as chapter (chapter.level.id)}
      <button
        type="button"
        class:selected={chapter.level.id === selectedChapter.level.id}
        class:focused={chapter.level.id === journey.focusLevel}
        class:cleared={chapter.cleared}
        on:click={() => selectChapter(chapter.level.id)}
        aria-current={chapter.level.id === selectedChapter.level.id ? 'page' : undefined}
      >
        <span>{chapter.level.label}</span>
        {#if chapter.cleared}
          <svg viewBox="0 0 24 24" aria-label="Cleared"><polyline points="5 12.5 10 17 19 7" /></svg>
        {:else if chapter.level.id === journey.focusLevel}
          <i aria-label="Current focus"></i>
        {/if}
      </button>
    {/each}
  </nav>

  <div class="layout">
    <section class="chapter-card" aria-labelledby="chapter-title">
      {#key selectedChapter.level.id}
        <div class="chapter-content">
          <header class="chapter-head">
            <div class="chapter-heading">
              <span class="chapter-kicker">Chapter {String(selectedIndex + 1).padStart(2, '0')} <b>·</b> Level {selectedChapter.level.label}</span>
              <h2 id="chapter-title">{selectedChapter.level.name}</h2>
              <p>{selectedChapter.level.summary}</p>
            </div>
            {#if selectedChapter.level.id === journey.focusLevel}
              <span class="focus-badge"><span></span>Current focus</span>
            {:else if selectedChapter.cleared}
              <span class="cleared-badge">
                <svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="5 12.5 10 17 19 7" /></svg>
                Chapter cleared
              </span>
            {:else if selectedChapter.hasContent}
              <button class="focus-action" type="button" on:click={() => focusOn(selectedChapter.level.id)}>Focus on this level</button>
            {/if}
          </header>

          {#if selectedChapter.hasContent}
            <div class="chapter-progress">
              <div>
                <span>{chapterDone} of {selectedChapter.skills.length} skills learned</span>
                {#if selectedChapter.cleared}<strong>Chapter cleared</strong>{:else}<strong>{chapterPercent}%</strong>{/if}
              </div>
              <div class="progress-track" role="progressbar" aria-label="Chapter skill progress" aria-valuemin="0" aria-valuemax={selectedChapter.skills.length} aria-valuenow={chapterDone}>
                <span style:width={`${selectedChapter.cleared ? 100 : chapterPercent}%`}></span>
              </div>
            </div>

            <ol class="course-list" aria-label={`Level ${selectedChapter.level.label} lessons`}>
              {#each selectedChapter.skills as skill, index (skill.id)}
                <li>
                  <SkillNode
                    {skill}
                    step={index + 1}
                    recommended={skill.id === recommendedSkillId}
                    {cue}
                    premium={skill.premiumOnly && $tierState.loaded}
                    on:open={(event) => openSheet(event.detail)}
                  />
                </li>
              {/each}
              {#if selectedChapter.level.examLive}
                <li class="exam-row">
                  <ExamNode level={selectedChapter.level} exam={selectedChapter.exam} recommended={recommendedExam} />
                </li>
              {/if}
            </ol>
          {:else}
            <div class="coming-soon">
              <span class="soon-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" /></svg>
              </span>
              <span class="chapter-kicker">In development</span>
              <h3>Expert technique is coming next.</h3>
              <p>We only publish a chapter once every lesson and exam position has been checked against the tablebase.</p>
              <button type="button" on:click={() => selectChapter(focusChapter.level.id)}>Return to Level {focusChapter.level.label}</button>
            </div>
          {/if}
        </div>
      {/key}
    </section>

    <aside class="side-rail" aria-label="Journey overview">
      <WorkoutCard focusLevel={journey.focusLevel} />

      <section class="focus-summary">
        <header><span>Your focus</span><a href="/onboarding">Change start level</a></header>
        <div class="focus-title">
          <span>{focusChapter.level.label}</span>
          <div><strong>{focusChapter.level.name}</strong><small>{focusDone} of {focusChapter.skills.length} skills learned</small></div>
        </div>
        <div class="rail-progress"><span style:width={`${focusChapter.skills.length ? (focusDone / focusChapter.skills.length) * 100 : 0}%`}></span></div>
        {#if selectedChapter.level.id !== journey.focusLevel}
          <button type="button" on:click={() => selectChapter(journey.focusLevel)}>Back to current focus <span>→</span></button>
        {/if}
      </section>

      <section class="overall">
        <header><span>Overall progress</span><a href="/profile">View profile</a></header>
        <div class="overall-row"><span>Lessons complete</span><strong>{totals.lessonsDone}<small>/{totals.lessons}</small></strong></div>
        <div class="overall-row"><span>Skills mastered</span><strong>{totals.mastered}<small>/{totals.skills}</small></strong></div>
        <div class="overall-row"><span>Exams cleared</span><strong>{totals.cleared}<small>/{totals.chaptersWithContent}</small></strong></div>
      </section>

      {#if reviewSkill}
        <a class="review-reminder" href={`/practice/skill/${reviewSkill.id}`}>
          <span class="review-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" /></svg></span>
          <span><small>Ready for a refresh</small><strong>{reviewSkill.name}</strong></span>
          <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 6 15 12 9 18" /></svg>
        </a>
      {/if}

      {#if serverLoaded && serverPartial}
        <p class="warn" role="status">Some exam results could not load. Refresh to try again.</p>
      {/if}
    </aside>
  </div>

  <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
</main>

{#if openSkill && openSkillLevel}
  <SkillSheet skill={openSkill} level={openSkillLevel} lessonInfo={data.lessonInfo} {hasPremium} on:close={() => (openSkill = null)} />
{/if}

<style>
  :global(body) { background: #0b0b0a; }
  .journey-shell { width: min(1180px, calc(100% - 40px)); margin: 0 auto; padding: 38px 0 56px; color: #eeeae3; font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  .page-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; margin-bottom: 28px; }
  .overline, .chapter-kicker { color: #6bd989; font-size: .69rem; font-weight: 850; letter-spacing: .13em; text-transform: uppercase; }
  .page-head h1 { margin: 5px 0 4px; color: #f6f3ed; font-size: clamp(2rem, 4vw, 2.7rem); line-height: 1; letter-spacing: -.045em; }
  .page-head p { margin: 0; color: #85827b; font-size: .92rem; }
  .vitals { display: flex; gap: 8px; }
  .vitals > span { display: flex; align-items: center; gap: 6px; min-height: 38px; padding: 7px 12px; border: 1px solid #292823; border-radius: 12px; background: #141411; }
  .vitals svg { width: 16px; height: 16px; fill: #615e57; }
  .vitals .lit svg { fill: #f0a84d; }
  .vitals strong { color: #e7e3dc; font-size: .86rem; font-variant-numeric: tabular-nums; }
  .vitals small { color: #76736d; font-size: .7rem; font-weight: 700; }

  .chapter-switcher { display: grid; grid-template-columns: repeat(6, 1fr); gap: 5px; padding: 5px; border: 1px solid #272621; border-radius: 15px; background: #121210; }
  .chapter-switcher button { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 39px; border: 0; border-radius: 10px; background: transparent; color: #77746e; font: inherit; font-size: .8rem; font-weight: 800; cursor: pointer; font-variant-numeric: tabular-nums; transition: color .15s ease, background-color .15s ease, box-shadow .15s ease; }
  .chapter-switcher button:hover { color: #d7d3cc; background: #1a1a17; }
  .chapter-switcher button:focus-visible { outline: 2px solid #f4f1ea; outline-offset: 2px; }
  .chapter-switcher button.selected { background: #24231f; color: #f2efe9; box-shadow: 0 1px 0 rgba(255,255,255,.04) inset, 0 3px 10px rgba(0,0,0,.18); }
  .chapter-switcher button.focused:not(.selected) { color: #a8d8b5; }
  .chapter-switcher button.cleared { color: #c6ab55; }
  .chapter-switcher svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .chapter-switcher i { width: 5px; height: 5px; border-radius: 50%; background: #65d985; box-shadow: 0 0 0 3px rgba(101,217,133,.1); }

  .layout { display: grid; grid-template-columns: minmax(0, 1fr) 330px; gap: 24px; margin-top: 24px; align-items: start; }
  .chapter-card { min-width: 0; border: 1px solid #292823; border-radius: 22px; background: #10100e; box-shadow: 0 22px 60px rgba(0,0,0,.16); overflow: hidden; }
  .chapter-content { padding: 30px; animation: chapter-in .2s ease both; }
  .chapter-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 24px; padding-bottom: 23px; }
  .chapter-kicker b { color: #4d4b45; padding: 0 3px; }
  .chapter-head h2 { margin: 8px 0 8px; color: #f5f2ec; font-size: clamp(1.65rem, 3vw, 2.15rem); line-height: 1.08; letter-spacing: -.035em; }
  .chapter-head p { max-width: 60ch; margin: 0; color: #908d85; font-size: .9rem; line-height: 1.55; }
  .focus-badge { display: inline-flex; align-items: center; gap: 7px; flex: none; padding: 7px 10px; border: 1px solid #315e3d; border-radius: 999px; background: #152219; color: #a8ddb6; font-size: .69rem; font-weight: 800; }
  .focus-badge span { width: 6px; height: 6px; border-radius: 50%; background: #65d985; }
  .cleared-badge { display: inline-flex; align-items: center; gap: 6px; flex: none; padding: 7px 10px; border: 1px solid #5b4c20; border-radius: 999px; background: #211c0f; color: #d9bb5f; font-size: .69rem; font-weight: 800; }
  .cleared-badge svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .focus-action { flex: none; padding: 8px 11px; border: 1px solid #34322d; border-radius: 10px; background: #171714; color: #c2beb6; font: inherit; font-size: .72rem; font-weight: 800; cursor: pointer; }
  .focus-action:hover { border-color: #477453; color: #e7f7eb; }
  .focus-action:focus-visible { outline: 2px solid #f4f1ea; outline-offset: 2px; }

  .chapter-progress { padding: 14px 0 18px; border-top: 1px solid #25241f; }
  .chapter-progress > div:first-child { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 9px; color: #918e87; font-size: .75rem; font-weight: 700; }
  .chapter-progress strong { color: #aaa69e; font-size: .72rem; font-variant-numeric: tabular-nums; }
  .progress-track, .rail-progress { height: 4px; overflow: hidden; border-radius: 99px; background: #25241f; }
  .progress-track span, .rail-progress span { display: block; height: 100%; border-radius: inherit; background: #61d681; transition: width .5s cubic-bezier(.2,.8,.2,1); }
  .course-list { position: relative; display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; }
  .course-list::before { content: ''; position: absolute; top: 44px; bottom: 44px; left: 31px; width: 1px; background: #2c2b26; }
  .course-list li { position: relative; z-index: 1; }
  .exam-row { margin-top: 3px; }

  .side-rail { position: sticky; top: 18px; display: flex; flex-direction: column; gap: 12px; }
  .focus-summary, .overall { padding: 17px; border: 1px solid #292823; border-radius: 17px; background: #121210; }
  .focus-summary header, .overall header { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 15px; }
  .focus-summary header > span, .overall header > span { color: #a4a098; font-size: .73rem; font-weight: 800; }
  .focus-summary header a, .overall header a { color: #66635d; font-size: .66rem; font-weight: 700; text-decoration: none; }
  .focus-summary header a:hover, .overall header a:hover { color: #b9b5ad; }
  .focus-title { display: flex; align-items: center; gap: 12px; margin-bottom: 13px; }
  .focus-title > span { display: grid; place-items: center; flex: none; width: 46px; height: 46px; border-radius: 13px; background: #1b2c20; color: #78df95; font-size: .78rem; font-weight: 900; }
  .focus-title div { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .focus-title strong { overflow: hidden; color: #e7e3dc; font-size: .85rem; text-overflow: ellipsis; white-space: nowrap; }
  .focus-title small { color: #77746e; font-size: .69rem; }
  .focus-summary button { width: 100%; margin-top: 12px; padding: 9px; border: 0; border-radius: 9px; background: #1c1c18; color: #a9a59d; font: inherit; font-size: .72rem; font-weight: 800; cursor: pointer; }
  .focus-summary button:hover { background: #23231f; color: #f0ede7; }
  .focus-summary button span { margin-left: 4px; color: #62d982; }
  .overall { display: flex; flex-direction: column; }
  .overall header { margin-bottom: 5px; }
  .overall-row { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #23221e; color: #7f7c75; font-size: .75rem; }
  .overall-row:last-child { border-bottom: 0; padding-bottom: 1px; }
  .overall-row strong { color: #dedad3; font-size: .86rem; font-variant-numeric: tabular-nums; }
  .overall-row small { color: #5f5c56; font-size: .7rem; }
  .review-reminder { display: grid; grid-template-columns: 34px minmax(0,1fr) 18px; align-items: center; gap: 11px; padding: 13px 14px; border: 1px solid #49401f; border-radius: 15px; background: #18160f; color: inherit; text-decoration: none; }
  .review-icon { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: #302913; color: #d5bb62; }
  .review-icon svg, .chevron { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 2.3; stroke-linecap: round; stroke-linejoin: round; }
  .review-reminder > span:nth-child(2) { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .review-reminder small { color: #9b8c57; font-size: .64rem; }
  .review-reminder strong { overflow: hidden; color: #e4dcc2; font-size: .78rem; text-overflow: ellipsis; white-space: nowrap; }
  .review-reminder .chevron { color: #82754a; }
  .warn { margin: 0; color: #d2b75e; font-size: .73rem; line-height: 1.4; }

  .coming-soon { display: flex; flex-direction: column; align-items: center; min-height: 360px; justify-content: center; padding: 42px 22px; border-top: 1px solid #25241f; text-align: center; }
  .soon-icon { display: grid; place-items: center; width: 54px; height: 54px; margin-bottom: 17px; border: 1px solid #36342e; border-radius: 16px; background: #181815; color: #77736b; }
  .soon-icon svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
  .coming-soon .chapter-kicker { color: #817d75; }
  .coming-soon h3 { margin: 8px 0; color: #e7e3dc; font-size: 1.25rem; }
  .coming-soon p { max-width: 48ch; margin: 0; color: #7f7c75; font-size: .84rem; line-height: 1.55; }
  .coming-soon button { margin-top: 20px; padding: 10px 14px; border: 1px solid #34322d; border-radius: 10px; background: #1a1a17; color: #c8c4bc; font: inherit; font-size: .76rem; font-weight: 800; cursor: pointer; }
  .disclaimer { margin: 26px auto 0; color: #55524d; font-size: .68rem; text-align: center; }
  @keyframes chapter-in { from { opacity: 0; transform: translateY(5px); } }

  @media (max-width: 900px) {
    .journey-shell { width: min(760px, calc(100% - 32px)); padding-top: 28px; }
    .layout { grid-template-columns: 1fr; }
    .side-rail { position: static; display: grid; grid-template-columns: 1fr 1fr; }
    .side-rail > :first-child { grid-column: 1 / -1; }
    .review-reminder, .warn { grid-column: 1 / -1; }
  }
  @media (max-width: 640px) {
    .journey-shell { width: calc(100% - 24px); padding: 24px 0 82px; }
    .page-head { align-items: flex-start; margin-bottom: 20px; }
    .page-head h1 { font-size: 2rem; }
    .page-head p { max-width: 28ch; font-size: .82rem; line-height: 1.45; }
    .vitals { flex-direction: column; gap: 5px; }
    .vitals > span { min-height: 28px; justify-content: flex-end; padding: 4px 7px; border: 0; background: transparent; }
    .vitals small { display: none; }
    .chapter-switcher { display: flex; margin: 0 -12px; padding: 5px 12px 8px; overflow-x: auto; border-width: 1px 0; border-radius: 0; background: #0b0b0a; scrollbar-width: none; }
    .chapter-switcher::-webkit-scrollbar { display: none; }
    .chapter-switcher button { flex: 0 0 64px; }
    .layout { margin-top: 16px; gap: 16px; }
    .chapter-card { border-radius: 18px; }
    .chapter-content { padding: 20px 14px 15px; }
    .chapter-head { flex-direction: column; gap: 13px; padding: 0 3px 19px; }
    .chapter-head h2 { font-size: 1.55rem; }
    .chapter-head p { font-size: .82rem; }
    .focus-badge, .cleared-badge, .focus-action { align-self: flex-start; }
    .chapter-progress { margin: 0 3px; }
    .course-list::before { left: 31px; }
    .side-rail { display: flex; }
    .coming-soon { min-height: 310px; padding-inline: 14px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .chapter-content { animation: none; }
    .chapter-switcher button, .progress-track span, .rail-progress span { transition: none; }
  }
</style>
