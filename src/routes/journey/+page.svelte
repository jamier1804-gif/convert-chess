<script lang="ts">
  import { onMount, tick } from 'svelte';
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
  import { buildJourney, journeyTotals, lessonKeyFromHref, type ExamRecord, type Journey, type JourneyChapter, type JourneySkill } from '$lib/journey/journey';
  import type { SkillEvidence } from '$lib/journey/mastery';
  import { LEVEL_DISCLAIMER, LEVELS, EXAM_PASS_MARK, EXAM_SIZE, levelById, type LevelId } from '$lib/levels';
  import type { LessonInfo } from './+page.server';
  import '$lib/styles/theme.css';

  export let data: { lessonInfo: LessonInfo };

  // ── Progress inputs ────────────────────────────────────────────────────
  let completed = new Set<string>();
  let resumeHref: string | null = null;
  let focusLevel: LevelId | null = null;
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
    if (!profileLoaded) focusLevel = local.focusLevel ?? local.startLevel;
  }

  async function loadProfile(signedIn: boolean) {
    const profile = await loadJourneyProfile(signedIn);
    focusLevel = profile.focusLevel ?? profile.startLevel;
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
      // Someone we know nothing about gets the short welcome first, once.
      if (onboardingChecked) return;
      onboardingChecked = true;
      const hasProgress = completed.size > 0 || exams.size > 0 || evidence.length > 0 || !!resumeHref;
      if (needsOnboarding(profile, hasProgress)) void goto('/onboarding', { replaceState: true });
    });
  }

  // Premium is only known once the tier has loaded; until then assume the
  // free plan so a free player is never pointed at a locked lesson.
  $: hasPremium = $isPremium;
  $: canOpenLesson = (key: string) => hasPremium || !!data.lessonInfo[key]?.isFree;

  let journey: Journey = buildJourney({ completedLessons: completed, resumeHref, evidence, exams, focusLevel });
  $: journey = buildJourney({ completedLessons: completed, resumeHref, evidence, exams, focusLevel, canOpenLesson });
  $: totals = journeyTotals(journey);
  $: focusChapter = journey.chapters.find((chapter) => chapter.level.id === journey.focusLevel)!;
  $: focusDone = focusChapter.skills.filter((skill) => skill.status.state !== 'not_started' && skill.status.state !== 'learning').length;
  $: recommendedSkillId = journey.next.kind === 'lesson' || journey.next.kind === 'resume' || journey.next.kind === 'review' || journey.next.kind === 'prove' ? journey.next.skillId : null;
  $: recommendedExam = journey.next.kind === 'exam' ? journey.next.levelId : null;

  // ── Next action copy ───────────────────────────────────────────────────
  function lessonTitle(href: string): string {
    const key = lessonKeyFromHref(href);
    return (key && data.lessonInfo[key]?.title) || 'your lesson';
  }
  function skillName(skillId: string): string {
    return journey.chapters.flatMap((chapter) => chapter.skills).find((skill) => skill.id === skillId)?.name ?? '';
  }
  $: hero = (() => {
    const next = journey.next;
    if (next.kind === 'resume') return { eyebrow: `Level ${levelById(next.levelId)?.label} · ${skillName(next.skillId)}`, title: lessonTitle(next.href), body: 'Pick up where you left off.', cta: 'Continue lesson', href: next.href };
    if (next.kind === 'lesson') return { eyebrow: `Level ${levelById(next.levelId)?.label} · Next skill`, title: skillName(next.skillId), body: lessonTitle(next.href), cta: 'Start lesson', href: next.href };
    if (next.kind === 'review') return { eyebrow: `Level ${levelById(next.levelId)?.label} · Review`, title: skillName(next.skillId), body: 'Your recent attempts slipped. A short round brings it back.', cta: 'Review it', href: next.href };
    if (next.kind === 'prove') return { eyebrow: `Level ${levelById(next.levelId)?.label} · Prove it`, title: skillName(next.skillId), body: 'You’ve learned it. Now win a few positions against a perfect opponent.', cta: 'Prove it', href: next.href };
    if (next.kind === 'exam') return { eyebrow: `Level ${levelById(next.levelId)?.label} · Milestone`, title: `Level ${levelById(next.levelId)?.label} exam`, body: `Prove it: ${EXAM_PASS_MARK} of ${EXAM_SIZE} positions against a perfect opponent.`, cta: 'Take the exam', href: next.href };
    return null;
  })();

  // ── Path geometry ──────────────────────────────────────────────────────
  // Nodes sway left and right down a centred column. Offsets are scaled to
  // the column width so the path still winds, gently, on a narrow phone.
  const SWAY = [0, 0.55, 0.85, 0.55, 0, -0.55, -0.85, -0.55];
  const ROW = 168;
  const NODE_CENTER = 46;
  let pathWidth = 360;
  $: amplitude = Math.max(36, Math.min(110, (pathWidth - 140) / 2));
  const offsetFor = (index: number, amp: number) => Math.round(SWAY[index % SWAY.length] * amp);

  function chapterRows(chapter: JourneyChapter): number {
    return chapter.skills.length + (chapter.level.examLive && chapter.hasContent ? 1 : 0);
  }
  function rowDone(chapter: JourneyChapter, index: number): boolean {
    if (index >= chapter.skills.length) return chapter.cleared;
    const state = chapter.skills[index].status.state;
    return state === 'practising' || state === 'mastered' || state === 'needs_review';
  }
  /** Curved connectors between consecutive rows; a segment is green once both ends are done. */
  function segments(chapter: JourneyChapter, width: number, amp: number) {
    const rows = chapterRows(chapter);
    const center = width / 2;
    const out: { d: string; done: boolean }[] = [];
    for (let i = 0; i < rows - 1; i++) {
      const x1 = center + (i === chapter.skills.length ? 0 : offsetFor(i, amp));
      const x2 = center + (i + 1 === chapter.skills.length ? 0 : offsetFor(i + 1, amp));
      const y1 = i * ROW + NODE_CENTER;
      const y2 = (i + 1) * ROW + NODE_CENTER;
      const mid = (y1 + y2) / 2;
      out.push({ d: `M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`, done: rowDone(chapter, i) && rowDone(chapter, i + 1) });
    }
    return out;
  }

  // ── Interaction ────────────────────────────────────────────────────────
  let openSkill: JourneySkill | null = null;
  $: openSkillLevel = openSkill ? levelById(openSkill.levelId) : null;

  function openSheet(skill: JourneySkill) {
    openSkill = skill;
    track('journey_skill_opened', { skill: skill.id, level: skill.levelId, state: skill.status.state });
  }

  function jumpTo(levelId: LevelId) {
    const target = document.getElementById(`chapter-${levelId}`);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    track('journey_level_jump', { level: levelId });
  }

  function focusOn(levelId: LevelId) {
    focusLevel = levelId;
    void updateJourneyProfile({ focusLevel: levelId }, !!$currentUser);
    track('journey_focus_changed', { level: levelId });
  }

  function heroClicked() {
    track('journey_next_clicked', { kind: journey.next.kind, level: journey.focusLevel });
  }

  onMount(() => {
    readLocal();
    const resync = () => readLocal();
    window.addEventListener('cc-progress-synced', resync);
    window.addEventListener('storage', resync);
    track('journey_viewed', {});
    // Land on the chapter the player is working on, below the hero.
    void tick().then(() => {
      if (journey.focusLevel !== LEVELS[0].id) {
        document.getElementById(`chapter-${journey.focusLevel}`)?.scrollIntoView({ block: 'start' });
      }
    });
    return () => {
      window.removeEventListener('cc-progress-synced', resync);
      window.removeEventListener('storage', resync);
    };
  });
</script>

<svelte:head>
  <title>Your endgame journey — ConvertChess</title>
  <meta name="description" content="Your ConvertChess Endgame Journey: the endgame skills for each level from 1000 to 2000+, your progress, and what to learn next." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="journey">
  <section class="top" aria-label="Your progress">
    <div class="focus-line">
      <span class="focus-level">Level {focusChapter.level.label}</span>
      <span class="focus-name">{focusChapter.level.name}</span>
      {#if stats}
        <span class="vitals">
          <span class="streak" class:lit={stats.activeToday} title={stats.activeToday ? 'Trained today' : 'Train today to keep your streak'}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5 .2 1.8 1 2.8 2 3.2C11 8.5 11.5 5 12 2Z" /></svg>
            {stats.current}<span class="sr"> day streak{stats.activeToday ? ', trained today' : ''}</span>
          </span>
          <span class="xp">{stats.xp}<span class="unit"> XP</span></span>
        </span>
      {/if}
    </div>
    <div class="bar" role="progressbar" aria-label={`Level ${focusChapter.level.label} skills practised`} aria-valuemin="0" aria-valuemax={focusChapter.skills.length} aria-valuenow={focusDone}>
      <span style:width={`${focusChapter.skills.length ? (focusDone / focusChapter.skills.length) * 100 : 0}%`}></span>
    </div>
    <dl class="stats">
      <div><dt>Lessons</dt><dd>{totals.lessonsDone}<small>/{totals.lessons}</small></dd></div>
      <div><dt>Mastered</dt><dd>{totals.mastered}<small>/{totals.skills}</small></dd></div>
      <div><dt>Cleared</dt><dd>{totals.cleared}<small>/{totals.chaptersWithContent}</small></dd></div>
    </dl>

    {#if journey.graduated}
      <div class="hero master">
        <span class="trophy" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M17 4H7v6a5 5 0 0 0 10 0V4Z" /><path d="M17 5h3a2 2 0 0 1 2 2 4 4 0 0 1-4 4M7 5H4a2 2 0 0 0-2 2 4 4 0 0 0 4 4" /></svg>
        </span>
        <span class="eyebrow gold">Endgame Master</span>
        <h1>All available levels cleared.</h1>
        <p>New chapters are on the way. Keep your technique sharp with a daily workout.</p>
        <a class="cta" href="/practice/workout" on:click={heroClicked}>Start today’s workout</a>
      </div>
    {:else if hero}
      <div class="hero">
        <span class="eyebrow">{hero.eyebrow}</span>
        <h1>{hero.title}</h1>
        <p>{hero.body}</p>
        <a class="cta" href={hero.href} on:click={heroClicked}>{hero.cta}</a>
      </div>
    {/if}
    <div class="workout-slot"><WorkoutCard focusLevel={journey.focusLevel} /></div>
    <a class="restart" href="/onboarding">Not the right level? Find your starting point</a>
    {#if serverLoaded && serverPartial}
      <p class="warn" role="status">Couldn’t load your exam results just now. Your lessons are shown; refresh to try again.</p>
    {/if}
  </section>

  <nav class="jump" aria-label="Jump to level">
    {#each journey.chapters as chapter (chapter.level.id)}
      <button
        type="button"
        class:cleared={chapter.cleared}
        class:current={chapter.level.id === journey.focusLevel}
        on:click={() => jumpTo(chapter.level.id)}
      >
        {chapter.level.label}{#if chapter.cleared}<span class="sr"> (cleared)</span><svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="5 12.5 10 17 19 7" /></svg>{/if}
      </button>
    {/each}
  </nav>

  {#each journey.chapters as chapter (chapter.level.id)}
    <section class="chapter" id={`chapter-${chapter.level.id}`} aria-labelledby={`chapter-title-${chapter.level.id}`}>
      <header class="chapter-head">
        <span class="chapter-num">Level {chapter.level.label}</span>
        <h2 id={`chapter-title-${chapter.level.id}`}>{chapter.level.name}</h2>
        <p>{chapter.level.tagline}</p>
        <div class="chapter-meta">
          {#if chapter.exam?.perfect}<span class="chip gold">Cleared · perfect</span>
          {:else if chapter.cleared}<span class="chip gold">Cleared</span>
          {:else if !chapter.hasContent}<span class="chip">Being built</span>
          {:else if chapter.exam}<span class="chip">Exam best {chapter.exam.best}/{EXAM_SIZE}</span>
          {:else}<span class="chip">Not tested</span>{/if}
          {#if chapter.hasContent && chapter.level.id !== journey.focusLevel && !chapter.cleared}
            <button type="button" class="focus-btn" on:click={() => focusOn(chapter.level.id)}>Focus here</button>
          {/if}
        </div>
      </header>

      {#if chapter.hasContent}
        <div class="path" style:height={`${chapterRows(chapter) * ROW}px`} bind:clientWidth={pathWidth}>
          <svg class="links" width={pathWidth} height={chapterRows(chapter) * ROW} aria-hidden="true">
            {#each segments(chapter, pathWidth, amplitude) as segment}
              <path d={segment.d} class:done={segment.done} />
            {/each}
          </svg>
          {#each chapter.skills as skill, i (skill.id)}
            <div class="row" style:top={`${i * ROW}px`} style:transform={`translateX(${offsetFor(i, amplitude)}px)`}>
              <SkillNode
                {skill}
                recommended={skill.id === recommendedSkillId}
                cue={journey.next.kind === 'resume' ? 'Continue' : journey.next.kind === 'review' ? 'Review' : journey.next.kind === 'prove' ? 'Prove it' : 'Start'}
                premium={skill.premiumOnly && $tierState.loaded}
                on:open={(event) => openSheet(event.detail)}
              />
            </div>
          {/each}
          {#if chapter.level.examLive}
            <div class="row" style:top={`${chapter.skills.length * ROW}px`}>
              <ExamNode level={chapter.level} exam={chapter.exam} recommended={chapter.level.id === recommendedExam} />
            </div>
          {/if}
        </div>
      {:else}
        <div class="building">
          <p><strong>Expert technique is being written.</strong> We only add a level once its lessons and exam positions have been checked against the tablebase.</p>
          {#if !journey.graduated}<p>Until then, the best preparation is Level {focusChapter.level.label}.</p>{/if}
        </div>
      {/if}
    </section>
  {/each}

  <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
</main>

{#if openSkill && openSkillLevel}
  <SkillSheet skill={openSkill} level={openSkillLevel} lessonInfo={data.lessonInfo} {hasPremium} on:close={() => (openSkill = null)} />
{/if}

<style>
  .journey { max-width: 560px; margin: 0 auto; padding: 0 16px 48px; font-family: 'Inter', sans-serif; color: #eeeae3; }

  .top { padding: 18px 0 8px; }
  .focus-line { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
  .focus-level { color: #62db84; font-size: .78rem; font-weight: 950; letter-spacing: .12em; text-transform: uppercase; }
  .focus-name { color: #f5f3ee; font-size: 1.05rem; font-weight: 900; }
  .vitals { display: inline-flex; gap: 6px; margin-left: auto; }
  .vitals > span { display: inline-flex; align-items: center; gap: 4px; padding: 4px 9px; border-radius: 999px; background: #1a1916; border: 1px solid #2c2a25; color: #b5b1a8; font-size: .8rem; font-weight: 900; font-variant-numeric: tabular-nums; }
  .streak svg { width: 14px; height: 14px; fill: #5f5b52; }
  .streak.lit { color: #ffc46b; border-color: #5a3f14; }
  .streak.lit svg { fill: #ffa53a; }
  .xp .unit { color: #8f8b84; font-size: .7rem; }
  .bar { height: 10px; margin: 10px 0 14px; border-radius: 999px; background: #1f1e1a; overflow: hidden; }
  .bar span { display: block; height: 100%; border-radius: inherit; background: #62db84; transition: width .6s cubic-bezier(.2, .8, .2, 1); }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 0 0 14px; }
  .stats div { display: flex; flex-direction: column-reverse; padding: 8px 12px; border: 1px solid #24221e; border-radius: 12px; background: #12110e; }
  .stats dt { color: #8f8b84; font-size: .64rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .stats dd { margin: 0; color: #f5f3ee; font-size: 1.1rem; font-weight: 950; font-variant-numeric: tabular-nums; }
  .stats small { color: #6f6b64; font-size: .78rem; font-weight: 800; }

  .hero { position: relative; padding: 18px; border: 1px solid #2d6b3d; border-radius: 18px; background: radial-gradient(120% 140% at 100% 0%, #1a3322 0%, #111a13 55%); }
  .hero .eyebrow { color: #8fd9a6; font-size: .7rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  .hero h1 { margin: 6px 0 4px; color: #f5f3ee; font-size: 1.5rem; line-height: 1.1; letter-spacing: -.02em; }
  .hero p { margin: 0 0 14px; color: #b5b1a8; font-size: .9rem; line-height: 1.45; }
  .cta { display: block; padding: 14px; border-radius: 14px; background: #62db84; color: #07150a; font-weight: 950; font-size: 1rem; text-align: center; text-decoration: none; box-shadow: 0 4px 0 #2b7a45; }
  .cta:active { transform: translateY(2px); box-shadow: 0 2px 0 #2b7a45; }
  .cta:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 3px; }
  .hero.master { border-color: #6b5520; background: radial-gradient(120% 140% at 100% 0%, #3a2e10 0%, #17140c 60%); text-align: center; }
  .hero.master .trophy { display: grid; place-items: center; width: 64px; height: 64px; margin: 0 auto 8px; border-radius: 50%; background: linear-gradient(#f6d36b, #c99a22); }
  .hero.master .trophy svg { width: 32px; height: 32px; fill: none; stroke: #2a1f00; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
  .eyebrow.gold { color: #f2c94c !important; }
  .workout-slot { margin-top: 10px; }
  .restart { display: block; margin-top: 10px; color: #8f8b84; font-size: .8rem; font-weight: 700; text-align: center; text-decoration: none; }
  .restart:hover { color: #d6d2ca; text-decoration: underline; }
  .warn { margin: 10px 0 0; color: #f2c94c; font-size: .8rem; }

  .jump { position: sticky; top: 0; z-index: 5; display: flex; gap: 6px; margin: 8px -16px 0; padding: 10px 16px; overflow-x: auto; background: linear-gradient(#0a0a09 75%, rgba(10, 10, 9, 0)); scrollbar-width: none; }
  .jump::-webkit-scrollbar { display: none; }
  .jump button { display: inline-flex; align-items: center; gap: 4px; flex: none; padding: 7px 12px; border: 1px solid #2c2a25; border-radius: 999px; background: #151410; color: #b5b1a8; font: inherit; font-size: .8rem; font-weight: 900; cursor: pointer; font-variant-numeric: tabular-nums; }
  .jump button:hover { border-color: #3d3a33; color: #f5f3ee; }
  .jump button:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 2px; }
  .jump button.current { border-color: #62db84; color: #f5f3ee; }
  .jump button.cleared { color: #f2c94c; }
  .jump svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 3.2; stroke-linecap: round; stroke-linejoin: round; }

  .chapter { padding-top: 28px; scroll-margin-top: 56px; }
  .chapter-head { padding: 16px 0 34px; border-top: 1px solid #1f1e1a; text-align: center; }
  .chapter-num { display: inline-block; color: #62db84; font-size: .74rem; font-weight: 950; letter-spacing: .16em; text-transform: uppercase; }
  .chapter-head h2 { margin: 4px 0 4px; color: #f5f3ee; font-size: 1.45rem; letter-spacing: -.02em; }
  .chapter-head p { max-width: 40ch; margin: 0 auto; color: #a8a49c; font-size: .88rem; line-height: 1.45; }
  .chapter-meta { display: flex; justify-content: center; align-items: center; gap: 8px; margin-top: 10px; }
  .chip { padding: 3px 10px; border-radius: 999px; background: #1f1e1a; color: #b7b2a9; font-size: .7rem; font-weight: 900; }
  .chip.gold { background: #3a3016; color: #f6e7b8; }
  .focus-btn { padding: 3px 10px; border: 1px solid #2c2a25; border-radius: 999px; background: none; color: #8fd9a6; font: inherit; font-size: .7rem; font-weight: 900; cursor: pointer; }
  .focus-btn:hover { border-color: #2d6b3d; }
  .focus-btn:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 2px; }

  .path { position: relative; margin-top: 12px; }
  .links { position: absolute; inset: 0; overflow: visible; }
  .links path { fill: none; stroke: #24221e; stroke-width: 6; stroke-linecap: round; stroke-dasharray: 0.1 14; }
  .links path.done { stroke: #2d6b3d; }
  .row { position: absolute; left: 50%; width: 0; display: flex; justify-content: center; }

  .building { margin: 4px 0 0; padding: 16px; border: 1px dashed #34322c; border-radius: 16px; color: #a8a49c; font-size: .88rem; line-height: 1.5; text-align: center; }
  .building p { margin: 0; }
  .building p + p { margin-top: 6px; }
  .building strong { color: #eeeae3; }

  .disclaimer { margin: 36px 0 0; color: #6f6b64; font-size: .74rem; text-align: center; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }

  @media (min-width: 720px) {
    .top { padding-top: 28px; }
    .hero h1 { font-size: 1.8rem; }
  }
  @media (prefers-reduced-motion: reduce) { .bar span { transition: none; } }
</style>
