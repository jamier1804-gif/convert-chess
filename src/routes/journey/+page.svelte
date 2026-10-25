<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { currentUser, authLoading, setAuthReturnPath, showSignInModal } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { showFeaturePaywall } from '$lib/stores/paywall';
  import { track } from '$lib/analytics';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { authedFetch } from '$lib/authedFetch';
  import { claimGuestLevelsOnce } from '$lib/levelClaim';
  import { autoRescan } from '$lib/myGames/client';
  import { readCompletedLessonKeys, readExamplesInProgress, readResumeHref } from '$lib/courses/progress';
  import { loadJourneyProfile, readLocalProfile, updateJourneyProfile } from '$lib/journey/profileStore';
  import { fetchServerJourney } from '$lib/journey/loader';
  import { buildJourney, journeyTotals, lessonKeyFromHref, type ExamRecord, type Journey, type JourneyChapter, type JourneySkill } from '$lib/journey/journey';
  import { combinedTestRating, estimateEndgameElo, estimateHistory, historyChange, type RatingTestResult } from '$lib/journey/estimate';
  import { recordEstimate } from '$lib/journey/estimateStore';
  import { isPathView } from '$lib/journey/pathView';
  import { summarizeRatingTest } from '$lib/journey/ratingResult';
  import EndgameProgress from '$lib/components/journey/EndgameProgress.svelte';
  import ResultCard from '$lib/components/journey/ResultCard.svelte';
  import SessionPlayer from '$lib/components/session/SessionPlayer.svelte';
  import type { SessionPosition } from '$lib/components/session/types';
  import type { SkillEvidence } from '$lib/journey/mastery';
  import { LEVEL_DISCLAIMER, skillById, type LevelId } from '$lib/levels';
  import type { ExamPositionResult } from '$lib/exam';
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
  let tierTabs: HTMLElement | null = null;
  let showTierHint = false;
  let tierTouchStartX: number | null = null;
  let canScrollTierLeft = false;
  let canScrollTierRight = true;
  let lastCenteredTier: number | null = null;
  let pathView = false;
  let landed = false;

  // The rating test's result, overlaid on load when the URL carries
  // ?result=<examId> (the rating test redirects here when it finishes).
  let resultExamId: string | null = null;
  let resultExam: { positions: { skillId: string }[]; results: (ExamPositionResult | null)[]; rating: number | null } | null = null;
  let showResultCard = false;
  let resultCardTracked = false;
  let resultCardShownAt = 0;
  let resultCardExitTracked = false;
  let postCloseAwaitingEngagement = false;
  let correctionStarting = false;
  let correctionError = '';
  let correctionSessionId: string | null = null;
  let correctionPositions: SessionPosition[] = [];
  let correctionResults: (ExamPositionResult | null)[] = [];
  let correctionOutcome: 'solved' | 'missed' | null = null;

  const TIER_HINT_KEY = 'cc-tier-swipe-hint-seen';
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

  const HOOKS: Record<string, string> = {
    'queen-mate': 'Box in the king with your queen, bring up your king, and avoid stalemate.',
    'rook-mate': 'Cut off the king, bring yours closer, and finish with the waiting move.',
    'ladder-mates': 'Coordinate two heavy pieces to sweep the king safely to the edge.',
    square: 'See the pawn’s square instantly and know whether the king can catch it.',
    opposition: 'Use the opposition to force the enemy king aside and break through.',
    'passed-pawns': 'Create a passed pawn, then judge when to push and when your king must lead.',
    'pawn-race': 'Count every tempo and spot whether promotion arrives with check.',
    'kp-draws': 'Hold pawn-down endings with the right king position and key exceptions.',
    'king-manoeuvres': 'Outflank, shoulder and triangulate to put the enemy king in zugzwang.',
    'pawn-play': 'Break locked structures, create decoys and find Réti’s two-purpose king route.',
    'queen-vs-pawn': 'Stop a near-promotion pawn with checks, pins and a patient king approach.',
    lucena: 'Build the bridge to escape side checks and promote your pawn.',
    philidor: 'Hold the third rank, then switch to checks from behind at the right moment.',
    'rook-activity': 'Keep your rook active and place it behind passed pawns.',
    'corresponding-squares': 'Match the enemy king’s squares to preserve the zugzwang.',
    'queen-vs-pawn-draws': 'Recognise the rook- and bishop-pawn stalemate tricks—and when they fail.',
    'bn-mate': 'Drive the king into a bishop-coloured corner without losing coordination.',
    vancura: 'Attack the pawn from the side and use the short-side defence.',
    'queen-vs-rook': 'Use triangles, skewers and forks to separate the rook from its king.',
  };

  // Multi-example lessons part-way through: `${courseId}.${lineId}` → examples done.
  let examplesInProgress: Record<string, number> = {};

  function readLocal() {
    completed = readCompletedLessonKeys();
    examplesInProgress = readExamplesInProgress();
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
  // Premium: keep their own-game positions fresh. Does nothing until the last
  // scan is AUTO_RESCAN_DAYS old; runs on their device, in the background.
  let rescanStarted = false;
  $: if (!rescanStarted && $currentUser && hasPremium) { rescanStarted = true; void autoRescan(); }
  $: canOpenLesson = (key: string) => hasPremium || !!data.lessonInfo[key]?.isFree;
  let journey: Journey = buildJourney({ completedLessons: completed, resumeHref, evidence, exams, focusLevel });
  $: journey = buildJourney({ completedLessons: completed, resumeHref, evidence, exams, focusLevel, canOpenLesson });
  // Where the player actually is: the level of their next step. Tabs follow it
  // as progress loads, until the player picks a tab themselves.
  $: currentLevel = Math.max(1000, Math.min(journey.next.kind === 'graduated' ? journey.focusLevel : journey.next.levelId, 2000));
  let pickedTier = false;
  $: if (!pickedTier) selectedLevel = currentLevel;
  $: selectedChapter = journey.chapters.find((chapter) => chapter.level.id === selectedLevel) ?? null;
  // In path view every tier with content shows at once, in TIERS order; everyone
  // else still sees only their selected tab's chapter.
  $: shownChapters = pathView
    ? TIERS.map((tier) => journey.chapters.find((chapter) => chapter.level.id === tier.id)).filter(
        (chapter): chapter is JourneyChapter => !!chapter && chapter.hasContent,
      )
    : selectedChapter?.hasContent
      ? [selectedChapter]
      : [];
  $: recommendedSkillId = resultSummary?.recommendedSkill?.id ?? ('skillId' in journey.next ? journey.next.skillId : null);
  // Returning players get a "pick up where you left off" strip instead of the full pitch.
  $: hasProgress = completed.size > 0 || evidence.length > 0 || exams.size > 0 || !!resumeHref;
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

  function describeNext(j: Journey): { title: string; level: string; href: string; boss: boolean; review: boolean } | null {
    const next = j.next;
    if (next.kind === 'graduated') return null;
    const chapter = j.chapters.find((c) => c.level.id === next.levelId);
    if (!chapter) return null;
    const level = `${chapter.level.label} Elo`;
    if (next.kind === 'rating') return { title: 'Endgame Rating Test', level, href: next.href, boss: true, review: false };
    const skill = chapter.skills.find((s) => s.id === next.skillId);
    return skill ? { title: skill.name, level, href: next.href, boss: false, review: next.kind === 'review' } : null;
  }

  // The rating test redirects here with ?result=<examId> when it finishes.
  // Held back until the server's progress (which already includes this very
  // test) has loaded, so the card's number can never disagree with the
  // dashboard behind it.
  $: resultRating = resultExam && progressReady ? combinedTestRating(tests)?.rating ?? resultExam.rating : null;
  $: resultSummary = resultExam && progressReady
    ? summarizeRatingTest({ positions: resultExam.positions, results: resultExam.results, rating: resultRating })
    : null;
  // The result id is only a reference. The lesson API verifies exam ownership,
  // completion and that this exact skill was missed before serving a normally
  // Premium lesson as the visitor's one personalized sample.
  $: resultLessonHref = resultSummary && resultExamId
    ? `${resultSummary.recommendedHref}${resultSummary.recommendedHref.includes('?') ? '&' : '?'}result=${encodeURIComponent(resultExamId)}&from=rating_result${correctionOutcome ? `&outcome=${correctionOutcome}` : ''}`
    : resultSummary?.recommendedHref ?? '/?path=1';
  $: if (showResultCard && resultSummary && !resultCardTracked) {
    resultCardTracked = true;
    resultCardShownAt = performance.now();
    resultCardExitTracked = false;
    track('result_card_shown', { rating: resultRating, tier: resultSummary.recommendedTier?.id ?? null, skill: resultSummary.recommendedSkill?.id ?? null });
    countStep('result_card_shown');
  }
  // The dashboard's "Up next" agrees with the card: the same diagnosed
  // lesson and result-based sample access, so closing the card cannot send
  // the player somewhere unrelated or into a surprise paywall.
  $: upNext = resultSummary
    ? { title: resultSummary.recommendedSkill?.name ?? 'Continue', level: `${resultSummary.recommendedTier?.label ?? ''} Elo`, href: resultLessonHref, boss: false, review: false }
    : describeNext(journey);

  async function loadResult(examId: string) {
    resultExamId = examId;
    resultCardTracked = false;
    const response = await authedFetch(`/api/levels/exam/${examId}`, { cache: 'no-store' }).catch(() => null);
    if (!response?.ok) return;
    const body = await response.json() as { positions: { skillId: string }[]; results: (ExamPositionResult | null)[]; finished: boolean; rating: number | null };
    if (!body.finished) return; // an unfinished or unknown session: nothing to show
    resultExam = { positions: body.positions, results: body.results, rating: body.rating };
    correctionOutcome = null;
    correctionError = '';
    showResultCard = true;
  }

  function syncResultParam() {
    const id = new URLSearchParams(location.search).get('result');
    if (id && id !== resultExamId) void loadResult(id);
  }

  function removeResultParam() {
    const url = new URL(location.href);
    url.searchParams.delete('result');
    history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }

  function finishResultCardPath() {
    if (resultCardExitTracked || !resultCardShownAt) return;
    resultCardExitTracked = true;
    const seconds = (performance.now() - resultCardShownAt) / 1000;
    countStep(seconds < 3 ? 'result_card_dwell_lt3' : seconds < 10 ? 'result_card_dwell_3_10' : seconds < 30 ? 'result_card_dwell_10_30' : 'result_card_dwell_30_plus');
  }

  function abandonResultCard() {
    if (!showResultCard || resultCardExitTracked || correctionOutcome) return;
    finishResultCardPath();
    countStep('result_card_abandoned');
  }

  function closeResultCard() {
    finishResultCardPath();
    const tier = resultSummary?.recommendedTier;
    track('result_card_closed', { rating: resultRating, tier: tier?.id ?? null, skill: resultSummary?.recommendedSkill?.id ?? null });
    countStep('result_card_closed');
    showResultCard = false;
    postCloseAwaitingEngagement = true;
    removeResultParam();
    if (tier) {
      pickedTier = true;
      selectedLevel = tier.id;
      void tick().then(() => document.querySelector('.tier-picker')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }

  function clickResultLesson() {
    finishResultCardPath();
    const tier = resultSummary?.recommendedTier;
    if (tier) void updateJourneyProfile({ startLevel: tier.id, focusLevel: tier.id }, !!$currentUser);
    track('result_card_lesson_clicked', { rating: resultRating, tier: tier?.id ?? null, skill: resultSummary?.recommendedSkill?.id ?? null });
    countStepOnce('result_card_lesson_clicked');
  }

  // Leaving without an account: the free sign-up keeps this result and sends
  // the retest reminder a week later (the account's retest email).
  function remindByEmail() {
    countStep('result_card_remind_clicked');
    track('result_card_remind_clicked', { rating: resultRating });
    setAuthReturnPath('/');
    closeResultCard();
    showSignInModal('rating-save');
  }

  async function startCorrection() {
    const index = resultSummary?.correctionIndex;
    if (correctionStarting || !resultExamId || index === null || index === undefined) return;
    correctionStarting = true;
    correctionError = '';
    finishResultCardPath();
    countStepOnce('result_card_retry_clicked');
    track('result_card_retry_clicked', { rating: resultRating, skill: resultSummary?.recommendedSkill?.id ?? null, index });
    const response = await authedFetch(`/api/levels/exam/${resultExamId}/correction`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ index }),
    }).catch(() => null);
    correctionStarting = false;
    if (!response?.ok) {
      correctionError = 'That position couldn’t be prepared just now. Please try again.';
      track('result_card_retry_failed', { status: response?.status ?? 0 });
      return;
    }
    const body = await response.json() as { sessionId: string; positions: SessionPosition[] };
    correctionSessionId = body.sessionId;
    correctionPositions = body.positions;
    correctionResults = body.positions.map(() => null);
    showResultCard = false;
  }

  function finishCorrection(event: CustomEvent<{ results: (ExamPositionResult | null)[] }>) {
    correctionResults = event.detail.results;
    correctionOutcome = event.detail.results.some((result) => result?.passed) ? 'solved' : 'missed';
    countStepOnce(correctionOutcome === 'solved' ? 'result_correction_solved' : 'result_correction_missed');
    track('result_correction_finished', { outcome: correctionOutcome, skill: resultSummary?.recommendedSkill?.id ?? null });
    correctionSessionId = null;
    showResultCard = true;
  }

  function cancelCorrection() {
    correctionSessionId = null;
    showResultCard = true;
  }

  function correctionUnavailable() {
    correctionError = 'That position stopped loading. Please try again.';
    cancelCorrection();
  }

  function trackPostCloseEngagement(event: MouseEvent) {
    if (!postCloseAwaitingEngagement) return;
    const target = event.target as Element | null;
    if (!target?.closest('main a, main button')) return;
    postCloseAwaitingEngagement = false;
    countStep('result_card_post_close_engaged');
  }

  // Reactive so the tabs update when progress finishes loading: a plain
  // function the template calls doesn't re-run when `journey` changes.
  $: tierCleared = (id: number) => !!journey.chapters.find((chapter) => chapter.level.id === id)?.cleared;

  function selectTier(id: number) {
    pickedTier = true;
    selectedLevel = id;
    history.replaceState(null, '', `#chapter-${id}`);
    track('journey_level_jump', { level: id });
    if (pathView) document.getElementById(`chapter-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function updateTierScrollEdges() {
    if (!tierTabs) return;
    canScrollTierLeft = tierTabs.scrollLeft > 4;
    canScrollTierRight = tierTabs.scrollLeft + tierTabs.clientWidth < tierTabs.scrollWidth - 4;
  }

  function centerSelectedTier(behavior: ScrollBehavior = 'smooth') {
    if (!tierTabs || selectedLevel === null) return;
    tierTabs.querySelector<HTMLElement>(`[data-tier="${selectedLevel}"]`)?.scrollIntoView({ behavior, block: 'nearest', inline: 'center' });
    window.setTimeout(updateTierScrollEdges, behavior === 'smooth' ? 350 : 0);
  }

  function dismissTierHint() {
    if (!showTierHint) return;
    showTierHint = false;
    localStorage.setItem(TIER_HINT_KEY, '1');
  }

  function beginTierSwipe(event: TouchEvent) {
    tierTouchStartX = event.touches[0]?.clientX ?? null;
  }

  function continueTierSwipe(event: TouchEvent) {
    const currentX = event.touches[0]?.clientX;
    if (tierTouchStartX !== null && currentX !== undefined && Math.abs(currentX - tierTouchStartX) > 8) dismissTierHint();
  }

  $: if (tierTabs && selectedLevel !== null && selectedLevel !== lastCenteredTier) {
    lastCenteredTier = selectedLevel;
    void tick().then(() => centerSelectedTier(pickedTier ? 'smooth' : 'auto'));
  }

  // Path view lands the player on their own tier (or the hash tier, if given)
  // once progress has loaded, so the panel above can't push it out of place.
  // A slow server still lands them after a short wait.
  let landTimeout = false;
  $: if (pathView && !landed && profileLoaded && (progressReady || landTimeout)) {
    landed = true;
    void landInPathView();
  }
  // Same route, so the flag must follow the URL: leaving /?path=1 for / goes back to tabs.
  afterNavigate(() => {
    const next = isPathView(location.search);
    if (next !== pathView) { pathView = next; landed = false; }
    syncResultParam();
  });

  // In path view the sticky tier bar follows the tier being read.
  function spyTiers() {
    if (!pathView || !landed) return;
    const line = 140;
    let inView: number | null = null;
    for (const tier of TIERS) {
      const top = document.getElementById(`chapter-${tier.id}`)?.getBoundingClientRect().top;
      if (top !== undefined && top <= line) inView = tier.id;
    }
    if (inView !== null && inView !== selectedLevel) { pickedTier = true; selectedLevel = inView; }
  }

  async function landInPathView() {
    await tick();
    const hash = Number(location.hash.match(/chapter-(\d+)/)?.[1]);
    const target = TIERS.some((tier) => tier.id === hash) ? hash : currentLevel;
    document.getElementById(`chapter-${target}`)?.scrollIntoView({ behavior: 'auto', block: 'start' });
    track('journey_path_viewed', { tier: currentLevel });
  }

  /** Every lesson in the skill finished; what's left is proving it. */
  const lessonsComplete = (skill: JourneySkill) => skill.status.lessonsTotal > 0 && skill.status.lessonsDone >= skill.status.lessonsTotal;

  /** Skills in a tier that are fully finished (lessons and Mastery Test), for the tier tabs. */
  $: tierProgress = (id: number) => {
    const skills = journey.chapters.find((c) => c.level.id === id)?.skills ?? [];
    return { done: skills.filter((skill) => isMastered(skill)).length, total: skills.length };
  };

  /** The lesson this card opens, and how far through its examples the player is. */
  function openLessonProgress(skill: JourneySkill): { done: number; total: number } | null {
    const key = lessonKeyFromHref(skill.href);
    const total = key ? data.lessonInfo[key]?.examples ?? 0 : 0;
    const done = key ? examplesInProgress[key] ?? 0 : 0;
    return total > 1 && done > 0 && done < total ? { done, total } : null;
  }

  /** A Premium lesson a free player can still try: its first example is free. */
  function hasPreview(skill: JourneySkill) {
    const lesson = skill.lessons.find((candidate) => !candidate.done) ?? skill.lessons[0];
    return !!lesson && (data.lessonInfo[`${lesson.courseId}.${lesson.lessonId}`]?.examples ?? 0) > 1;
  }

  /** Premium-only for this player, but with a free first example. */
  function isPreview(skill: JourneySkill) {
    return skill.premiumOnly && $tierState.loaded && !hasPremium && hasPreview(skill);
  }

  function actionFor(skill: JourneySkill) {
    if (isPreview(skill)) {
      const progress = openLessonProgress(skill);
      return progress ? `Example ${progress.done + 1} of ${progress.total} · Premium →` : 'Try the first example free →';
    }
    if (isProGate(skill)) return 'Unlock with Premium →';
    const progress = openLessonProgress(skill);
    if (progress && !isMastered(skill)) return `Continue · example ${progress.done + 1} of ${progress.total} →`;
    if (skill.status.state === 'needs_review') return 'Review now →';
    const mastered = isMastered(skill);
    if (mastered) return 'Practise again →';
    if (skill.status.state === 'not_started' && masteredPositions(skill) === 0) return 'Start course →';
    return 'Continue →';
  }

  function isMastered(skill: JourneySkill) {
    return skill.status.state === 'mastered' || skill.status.state === 'needs_review';
  }

  function isProGate(skill: JourneySkill) {
    return skill.premiumOnly && $tierState.loaded && !hasPremium && !hasPreview(skill);
  }

  function activateSkill(event: MouseEvent, skill: JourneySkill) {
    track('journey_skill_opened', { skill: skill.id, level: skill.levelId, state: skill.status.state });
    if (!isProGate(skill)) return;
    event.preventDefault();
    showFeaturePaywall('premium_lesson');
  }

  function openPersonalTraining() {
    countStep('premium_offer_clicked');
    track('premium_offer_clicked', { source: 'journey_personal_games' });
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
    pathView = isPathView(location.search);
    syncResultParam();
    const landTimer = window.setTimeout(() => { landTimeout = true; }, 1500);
    showTierHint = localStorage.getItem(TIER_HINT_KEY) !== '1';
    const hash = Number(location.hash.match(/chapter-(\d+)/)?.[1]);
    if (TIERS.some((tier) => tier.id === hash)) { pickedTier = true; selectedLevel = hash; }
    const resync = () => readLocal();
    const pagehide = () => abandonResultCard();
    const click = (event: MouseEvent) => trackPostCloseEngagement(event);
    window.addEventListener('cc-progress-synced', resync);
    window.addEventListener('storage', resync);
    window.addEventListener('pagehide', pagehide);
    document.addEventListener('click', click, true);
    track('journey_viewed', {});
    return () => {
      window.clearTimeout(landTimer);
      window.removeEventListener('cc-progress-synced', resync);
      window.removeEventListener('storage', resync);
      window.removeEventListener('pagehide', pagehide);
      document.removeEventListener('click', click, true);
    };
  });
</script>

<svelte:window on:scroll|passive={spyTiers} />
<svelte:head><title>Chess Endgame Lessons and Rating Test — ConvertChess</title><meta name="description" content="Learn the chess endgames that decide games, move by move, then take the 10-position Endgame Rating Test to find your endgame Elo." /></svelte:head>

{#if showResultCard && resultSummary}
  <ResultCard
    rating={resultRating}
    solved={resultSummary.solved}
    total={resultSummary.total}
    lessonLabel={resultSummary.recommendedSkill?.name ?? 'next'}
    lessonHref={resultLessonHref}
    canRetry={resultSummary.correctionIndex !== null}
    retrying={correctionStarting}
    retryError={correctionError}
    {correctionOutcome}
    on:close={closeResultCard}
    on:lessonclick={clickResultLesson}
    on:retryclick={startCorrection}
    on:remind={remindByEmail}
    guest={!$authLoading && !$currentUser}
  />
{/if}

{#if correctionSessionId}
  <div class="correction-overlay">
    <button type="button" class="correction-back" on:click={cancelCorrection}>← Back to result</button>
    <SessionPlayer
      sessionId={correctionSessionId}
      bind:positions={correctionPositions}
      bind:results={correctionResults}
      total={1}
      title="Fix one you missed"
      showScore={false}
      on:done={finishCorrection}
      on:unavailable={correctionUnavailable}
    />
  </div>
{/if}

<Navbar showStreakAndProfile={true} sticky />

<main class="journey">
  <!-- Everyone sees what the site is; returning players also get their next step. -->
  <header class="hero" class:compact={showProgress}>
    <h1>Master Chess Endgames</h1>
    <p>Find out which endgames you throw away, learn the technique move by move, and prove it against an engine that fights back. From basic checkmates to 2000+ rook endings.</p>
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

  <div class="tier-picker" class:path={pathView} class:canScrollTierLeft class:canScrollTierRight>
    {#if showTierHint}<p class="tier-swipe-hint"><span>Tap a tier</span><i aria-hidden="true">·</i> Swipe to explore <b aria-hidden="true">→</b></p>{/if}
    <nav bind:this={tierTabs} class="tier-tabs" id={pathView ? undefined : `chapter-${selectedLevel}`} aria-label="Endgame Elo tiers" on:scroll={updateTierScrollEdges} on:touchstart={beginTierSwipe} on:touchmove={continueTierSwipe}>
      {#each TIERS as tier, index (tier.id)}
        {@const cleared = tierCleared(tier.id)}
        {#if index > 0}<span class="rung" class:lit={tierCleared(TIERS[index - 1].id)} aria-hidden="true"></span>{/if}
        {@const progress = tierProgress(tier.id)}
        <button type="button" data-tier={tier.id} class:selected={tier.id === selectedLevel} class:cleared aria-pressed={tier.id === selectedLevel} on:click={() => selectTier(tier.id)}>
          {#if cleared}<Icon name="check" size={13} tone="inherit" glow={false} label="Cleared" />{:else if tier.id === currentLevel}<span class="focus-dot" title="You are here"></span>{/if}
          {tier.label}
          {#if !cleared && progress.done > 0}<span class="tier-count" aria-label={`${progress.done} of ${progress.total} done`}>{progress.done}/{progress.total}</span>{/if}
        </button>
      {/each}
    </nav>
  </div>

  {#if !showProgress}
    <section class="product-loop" aria-label="How ConvertChess training works">
      <span><b>1</b><span><strong>Learn it</strong><small>Move-by-move lessons</small></span></span>
      <i aria-hidden="true">→</i>
      <span><b>2</b><span><strong>Prove it</strong><small>Versus perfect defence</small></span></span>
      <i aria-hidden="true">→</i>
      <span><b>3</b><span><strong>Keep it</strong><small>Fresh practice in Arcade</small></span></span>
    </section>
  {/if}

  {#if !showProgress && !hasPremium}
    <section class="personal-training" aria-labelledby="personal-training-title">
      <div class="personal-copy">
        <span>Built from your games</span>
        <h2 id="personal-training-title">Turn the endgames you let slip into rounds you can win back.</h2>
        <p>Connect a public Chess.com or Lichess username. ConvertChess finds the turning point, then gives you the position again against an engine that fights back.</p>
        <a href="/pricing?from=personal-games#personal-training" on:click={openPersonalTraining}>See personal training →</a>
      </div>
      <ol class="personal-steps">
        <li><b>1</b><span><strong>Find the turning point</strong><small>Where a win or draw slipped</small></span></li>
        <li><b>2</b><span><strong>Learn what changed</strong><small>The technique the position needed</small></span></li>
        <li><b>3</b><span><strong>Play it again</strong><small>Win back the result yourself</small></span></li>
      </ol>
    </section>
  {/if}

  {#each shownChapters as chapter (chapter.level.id)}
    <div class="tier-block" class:path={pathView} class:here={pathView && chapter.level.id === currentLevel} id={pathView ? `chapter-${chapter.level.id}` : undefined}>
      {#if pathView}<h2 class="tier-head"><span>{TIERS.find((tier) => tier.id === chapter.level.id)?.label}</span> <small>{chapter.level.name}</small>{#if chapter.level.id === currentLevel}<em class="here-pill">You're here</em>{/if}</h2>{/if}
      <section class="lesson-grid" aria-label={`${chapter.level.name} lessons`}>
        {#each chapter.skills as skill (skill.id)}
          {@const info = lessonInfo(skill)}
          {@const mastered = isMastered(skill)}
          {@const reviewDue = skill.status.state === 'needs_review'}
          {@const current = !mastered && skill.id === recommendedSkillId}
          <a class="lesson-card" class:mastered class:review-due={reviewDue} class:current class:pro-card={isProGate(skill)} href={lessonsComplete(skill) ? skill.lessons[0]?.href ?? skill.href : skill.href} on:click={(event) => activateSkill(event, skill)}>
            <span class="mini-board">{#if info}<MiniBoard fen={info.fen} orientation={info.orientation} size={176} />{:else}<span class="board-fallback">♟</span>{/if}</span>
            <span class="lesson-info">
              <span class="lesson-title-row">
                <strong>{skill.name}</strong>
                <span class="badges">
                  {#if reviewDue}<em class="review-badge"><Icon name="flame" size={12} />Review due</em>{:else if mastered}<em class="mastered-badge"><Icon name="badge" size={12} />Mastered</em>{:else if lessonsComplete(skill)}<em class="practice-badge">Practice left</em>{:else if current}<em class="up-next"><Icon name="flame" size={12} />Up next</em>{/if}
                  {#if isProGate(skill) || isPreview(skill)}<em class="pro">PRO</em>{/if}
                </span>
              </span>
              <span class="hook">{HOOKS[skill.id] ?? chapter.level.tagline}</span>
              <span class="smooth-track" role="img" aria-label={`Lessons ${skill.status.lessonsDone} of ${skill.status.lessonsTotal}; Mastery Test ${masteredPositions(skill)} of 3`}><i class:complete={mastered} class="progress-fill" style:width={`${lessonWidth(skill)}%`}></i><i class="practice-fill" style:width={`${practiceWidth(skill)}%`}></i></span>
              <span class="card-action">{actionFor(skill)}</span>
            </span>
          </a>
        {/each}
      </section>
    </div>
  {:else}
    {#if !pathView}<section class="coming-soon"><span>♔</span><h2>This tier is being built.</h2><p>Every position is checked before it joins the journey.</p></section>{/if}
  {/each}

  {#if serverLoaded && serverPartial}<p class="warn" role="status">Some live progress could not load. Refresh to try again.</p>{/if}
  <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
</main>
<Footer />

<style>
  :global(body){background:#090a08}
  /* Above the consent banner (600), which would hide the way back on phones. */
  .correction-overlay{position:fixed;inset:0;z-index:650;box-sizing:border-box;overflow:auto;padding:18px;background:#090a08;color:#eeeae3;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .correction-back{display:block;margin:0 auto 14px;padding:9px 13px;border:1px solid #343630;border-radius:10px;background:#171814;color:#c7c9c2;font:inherit;font-size:.8rem;font-weight:800;cursor:pointer}
  .correction-back:hover{border-color:#55594f;color:#fff}
  .journey{width:min(1152px,calc(100% - 48px));margin:0 auto;padding:46px 0 80px;color:#eeeae3;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .hero{max-width:850px;margin:0 auto 30px;text-align:center}.hero h1{margin:0;color:#fff;font-size:clamp(2.35rem,5vw,3.35rem);font-weight:950;letter-spacing:-.05em;line-height:1.03}.hero p{margin:12px auto 0;color:#a1a1aa;font-size:1.06rem;line-height:1.55}
  .hero p{max-width:640px}.hero.compact{display:flex;flex-direction:column;align-items:center;margin-bottom:26px}.hero.compact h1{font-size:clamp(2rem,4vw,2.7rem)}.hero.compact .continue{margin-top:20px}
  .continue{display:flex;align-items:center;gap:14px;width:min(560px,100%);padding:12px 14px 12px 12px;border:1px solid rgba(68,204,68,.45);border-radius:16px;background:linear-gradient(135deg,rgba(68,204,68,.12),rgba(24,24,27,.85));color:inherit;text-align:left;text-decoration:none;box-shadow:0 0 24px rgba(68,204,68,.08);transition:border-color .18s,transform .18s}
  .continue:hover{transform:translateY(-1px);border-color:rgba(68,204,68,.75)}
  .continue-icon{display:grid;width:44px;height:44px;flex:none;place-items:center;border-radius:12px;background:#10140f}
  .continue-copy{display:flex;min-width:0;flex:1;flex-direction:column}.continue-copy small{color:#9a978f;font-size:.7rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase}.continue-copy strong{overflow:hidden;color:#fff;font-size:1.05rem;text-overflow:ellipsis;white-space:nowrap}
  .continue-cta{flex:none;padding:9px 14px;border-radius:10px;background:#44cc44;color:#0a1f0a;font-size:.8rem;font-weight:900}
  .product-loop{display:flex;align-items:center;justify-content:center;gap:16px;width:min(760px,100%);margin:-10px auto 24px;padding:13px 18px;border:1px solid #242621;border-radius:16px;background:#11120f}
  .product-loop>span{display:flex;align-items:center;gap:9px;min-width:0}.product-loop b{display:grid;width:26px;height:26px;flex:none;place-items:center;border-radius:50%;background:#17331b;color:#6de579;font-size:.72rem}.product-loop>span>span{display:flex;min-width:0;flex-direction:column}.product-loop strong{color:#eeeae3;font-size:.82rem}.product-loop small{color:#858980;font-size:.68rem;white-space:nowrap}.product-loop i{color:#3f463b;font-style:normal}
  .personal-training{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(280px,.65fr);gap:28px;align-items:center;margin:0 0 28px;padding:24px 26px;border:1px solid rgba(240,202,97,.3);border-radius:18px;background:radial-gradient(circle at 10% 0,rgba(240,202,97,.09),transparent 42%),#11120f}
  .personal-copy>span{color:#f0ca61;font-size:.68rem;font-weight:900;letter-spacing:.11em;text-transform:uppercase}.personal-copy h2{max-width:680px;margin:6px 0 8px;color:#fff;font-size:clamp(1.35rem,2.6vw,2rem);line-height:1.12;letter-spacing:-.025em}.personal-copy p{max-width:680px;margin:0;color:#a1a1aa;font-size:.9rem;line-height:1.55}.personal-copy a{display:inline-flex;margin-top:14px;color:#f0ca61;font-size:.84rem;font-weight:900;text-decoration:none}.personal-copy a:hover{text-decoration:underline;text-underline-offset:3px}
  .personal-steps{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none}.personal-steps li{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #2b2c27;border-radius:12px;background:rgba(9,10,8,.65)}.personal-steps b{display:grid;width:25px;height:25px;flex:none;place-items:center;border-radius:50%;background:#2b2515;color:#f0ca61;font-size:.7rem}.personal-steps span{display:flex;min-width:0;flex-direction:column}.personal-steps strong{color:#eeeae3;font-size:.78rem}.personal-steps small{color:#858980;font-size:.66rem}
  .tier-picker{position:relative;margin:0 0 26px;scroll-margin-top:74px}.tier-swipe-hint{display:none}
  .tier-tabs{display:flex;width:max-content;max-width:100%;align-items:center;margin:0 auto;overflow-x:auto;padding:4px;border:1px solid #27272a;border-radius:999px;background:#131411;scrollbar-width:none}.tier-tabs::-webkit-scrollbar{display:none}
  .tier-tabs button{display:inline-flex;flex:none;align-items:center;gap:6px;padding:8px 14px;border:0;border-radius:999px;background:transparent;color:#a1a1aa;font:inherit;font-size:.78rem;font-weight:800;white-space:nowrap;cursor:pointer;transition:color .15s,background .15s}
  .tier-tabs button:hover{color:#fff}.tier-tabs button.cleared{color:#7fdc84}.tier-tabs button.selected{background:#44cc44;color:#0a1f0a}
  .rung{width:10px;height:2px;flex:none;border-radius:2px;background:#2c2d29}.rung.lit{background:#44cc44;box-shadow:0 0 6px rgba(68,204,68,.6)}
  .focus-dot{width:7px;height:7px;border-radius:50%;background:#44cc44;box-shadow:0 0 6px #44cc44}.selected .focus-dot{background:#0a1f0a;box-shadow:none}
  .tier-block.path{margin:0 0 34px;scroll-margin-top:124px}.tier-picker.path{position:sticky;top:58px;z-index:5;padding:8px 0;background:#090a08}
  .tier-head{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:0 0 14px;color:#fff;font-size:1.15rem;font-weight:900}
  .tier-head span,.here-pill{white-space:nowrap}.tier-head small{color:#858980;font-size:.8rem;font-weight:700}
  .here-pill{padding:4px 10px;border-radius:999px;background:#44cc44;color:#0a1f0a;font-size:.68rem;font-style:normal;font-weight:900}
  .tier-block.here .tier-head span{color:#6de579}
  .lesson-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
  .lesson-card{display:grid;min-height:204px;grid-template-columns:176px minmax(0,1fr);gap:16px;padding:14px;overflow:hidden;border:1px solid #292a27;border-radius:16px;background:rgba(24,24,27,.8);color:inherit;text-decoration:none;transition:border-color .18s,background .18s,transform .18s;cursor:pointer}
  .lesson-card:hover{transform:translateY(-2px);border-color:#3f3f46;background:#18181b}.lesson-card.current{border-color:rgba(68,204,68,.6);box-shadow:0 0 0 1px rgba(68,204,68,.16),0 0 28px rgba(68,204,68,.07)}.lesson-card.review-due{border-color:rgba(245,158,11,.42);box-shadow:0 0 24px rgba(245,158,11,.05)}
  .lesson-card.pro-card{border-color:rgba(240,202,97,.35);background:linear-gradient(160deg,rgba(240,202,97,.07),rgba(24,24,27,.85))}.lesson-card.pro-card:hover{border-color:rgba(240,202,97,.6)}
  .mini-board{position:relative;display:block;width:176px;height:176px;flex:none;overflow:hidden;border-radius:8px;background:#0b0c0a;box-shadow:0 8px 22px rgba(0,0,0,.3)}.mini-board :global(.mini-board){width:176px!important;height:176px!important;border-radius:8px!important}.board-fallback{display:grid;width:100%;height:100%;place-items:center;color:#777;font-size:2rem}
  .lesson-info{display:flex;min-width:0;flex-direction:column;padding:2px 0}.lesson-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.lesson-title-row>strong{color:#fff;font-size:1.2rem;line-height:1.22;letter-spacing:-.01em}
  .badges{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}.badges em{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:999px;font-size:.66rem;font-style:normal;font-weight:850;white-space:nowrap}
  .mastered-badge{background:#132a19;color:#7fdc84}.review-badge,.practice-badge{background:#2d2008;color:#f8b84a}.tier-count{padding:1px 6px;border-radius:999px;background:rgba(68,204,68,.14);color:#8ce88f;font-size:.66rem;font-weight:850}.selected .tier-count{background:rgba(10,31,10,.18);color:#0a1f0a}.find-level{margin:22px auto 0}.up-next{background:#132a19;color:#8ce88f}.badges .pro{background:#2b2412;color:#f0ca61;letter-spacing:.06em}
  .hook{display:-webkit-box;margin-top:6px;overflow:hidden;color:#a1a1aa;font-size:.83rem;line-height:1.45;line-clamp:4;-webkit-box-orient:vertical;-webkit-line-clamp:4}
  .smooth-track{position:relative;display:block;height:8px;margin-top:auto;overflow:hidden;border-radius:999px;background:#27272a}.smooth-track i{position:absolute;top:0;bottom:0;left:0;border-radius:999px}
  .progress-fill{background:#44cc44;box-shadow:0 0 8px rgba(68,204,68,.5)}.progress-fill.complete{background:#5ee36a}.practice-fill{background:#f59e0b;box-shadow:0 0 8px rgba(245,158,11,.45)}
  .card-action{margin-top:10px;color:#d4d4d8;font-size:.8rem;font-weight:750;transition:color .15s}.lesson-card:hover .card-action{color:#fff}.lesson-card.pro-card .card-action{color:#f0ca61}
  .coming-soon{display:flex;flex-direction:column;align-items:center;padding:60px 20px;border:1px dashed #363830;border-radius:18px;text-align:center}.coming-soon span{font-size:3rem;color:#777}.coming-soon h2{margin:10px 0 5px}.coming-soon p{margin:0;color:#858980}.warn,.disclaimer{margin:30px auto 0;color:#74776f;font-size:.7rem;text-align:center}.warn{color:#d5b550}.disclaimer{max-width:70ch}
  @media(max-width:980px){.lesson-grid{grid-template-columns:1fr}.personal-training{grid-template-columns:1fr}.personal-steps{display:grid;grid-template-columns:repeat(3,1fr)}}
  @media(max-width:640px){.tier-picker{scroll-margin-top:64px}.tier-picker.path{top:48px}.tier-block.path{scroll-margin-top:112px}}
  @media(max-width:560px){.journey{width:min(100% - 32px,1152px);padding:24px 0 48px}.hero{margin-bottom:22px}.hero h1{font-size:2.1rem}.hero p{font-size:.94rem}.continue{flex-wrap:wrap}.continue-cta{width:100%;padding:10px 14px;text-align:center}.product-loop{display:grid;grid-template-columns:1fr;padding:12px 14px;gap:8px;text-align:left}.product-loop>span{width:100%}.product-loop i{display:none}.product-loop small{white-space:normal}.personal-training{padding:18px 16px}.personal-steps{display:flex}.tier-picker{margin:0 -16px 22px}.tier-swipe-hint{display:flex;align-items:center;justify-content:flex-end;gap:5px;margin:0 16px 7px;color:#8f9189;font-size:.68rem;font-style:normal;font-weight:750;letter-spacing:.02em}.tier-swipe-hint span{color:#d6d8d1}.tier-swipe-hint i{font-style:normal;color:#555850}.tier-swipe-hint b{color:#65dc70;font-size:.82rem;animation:tier-nudge 1.4s ease-in-out infinite}.tier-picker::before,.tier-picker::after{content:'';position:absolute;z-index:2;bottom:0;width:42px;height:47px;pointer-events:none;opacity:0;transition:opacity .15s}.tier-picker::before{left:0;background:linear-gradient(90deg,#0a0a09 12%,transparent)}.tier-picker::after{right:0;background:linear-gradient(270deg,#0a0a09 12%,transparent)}.tier-picker.canScrollTierLeft::before,.tier-picker.canScrollTierRight::after{opacity:1}.tier-tabs{box-sizing:border-box;width:100%;max-width:none;margin:0;padding:4px 48px 4px 12px;border-radius:0;border-left:0;border-right:0;scroll-padding-inline:48px;scroll-snap-type:x proximity;overscroll-behavior-inline:contain;-webkit-overflow-scrolling:touch}.tier-tabs button{min-height:36px;padding:8px 14px;border:1px solid #30322d;background:#1a1b17;scroll-snap-align:center}.tier-tabs button.selected{border-color:#44cc44;box-shadow:0 0 0 1px rgba(68,204,68,.18)}.lesson-grid{gap:14px}.lesson-card{grid-template-columns:112px minmax(0,1fr);gap:12px;min-height:152px;padding:12px}.mini-board{width:112px;height:112px}.mini-board :global(.mini-board){width:112px!important;height:112px!important}.lesson-title-row>strong{font-size:1rem}.hook{font-size:.74rem;-webkit-line-clamp:3;line-clamp:3}.badges em{padding:3px 6px;font-size:.6rem}.badges em :global(svg){display:none}.card-action{margin-top:8px;font-size:.74rem}}
  @keyframes tier-nudge{0%,100%{transform:translateX(0)}50%{transform:translateX(4px)}}
  @media(prefers-reduced-motion:reduce){.lesson-card,.continue{transition:none}}
</style>
