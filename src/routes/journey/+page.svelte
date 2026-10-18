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
  import { LEVEL_DISCLAIMER, EXAM_SIZE, EXAM_PASS_MARK, LEVELS, type LevelId } from '$lib/levels';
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
  let selectedLevel: number | null = null;

  const HOOKS: Record<string, string> = {
    'queen-mate': 'The lone king has nowhere to hide—unless you accidentally stalemate him on the edge. Learn the knight’s-move box method and shrink it until mate is forced, every time.',
    'rook-mate': 'Cut the board in half with your rook and march your king up to deliver the final blow. Master the waiting move that forces the enemy king back to the edge.',
    'ladder-mates': 'Two heavy pieces make the easiest mate in chess—until the enemy king attacks your undefended rook. Coordinate your pieces side by side for a clean, effortless sweep.',
    square: 'Your passed pawn is running and the enemy king is giving chase. Picture the pawn’s square and you’ll know at a glance whether he catches it—no counting required.',
    opposition: 'In king and pawn endings the side that has to move often loses. Take the opposition, near or distant, and the enemy king must step aside and let yours through.',
    'passed-pawns': 'One passed pawn can tie down a whole army. Learn to turn a pawn majority into a runner, then judge when to push it and when your king must lead the way.',
    'pawn-race': 'Both sides are racing to promote, and a single tempo decides the game. Count the race to the very end: whose queen appears first, and does it arrive with check?',
    'kp-draws': 'A pawn down is not lost yet. Keep your king ahead of the pawn, face the attacker, and know the rook-pawn and sixth-rank exceptions that decide whether you save the half-point.',
    'king-manoeuvres': 'Sometimes the shortest king route is the losing one. Outflank, shoulder the enemy king aside, and triangulate to hand your opponent the move at exactly the wrong moment.',
    'pawn-play': 'Locked pawns hide winning ideas. Sacrifice to break through, push the outside passer as a decoy, and find Réti’s king walk that chases two goals at once.',
    'queen-vs-pawn': 'A pawn one step from queening looks scary, but the queen wins with a simple routine. Check, attack or pin the pawn every move, then bring your king a step closer.',
    lucena: 'The most important winning position in rook endings. Put your rook on the fourth rank, walk the king out, and block the side checks with a bridge to queen the pawn.',
    philidor: 'The draw every rook-ending player must know cold. Keep your rook on the third rank so the king can’t cross, then switch to checks from behind the moment the pawn advances.',
    'rook-activity': 'A passive rook is often a lost rook. Learn which pawn files let the back-rank defender hold, and how the rook belongs behind the pawn when it reaches the seventh.',
    'corresponding-squares': 'The hardest king-and-pawn endings come down to mutual zugzwang. Map the squares that answer each other, keep access to yours, and make the enemy king step onto his first.',
    'queen-vs-pawn-draws': 'Queen against a pawn usually wins—except against the rook pawn and the bishop pawn. Learn when stalemate saves the defender and how a nearby king breaks the trick.',
  };

  const EXAM_HOOKS: Record<number, string> = {
    1000: 'Prove your finishing technique under pressure. Beat {pass} out of {size} mating positions against the engine, with zero hints and zero takebacks.',
    1200: 'Squares, opposition and pawn races, all against the clock in your head. Beat {pass} out of {size} pawn endings against the engine with zero hints and zero takebacks.',
    1400: 'Draws to save, kings to manoeuvre and a queen to stop the pawn. Beat {pass} out of {size} technique positions against the engine with zero hints and zero takebacks.',
    1600: 'Lucena, Philidor and active rooks, no second chances. Beat {pass} out of {size} rook endings against the engine with zero hints and zero takebacks.',
    1800: 'Corresponding squares and queen-versus-pawn exceptions where one slip changes the result. Beat {pass} out of {size} positions against the engine with zero hints and zero takebacks.',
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
  $: if (selectedLevel === null) selectedLevel = Math.min(journey.focusLevel, 1800);
  $: selectedChapter = journey.chapters.find((chapter) => chapter.level.id === selectedLevel) ?? null;
  $: recommendedSkillId = 'skillId' in journey.next ? journey.next.skillId : null;
  $: recommendExam = journey.next.kind === 'exam' ? journey.next.levelId : null;
  $: globalMastered = journey.chapters.flatMap((chapter) => chapter.skills).filter(isMastered).length;
  // The 2000+ chapter has no lessons yet, so it is folded into the 1800+ tab.
  const TIERS = [
    { id: 800, label: 'Beginner (800)' },
    { id: 1000, label: '1000 ELO' },
    { id: 1200, label: '1200 ELO' },
    { id: 1400, label: '1400 ELO' },
    { id: 1600, label: '1600 ELO' },
    { id: 1800, label: '1800+ ELO' },
  ];

  function selectTier(id: number) {
    selectedLevel = id;
    history.replaceState(null, '', `#chapter-${id}`);
    track('journey_level_jump', { level: id });
  }

  function actionFor(skill: JourneySkill) {
    const mastered = isMastered(skill);
    if (mastered) return 'Practice again →';
    if (skill.status.state === 'not_started' && masteredPositions(skill) === 0) return 'Start course →';
    return 'Continue →';
  }

  function isMastered(skill: JourneySkill) {
    return skill.status.state === 'mastered' || skill.status.state === 'needs_review';
  }

  function isProGate(skill: JourneySkill) {
    return skill.premiumOnly && $tierState.loaded && !hasPremium;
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

  /** A lesson position no skill card already shows, so the exam board is distinct. */
  function examInfo(chapter: JourneyChapter) {
    const shown = new Set(chapter.skills.map((skill) => lessonInfo(skill)?.fen));
    const spare = chapter.skills.flatMap((skill) => skill.lessons.slice(1))
      .map((lesson) => data.lessonInfo[`${lesson.courseId}.${lesson.lessonId}`])
      .find((info) => info && !shown.has(info.fen));
    return spare ?? (chapter.skills.at(-1) ? lessonInfo(chapter.skills.at(-1)!) : null);
  }

  const examHook = (levelId: number) => (EXAM_HOOKS[levelId] ?? EXAM_HOOKS[1000]).replace('{pass}', String(EXAM_PASS_MARK)).replace('{size}', String(EXAM_SIZE));
  const totalSkills = LEVELS.reduce((sum, level) => sum + level.skills.length, 0);

  const masteredPositions = (skill: JourneySkill) => isMastered(skill) ? 3 : Math.min(3, skill.status.distinctSolved);
  const masteryWidth = (skill: JourneySkill) => Math.round((masteredPositions(skill) / 3) * 100);

  onMount(() => {
    readLocal();
    const hash = Number(location.hash.match(/chapter-(\d+)/)?.[1]);
    if (TIERS.some((tier) => tier.id === hash)) selectedLevel = hash;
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

  <div class="filters-bar" id={`chapter-${selectedLevel}`}>
    <nav class="tier-tabs" aria-label="Endgame ELO tiers">
      {#each TIERS as tier (tier.id)}
        <button type="button" class:selected={tier.id === selectedLevel} aria-pressed={tier.id === selectedLevel} on:click={() => selectTier(tier.id)}>{tier.label}</button>
      {/each}
    </nav>
    <div class="filter-actions">
      <a class="placement-pill" href="/onboarding">⚡ Find My Level <span>(2-min test)</span></a>
      <span class="mastery-counter">🏆 {globalMastered}/{totalSkills} Mastered</span>
    </div>
  </div>

  {#if selectedChapter?.hasContent}
    <section class="lesson-grid" aria-label={`${selectedChapter.level.name} lessons`}>
      {#each selectedChapter.skills as skill (skill.id)}
        {@const info = lessonInfo(skill)}
        {@const mastered = isMastered(skill)}
        {@const current = !mastered && skill.id === recommendedSkillId}
        <a class="lesson-card" class:mastered class:current href={skill.href} on:click={(event) => activateSkill(event, skill)}>
          <span class="mini-board">{#if info}<MiniBoard fen={info.fen} orientation={info.orientation} size={176} />{:else}<span class="board-fallback">♟</span>{/if}</span>
          <span class="lesson-info">
            <span class="lesson-title-row"><strong>{skill.name}</strong><span class="badges">{#if mastered}<em class="mastered-badge">💯 Mastered</em>{:else if current}<em class="up-next">🔥 Recommended Next</em>{/if}{#if isProGate(skill)}<em class="pro">PRO</em>{/if}</span></span>
            <span class="hook">{HOOKS[skill.id] ?? selectedChapter.level.tagline}</span>
            <span class="progress-block"><b>{masteredPositions(skill)}/3 mastered</b><span class="smooth-track"><i class:complete={mastered} class="progress-fill" style:width={`${masteryWidth(skill)}%`}></i></span></span>
            <span class="card-action">{actionFor(skill)}</span>
          </span>
        </a>
      {/each}

      {#if selectedChapter.level.examLive}
        {@const bossInfo = examInfo(selectedChapter)}
        {@const examBest = selectedChapter.exam?.best ?? 0}
        <a class="boss-card" class:current={recommendExam === selectedChapter.level.id} href={`/levels/${selectedChapter.level.id}/exam`}>
          <span class="mini-board boss-board">
            {#if bossInfo}<MiniBoard fen={bossInfo.fen} orientation={bossInfo.orientation} size={176} />{:else}<span class="board-fallback">♟</span>{/if}
          </span>
          <span class="lesson-info boss-copy">
            <span class="lesson-title-row"><strong>{(selectedChapter.level.challengeName ?? 'Tier Challenge').replace('Challenge', 'Exam')} ({selectedChapter.level.label} ELO)</strong><em class="boss-badge">🏆 Boss Exam</em></span>
            <span class="hook">{examHook(selectedChapter.level.id)}</span>
            <span class="progress-block"><b>{examBest}/{EXAM_SIZE} passed</b><span class="smooth-track"><i class="boss-fill" class:complete={selectedChapter.cleared} style:width={`${Math.round((examBest / EXAM_SIZE) * 100)}%`}></i></span></span>
            <span class="card-action">{selectedChapter.cleared ? 'Retake exam →' : 'Start exam →'}</span>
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
  .tier-tabs{display:flex;min-width:0;gap:2px;overflow-x:auto;padding:4px;border:1px solid #27272a;border-radius:999px;background:#131411;scrollbar-width:none}.tier-tabs::-webkit-scrollbar{display:none}
  .tier-tabs button{flex:none;padding:8px 14px;border:0;border-radius:999px;background:transparent;color:#a1a1aa;font:inherit;font-size:.76rem;font-weight:800;white-space:nowrap;cursor:pointer;transition:color .15s,background .15s}
  .tier-tabs button:hover{color:#fff}.tier-tabs button.selected{background:#7c3aed;color:#fff}
  .filter-actions{display:flex;flex:none;align-items:center;gap:8px}.placement-pill,.mastery-counter{padding:9px 13px;border:1px solid #454039;border-radius:999px;background:#191815;color:#d2cfc8;font-size:.72rem;font-weight:850;white-space:nowrap}.placement-pill{text-decoration:none}.placement-pill:hover{border-color:#66615a;color:#fff}.placement-pill span{color:#8b8881}.mastery-counter{color:#ded2a0}
  .lesson-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
  .lesson-card,.boss-card{display:grid;min-height:204px;grid-template-columns:176px minmax(0,1fr);gap:14px;padding:14px;overflow:hidden;border:1px solid #292a27;border-radius:16px;background:rgba(24,24,27,.8);color:inherit;text-decoration:none;transition:border-color .18s,background .18s,transform .18s;cursor:pointer}
  .lesson-card:hover,.boss-card:hover{transform:translateY(-2px);border-color:#3f3f46;background:#18181b}.lesson-card.current,.boss-card.current{border-color:rgba(139,92,246,.6);box-shadow:0 0 0 1px rgba(139,92,246,.16)}.mini-board{position:relative;display:block;width:176px;height:176px;flex:none;overflow:hidden;border-radius:8px;background:#0b0c0a;box-shadow:0 8px 22px rgba(0,0,0,.3)}.mini-board :global(.mini-board){width:176px!important;height:176px!important;border-radius:8px!important}.board-fallback{display:grid;width:100%;height:100%;place-items:center;color:#777;font-size:2rem}
  .lesson-info{display:flex;min-width:0;flex-direction:column;justify-content:space-between;padding:2px 0}.lesson-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.lesson-title-row>strong{color:#fff;font-size:1.18rem;line-height:1.22}.badges{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}.badges em,.boss-badge{padding:4px 7px;border-radius:999px;font-size:.56rem;font-style:normal;font-weight:900;white-space:nowrap}.mastered-badge{background:#163724;color:#7de29a}.up-next{background:#342663;color:#d9d5ff}.badges .pro{background:#2b2412;color:#f0ca61;letter-spacing:.06em}.hook{display:-webkit-box;margin-top:5px;overflow:hidden;color:#a1a1aa;font-size:.82rem;line-height:1.45;line-clamp:4;-webkit-box-orient:vertical;-webkit-line-clamp:4}.progress-block{display:flex;flex-direction:column;margin-top:auto;padding-top:8px}.progress-block>b{align-self:flex-end;margin-bottom:5px;color:#a1a1aa;font-size:.69rem;font-weight:700}.smooth-track{position:relative;display:block;height:10px;overflow:hidden;border-radius:999px;background:#27272a}.smooth-track i{position:absolute;top:0;bottom:0;left:0}.progress-fill{background:#fbbf24}.progress-fill.complete{background:#34d399}.card-action{margin-top:8px;color:#d4d4d8;font-size:.79rem;font-weight:750;transition:color .15s}.lesson-card:hover .card-action,.boss-card:hover .card-action{color:#fff}
  .boss-card{border-color:rgba(245,158,11,.4);background:linear-gradient(135deg,rgba(69,38,5,.28),rgba(24,24,27,.9))}.boss-card:hover{border-color:rgba(245,158,11,.68);background:linear-gradient(135deg,rgba(69,38,5,.36),#18181b)}.boss-badge{background:#35240d;color:#f4c869}.boss-fill{background:#fbbf24}.boss-fill.complete{background:#34d399}
  .coming-soon{display:flex;flex-direction:column;align-items:center;padding:60px 20px;border:1px dashed #363830;border-radius:18px;text-align:center}.coming-soon span{font-size:3rem;color:#777}.coming-soon h2{margin:10px 0 5px}.coming-soon p{margin:0;color:#858980}.warn,.disclaimer{margin:30px auto 0;color:#74776f;font-size:.7rem;text-align:center}.warn{color:#d5b550}.disclaimer{max-width:70ch}
  @media(max-width:980px){.filters-bar{align-items:stretch;flex-direction:column;gap:7px}.filter-actions{justify-content:space-between}.lesson-grid{grid-template-columns:1fr}}
  @media(max-width:560px){.journey{width:min(100% - 16px,1152px);padding-top:28px}.hero{margin-bottom:24px}.hero h1{font-size:2.25rem}.hero p{font-size:.94rem}.filter-actions{align-items:stretch;flex-direction:column}.placement-pill,.mastery-counter{text-align:center}.lesson-grid{gap:14px}.lesson-card,.boss-card{grid-template-columns:112px minmax(0,1fr);gap:12px;min-height:152px;padding:12px}.mini-board{width:112px;height:112px}.mini-board :global(.mini-board){width:112px!important;height:112px!important}.lesson-info{padding:1px 0}.lesson-title-row>strong{font-size:1rem}.hook{font-size:.73rem}.badges em,.boss-badge{display:none}.progress-block{padding-top:7px}.card-action{margin-top:7px;font-size:.73rem}}
  @media(prefers-reduced-motion:reduce){.lesson-card{transition:none}}
</style>
