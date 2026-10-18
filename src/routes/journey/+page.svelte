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
  $: selectedMastered = selectedChapter.skills.filter((skill) => ['mastered', 'needs_review'].includes(skill.status.state)).length;
  $: selectedNextSkill = selectedChapter.skills.find((skill) => !['mastered', 'needs_review'].includes(skill.status.state)) ?? selectedChapter.skills[0] ?? null;
  $: selectedNextHref = selectedNextSkill ? actionFor(selectedNextSkill).href : `/levels/${selectedChapter.level.id}/exam`;
  $: selectedNextLabel = selectedNextSkill ? actionFor(selectedNextSkill).shortLabel : selectedChapter.level.challengeName ?? 'Challenge';
  $: globalMastered = Math.min(30, completed.size);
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
    const mastered = skill.status.state === 'mastered' || skill.status.state === 'needs_review';
    const lessonsComplete = skill.status.lessonsTotal > 0 && skill.status.lessonsDone >= skill.status.lessonsTotal;
    const masteryNext = skill.status.measurable && lessonsComplete;
    if (mastered) return { href: `/practice/skill/${skill.id}`, label: 'Practice ↻', shortLabel: `Practice: ${skill.name}`, kind: 'practice' };
    if (masteryNext) return { href: `/practice/skill/${skill.id}`, label: `Mastery Test (${Math.min(3, skill.status.distinctSolved + 1)}/3) →`, shortLabel: `Mastery: ${skill.name}`, kind: 'mastery' };
    if (skill.status.state === 'learning') return { href: skill.href, label: 'Continue Lesson →', shortLabel: `Continue: ${skill.name}`, kind: 'lesson' };
    return { href: skill.href, label: 'Start Lesson →', shortLabel: `Start: ${skill.name}`, kind: 'lesson' };
  }

  function isProGate(skill: JourneySkill) {
    return actionFor(skill).kind === 'lesson' && skill.premiumOnly && $tierState.loaded && !hasPremium;
  }

  function activateSkill(event: MouseEvent, skill: JourneySkill) {
    track('journey_skill_opened', { skill: skill.id, level: skill.levelId, state: skill.status.state });
    if (!isProGate(skill)) return;
    event.preventDefault();
    showFeaturePaywall('premium_lesson');
  }

  function lessonInfo(skill: JourneySkill) {
    const lesson = skill.lessons[0];
    return lesson ? data.lessonInfo[`${lesson.courseId}.${lesson.lessonId}`] : null;
  }

  function segmentFilled(skill: JourneySkill, segment: number) {
    if (segment === 0) return skill.status.lessonsTotal > 0 && skill.status.lessonsDone >= skill.status.lessonsTotal;
    return skill.status.distinctSolved >= segment;
  }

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

<svelte:head><title>Your endgame journey — ConvertChess</title><meta name="description" content="Master each endgame tier with focused lessons and level challenges." /></svelte:head>
<Navbar showStreakAndProfile={true} sticky endgameElo={ratingValue} masteredCount={globalMastered} />

<main class="journey">
  <nav class="tier-tabs" aria-label="Endgame ELO tiers">
    {#each selectorTiers as tier (tier.id)}
      {@const chapter = journey.chapters.find((item) => item.level.id === tier.id)}
      {@const completedTier = !!chapter?.cleared}
      {@const currentTier = tier.id === trainingLevel}
      {@const lockedTier = tier.synthetic || tier.id > trainingLevel}
      <button type="button" class:completed={completedTier} class:current={currentTier} class:selected={tier.id === selectedChapter.level.id} class:locked={lockedTier} disabled={lockedTier} on:click={() => chapter && selectTier(chapter)}>
        <span>{completedTier ? '✓' : lockedTier ? '🔒' : '◆'}</span>{tier.label} ELO
        {#if currentTier}<small>Current</small>{/if}
      </button>
    {/each}
  </nav>

  <header class="tier-header" id={`chapter-${selectedChapter.level.id}`}>
    <div class="tier-summary">
      <span>{selectedChapter.level.label} ELO</span>
      <h1>{selectedChapter.level.name}</h1>
      <div class="tier-progress-row"><div class="tier-progress" aria-label={`${selectedMastered} of ${selectedChapter.skills.length} mastered`}>{#each selectedChapter.skills as skill}<i class:filled={['mastered','needs_review'].includes(skill.status.state)}></i>{/each}</div><strong>{selectedMastered}/{selectedChapter.skills.length} Mastered</strong></div>
    </div>
    <div class="tier-actions">
      <a class="continue" href={selectedNextHref} on:click={(event) => selectedNextSkill && activateSkill(event, selectedNextSkill)}>Continue: {selectedNextLabel} <span aria-hidden="true">→</span></a>
      <a class="review" href="/practice/workout">Daily Review</a>
    </div>
  </header>

  {#if selectedChapter.hasContent}
    <section class="lesson-stack" aria-label={`${selectedChapter.level.name} lessons`}>
      {#each selectedChapter.skills as skill (skill.id)}
        {@const info = lessonInfo(skill)}
        {@const action = actionFor(skill)}
        {@const mastered = skill.status.state === 'mastered' || skill.status.state === 'needs_review'}
        {@const current = skill.id === selectedNextSkill?.id && selectedChapter.level.id === trainingLevel}
        <a class="lesson-card" class:mastered class:current href={action.href} on:click={(event) => activateSkill(event, skill)}>
          <span class="mini-board">{#if info}<MiniBoard fen={info.fen} orientation={info.orientation} size={110} />{:else}<span class="board-fallback">♟</span>{/if}</span>
          <span class="lesson-info">
            <span class="lesson-title-row"><strong>{skill.name}</strong><span class="badges">{#if mastered}<em class="mastered-badge">💯 Mastered</em>{:else if current}<em class="up-next">🔥 Up Next</em>{/if}{#if isProGate(skill)}<em class="pro">PRO</em>{/if}</span></span>
            <span class="hook">{HOOKS[skill.id] ?? selectedChapter.level.tagline}</span>
            <span class="progress-row"><span class="step-track">{#each [0,1,2,3] as segment}<i class:filled={segmentFilled(skill, segment)}></i>{/each}</span><b>{mastered ? 'Mastery 3/3' : `${Number(segmentFilled(skill,0)) + Math.min(3, skill.status.distinctSolved)}/4 steps`}</b></span>
          </span>
          <span class="card-action" class:ghost={mastered}>{action.label}</span>
        </a>
      {/each}

      {#if selectedChapter.level.examLive}
        <a class="boss-card" href={`/levels/${selectedChapter.level.id}/exam`}>
          <span class="trophy" aria-hidden="true">🏆</span>
          <span class="boss-copy"><small>Tier boss challenge</small><strong>{selectedChapter.level.challengeName} — {selectedChapter.level.label} ELO</strong><span>{EXAM_SIZE} Positions <i>·</i> {EXAM_PASS_MARK} to Pass</span></span>
          <span class="boss-action">Start Boss Challenge →</span>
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
  .journey{width:min(960px,calc(100% - 28px));margin:0 auto;padding:18px 0 72px;color:#eeeae3;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .tier-tabs{display:flex;gap:7px;overflow-x:auto;padding:2px 1px 12px;scrollbar-width:none}.tier-tabs::-webkit-scrollbar{display:none}
  .tier-tabs button{display:flex;flex:none;align-items:center;gap:5px;padding:9px 12px;border:1px solid #2e302b;border-radius:999px;background:#141510;color:#898c85;font:inherit;font-size:.7rem;font-weight:900;white-space:nowrap;cursor:pointer}
  .tier-tabs button:hover:not(:disabled){border-color:#596057;color:#e8e6df}.tier-tabs button.selected{border-color:#71e28f;color:#dcffe5;background:#142219}.tier-tabs button.current{box-shadow:0 0 20px rgba(76,219,113,.2)}.tier-tabs button.completed{color:#80e69a}.tier-tabs button.locked{opacity:.42;cursor:not-allowed}.tier-tabs small{padding:2px 5px;border-radius:99px;background:#71e28f;color:#071309;font-size:.47rem;letter-spacing:.08em;text-transform:uppercase}
  .tier-header{position:sticky;top:58px;z-index:9;display:grid;grid-template-columns:1fr auto;align-items:center;gap:22px;margin:0 0 22px;padding:16px 18px;border:1px solid #30342d;border-radius:16px;background:rgba(17,19,15,.94);box-shadow:0 12px 38px rgba(0,0,0,.32);backdrop-filter:blur(16px)}
  .tier-summary>span{color:#67dd87;font-size:.63rem;font-weight:950;letter-spacing:.12em;text-transform:uppercase}.tier-summary h1{margin:3px 0 10px;font-size:1.35rem;letter-spacing:-.025em}.tier-progress-row{display:flex;align-items:center;gap:10px}.tier-progress-row strong{color:#aeb2aa;font-size:.68rem;white-space:nowrap}.tier-progress{display:flex;width:min(300px,45vw);gap:5px}.tier-progress i{height:8px;flex:1;border-radius:99px;background:#2c302a}.tier-progress i.filled{background:linear-gradient(90deg,#f1ce56,#5ce281);box-shadow:0 0 9px rgba(92,226,129,.28)}
  .tier-actions{display:grid;grid-template-columns:auto auto;align-items:center;gap:12px}.continue{padding:12px 16px;border-radius:11px;background:#68e58b;color:#061207;font-size:.76rem;font-weight:950;text-decoration:none;box-shadow:0 3px 0 #258243}.review{color:#9da199;font-size:.72rem;font-weight:850;text-decoration:none}.review:hover{text-decoration:underline}
  .lesson-stack{display:flex;width:min(100%,760px);flex-direction:column;gap:12px;margin:0 auto}
  .lesson-card{display:grid;grid-template-columns:110px minmax(0,1fr) auto;align-items:center;gap:22px;padding:15px;border:1px solid #2b2d29;border-radius:16px;background:rgba(22,23,20,.94);color:inherit;text-decoration:none;transition:transform .16s,border-color .16s,background .16s}.lesson-card:hover{transform:translateY(-2px);border-color:#4f5b4f;background:#191b17}.lesson-card.current{border-color:#3f8050;box-shadow:0 0 28px rgba(74,211,109,.09)}.mini-board{display:block;width:110px;height:110px;padding:3px;box-sizing:border-box;border:1px solid #3b3e38;border-radius:8px;background:#0b0c0a;overflow:hidden}.mini-board :global(.mini-board){width:102px!important;height:102px!important}.board-fallback{display:grid;width:100%;height:100%;place-items:center;color:#777;font-size:2rem}
  .lesson-info{display:flex;min-width:0;flex-direction:column}.lesson-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.lesson-title-row>strong{color:#f5f3ef;font-size:1.05rem;line-height:1.25}.badges{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px}.badges em{padding:4px 7px;border-radius:999px;font-size:.57rem;font-style:normal;font-weight:950;white-space:nowrap}.mastered-badge{border:1px solid #5f6930;background:#292b14;color:#e7d768}.up-next{border:1px solid #397a49;background:#14291a;color:#75e692}.badges .pro{border:1px solid #735e28;background:#2b2412;color:#f0ca61;letter-spacing:.07em}.hook{margin-top:7px;color:#969990;font-size:.78rem;line-height:1.4}.progress-row{display:flex;align-items:center;gap:10px;margin-top:17px}.step-track{display:flex;min-width:110px;flex:1;gap:4px}.step-track i{height:9px;flex:1;border-radius:99px;background:#30322d}.step-track i.filled{background:linear-gradient(90deg,#f0cd4f,#56dc7b);box-shadow:0 0 8px rgba(86,220,123,.26)}.progress-row b{color:#81857d;font-size:.64rem;white-space:nowrap}.card-action{display:flex;align-items:center;justify-content:center;min-width:124px;padding:11px 13px;border-radius:10px;background:#65e287;color:#061208;font-size:.7rem;font-weight:950;text-align:center;box-shadow:0 3px 0 #247c40}.card-action.ghost{border:1px solid #3b4038;background:#20221e;color:#b7bbb2;box-shadow:none}
  .boss-card{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:18px;margin-top:10px;padding:21px;border:1px solid #8a6b20;border-radius:18px;background:radial-gradient(circle at 10% 0,rgba(239,193,65,.17),transparent 48%),#18150d;color:inherit;text-decoration:none;box-shadow:inset 0 0 0 1px rgba(239,193,65,.08)}.trophy{font-size:2.5rem;filter:drop-shadow(0 0 13px rgba(241,197,75,.25))}.boss-copy{display:flex;flex-direction:column;gap:4px}.boss-copy small{color:#e5bd4c;font-size:.61rem;font-weight:950;letter-spacing:.12em;text-transform:uppercase}.boss-copy strong{font-size:1.06rem}.boss-copy span{color:#9e998c;font-size:.75rem}.boss-copy i{margin:0 6px;color:#655426}.boss-action{padding:11px 14px;border-radius:10px;background:#e7bd49;color:#211800;font-size:.7rem;font-weight:950;white-space:nowrap}
  .coming-soon{display:flex;flex-direction:column;align-items:center;padding:60px 20px;border:1px dashed #363830;border-radius:18px;text-align:center}.coming-soon span{font-size:3rem;color:#777}.coming-soon h2{margin:10px 0 5px}.coming-soon p{margin:0;color:#858980}.warn,.disclaimer{margin:30px auto 0;color:#74776f;font-size:.7rem;text-align:center}.warn{color:#d5b550}.disclaimer{max-width:70ch}
  @media(max-width:720px){.journey{width:min(100% - 16px,960px);padding-top:10px}.tier-header{top:48px;grid-template-columns:1fr;padding:13px}.tier-actions{grid-template-columns:1fr auto}.continue{text-align:center}.lesson-card{grid-template-columns:82px minmax(0,1fr);gap:13px;padding:12px}.mini-board{width:82px;height:82px}.mini-board :global(.mini-board){width:74px!important;height:74px!important}.card-action{grid-column:1 / -1;min-width:0}.lesson-title-row{display:block}.badges{justify-content:flex-start;margin-top:5px}.progress-row{margin-top:12px}.boss-card{grid-template-columns:auto 1fr;padding:17px}.boss-action{grid-column:1 / -1;text-align:center}.trophy{font-size:2rem}}
  @media(prefers-reduced-motion:reduce){.lesson-card{transition:none}}
</style>
