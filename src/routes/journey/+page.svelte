<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { showFeaturePaywall } from '$lib/stores/paywall';
  import { track } from '$lib/analytics';
  import { claimGuestLevelsOnce } from '$lib/levelClaim';
  import { readCompletedLessonKeys, readResumeHref } from '$lib/courses/progress';
  import { loadJourneyProfile, readLocalProfile } from '$lib/journey/profileStore';
  import { fetchServerJourney } from '$lib/journey/loader';
  import { buildJourney, journeyTotals, type ExamRecord, type Journey, type JourneySkill } from '$lib/journey/journey';
  import { estimateEndgameElo, estimateHistory, historyChange, type RatingTestResult } from '$lib/journey/estimate';
  import { recordEstimate } from '$lib/journey/estimateStore';
  import EndgameProgress from '$lib/components/journey/EndgameProgress.svelte';
  import type { SkillEvidence } from '$lib/journey/mastery';
  import { LEVEL_DISCLAIMER, type LevelId } from '$lib/levels';
  import type { LessonInfo } from './+page.server';
  import '$lib/styles/theme.css';

  export let data: { lessonInfo: LessonInfo };

  let completed = new Set<string>();
  let resumeHref: string | null = null;
  let focusLevel: LevelId | null = null;
  let ratingValue: number | null = null;
  let evidence: SkillEvidence[] = [];
  let exams = new Map<number, ExamRecord>();
  let tests: RatingTestResult[] = [];
  let serverLoaded = false;
  let serverPartial = false;
  let profileLoaded = false;
  let loadedFor: string | null | undefined = undefined;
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
    'bn-mate': 'The hardest basic mate: bishop and knight against a lone king. You can only force mate in a corner your bishop controls, so learn to wall the king in, walk it to the right corner, and dodge the stalemate in the wrong one.',
    vancura: 'A pawn up in a rook ending is not always winning. Learn the Vancura defence, attacking the pawn from the side, and why the short side and long side decide whether you hold.',
    'queen-vs-rook': 'A queen beats a rook, but only with exact technique. Reach the Philidor position, hand the move back with a queen triangle, and find the skewers and forks that win the rook.',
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
    tests = server.tests;
    serverPartial = server.partial;
    serverLoaded = true;
  }

  $: if (!$authLoading && loadedFor !== ($currentUser?.id ?? null)) {
    loadedFor = $currentUser?.id ?? null;
    const user = $currentUser;
    void Promise.all([(user ? claimGuestLevelsOnce(user.id) : Promise.resolve()).then(loadServer), loadProfile(!!user)]);
  }

  $: hasPremium = $isPremium;
  $: canOpenLesson = (key: string) => hasPremium || !!data.lessonInfo[key]?.isFree;
  let journey: Journey = buildJourney({ completedLessons: completed, resumeHref, evidence, exams, focusLevel });
  $: journey = buildJourney({ completedLessons: completed, resumeHref, evidence, exams, focusLevel, canOpenLesson });
  // Where the player actually is: the level of their next step. Tabs follow it
  // as progress loads, until the player picks a tab themselves.
  $: currentLevel = Math.max(1000, Math.min(journey.next.kind === 'graduated' ? journey.focusLevel : journey.next.levelId, 2000));
  let pickedTier = false;
  $: if (!pickedTier) selectedLevel = currentLevel;
  $: selectedChapter = journey.chapters.find((chapter) => chapter.level.id === selectedLevel) ?? null;
  $: recommendedSkillId = 'skillId' in journey.next ? journey.next.skillId : null;
  // Returning players get a "pick up where you left off" strip instead of the full pitch.
  $: hasProgress = completed.size > 0 || evidence.length > 0 || exams.size > 0 || !!resumeHref;
  $: upNext = describeNext(journey);
  $: totals = journeyTotals(journey);
  // Estimated endgame Elo from graded positions and challenges, falling back
  // to the onboarding rating as a first guess. Only trusted once both the
  // server results and the profile have loaded, so it never flashes a guess.
  $: progressReady = serverLoaded && profileLoaded;
  $: estimate = estimateEndgameElo({ evidence, exams, tests, ratingValue });
  // The history comes from server-graded positions, so it matches on every device.
  $: eloHistory = progressReady ? estimateHistory({ evidence, exams, tests, ratingValue }) : [];
  $: estimateChange = historyChange(eloHistory);
  // The navbar's estimate on other pages reads the latest one from here.
  $: if (progressReady && estimate) recordEstimate(estimate.elo);
  $: showProgress = hasProgress || !!estimate;
  // One tab per tier with lessons, including Expert Technique (2000+), so
  // lesson pages' /#chapter-2000 links land on it.
  const TIERS = [
    { id: 1000, label: '1000 Elo' },
    { id: 1200, label: '1200 Elo' },
    { id: 1400, label: '1400 Elo' },
    { id: 1600, label: '1600 Elo' },
    { id: 1800, label: '1800 Elo' },
    { id: 2000, label: '2000+ Elo' },
  ];

  function describeNext(j: Journey): { title: string; level: string; href: string; boss: boolean } | null {
    const next = j.next;
    if (next.kind === 'graduated') return null;
    const chapter = j.chapters.find((c) => c.level.id === next.levelId);
    if (!chapter) return null;
    const level = `${chapter.level.label} Elo`;
    if (next.kind === 'rating') return { title: 'Endgame Rating Test', level, href: next.href, boss: true };
    const skill = chapter.skills.find((s) => s.id === next.skillId);
    return skill ? { title: skill.name, level, href: next.href, boss: false } : null;
  }

  // Reactive so the tabs update when progress finishes loading: a plain
  // function the template calls doesn't re-run when `journey` changes.
  $: tierCleared = (id: number) => !!journey.chapters.find((chapter) => chapter.level.id === id)?.cleared;

  function selectTier(id: number) {
    pickedTier = true;
    selectedLevel = id;
    history.replaceState(null, '', `#chapter-${id}`);
    track('journey_level_jump', { level: id });
  }

  /** Every lesson in the skill finished; what's left is proving it. */
  const lessonsComplete = (skill: JourneySkill) => skill.status.lessonsTotal > 0 && skill.status.lessonsDone >= skill.status.lessonsTotal;

  /** Skills in a tier that are fully finished (lessons and Mastery Test), for the tier tabs. */
  $: tierProgress = (id: number) => {
    const skills = journey.chapters.find((c) => c.level.id === id)?.skills ?? [];
    return { done: skills.filter((skill) => isMastered(skill)).length, total: skills.length };
  };

  function actionFor(skill: JourneySkill) {
    const mastered = isMastered(skill);
    if (mastered) return 'Practise again →';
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

  const masteredPositions = (skill: JourneySkill) => isMastered(skill) ? 3 : Math.min(3, skill.status.distinctSolved);
  // Two-colour bar: green is lessons finished (full once the course is
  // completed); orange, drawn over it, is Mastery Test progress, so a
  // mastered course is a full orange bar.
  const lessonWidth = (skill: JourneySkill) => isMastered(skill) || lessonsComplete(skill)
    ? 100
    : Math.round((skill.status.lessonsDone / Math.max(1, skill.status.lessonsTotal)) * 100);
  const practiceWidth = (skill: JourneySkill) => isMastered(skill) ? 100 : Math.round((masteredPositions(skill) / 3) * 100);

  onMount(() => {
    readLocal();
    const hash = Number(location.hash.match(/chapter-(\d+)/)?.[1]);
    if (TIERS.some((tier) => tier.id === hash)) { pickedTier = true; selectedLevel = hash; }
    const resync = () => readLocal();
    window.addEventListener('cc-progress-synced', resync);
    window.addEventListener('storage', resync);
    track('journey_viewed', {});
    return () => { window.removeEventListener('cc-progress-synced', resync); window.removeEventListener('storage', resync); };
  });
</script>

<svelte:head><title>Chess Endgame Lessons and Rating Test — ConvertChess</title><meta name="description" content="Learn the chess endgames that decide games, move by move, then take the 10-position Endgame Rating Test to find your endgame Elo." /></svelte:head>
<Navbar showStreakAndProfile={true} sticky />

<main class="journey">
  <!-- Everyone sees what the site is; returning players also get their next step. -->
  <header class="hero" class:compact={showProgress}>
    <h1>Master the Endgames That Decide Games</h1>
    <p>Interactive endgame lessons, from basic checkmates to rook endings. Learn each technique move by move, prove it against the engine in a Mastery Test, and take the Endgame Rating Test to find your Elo.</p>
    <!-- Shown from first paint: a new visitor shouldn't wait on the server to
         see what to do. It gives way to the progress panel once progress loads. -->
    {#if !showProgress}
      <a class="continue find-level" href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'hero', retake: false })}>
        <span class="continue-icon"><Icon name="bolt" size={22} /></span>
        <span class="continue-copy"><small>What's your endgame Elo?</small><strong>Take the 10-position rating test</strong></span>
        <span class="continue-cta">Find my Elo →</span>
      </a>
    {/if}
  </header>

  {#if showProgress}
    <EndgameProgress {estimate} change={estimateChange} {totals} {upNext} ready={progressReady} clearedTiers={journey.chapters.filter((c) => c.cleared).map((c) => c.level.id)} />
  {/if}

  <nav class="tier-tabs" id={`chapter-${selectedLevel}`} aria-label="Endgame Elo tiers">
    {#each TIERS as tier, index (tier.id)}
      {@const cleared = tierCleared(tier.id)}
      {#if index > 0}<span class="rung" class:lit={tierCleared(TIERS[index - 1].id)} aria-hidden="true"></span>{/if}
      {@const progress = tierProgress(tier.id)}
      <button type="button" class:selected={tier.id === selectedLevel} class:cleared aria-pressed={tier.id === selectedLevel} on:click={() => selectTier(tier.id)}>
        {#if cleared}<Icon name="check" size={13} tone="inherit" glow={false} label="Cleared" />{:else if tier.id === currentLevel}<span class="focus-dot" title="You are here"></span>{/if}
        {tier.label}
        {#if !cleared && progress.done > 0}<span class="tier-count" aria-label={`${progress.done} of ${progress.total} done`}>{progress.done}/{progress.total}</span>{/if}
      </button>
    {/each}
  </nav>

  {#if selectedChapter?.hasContent}
    <section class="lesson-grid" aria-label={`${selectedChapter.level.name} lessons`}>
      {#each selectedChapter.skills as skill (skill.id)}
        {@const info = lessonInfo(skill)}
        {@const mastered = isMastered(skill)}
        {@const current = !mastered && skill.id === recommendedSkillId}
        <a class="lesson-card" class:mastered class:current href={lessonsComplete(skill) ? skill.lessons[0]?.href ?? skill.href : skill.href} on:click={(event) => activateSkill(event, skill)}>
          <span class="mini-board">{#if info}<MiniBoard fen={info.fen} orientation={info.orientation} size={176} />{:else}<span class="board-fallback">♟</span>{/if}</span>
          <span class="lesson-info">
            <span class="lesson-title-row">
              <strong>{skill.name}</strong>
              <span class="badges">
                {#if mastered}<em class="mastered-badge"><Icon name="badge" size={12} />Mastered</em>{:else if lessonsComplete(skill)}<em class="practice-badge">Practice left</em>{:else if current}<em class="up-next"><Icon name="flame" size={12} />Up next</em>{/if}
                {#if isProGate(skill)}<em class="pro">PRO</em>{/if}
              </span>
            </span>
            <span class="hook">{HOOKS[skill.id] ?? selectedChapter.level.tagline}</span>
            <span class="smooth-track" role="img" aria-label={`Lessons ${skill.status.lessonsDone} of ${skill.status.lessonsTotal}; Mastery Test ${masteredPositions(skill)} of 3`}><i class:complete={mastered} class="progress-fill" style:width={`${lessonWidth(skill)}%`}></i><i class="practice-fill" style:width={`${practiceWidth(skill)}%`}></i></span>
            <span class="card-action">{actionFor(skill)}</span>
          </span>
        </a>
      {/each}

    </section>
  {:else}
    <section class="coming-soon"><span>♔</span><h2>This tier is being built.</h2><p>Every position is checked before it joins the journey.</p></section>
  {/if}

  {#if serverLoaded && serverPartial}<p class="warn" role="status">Some live progress could not load. Refresh to try again.</p>{/if}
  <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
</main>
<Footer />

<style>
  :global(body){background:#090a08}
  .journey{width:min(1152px,calc(100% - 48px));margin:0 auto;padding:46px 0 80px;color:#eeeae3;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .hero{max-width:850px;margin:0 auto 30px;text-align:center}.hero h1{margin:0;color:#fff;font-size:clamp(2.35rem,5vw,3.35rem);font-weight:950;letter-spacing:-.05em;line-height:1.03}.hero p{margin:12px auto 0;color:#a1a1aa;font-size:1.06rem;line-height:1.55}
  .hero p{max-width:640px}.hero.compact{display:flex;flex-direction:column;align-items:center;margin-bottom:26px}.hero.compact h1{font-size:clamp(2rem,4vw,2.7rem)}.hero.compact .continue{margin-top:20px}
  .continue{display:flex;align-items:center;gap:14px;width:min(560px,100%);padding:12px 14px 12px 12px;border:1px solid rgba(68,204,68,.45);border-radius:16px;background:linear-gradient(135deg,rgba(68,204,68,.12),rgba(24,24,27,.85));color:inherit;text-align:left;text-decoration:none;box-shadow:0 0 24px rgba(68,204,68,.08);transition:border-color .18s,transform .18s}
  .continue:hover{transform:translateY(-1px);border-color:rgba(68,204,68,.75)}
  .continue-icon{display:grid;width:44px;height:44px;flex:none;place-items:center;border-radius:12px;background:#10140f}
  .continue-copy{display:flex;min-width:0;flex:1;flex-direction:column}.continue-copy small{color:#9a978f;font-size:.7rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase}.continue-copy strong{overflow:hidden;color:#fff;font-size:1.05rem;text-overflow:ellipsis;white-space:nowrap}
  .continue-cta{flex:none;padding:9px 14px;border-radius:10px;background:#44cc44;color:#0a1f0a;font-size:.8rem;font-weight:900}
  .tier-tabs{display:flex;width:max-content;max-width:100%;align-items:center;margin:0 auto 26px;overflow-x:auto;padding:4px;border:1px solid #27272a;border-radius:999px;background:#131411;scrollbar-width:none}.tier-tabs::-webkit-scrollbar{display:none}
  .tier-tabs button{display:inline-flex;flex:none;align-items:center;gap:6px;padding:8px 14px;border:0;border-radius:999px;background:transparent;color:#a1a1aa;font:inherit;font-size:.78rem;font-weight:800;white-space:nowrap;cursor:pointer;transition:color .15s,background .15s}
  .tier-tabs button:hover{color:#fff}.tier-tabs button.cleared{color:#7fdc84}.tier-tabs button.selected{background:#44cc44;color:#0a1f0a}
  .rung{width:10px;height:2px;flex:none;border-radius:2px;background:#2c2d29}.rung.lit{background:#44cc44;box-shadow:0 0 6px rgba(68,204,68,.6)}
  .focus-dot{width:7px;height:7px;border-radius:50%;background:#44cc44;box-shadow:0 0 6px #44cc44}.selected .focus-dot{background:#0a1f0a;box-shadow:none}
  .lesson-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
  .lesson-card{display:grid;min-height:204px;grid-template-columns:176px minmax(0,1fr);gap:16px;padding:14px;overflow:hidden;border:1px solid #292a27;border-radius:16px;background:rgba(24,24,27,.8);color:inherit;text-decoration:none;transition:border-color .18s,background .18s,transform .18s;cursor:pointer}
  .lesson-card:hover{transform:translateY(-2px);border-color:#3f3f46;background:#18181b}.lesson-card.current{border-color:rgba(68,204,68,.6);box-shadow:0 0 0 1px rgba(68,204,68,.16),0 0 28px rgba(68,204,68,.07)}
  .mini-board{position:relative;display:block;width:176px;height:176px;flex:none;overflow:hidden;border-radius:8px;background:#0b0c0a;box-shadow:0 8px 22px rgba(0,0,0,.3)}.mini-board :global(.mini-board){width:176px!important;height:176px!important;border-radius:8px!important}.board-fallback{display:grid;width:100%;height:100%;place-items:center;color:#777;font-size:2rem}
  .lesson-info{display:flex;min-width:0;flex-direction:column;padding:2px 0}.lesson-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.lesson-title-row>strong{color:#fff;font-size:1.2rem;line-height:1.22;letter-spacing:-.01em}
  .badges{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}.badges em{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:999px;font-size:.66rem;font-style:normal;font-weight:850;white-space:nowrap}
  .mastered-badge{background:#132a19;color:#7fdc84}.practice-badge{background:#2d2008;color:#f8b84a}.tier-count{padding:1px 6px;border-radius:999px;background:rgba(68,204,68,.14);color:#8ce88f;font-size:.66rem;font-weight:850}.selected .tier-count{background:rgba(10,31,10,.18);color:#0a1f0a}.find-level{margin:22px auto 0}.up-next{background:#132a19;color:#8ce88f}.badges .pro{background:#2b2412;color:#f0ca61;letter-spacing:.06em}
  .hook{display:-webkit-box;margin-top:6px;overflow:hidden;color:#a1a1aa;font-size:.83rem;line-height:1.45;line-clamp:4;-webkit-box-orient:vertical;-webkit-line-clamp:4}
  .smooth-track{position:relative;display:block;height:8px;margin-top:auto;overflow:hidden;border-radius:999px;background:#27272a}.smooth-track i{position:absolute;top:0;bottom:0;left:0;border-radius:999px}
  .progress-fill{background:#44cc44;box-shadow:0 0 8px rgba(68,204,68,.5)}.progress-fill.complete{background:#5ee36a}.practice-fill{background:#f59e0b;box-shadow:0 0 8px rgba(245,158,11,.45)}
  .card-action{margin-top:10px;color:#d4d4d8;font-size:.8rem;font-weight:750;transition:color .15s}.lesson-card:hover .card-action{color:#fff}
  .coming-soon{display:flex;flex-direction:column;align-items:center;padding:60px 20px;border:1px dashed #363830;border-radius:18px;text-align:center}.coming-soon span{font-size:3rem;color:#777}.coming-soon h2{margin:10px 0 5px}.coming-soon p{margin:0;color:#858980}.warn,.disclaimer{margin:30px auto 0;color:#74776f;font-size:.7rem;text-align:center}.warn{color:#d5b550}.disclaimer{max-width:70ch}
  @media(max-width:980px){.lesson-grid{grid-template-columns:1fr}}
  @media(max-width:560px){.journey{width:min(100% - 32px,1152px);padding-top:24px}.hero{margin-bottom:22px}.hero h1{font-size:2.1rem}.hero p{font-size:.94rem}.continue-cta{display:none}.tier-tabs{width:auto;margin-left:-16px;margin-right:-16px;padding:4px 28px 4px 12px;border-radius:0;border-left:0;border-right:0;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 44px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 44px),transparent)}.lesson-grid{gap:14px}.lesson-card{grid-template-columns:112px minmax(0,1fr);gap:12px;min-height:152px;padding:12px}.mini-board{width:112px;height:112px}.mini-board :global(.mini-board){width:112px!important;height:112px!important}.lesson-title-row>strong{font-size:1rem}.hook{font-size:.74rem;-webkit-line-clamp:3;line-clamp:3}.badges em{padding:3px 6px;font-size:.6rem}.badges em :global(svg){display:none}.card-action{margin-top:8px;font-size:.74rem}}
  @media(prefers-reduced-motion:reduce){.lesson-card,.continue{transition:none}}
</style>
