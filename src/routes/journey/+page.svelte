<script lang="ts">
  import { onMount, tick } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import SkillNode from '$lib/components/journey/SkillNode.svelte';
  import ExamNode from '$lib/components/journey/ExamNode.svelte';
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
  import { buildJourney, journeyTotals, type ExamRecord, type Journey, type JourneyChapter, type JourneySkill } from '$lib/journey/journey';
  import type { SkillEvidence } from '$lib/journey/mastery';
  import { LEVEL_DISCLAIMER, LEVELS, EXAM_SIZE, type LevelId } from '$lib/levels';
  import type { LessonInfo } from './+page.server';
  import '$lib/styles/theme.css';

  export let data: { lessonInfo: LessonInfo };

  let completed = new Set<string>();
  let resumeHref: string | null = null;
  let focusLevel: LevelId | null = null;
  let evidence: SkillEvidence[] = [];
  let exams = new Map<number, ExamRecord>();
  let serverLoaded = false;
  let serverPartial = false;
  let profileLoaded = false;
  let loadedFor: string | null | undefined = undefined;
  let stats: Omit<ActivityResult, 'awarded'> | null = null;
  let onboardingChecked = false;
  let positioned = false;
  let userMoved = false;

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
    void Promise.all([(user ? claimGuestLevelsOnce(user.id) : Promise.resolve()).then(loadServer), loadProfile(!!user)]).then(([, profile]) => {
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
  $: focusTone = Math.max(0, journey.chapters.findIndex((chapter) => chapter.level.id === focusChapter.level.id));
  $: focusDone = focusChapter.skills.filter((skill) => !['not_started','learning'].includes(skill.status.state)).length;
  $: focusPercent = focusChapter.skills.length ? Math.round((focusDone / focusChapter.skills.length) * 100) : 0;
  $: recommendedSkillId = journey.next.kind === 'lesson' || journey.next.kind === 'resume' || journey.next.kind === 'review' || journey.next.kind === 'prove' ? journey.next.skillId : null;
  $: recommendedExam = journey.next.kind === 'exam' ? journey.next.levelId : null;
  $: cue = journey.next.kind === 'resume' ? 'Continue' : journey.next.kind === 'review' ? 'Review' : journey.next.kind === 'prove' ? 'Prove it' : 'Start';

  const ROW = 178;
  const CHALLENGE_CLEARANCE = 92;
  const CENTER_Y = 52;
  // Extra drop before the level challenge so its pill clears the last skill's caption.
  const EXAM_GAP = 48;
  const SWAY = [0, .78, .42, -.42, -.78, -.28, .55];
  let pathWidth = 620;
  $: amplitude = Math.max(48, Math.min(165, (pathWidth - 250) / 2));
  const offsetFor = (index: number, amp: number) => Math.round(SWAY[index % SWAY.length] * amp);
  const chapterRows = (chapter: JourneyChapter) => chapter.skills.length + (chapter.level.examLive && chapter.hasContent ? 1 : 0);
  const pathHeight = (chapter: JourneyChapter) => chapterRows(chapter) * ROW + (chapter.level.examLive ? CHALLENGE_CLEARANCE + EXAM_GAP : 0);
  function rowDone(chapter: JourneyChapter, index: number) {
    if (index >= chapter.skills.length) return chapter.cleared;
    return ['practising','mastered','needs_review'].includes(chapter.skills[index].status.state);
  }
  function segments(chapter: JourneyChapter, width: number, amp: number) {
    const center = width / 2;
    return Array.from({ length: Math.max(0, chapterRows(chapter) - 1) }, (_, i) => {
      const x1 = center + offsetFor(i, amp);
      const x2 = center + (i + 1 === chapter.skills.length ? 0 : offsetFor(i + 1, amp));
      const y1 = i * ROW + CENTER_Y;
      const y2 = (i + 1) * ROW + CENTER_Y + (i + 1 === chapter.skills.length ? EXAM_GAP : 0);
      const mid = (y1 + y2) / 2;
      return { d: `M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`, done: rowDone(chapter, i) && rowDone(chapter, i + 1) };
    });
  }

  let openSkill: JourneySkill | null = null;
  $: openSkillLevel = openSkill ? journey.chapters.find((chapter) => chapter.level.id === openSkill?.levelId)?.level ?? null : null;
  function openSheet(skill: JourneySkill) { openSkill = skill; track('journey_skill_opened', { skill: skill.id, level: skill.levelId, state: skill.status.state }); }
  function jumpTo(levelId: LevelId) { userMoved = true; document.getElementById(`chapter-${levelId}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); track('journey_level_jump', { level: levelId }); }
  function focusOn(levelId: LevelId) { focusLevel = levelId; void updateJourneyProfile({ focusLevel: levelId }, !!$currentUser); track('journey_focus_changed', { level: levelId }); }

  $: if (profileLoaded && serverLoaded && !positioned) {
    positioned = true;
    void tick().then(() => {
      if (userMoved) return;
      const hashId = location.hash.startsWith('#') ? location.hash.slice(1) : '';
      const hashTarget = hashId ? document.getElementById(hashId) : null;
      const target = hashTarget ?? document.getElementById('recommended-step') ?? document.getElementById(`chapter-${journey.focusLevel}`);
      target?.scrollIntoView({ block: hashTarget ? 'start' : 'center' });
    });
  }

  onMount(() => {
    readLocal();
    const resync = () => readLocal();
    const moved = () => { if (!positioned) userMoved = true; };
    window.addEventListener('cc-progress-synced', resync);
    window.addEventListener('storage', resync);
    window.addEventListener('wheel', moved, { passive: true });
    window.addEventListener('touchstart', moved, { passive: true });
    track('journey_viewed', {});
    return () => { window.removeEventListener('cc-progress-synced', resync); window.removeEventListener('storage', resync); window.removeEventListener('wheel', moved); window.removeEventListener('touchstart', moved); };
  });
</script>

<svelte:head><title>Your endgame journey — ConvertChess</title><meta name="description" content="Travel through the ConvertChess endgame journey, master each skill and earn every level badge." /></svelte:head>
<Navbar showStreakAndProfile={true} />

<main class="journey">
  <header class="journey-head">
    <div><span class="overline">Your endgame journey</span><h1>Keep moving forward.</h1><p>Learn the technique. Prove it on the board. Earn the badge.</p></div>
    <div class="hud" aria-label="Your training progress">
      {#if stats}<span class:lit={stats.activeToday}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5 .2 1.8 1 2.8 2 3.2C11 8.5 11.5 5 12 2Z"/></svg><b>{stats.current}</b><small>day streak</small></span><span><b>{stats.xp.toLocaleString()}</b><small>XP</small></span>{/if}
      <a href="/practice/workout"><b>Daily</b><small>workout →</small></a>
    </div>
  </header>

  <section class="focus-strip tone-{focusTone}" aria-label="Current chapter progress">
    <div><span>{focusChapter.level.label} ELO</span><strong>{focusChapter.level.name}</strong></div>
    <div class="focus-progress"><span><i style:width={`${focusPercent}%`}></i></span><small>{focusDone}/{focusChapter.skills.length} skills ready</small></div>
  </section>

  <nav class="jump" aria-label="Jump to level">
    {#each journey.chapters as chapter, chapterIndex}
      <button type="button" class="tone-{chapterIndex}" class:current={chapter.level.id === journey.focusLevel} class:cleared={chapter.cleared} on:click={() => jumpTo(chapter.level.id)}>{chapter.level.label} ELO{#if chapter.cleared}<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="5 12.5 10 17 19 7"/></svg>{/if}</button>
    {/each}
  </nav>

  <div class="world">
    {#each journey.chapters as chapter, chapterIndex (chapter.level.id)}
      <section class="chapter tone-{chapterIndex}" id={`chapter-${chapter.level.id}`} aria-labelledby={`title-${chapter.level.id}`}>
        <header class="chapter-transition" class:cleared={chapter.cleared}>
          <span class="chapter-number">Stage {String(chapterIndex + 1).padStart(2,'0')}</span>
          {#if chapter.cleared}<span class="chapter-badge"><svg viewBox="0 0 24 24"><polyline points="5 12.5 10 17 19 7"/></svg>Badge earned</span>{/if}
          <span class="level">{chapter.level.label} ELO</span>
          <h2 id={`title-${chapter.level.id}`}>{chapter.level.name}</h2>
          <p>{chapter.level.summary}</p>
          {#if chapter.hasContent && chapter.level.id !== journey.focusLevel && !chapter.cleared}<button type="button" on:click={() => focusOn(chapter.level.id)}>Make this my focus</button>{/if}
          {#if chapter.exam?.perfect}<span class="perfect">Perfect challenge · {EXAM_SIZE}/{EXAM_SIZE}</span>{/if}
        </header>

        {#if chapter.hasContent}
          <div class="path" style:height={`${pathHeight(chapter)}px`} bind:clientWidth={pathWidth}>
            <svg class="links" width={pathWidth} height={chapterRows(chapter) * ROW + EXAM_GAP} aria-hidden="true">
              {#each segments(chapter, pathWidth, amplitude) as segment}<path d={segment.d} class:done={segment.done}/>{/each}
            </svg>
            {#each chapter.skills as skill, i (skill.id)}
              <div class="row" id={skill.id === recommendedSkillId ? 'recommended-step' : undefined} style:top={`${i * ROW}px`} style:transform={`translateX(${offsetFor(i, amplitude)}px)`}>
                <SkillNode {skill} recommended={skill.id === recommendedSkillId} {cue} premium={skill.premiumOnly && $tierState.loaded} on:open={(event) => openSheet(event.detail)} />
              </div>
            {/each}
            {#if chapter.level.examLive}<div class="row exam-row" id={chapter.level.id === recommendedExam ? 'recommended-step' : undefined} style:top={`${chapter.skills.length * ROW + EXAM_GAP}px`}><ExamNode level={chapter.level} exam={chapter.exam} recommended={chapter.level.id === recommendedExam}/></div>{/if}
          </div>
        {:else}
          <div class="summit"><span>♔</span><strong>The next stage is taking shape.</strong><p>Expert positions are being checked before this chapter opens.</p></div>
        {/if}
      </section>
    {/each}
  </div>

  {#if serverLoaded && serverPartial}<p class="warn" role="status">Some live progress could not load. Refresh to try again.</p>{/if}
  <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
</main>

{#if openSkill && openSkillLevel}<SkillSheet skill={openSkill} level={openSkillLevel} lessonInfo={data.lessonInfo} {hasPremium} on:close={() => (openSkill = null)}/>{/if}

<style>
  :global(body){background:#0a0a09}
  .journey{width:min(760px,calc(100% - 28px));margin:0 auto;padding:38px 0 70px;color:#eeeae3;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .journey-head{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin-bottom:24px}.overline{color:#68dc88;font-size:.69rem;font-weight:900;letter-spacing:.14em;text-transform:uppercase}.journey-head h1{margin:6px 0 5px;color:#f7f4ee;font-size:clamp(2rem,5vw,3rem);line-height:1;letter-spacing:-.05em}.journey-head p{margin:0;color:#85827b;font-size:.92rem}
  .hud{display:flex;gap:7px}.hud span,.hud a{display:flex;align-items:center;gap:6px;min-height:39px;padding:7px 11px;border:1px solid #2a2924;border-radius:12px;background:#141411;color:#eeeae3;text-decoration:none}.hud svg{width:15px;height:15px;fill:#5f5c55}.hud .lit svg{fill:#f0a84d}.hud b{font-size:.83rem}.hud small{color:#77746d;font-size:.67rem;font-weight:750}.hud a:hover{border-color:#3d6548}
  .focus-strip{display:grid;grid-template-columns:minmax(0,1fr) minmax(210px,.7fr);align-items:center;gap:25px;padding:16px 18px;border:1px solid var(--chapter-border,#2a392d);border-radius:16px;background:linear-gradient(110deg,var(--chapter-soft,#132019),#101310);box-shadow:0 14px 40px rgba(0,0,0,.15)}.focus-strip>div:first-child{display:flex;flex-direction:column;gap:3px}.focus-strip>div:first-child span{color:var(--chapter-accent,#72df91);font-size:.65rem;font-weight:900;letter-spacing:.1em;text-transform:uppercase}.focus-strip strong{color:#f0ede7;font-size:.98rem}.focus-progress{display:grid;grid-template-columns:1fr auto;align-items:center;gap:9px}.focus-progress>span{height:7px;overflow:hidden;border-radius:99px;background:#283028}.focus-progress i{display:block;height:100%;border-radius:inherit;background:var(--chapter-accent,#72e493);transition:width .8s cubic-bezier(.2,.8,.2,1)}.focus-progress small{color:#8f958e;font-size:.67rem;font-weight:750}
  .jump{position:sticky;top:0;z-index:10;display:flex;justify-content:center;gap:5px;margin:12px -8px 0;padding:10px 8px;background:linear-gradient(#0a0a09 72%,transparent)}.jump button{display:flex;flex:none;align-items:center;justify-content:center;gap:4px;white-space:nowrap;min-width:76px;padding:7px 10px;border:1px solid #282722;border-radius:999px;background:#121210;color:#77746e;font:inherit;font-size:.68rem;font-weight:850;cursor:pointer}.jump button:hover{color:#ddd9d1;border-color:var(--chapter-accent,#45433c)}.jump button.current{border-color:var(--chapter-accent,#3e8151);background:var(--chapter-soft,#17241a);color:var(--chapter-accent,#a8e6b8)}.jump button.cleared{color:var(--chapter-accent,#d7bc66)}.jump svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round}
  .world{position:relative}.chapter{padding-top:56px;scroll-margin-top:58px}.chapter-transition{position:relative;max-width:560px;margin:0 auto 42px;padding:26px 24px 28px;border-top:1px solid #282722;text-align:center}.chapter-transition:before{content:'';position:absolute;top:-1px;left:50%;width:72px;height:2px;transform:translateX(-50%);background:var(--chapter-accent,#58d77d);box-shadow:0 0 18px var(--chapter-glow,rgba(88,215,125,.35))}.chapter-transition.cleared:before{background:#d4ae43;box-shadow:0 0 18px rgba(212,174,67,.3)}.chapter-number{position:absolute;top:-10px;left:16px;padding:3px 8px;background:#0a0a09;color:#5e5b55;font-size:.58rem;font-weight:850;letter-spacing:.12em;text-transform:uppercase}.chapter-badge{position:absolute;top:-13px;right:16px;display:flex;align-items:center;gap:4px;padding:4px 8px;border:1px solid #66531e;border-radius:999px;background:#17130a;color:#d5b755;font-size:.6rem;font-weight:900;text-transform:uppercase}.chapter-badge svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:3}.level{color:var(--chapter-accent,#68dc88);font-size:.72rem;font-weight:950;letter-spacing:.15em;text-transform:uppercase}.chapter-transition.cleared .level{color:#d5b755}.chapter-transition h2{margin:7px 0 7px;color:#f5f2ec;font-size:clamp(1.7rem,4vw,2.2rem);line-height:1.05;letter-spacing:-.035em}.chapter-transition p{max-width:48ch;margin:0 auto;color:#97938b;font-size:.88rem;line-height:1.55}.chapter-transition button{margin-top:13px;padding:6px 10px;border:1px solid var(--chapter-border,#355d40);border-radius:999px;background:var(--chapter-soft,#121a14);color:var(--chapter-accent,#8fdfa5);font:inherit;font-size:.68rem;font-weight:850;cursor:pointer}.perfect{display:block;margin-top:10px;color:#dec163;font-size:.68rem;font-weight:850}
  .path{position:relative;width:100%;margin-top:4px}.links{position:absolute;inset:0;overflow:visible}.links path{fill:none;stroke:#24231f;stroke-width:7;stroke-linecap:round;stroke-dasharray:1 14}.links path.done{stroke:var(--chapter-dark,#327447);filter:drop-shadow(0 0 5px var(--chapter-glow,rgba(76,205,113,.22)));animation:draw-path .7s ease both}.row{position:absolute;left:50%;display:flex;justify-content:center;width:0}.exam-row{transform:translateX(0)}
  .tone-0{--chapter-accent:#62dc86;--chapter-dark:#3cae5d;--chapter-soft:#16281b;--chapter-shadow:#23723b;--chapter-border:#315f3d;--chapter-halo:rgba(98,220,134,.12);--chapter-glow:rgba(72,206,109,.34)}
  .tone-1{--chapter-accent:#5bc4d5;--chapter-dark:#348d9b;--chapter-soft:#132529;--chapter-shadow:#205e68;--chapter-border:#2c5960;--chapter-halo:rgba(91,196,213,.12);--chapter-glow:rgba(91,196,213,.3)}
  .tone-2{--chapter-accent:#9b8be5;--chapter-dark:#6e5fbd;--chapter-soft:#211d31;--chapter-shadow:#463b81;--chapter-border:#4d466b;--chapter-halo:rgba(155,139,229,.12);--chapter-glow:rgba(155,139,229,.3)}
  .tone-3{--chapter-accent:#e49b5b;--chapter-dark:#b56a30;--chapter-soft:#2c2016;--chapter-shadow:#76431f;--chapter-border:#65452c;--chapter-halo:rgba(228,155,91,.12);--chapter-glow:rgba(228,155,91,.3)}
  .tone-4{--chapter-accent:#d77fa7;--chapter-dark:#a44f76;--chapter-soft:#2b1a22;--chapter-shadow:#71364f;--chapter-border:#634050;--chapter-halo:rgba(215,127,167,.12);--chapter-glow:rgba(215,127,167,.3)}
  .tone-5{--chapter-accent:#d8bb62;--chapter-dark:#a4852d;--chapter-soft:#2a2414;--chapter-shadow:#6f581e;--chapter-border:#5f522c;--chapter-halo:rgba(216,187,98,.12);--chapter-glow:rgba(216,187,98,.3)}
  .summit{display:flex;flex-direction:column;align-items:center;max-width:430px;margin:0 auto;padding:34px 20px;border:1px dashed #38362e;border-radius:22px;background:radial-gradient(circle at 50% 0,#171712,#0d0d0b 70%);text-align:center}.summit span{color:#5f5c55;font-size:3rem}.summit strong{margin-top:5px;color:#ddd9d1}.summit p{margin:6px 0 0;color:#77746d;font-size:.82rem}
  .warn,.disclaimer{margin:30px auto 0;color:#716e67;font-size:.73rem;text-align:center}.warn{color:#d8bd65}.disclaimer{max-width:70ch}
  @keyframes draw-path{from{stroke-dashoffset:60}to{stroke-dashoffset:0}}
  @media(max-width:650px){.journey{width:min(100% - 20px,760px);padding-top:24px}.journey-head{align-items:flex-start;flex-direction:column}.hud{width:100%;overflow-x:auto}.hud span,.hud a{flex:1;justify-content:center;white-space:nowrap}.focus-strip{grid-template-columns:1fr;gap:12px}.jump{justify-content:flex-start;overflow-x:auto;scrollbar-width:none}.jump::-webkit-scrollbar{display:none}.jump button{min-width:54px}.chapter{padding-top:42px}.chapter-transition{margin-bottom:34px;padding-inline:12px}.chapter-number{left:4px}.chapter-badge{right:4px}.path{overflow:hidden}.links path{stroke-width:6}}
  @media(prefers-reduced-motion:reduce){.links path.done{animation:none}.focus-progress i{transition:none}}
</style>
