<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { showFeaturePaywall } from '$lib/stores/paywall';
  import { track } from '$lib/analytics';
  import { claimGuestLevelsOnce } from '$lib/levelClaim';
  import { readCompletedLessonKeys, readResumeHref } from '$lib/courses/progress';
  import { goto } from '$app/navigation';
  import { loadJourneyProfile, readLocalProfile } from '$lib/journey/profileStore';
  import { needsOnboarding } from '$lib/journey/profile';
  import { fetchServerJourney } from '$lib/journey/loader';
  import { buildJourney, type ExamRecord, type Journey, type JourneyChapter, type JourneySkill } from '$lib/journey/journey';
  import type { SkillEvidence } from '$lib/journey/mastery';
  import { LEVEL_DISCLAIMER, EXAM_SIZE, EXAM_PASS_MARK, type LevelId } from '$lib/levels';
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
  let selectedLevel: LevelId | null = null;

  const HOOKS: Record<string, string> = {
    'queen-mate': 'Shrink the box without giving stalemate.',
    'rook-mate': 'Build the barrier and bring your king.',
    'ladder-mates': 'Coordinate heavy pieces for a clean finish.',
    square: 'Know if the king can catch the pawn.',
    opposition: 'Make the kings’ geometry work for you.',
    'passed-pawns': 'Create and escort the pawn that decides everything.',
    'pawn-race': 'Count precisely before the race begins.',
    'kp-draws': 'Save the half-point with exact king placement.',
    'king-manoeuvres': 'Win tempi with opposition, outflanking and triangulation.',
    'pawn-play': 'Create breakthroughs from locked pawn structures.',
    'queen-vs-pawn': 'Stop the pawn without allowing stalemate tricks.',
    lucena: 'Build the bridge and convert the extra pawn.',
    philidor: 'Hold the third rank and save the draw.',
    'rook-activity': 'Put the rook where it attacks from behind.',
    'corresponding-squares': 'Match every king move with the only reply.',
    'queen-vs-pawn-draws': 'Recognise the rook-pawn and bishop-pawn exceptions.',
  };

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
  $: trainingLevel = journey.next.kind === 'graduated' ? journey.focusLevel : journey.next.levelId;
  $: if (selectedLevel === null) selectedLevel = journey.focusLevel;
  $: selectedChapter = journey.chapters.find((chapter) => chapter.level.id === selectedLevel) ?? journey.chapters[0];
  $: selectedNextSkill = selectedChapter.skills.find((skill) => !['mastered', 'needs_review'].includes(skill.status.state)) ?? selectedChapter.skills[0] ?? null;
  $: globalMastered = Math.min(30, journey.chapters.flatMap((chapter) => chapter.skills).filter(isMastered).length);
  $: selectorTiers = [
    { id: 800, label: '800', synthetic: true },
    ...journey.chapters.map((chapter) => ({ id: chapter.level.id, label: chapter.level.label, synthetic: false })),
    { id: 2200, label: '2200+', synthetic: true },
  ];

  function selectTier(chapter: JourneyChapter) {
    selectedLevel = chapter.level.id;
    history.replaceState(null, '', `#chapter-${chapter.level.id}`);
    track('journey_level_jump', { level: chapter.level.id });
  }

  function actionFor(skill: JourneySkill) {
    const mastered = isMastered(skill);
    if (mastered) return 'Practice again →';
    if (skill.status.state === 'not_started') return 'Try the first position →';
    return 'Continue →';
  }

  function isMastered(skill: JourneySkill) {
    return skill.status.state === 'mastered' || skill.status.state === 'needs_review';
  }

  function isSkillUnlocked(skills: JourneySkill[], index: number) {
    return index === 0 || skills.slice(0, index).every(isMastered);
  }

  function isProGate(skill: JourneySkill) {
    return skill.premiumOnly && $tierState.loaded && !hasPremium;
  }

  function activateSkill(event: MouseEvent, skill: JourneySkill, locked = false) {
    if (locked) {
      event.preventDefault();
      return;
    }
    track('journey_skill_opened', { skill: skill.id, level: skill.levelId, state: skill.status.state });
    if (!isProGate(skill)) return;
    event.preventDefault();
    showFeaturePaywall('premium_lesson');
  }

  function lessonInfo(skill: JourneySkill) {
    const lesson = skill.lessons[0];
    return lesson ? data.lessonInfo[`${lesson.courseId}.${lesson.lessonId}`] : null;
  }

  const masteredPositions = (skill: JourneySkill) => isMastered(skill) ? 3 : Math.min(3, skill.status.distinctSolved);
  const masteryWidth = (skill: JourneySkill) => Math.round((masteredPositions(skill) / 3) * 100);

  onMount(() => {
    readLocal();
    const hash = Number(location.hash.match(/chapter-(\d+)/)?.[1]);
    if (journey.chapters.some((chapter) => chapter.level.id === hash && chapter.level.id <= trainingLevel)) selectedLevel = hash as LevelId;
    const resync = () => readLocal();
    window.addEventListener('cc-progress-synced', resync);
    window.addEventListener('storage', resync);
    track('journey_viewed', {});
    return () => { window.removeEventListener('cc-progress-synced', resync); window.removeEventListener('storage', resync); };
  });
</script>

<svelte:head><title>Master Every Chess Endgame — ConvertChess</title><meta name="description" content="Learn exact endgame technique, then prove it against the engine." /></svelte:head>
<Navbar showStreakAndProfile={true} sticky endgameElo={ratingValue} masteredCount={globalMastered} showUserStatus={false} />

<main class="journey">
  <header class="hero">
    <h1>Master Every Chess Endgame</h1>
    <p>Learn the exact technique, then beat the engine. Pick your rating or take a 2-minute placement test.</p>
  </header>

  <div class="filters-bar" id={`chapter-${selectedChapter.level.id}`}>
    <nav class="tier-tabs" aria-label="Endgame ELO tiers">
      {#each selectorTiers as tier (tier.id)}
        {@const chapter = journey.chapters.find((item) => item.level.id === tier.id)}
        {@const completedTier = tier.id < trainingLevel || !!chapter?.cleared}
        {@const currentTier = tier.id === trainingLevel}
        {@const lockedTier = tier.id > trainingLevel}
        <button type="button" class:completed={completedTier} class:selected={tier.id === selectedChapter.level.id} class:locked={lockedTier} disabled={!chapter || lockedTier} on:click={() => chapter && selectTier(chapter)}>
          {completedTier ? '✓ ' : lockedTier ? '🔒 ' : ''}{tier.label}
          {#if currentTier}<small>Current</small>{/if}
        </button>
      {/each}
    </nav>
    <div class="filter-actions">
      <a class="placement-pill" href="/onboarding">⚡ Find My Level <span>(2-min test)</span></a>
      <span class="mastery-counter">🏆 {globalMastered}/30 Mastered</span>
    </div>
  </div>

  {#if selectedChapter.hasContent}
    <section class="lesson-grid" aria-label={`${selectedChapter.level.name} lessons`}>
      {#each selectedChapter.skills as skill, skillIndex (skill.id)}
        {@const info = lessonInfo(skill)}
        {@const mastered = isMastered(skill)}
        {@const unlocked = isSkillUnlocked(selectedChapter.skills, skillIndex)}
        {@const locked = !unlocked}
        {@const current = unlocked && !mastered && skill.id === selectedNextSkill?.id}
        <a class="lesson-card" class:mastered class:current class:locked aria-disabled={locked} href={locked ? undefined : skill.href} on:click={(event) => activateSkill(event, skill, locked)}>
          <span class="mini-board">{#if info}<MiniBoard fen={info.fen} orientation={info.orientation} size={176} />{:else}<span class="board-fallback">♟</span>{/if}</span>
          <span class="lesson-info">
            <span class="lesson-title-row"><strong>{skill.name}</strong><span class="badges">{#if mastered}<em class="mastered-badge">💯 Mastered</em>{:else if locked}<em class="locked-badge">🔒 Locked</em>{:else if current}<em class="up-next">🔥 Up Next</em>{/if}{#if !locked && isProGate(skill)}<em class="pro">PRO</em>{/if}</span></span>
            <span class="hook">{HOOKS[skill.id] ?? selectedChapter.level.tagline}</span>
            <span class="progress-block"><b>{masteredPositions(skill)}/3 mastered</b><span class="smooth-track"><i class:complete={mastered} class="progress-fill" style:width={locked ? '0%' : `${masteryWidth(skill)}%`}></i></span></span>
            <span class="card-action">{locked ? `Complete ${selectedChapter.skills[skillIndex - 1].name} to unlock` : actionFor(skill)}</span>
          </span>
        </a>
      {/each}

      {#if selectedChapter.level.examLive}
        {@const bossInfo = selectedChapter.skills.at(-1) ? lessonInfo(selectedChapter.skills.at(-1)!) : null}
        {@const bossUnlocked = selectedChapter.skills.length > 0 && selectedChapter.skills.every(isMastered)}
        <a class="boss-card" class:locked={!bossUnlocked} aria-disabled={!bossUnlocked} href={bossUnlocked ? `/levels/${selectedChapter.level.id}/exam` : undefined}>
          <span class="mini-board boss-board">
            {#if bossInfo}<MiniBoard fen={bossInfo.fen} orientation={bossInfo.orientation} size={176} />{:else}<span class="board-fallback">♟</span>{/if}
          </span>
          <span class="lesson-info boss-copy">
            <span class="lesson-title-row"><strong>{(selectedChapter.level.challengeName ?? 'Tier Challenge').replace('Challenge', 'Exam')} ({selectedChapter.level.label} ELO)</strong><em class="boss-badge">🏆 Boss Exam</em></span>
            <span class="hook">Beat {EXAM_PASS_MARK} out of {EXAM_SIZE} positions with no hints and no takebacks to unlock the next tier.</span>
            <span class="progress-block"><b>{selectedChapter.exam?.best ?? 0}/{EXAM_SIZE} passed</b><span class="smooth-track"><i class="boss-fill" style:width={bossUnlocked ? `${Math.round(((selectedChapter.exam?.best ?? 0) / EXAM_SIZE) * 100)}%` : '0%'}></i></span></span>
            <span class="card-action">{bossUnlocked ? 'Start exam →' : '🔒 Complete all 3 lessons to unlock exam'}</span>
          </span>
        </a>
      {/if}
    </section>
  {:else}
    <section class="coming-soon"><span>♔</span><h2>This tier is being built.</h2><p>Every position is checked before it joins the journey.</p></section>
  {/if}

  {#if serverLoaded && serverPartial}<p class="warn" role="status">Some live progress could not load. Refresh to try again.</p>{/if}
  <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
</main>

<style>
  :global(body){background:#090a08}
  .journey{width:min(1152px,calc(100% - 48px));margin:0 auto;padding:46px 0 80px;color:#eeeae3;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .hero{max-width:850px;margin:0 auto 34px;text-align:center}.hero h1{margin:0;color:#fff;font-size:clamp(2.35rem,5vw,3.35rem);font-weight:950;letter-spacing:-.05em;line-height:1.03}.hero p{margin:12px auto 0;color:#a1a1aa;font-size:1.06rem;line-height:1.55}
  .filters-bar{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;margin-bottom:24px}
  .tier-tabs{display:flex;min-width:0;gap:7px;overflow-x:auto;padding:1px 1px 8px;scrollbar-width:none}.tier-tabs::-webkit-scrollbar{display:none}
  .tier-tabs button{display:flex;flex:none;align-items:center;gap:5px;padding:9px 13px;border:1px solid #30322d;border-radius:999px;background:#141510;color:#a1a1aa;font:inherit;font-size:.75rem;font-weight:850;white-space:nowrap;cursor:pointer}
  .tier-tabs button:hover:not(:disabled){border-color:#5a6058;color:#eee}.tier-tabs button.selected{border-color:#7772d8;background:#211f38;color:#e8e7ff}.tier-tabs button.completed{color:#86d79b}.tier-tabs button.locked{opacity:.4;cursor:not-allowed}.tier-tabs small{padding:2px 5px;border-radius:99px;background:#706bd0;color:#fff;font-size:.46rem;letter-spacing:.07em;text-transform:uppercase}
  .filter-actions{display:flex;flex:none;align-items:center;gap:8px}.placement-pill,.mastery-counter{padding:9px 13px;border:1px solid #454039;border-radius:999px;background:#191815;color:#d2cfc8;font-size:.72rem;font-weight:850;white-space:nowrap}.placement-pill{text-decoration:none}.placement-pill:hover{border-color:#66615a;color:#fff}.placement-pill span{color:#8b8881}.mastery-counter{color:#ded2a0}
  .lesson-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
  .lesson-card,.boss-card{display:grid;min-height:204px;grid-template-columns:176px minmax(0,1fr);gap:14px;padding:14px;overflow:hidden;border:1px solid #292a27;border-radius:16px;background:rgba(24,24,27,.8);color:inherit;text-decoration:none;transition:border-color .18s,background .18s,transform .18s;cursor:pointer}
  .lesson-card:hover,.boss-card:hover{transform:translateY(-2px);border-color:#3f3f46;background:#18181b}.lesson-card.current{border-color:#8b5cf6;box-shadow:0 0 0 1px rgba(139,92,246,.16)}.lesson-card.locked,.boss-card.locked{opacity:.5;cursor:not-allowed;filter:saturate(.25)}.lesson-card.locked:hover,.boss-card.locked:hover{transform:none;border-color:#292a27;background:rgba(24,24,27,.8)}.mini-board{position:relative;display:block;width:176px;height:176px;flex:none;overflow:hidden;border-radius:8px;background:#0b0c0a;box-shadow:0 8px 22px rgba(0,0,0,.3)}.mini-board :global(.mini-board){width:176px!important;height:176px!important;border-radius:8px!important}.board-fallback{display:grid;width:100%;height:100%;place-items:center;color:#777;font-size:2rem}
  .lesson-info{display:flex;min-width:0;flex-direction:column;justify-content:space-between;padding:2px 0}.lesson-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.lesson-title-row>strong{color:#fff;font-size:1.18rem;line-height:1.22}.badges{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}.badges em,.boss-badge{padding:4px 7px;border-radius:999px;font-size:.56rem;font-style:normal;font-weight:900;white-space:nowrap}.mastered-badge{background:#163724;color:#7de29a}.up-next{background:#342663;color:#d9d5ff}.locked-badge{background:#292a2e;color:#b5b5bd}.badges .pro{background:#2b2412;color:#f0ca61;letter-spacing:.06em}.hook{display:-webkit-box;margin-top:5px;overflow:hidden;color:#a1a1aa;font-size:.82rem;line-height:1.45;line-clamp:2;-webkit-box-orient:vertical;-webkit-line-clamp:2}.progress-block{display:flex;flex-direction:column;margin-top:auto;padding-top:8px}.progress-block>b{align-self:flex-end;margin-bottom:5px;color:#a1a1aa;font-size:.69rem;font-weight:700}.smooth-track{position:relative;display:block;height:10px;overflow:hidden;border-radius:999px;background:#27272a}.smooth-track i{position:absolute;top:0;bottom:0;left:0}.progress-fill{background:#fbbf24}.progress-fill.complete{background:#34d399}.card-action{margin-top:8px;color:#d4d4d8;font-size:.79rem;font-weight:750;transition:color .15s}.lesson-card:hover .card-action,.boss-card:hover .card-action{color:#fff}.lesson-card.locked:hover .card-action,.boss-card.locked:hover .card-action{color:#d4d4d8}
  .boss-card{border-color:rgba(245,158,11,.4);background:linear-gradient(135deg,rgba(69,38,5,.28),rgba(24,24,27,.9))}.boss-card:hover{border-color:rgba(245,158,11,.68);background:linear-gradient(135deg,rgba(69,38,5,.36),#18181b)}.boss-badge{background:#35240d;color:#f4c869}.boss-fill{background:#fbbf24}
  .coming-soon{display:flex;flex-direction:column;align-items:center;padding:60px 20px;border:1px dashed #363830;border-radius:18px;text-align:center}.coming-soon span{font-size:3rem;color:#777}.coming-soon h2{margin:10px 0 5px}.coming-soon p{margin:0;color:#858980}.warn,.disclaimer{margin:30px auto 0;color:#74776f;font-size:.7rem;text-align:center}.warn{color:#d5b550}.disclaimer{max-width:70ch}
  @media(max-width:980px){.filters-bar{align-items:stretch;flex-direction:column;gap:7px}.filter-actions{justify-content:space-between}.lesson-grid{grid-template-columns:1fr}}
  @media(max-width:560px){.journey{width:min(100% - 16px,1152px);padding-top:28px}.hero{margin-bottom:24px}.hero h1{font-size:2.25rem}.hero p{font-size:.94rem}.filter-actions{align-items:stretch;flex-direction:column}.placement-pill,.mastery-counter{text-align:center}.lesson-grid{gap:14px}.lesson-card,.boss-card{grid-template-columns:112px minmax(0,1fr);gap:12px;min-height:152px;padding:12px}.mini-board{width:112px;height:112px}.mini-board :global(.mini-board){width:112px!important;height:112px!important}.lesson-info{padding:1px 0}.lesson-title-row>strong{font-size:1rem}.hook{font-size:.73rem}.badges em,.boss-badge{display:none}.progress-block{padding-top:7px}.card-action{margin-top:7px;font-size:.73rem}}
  @media(prefers-reduced-motion:reduce){.lesson-card{transition:none}}
</style>
