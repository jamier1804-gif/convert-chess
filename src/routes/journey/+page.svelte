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
  import { loadJourneyProfile, readLocalProfile } from '$lib/journey/profileStore';
  import { needsOnboarding } from '$lib/journey/profile';
  import { fetchServerJourney } from '$lib/journey/loader';
  import { buildJourney, type ExamRecord, type Journey, type JourneyChapter, type JourneySkill } from '$lib/journey/journey';
  import type { SkillEvidence } from '$lib/journey/mastery';
  import { LEVEL_DISCLAIMER, LEVELS, EXAM_SIZE, type LevelId } from '$lib/levels';
  import type { LessonInfo } from './+page.server';
  import '$lib/styles/theme.css';

  export let data: { lessonInfo: LessonInfo };

  let completed = new Set<string>();
  let resumeHref: string | null = null;
  let focusLevel: LevelId | null = null;
  let ratingValue: number | null = null;
  let evidence: SkillEvidence[] = [];
  let exams = new Map<number, ExamRecord>();
  let serverLoaded = false;
  let serverPartial = false;
  let profileLoaded = false;
  let loadedFor: string | null | undefined = undefined;
  let onboardingChecked = false;
  let positioned = false;
  let userMoved = false;
  let visibleLevel: LevelId | null = null;

  function readLocal() {
    completed = readCompletedLessonKeys();
    resumeHref = readResumeHref();
    const local = readLocalProfile();
    if (!profileLoaded) { focusLevel = local.focusLevel ?? local.startLevel; ratingValue = local.ratingValue; }
  }

  async function loadProfile(signedIn: boolean) {
    const profile = await loadJourneyProfile(signedIn);
    focusLevel = profile.focusLevel ?? profile.startLevel;
    ratingValue = profile.ratingValue;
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
  $: activeLevel = visibleLevel ?? journey.focusLevel;
  $: activeChapter = journey.chapters.find((chapter) => chapter.level.id === activeLevel) ?? journey.chapters[0];
  $: recommendedSkillId = journey.next.kind === 'lesson' || journey.next.kind === 'resume' || journey.next.kind === 'review' || journey.next.kind === 'prove' ? journey.next.skillId : null;
  $: recommendedExam = journey.next.kind === 'exam' ? journey.next.levelId : null;
  $: trainingLevel = journey.next.kind === 'graduated' ? journey.focusLevel : journey.next.levelId;
  $: trainingChapter = journey.chapters.find((chapter) => chapter.level.id === trainingLevel) ?? journey.chapters[0];
  $: activeTone = Math.max(0, journey.chapters.findIndex((chapter) => chapter.level.id === trainingChapter.level.id));
  $: activeMastered = trainingChapter.skills.filter((skill) => skill.status.state === 'mastered' || skill.status.state === 'needs_review').length;
  $: nextSkill = recommendedSkillId ? trainingChapter.skills.find((skill) => skill.id === recommendedSkillId) : null;
  $: nextHref = journey.next.kind === 'graduated' ? '/practice/workout' : journey.next.href;
  $: nextLabel = journey.next.kind === 'graduated'
    ? 'Daily review'
    : journey.next.kind === 'exam'
      ? trainingChapter.level.challengeName ?? `${trainingChapter.level.label} Challenge`
      : nextSkill?.name ?? 'Continue journey';
  $: nextVerb = journey.next.kind === 'review' ? 'Review' : 'Next';
  $: cue = journey.next.kind === 'resume' ? 'Continue' : journey.next.kind === 'review' ? 'Review' : journey.next.kind === 'prove' ? 'Mastery' : 'Start';

  const ROW = 178;
  const CHALLENGE_CLEARANCE = 92;
  const CENTER_Y = 52;
  // Extra drop before the level challenge so its pill clears the last skill's caption.
  const EXAM_GAP = 48;
  // A deliberately irregular route reads like a game map rather than a
  // flowchart. The amplitude is clamped below, so the same path stays gentle
  // on phones while getting a little more adventurous on wide screens.
  const SWAY = [-.46, .52, .18, -.58, -.26, .48, .62];
  let pathWidth = 620;
  $: amplitude = Math.max(48, Math.min(165, (pathWidth - 250) / 2));
  const offsetFor = (index: number, amp: number) => Math.round(SWAY[index % SWAY.length] * amp);
  const chapterRows = (chapter: JourneyChapter) => chapter.skills.length + (chapter.level.examLive && chapter.hasContent ? 1 : 0);
  const pathHeight = (chapter: JourneyChapter) => chapterRows(chapter) * ROW + (chapter.level.examLive ? CHALLENGE_CLEARANCE + EXAM_GAP : 0);
  function rowDone(chapter: JourneyChapter, index: number) {
    if (index >= chapter.skills.length) return chapter.cleared;
    return ['practising','mastered','needs_review'].includes(chapter.skills[index].status.state);
  }
  function rowLocked(chapter: JourneyChapter, index: number) {
    if (index >= chapter.skills.length) return chapter.level.id > trainingLevel || (chapter.level.id === trainingLevel && recommendedExam !== chapter.level.id);
    return skillVisualState(chapter, index) === 'locked';
  }
  function skillVisualState(chapter: JourneyChapter, index: number): 'completed' | 'active' | 'available' | 'locked' {
    const skill = chapter.skills[index];
    if (skill.status.state === 'mastered' || skill.status.state === 'needs_review') return 'completed';
    if (skill.id === recommendedSkillId) return 'active';
    if (chapter.level.id > trainingLevel) return 'locked';
    const activeIndex = chapter.level.id === trainingLevel ? chapter.skills.findIndex((item) => item.id === recommendedSkillId) : -1;
    if (activeIndex >= 0 && index > activeIndex) return 'locked';
    return 'available';
  }
  function skillLockedReason(chapter: JourneyChapter, index: number): string | null {
    if (skillVisualState(chapter, index) !== 'locked') return null;
    if (chapter.level.id > trainingLevel) {
      const previous = journey.chapters.filter((item) => item.hasContent && item.level.id < chapter.level.id).at(-1);
      return previous ? `Clear ${previous.level.challengeName ?? `${previous.level.label} ELO`} to unlock.` : 'Clear the previous tier to unlock.';
    }
    return index > 0 ? `Complete ${chapter.skills[index - 1].name} to unlock.` : 'Complete the previous skill to unlock.';
  }
  function segments(chapter: JourneyChapter, width: number, amp: number) {
    const center = width / 2;
    return Array.from({ length: Math.max(0, chapterRows(chapter) - 1) }, (_, i) => {
      const x1 = center + offsetFor(i, amp);
      const x2 = center + (i + 1 === chapter.skills.length ? 0 : offsetFor(i + 1, amp));
      const y1 = i * ROW + CENTER_Y;
      const y2 = (i + 1) * ROW + CENTER_Y + (i + 1 === chapter.skills.length ? EXAM_GAP : 0);
      const mid = (y1 + y2) / 2;
      return { d: `M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`, done: rowDone(chapter, i) && rowDone(chapter, i + 1), locked: rowLocked(chapter, i + 1) };
    });
  }

  let openSkill: JourneySkill | null = null;
  let openSkillAnchor: HTMLButtonElement | null = null;
  let openSkillLocked = false;
  let openSkillLockedReason: string | null = null;
  function openSheet(detail: { skill: JourneySkill; anchor: NonNullable<typeof openSkillAnchor>; locked: boolean; lockedReason: string | null }) {
    openSkill = detail.skill;
    openSkillAnchor = detail.anchor;
    openSkillLocked = detail.locked;
    openSkillLockedReason = detail.lockedReason;
    track('journey_skill_opened', { skill: detail.skill.id, level: detail.skill.levelId, state: detail.skill.status.state });
  }
  function jumpTo(levelId: LevelId) { userMoved = true; visibleLevel = levelId; document.getElementById(`chapter-${levelId}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); track('journey_level_jump', { level: levelId }); }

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
    let observer: IntersectionObserver | null = null;
    void tick().then(() => {
      observer = new IntersectionObserver((entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const level = visible?.target.getAttribute('data-level');
        if (level) visibleLevel = Number(level) as LevelId;
      }, { rootMargin: '-22% 0px -58% 0px', threshold: [0, .1, .35, .65] });
      document.querySelectorAll<HTMLElement>('.chapter[data-level]').forEach((chapter) => observer?.observe(chapter));
    });
    track('journey_viewed', {});
    return () => { observer?.disconnect(); window.removeEventListener('cc-progress-synced', resync); window.removeEventListener('storage', resync); window.removeEventListener('wheel', moved); window.removeEventListener('touchstart', moved); };
  });
</script>

<svelte:head><title>Your endgame journey — ConvertChess</title><meta name="description" content="Travel through the ConvertChess endgame journey, master each skill and earn every level badge." /></svelte:head>
<Navbar showStreakAndProfile={true} sticky endgameElo={ratingValue} />

<main class="journey">
  <header class="journey-bar tone-{activeTone}">
    <nav class="jump" aria-label="Jump to level">
      {#each journey.chapters as chapter, chapterIndex}
        {@const tierLocked = chapter.level.id > trainingLevel}
        <button type="button" class="tone-{chapterIndex}" class:current={chapter.level.id === trainingLevel} class:viewing={chapter.level.id === activeChapter.level.id} class:cleared={chapter.cleared} class:locked={tierLocked} disabled={tierLocked} on:click={() => jumpTo(chapter.level.id)}>
          {#if chapter.cleared}<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="5 12.5 10 17 19 7"/></svg>{:else if tierLocked}<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>{:else if chapter.level.id === trainingLevel}<i aria-hidden="true"></i>{/if}
          {chapter.level.label}{#if chapter.level.id === trainingLevel}<small>Current</small>{/if}
        </button>
      {/each}
    </nav>
    <div class="chapter-status" aria-live="polite">
      <div class="tier-progress"><span>Tier progress</span><strong>{activeMastered} of {trainingChapter.skills.length} mastered</strong><div class="segments" aria-hidden="true">{#each trainingChapter.skills as skill}<i class:filled={skill.status.state === 'mastered' || skill.status.state === 'needs_review'}></i>{/each}</div></div>
      <a class="continue" href={nextHref}>{nextVerb}: {nextLabel}<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg></a>
    </div>
  </header>

  <div class="world">
    {#each journey.chapters as chapter, chapterIndex (chapter.level.id)}
      <section class="chapter tone-{chapterIndex}" id={`chapter-${chapter.level.id}`} data-level={chapter.level.id} aria-labelledby={`title-${chapter.level.id}`}>
        <header class="chapter-transition" class:cleared={chapter.cleared}>
          <span class="chapter-number">Stage {String(chapterIndex + 1).padStart(2,'0')}</span>
          {#if chapter.cleared}<span class="chapter-badge"><svg viewBox="0 0 24 24"><polyline points="5 12.5 10 17 19 7"/></svg>Badge earned</span>{/if}
          <span class="level">{chapter.level.label} ELO</span>
          <h2 id={`title-${chapter.level.id}`}>{chapter.level.name}</h2>
          <p>{chapter.level.summary}</p>
          {#if chapter.exam?.perfect}<span class="perfect">Perfect challenge · {EXAM_SIZE}/{EXAM_SIZE}</span>{/if}
        </header>

        {#if chapter.hasContent}
          <div class="path" style:height={`${pathHeight(chapter)}px`} bind:clientWidth={pathWidth}>
            <svg class="links" width={pathWidth} height={chapterRows(chapter) * ROW + EXAM_GAP} aria-hidden="true">
              {#each segments(chapter, pathWidth, amplitude) as segment}<path d={segment.d} class:done={segment.done} class:locked={segment.locked}/>{/each}
            </svg>
            {#each chapter.skills as skill, i (skill.id)}
              <div class="row" id={skill.id === recommendedSkillId ? 'recommended-step' : undefined} style:top={`${i * ROW}px`} style:transform={`translateX(${offsetFor(i, amplitude)}px)`}>
                <SkillNode {skill} recommended={skill.id === recommendedSkillId} {cue} premium={skill.premiumOnly && $tierState.loaded} visualState={skillVisualState(chapter, i)} lockedReason={skillLockedReason(chapter, i)} on:open={(event) => openSheet(event.detail)} />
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

{#if openSkill && openSkillAnchor}<SkillSheet skill={openSkill} anchor={openSkillAnchor} lessonInfo={data.lessonInfo} {hasPremium} locked={openSkillLocked} lockedReason={openSkillLockedReason} on:close={() => { openSkill = null; openSkillAnchor = null; openSkillLocked = false; openSkillLockedReason = null; }}/>{/if}

<style>
  :global(body){background:#0a0a09}
  .journey{width:min(760px,calc(100% - 28px));margin:0 auto;padding:0 0 70px;color:#eeeae3;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .journey-bar{position:sticky;top:58px;z-index:12;margin:0 -10px;padding:8px 10px 10px;border-bottom:1px solid #26251f;background:rgba(10,10,9,.96);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
  .jump{display:flex;justify-content:center;gap:5px;overflow-x:auto;scrollbar-width:none}.jump::-webkit-scrollbar{display:none}.jump button{display:flex;flex:none;align-items:center;justify-content:center;gap:4px;white-space:nowrap;min-width:76px;padding:7px 10px;border:1px solid #282722;border-radius:999px;background:#121210;color:#77746e;font:inherit;font-size:.68rem;font-weight:850;cursor:pointer}.jump button:hover{color:#ddd9d1;border-color:var(--chapter-accent,#45433c)}.jump button.viewing:not(.current){border-color:#46433c;color:#c8c4bc}.jump button.current{border-color:var(--chapter-accent,#3e8151);background:var(--chapter-soft,#17241a);color:var(--chapter-accent,#a8e6b8);box-shadow:0 0 16px var(--chapter-glow,rgba(98,220,134,.2))}.jump button.cleared{color:#8ee5a5}.jump button.locked{opacity:.48;cursor:not-allowed}.jump button small{font-size:.51rem;font-weight:950;letter-spacing:.05em;text-transform:uppercase}.jump button i{width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 8px currentColor}.jump svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round}
  .chapter-status{display:grid;grid-template-columns:minmax(0,1fr) minmax(210px,auto);align-items:center;gap:14px;margin-top:8px;padding:10px 11px;border:1px solid var(--chapter-border,#2a392d);border-radius:13px;background:linear-gradient(110deg,var(--chapter-soft,#132019),#101310)}.tier-progress{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:3px 10px;min-width:0}.tier-progress>span{color:var(--chapter-accent,#72df91);font-size:.6rem;font-weight:900;letter-spacing:.1em;text-transform:uppercase}.tier-progress>strong{color:#eeeae3;font-size:.76rem;white-space:nowrap}.segments{grid-column:1 / -1;display:flex;gap:4px;margin-top:3px}.segments i{height:5px;flex:1;border-radius:99px;background:#30322e}.segments i.filled{background:var(--chapter-accent,#72e493);box-shadow:0 0 8px var(--chapter-glow,rgba(98,220,134,.2))}.continue{display:flex;align-items:center;justify-content:center;gap:5px;min-width:0;padding:11px 13px;border-radius:10px;background:var(--chapter-accent,#62db84);color:#07150a;font-size:.75rem;font-weight:950;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 3px 0 var(--chapter-shadow,#287840)}.continue svg{flex:none;width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:3}
  .world{position:relative}.chapter{padding-top:56px;scroll-margin-top:112px}.chapter-transition{position:relative;max-width:560px;margin:0 auto 42px;padding:26px 24px 28px;border-top:1px solid #282722;text-align:center}.chapter-transition:before{content:'';position:absolute;top:-1px;left:50%;width:72px;height:2px;transform:translateX(-50%);background:var(--chapter-accent,#58d77d);box-shadow:0 0 18px var(--chapter-glow,rgba(88,215,125,.35))}.chapter-transition.cleared:before{background:#d4ae43;box-shadow:0 0 18px rgba(212,174,67,.3)}.chapter-number{position:absolute;top:-10px;left:16px;padding:3px 8px;background:#0a0a09;color:#5e5b55;font-size:.58rem;font-weight:850;letter-spacing:.12em;text-transform:uppercase}.chapter-badge{position:absolute;top:-13px;right:16px;display:flex;align-items:center;gap:4px;padding:4px 8px;border:1px solid #66531e;border-radius:999px;background:#17130a;color:#d5b755;font-size:.6rem;font-weight:900;text-transform:uppercase}.chapter-badge svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:3}.level{color:var(--chapter-accent,#68dc88);font-size:.72rem;font-weight:950;letter-spacing:.15em;text-transform:uppercase}.chapter-transition.cleared .level{color:#d5b755}.chapter-transition h2{margin:7px 0 7px;color:#f5f2ec;font-size:clamp(1.7rem,4vw,2.2rem);line-height:1.05;letter-spacing:-.035em}.chapter-transition p{max-width:48ch;margin:0 auto;color:#97938b;font-size:.88rem;line-height:1.55}.perfect{display:block;margin-top:10px;color:#dec163;font-size:.68rem;font-weight:850}
  .path{position:relative;width:100%;margin-top:4px}.links{position:absolute;inset:0;overflow:visible;filter:drop-shadow(0 2px 2px rgba(0,0,0,.45))}.links path{fill:none;stroke:#302e29;stroke-width:6;stroke-linecap:round;stroke-dasharray:1 13}.links path.done{stroke:var(--chapter-dark,#327447);filter:drop-shadow(0 0 5px var(--chapter-glow,rgba(76,205,113,.22)));animation:draw-path .7s ease both}.links path.locked{stroke:#292824;stroke-width:4;stroke-dasharray:1 16;filter:none}.row{position:absolute;left:50%;display:flex;justify-content:center;width:0;transition:transform .35s cubic-bezier(.2,.7,.3,1)}.exam-row{transform:translateX(0)}
  .tone-0{--chapter-accent:#62dc86;--chapter-dark:#3cae5d;--chapter-soft:#16281b;--chapter-shadow:#23723b;--chapter-border:#315f3d;--chapter-halo:rgba(98,220,134,.12);--chapter-glow:rgba(72,206,109,.34)}
  .tone-1{--chapter-accent:#5bc4d5;--chapter-dark:#348d9b;--chapter-soft:#132529;--chapter-shadow:#205e68;--chapter-border:#2c5960;--chapter-halo:rgba(91,196,213,.12);--chapter-glow:rgba(91,196,213,.3)}
  .tone-2{--chapter-accent:#9b8be5;--chapter-dark:#6e5fbd;--chapter-soft:#211d31;--chapter-shadow:#463b81;--chapter-border:#4d466b;--chapter-halo:rgba(155,139,229,.12);--chapter-glow:rgba(155,139,229,.3)}
  .tone-3{--chapter-accent:#e49b5b;--chapter-dark:#b56a30;--chapter-soft:#2c2016;--chapter-shadow:#76431f;--chapter-border:#65452c;--chapter-halo:rgba(228,155,91,.12);--chapter-glow:rgba(228,155,91,.3)}
  .tone-4{--chapter-accent:#d77fa7;--chapter-dark:#a44f76;--chapter-soft:#2b1a22;--chapter-shadow:#71364f;--chapter-border:#634050;--chapter-halo:rgba(215,127,167,.12);--chapter-glow:rgba(215,127,167,.3)}
  .tone-5{--chapter-accent:#d8bb62;--chapter-dark:#a4852d;--chapter-soft:#2a2414;--chapter-shadow:#6f581e;--chapter-border:#5f522c;--chapter-halo:rgba(216,187,98,.12);--chapter-glow:rgba(216,187,98,.3)}
  .summit{display:flex;flex-direction:column;align-items:center;max-width:430px;margin:0 auto;padding:34px 20px;border:1px dashed #38362e;border-radius:22px;background:radial-gradient(circle at 50% 0,#171712,#0d0d0b 70%);text-align:center}.summit span{color:#5f5c55;font-size:3rem}.summit strong{margin-top:5px;color:#ddd9d1}.summit p{margin:6px 0 0;color:#77746d;font-size:.82rem}
  .warn,.disclaimer{margin:30px auto 0;color:#716e67;font-size:.73rem;text-align:center}.warn{color:#d8bd65}.disclaimer{max-width:70ch}
  @keyframes draw-path{from{stroke-dashoffset:60}to{stroke-dashoffset:0}}
  @media(max-width:650px){.journey{width:min(100% - 16px,760px)}.journey-bar{top:48px;margin:0 -8px;padding-inline:8px}.jump{justify-content:flex-start}.jump button{min-width:64px}.jump button small{display:none}.chapter-status{grid-template-columns:minmax(0,1fr);gap:8px}.tier-progress{grid-template-columns:auto auto;justify-content:space-between}.continue{width:100%;box-sizing:border-box}.chapter{padding-top:42px;scroll-margin-top:166px}.chapter-transition{margin-bottom:34px;padding-inline:12px}.chapter-number{left:4px}.chapter-badge{right:4px}.path{overflow:hidden}.links path{stroke-width:5}}
  @media(prefers-reduced-motion:reduce){.links path.done{animation:none}.row,.focus-progress i{transition:none}}
</style>
