<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import DailyCard from '$lib/components/DailyCard.svelte';
  import { currentUser, authLoading, authModalRequested, setAuthReturnPath, showSignInModal } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { showFeaturePaywall } from '$lib/stores/paywall';
  import { track } from '$lib/analytics';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { authedFetch } from '$lib/authedFetch';
  import { claimGuestLevelsOnce } from '$lib/levelClaim';
  import { readCompletedLessonKeys, readExamplesInProgress, readResumeHref } from '$lib/courses/progress';
  import { loadJourneyProfile, readLocalProfile, updateJourneyProfile } from '$lib/journey/profileStore';
  import { fetchServerJourney } from '$lib/journey/loader';
  import { buildJourney, journeyTotals, lessonKeyFromHref, type ExamRecord, type Journey, type JourneyChapter, type JourneySkill } from '$lib/journey/journey';
  import { combinedTestRating, estimateEndgameElo, estimateHistory, historyChange, type RatingTestResult } from '$lib/journey/estimate';
  import { recordEstimate } from '$lib/journey/estimateStore';
  import { celebrateLessonComplete } from '$lib/confetti';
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
  import type { CommunityStats } from '$lib/journey/community';
  import { clearChallenge, parseBeat, readChallenge, storeChallenge } from '$lib/journey/challenge';
  import '$lib/styles/theme.css';

  export let data: { lessonInfo: LessonInfo; testsThisWeek?: number | null; community?: CommunityStats | null };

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
  let pathView = false;
  let landed = false;
  let showAllMobileCourses = false;
  // A first-time guest sees one path (test, fix, retest) instead of 30+ cards.
  // The library opens once they've done anything, or when they ask for it.
  let catalogRevealed = false;
  // Someone who has taken the test (or has progress) before. A guest's
  // progress is never kept in this browser, so it only arrives from the server
  // a moment after load; this one-character marker is what stops the
  // new-visitor page flashing up for them in the meantime. It holds no
  // progress, only that they have been here.
  const RETURNING_KEY = 'cc-returning';
  let returning = false;
  try { returning = typeof localStorage !== 'undefined' && localStorage.getItem(RETURNING_KEY) === '1'; } catch { /* storage unavailable */ }
  function markReturning() {
    returning = true;
    try { localStorage.setItem(RETURNING_KEY, '1'); } catch { /* storage unavailable */ }
  }
  // A friend's rating from a ?beat= link; kept in storage so it survives the test.
  let challenge: number | null = null;

  // The rating test's result, overlaid on load when the URL carries
  // ?result=<examId> (the rating test redirects here when it finishes).
  let resultExamId: string | null = null;
  let resultExam: { positions: SessionPosition[]; results: (ExamPositionResult | null)[]; rating: number | null } | null = null;
  let showResultCard = false;
  let resultCardTracked = false;
  let resultCardShownAt = 0;
  let resultCardExitTracked = false;
  let resultCardSuspendedForAuth = false;
  let postCloseAwaitingEngagement = false;
  let resultError = '';
  let resultReviewIndex: number | null = null;
  let resultReviewPositions: SessionPosition[] = [];
  let resultReviewResults: (ExamPositionResult | null)[] = [];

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
  // Every published lesson is openable: single-example lessons are free in
  // full, and longer lessons serve example one before showing the paywall.
  $: canOpenLesson = (key: string) => hasPremium || (data.lessonInfo[key]?.examples ?? 0) > 0;
  let journey: Journey = buildJourney({ completedLessons: completed, resumeHref, evidence, exams, focusLevel });
  $: journey = buildJourney({ completedLessons: completed, resumeHref, evidence, exams, focusLevel, canOpenLesson });
  // Where the player actually is: the level of their next step. Tabs follow it
  // as progress loads, until the player picks a tab themselves.
  $: currentLevel = Math.max(1000, Math.min(journey.next.kind === 'graduated' ? journey.focusLevel : journey.next.levelId, 2000));
  // The homepage is the complete library. Elo headings provide the structure;
  // no second level-filter bar is needed above them.
  $: shownChapters = TIERS.map((tier) => journey.chapters.find((chapter) => chapter.level.id === tier.id)).filter(
    (chapter): chapter is JourneyChapter => !!chapter && chapter.hasContent,
  );
  $: recommendedSkillId = resultSummary?.recommendedSkill?.id ?? ('skillId' in journey.next ? journey.next.skillId : null);
  // Returning players get a "pick up where you left off" strip instead of the full pitch.
  $: hasProgress = completed.size > 0 || evidence.length > 0 || exams.size > 0 || !!resumeHref;
  $: totals = journeyTotals(journey);
  $: if (hasProgress || tests.length > 0 || resultExamId) markReturning();
  $: freshGuest = !$authLoading && !$currentUser && !returning && !hasProgress && tests.length === 0 && !catalogRevealed && !pathView && !resultExamId;
  $: community = data.community ?? null;
  function browseLibrary() {
    catalogRevealed = true;
    track('home_browse_library_clicked', {});
    void tick().then(() => document.getElementById('course-library')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
  // Library totals: every Learn example counts as one lesson, and every
  // Mastery Test position as one mastered (3 per course).
  $: allCourses = journey.chapters.flatMap((chapter) => chapter.skills);
  $: libraryLearned = allCourses.reduce((sum, skill) => {
    const learned = examplesLearned(skill);
    return { done: sum.done + learned.done, total: sum.total + learned.total };
  }, { done: 0, total: 0 });
  $: libraryMastered = { done: allCourses.reduce((sum, skill) => sum + masteredPositions(skill), 0), total: allCourses.length * 3 };
  // Estimated endgame Elo from graded positions and challenges, falling back
  // to the onboarding rating as a first guess. Only trusted once both the
  // server results and the profile have loaded, so it never flashes a guess.
  $: progressReady = serverLoaded && profileLoaded;
  $: estimate = estimateEndgameElo({ evidence, exams, tests, ratingValue });
  // Under the lowest band the 1000 courses are where to begin, not "your level".
  $: belowLadder = !!estimate && currentLevel === 1000 && estimate.elo < 1000;
  $: eloHistory = progressReady ? estimateHistory({ evidence, exams, tests, ratingValue }) : [];
  $: estimateChange = historyChange(eloHistory);
  // The navbar's estimate on other pages reads the latest one from here.
  $: if (progressReady && estimate) recordEstimate(estimate.elo);

  // Crossing into a new 200-point tier is a moment: say so once. The first
  // tier we ever see is stored silently, so only real climbs celebrate.
  const TIER_KEY = 'cc-tier-celebrated';
  let tierUp: number | null = null;
  let tierChecked = false;
  $: if (!tierChecked && progressReady && estimate && !estimate.fromRating) {
    tierChecked = true;
    const reached = [2000, 1800, 1600, 1400, 1200, 1000].find((t) => estimate!.elo >= t) ?? null;
    let seen: number | null = null;
    try { seen = Number(localStorage.getItem(TIER_KEY)) || null; } catch { /* no storage */ }
    if (reached !== null && seen !== null && reached > seen) {
      tierUp = reached;
      celebrateLessonComplete();
      track('tier_reached', { tier: reached, from: seen });
    }
    if (reached !== null && (seen === null || reached > seen)) {
      try { localStorage.setItem(TIER_KEY, String(reached)); } catch { /* no storage */ }
    }
  }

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
    ? `${resultSummary.recommendedHref}${resultSummary.recommendedHref.includes('?') ? '&' : '?'}result=${encodeURIComponent(resultExamId)}&from=rating_result`
    : resultSummary?.recommendedHref ?? '/?path=1';
  $: if (showResultCard && resultSummary && !resultCardTracked) {
    resultCardTracked = true;
    resultCardShownAt = performance.now();
    resultCardExitTracked = false;
    if (challenge) clearChallenge(); // one challenge, one answer
    track('result_card_shown', { challenge, rating: resultRating, tier: resultSummary.recommendedTier?.id ?? null, skill: resultSummary.recommendedSkill?.id ?? null });
    countStep('result_card_shown');
  }
  // Keep the result URL and restore the card when sign-up is cancelled or
  // completed. The visitor should never lose the Elo they just asked to save.
  $: if (resultCardSuspendedForAuth && !$authModalRequested && resultSummary) {
    resultCardSuspendedForAuth = false;
    showResultCard = true;
  }
  $: upNext = resultSummary
    ? { title: resultSummary.recommendedSkill?.name ?? 'Continue', level: `${resultSummary.recommendedTier?.label ?? ''} Elo`, href: resultLessonHref, boss: false, review: false }
    : describeNext(journey);
  async function loadResult(examId: string) {
    resultExamId = examId;
    resultCardTracked = false;
    const response = await authedFetch(`/api/levels/exam/${examId}`, { cache: 'no-store' }).catch(() => null);
    if (!response?.ok) return;
    const body = await response.json() as { positions: SessionPosition[]; results: (ExamPositionResult | null)[]; finished: boolean; rating: number | null };
    if (!body.finished) return; // an unfinished or unknown session: nothing to show
    resultExam = { positions: body.positions, results: body.results, rating: body.rating };
    resultError = '';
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
    if (!showResultCard || resultCardExitTracked) return;
    finishResultCardPath();
    countStep('result_card_abandoned');
  }

  function closeResultCard() {
    finishResultCardPath();
    const tier = resultSummary?.recommendedTier;
    track('result_card_closed', { rating: resultRating, tier: tier?.id ?? null, skill: resultSummary?.recommendedSkill?.id ?? null });
    countStep('result_card_closed');
    showResultCard = false;
    catalogRevealed = true;
    postCloseAwaitingEngagement = true;
    removeResultParam();
    if (tier) {
      void tick().then(() => document.getElementById(`chapter-${tier.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }

  function clickResultDaily() {
    finishResultCardPath();
    const tier = resultSummary?.recommendedTier;
    if (tier) void updateJourneyProfile({ startLevel: tier.id, focusLevel: tier.id }, !!$currentUser);
    track('result_card_daily_clicked', { rating: resultRating, tier: tier?.id ?? null, skill: resultSummary?.recommendedSkill?.id ?? null });
  }

  function shareRatingResult() {
    countStep('result_card_shared');
    track('result_card_shared', { rating: resultRating });
  }

  function openResultReview(event: CustomEvent<{ index: number }>) {
    const index = event.detail.index;
    if (!resultExamId || !resultExam?.positions[index] || !resultExam.results[index]) return;
    finishResultCardPath();
    countStep('result_card_review_clicked');
    track('result_card_review_clicked', { index, passed: resultExam.results[index]?.passed ?? null });
    resultError = '';
    resultReviewPositions = resultExam.positions;
    resultReviewResults = resultExam.results;
    resultReviewIndex = index;
    showResultCard = false;
  }

  function closeResultReview() {
    resultReviewIndex = null;
    showResultCard = true;
  }

  function resultReviewUnavailable() {
    resultError = 'That round’s analysis could not load. Please try again.';
    closeResultReview();
  }

  // Ask at peak intent: save the result now.
  function saveRatingResult() {
    countStep('rating_test_save_clicked');
    track('rating_test_save_clicked', { rating: resultRating, source: 'result_card' });
    finishResultCardPath();
    resultCardSuspendedForAuth = true;
    showResultCard = false;
    setAuthReturnPath(`${location.pathname}${location.search}`);
    showSignInModal('rating-save');
  }

  function trackPostCloseEngagement(event: MouseEvent) {
    if (!postCloseAwaitingEngagement) return;
    const target = event.target as Element | null;
    if (!target?.closest('main a, main button')) return;
    postCloseAwaitingEngagement = false;
    countStep('result_card_post_close_engaged');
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

  async function landInPathView() {
    await tick();
    const hash = Number(location.hash.match(/chapter-(\d+)/)?.[1]);
    const target = TIERS.some((tier) => tier.id === hash) ? hash : currentLevel;
    document.getElementById(`chapter-${target}`)?.scrollIntoView({ behavior: 'auto', block: 'start' });
    track('journey_path_viewed', { tier: currentLevel });
  }

  /** Every lesson in the skill finished; what's left is proving it. */
  const lessonsComplete = (skill: JourneySkill) => skill.status.lessonsTotal > 0 && skill.status.lessonsDone >= skill.status.lessonsTotal;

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

  function actionFor(skill: JourneySkill) {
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

  function lessonInfo(skill: JourneySkill) {
    const lesson = skill.lessons[0];
    return lesson ? data.lessonInfo[`${lesson.courseId}.${lesson.lessonId}`] : null;
  }

  const masteredPositions = (skill: JourneySkill) => isMastered(skill) ? 3 : Math.min(3, skill.status.distinctSolved);
  /** Learn examples across every lesson in the course: done / total. */
  function examplesLearned(skill: JourneySkill): { done: number; total: number } {
    let done = 0;
    let total = 0;
    for (const lesson of skill.lessons) {
      const key = `${lesson.courseId}.${lesson.lessonId}`;
      const count = Math.max(1, data.lessonInfo[key]?.examples ?? 1);
      total += count;
      done += lesson.done || isMastered(skill) ? count : Math.min(count, examplesInProgress[key] ?? 0);
    }
    return { done, total };
  }
  // One bar for the whole course: the lessons fill the first half, the
  // 3 Mastery Test positions the second. Labelled above, so no legend.
  const courseWidth = (skill: JourneySkill) => isMastered(skill)
    ? 100
    : Math.round(50 * (examplesLearned(skill).done / Math.max(1, examplesLearned(skill).total)) + 50 * (masteredPositions(skill) / 3));
  onMount(() => {
    readLocal();
    pathView = isPathView(location.search);
    if (location.hash) catalogRevealed = true;
    const linked = parseBeat(new URLSearchParams(location.search).get('beat'));
    if (linked) {
      storeChallenge(linked);
      track('challenge_landed', { beat: linked });
    }
    challenge = linked ?? readChallenge();
    syncResultParam();
    const landTimer = window.setTimeout(() => { landTimeout = true; }, 1500);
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

<svelte:head><title>Stop Throwing Away Won Endgames — ConvertChess</title><meta name="description" content="Find your endgame Elo for free, then learn the techniques costing you games. Premium is £29/year after a 7-day free trial." /></svelte:head>

{#if showResultCard && resultSummary}
  <ResultCard
    rating={resultRating}
    solved={resultSummary.solved}
    total={resultSummary.total}
    results={resultSummary.rows}
    gaps={resultSummary.gaps}
    error={resultError}
    on:close={closeResultCard}
    on:dailyclick={clickResultDaily}
    on:saveclick={saveRatingResult}
    on:share={shareRatingResult}
    on:reviewclick={openResultReview}
    guest={!$authLoading && !$currentUser}
    {community}
    {challenge}
  />
{/if}

{#if resultReviewIndex !== null && resultExamId}
  <div class="correction-overlay">
    <button type="button" class="correction-back" on:click={closeResultReview}>← Back to all results</button>
    <SessionPlayer
      sessionId={resultExamId}
      bind:positions={resultReviewPositions}
      bind:results={resultReviewResults}
      total={resultReviewPositions.length}
      title={`Round ${resultReviewIndex + 1} analysis`}
      reviewIndex={resultReviewIndex}
      on:reviewclose={closeResultReview}
      on:unavailable={resultReviewUnavailable}
    />
  </div>
{/if}



<Navbar showStreakAndProfile={true} sticky />

<main class="journey">
  <!-- Keep the promise compact so the actual courses are visible immediately. -->
  <header class="hero compact">
    <h1>Stop throwing away won endgames.</h1>
    {#if freshGuest}<p class="hero-sub">For club players who win the middlegame and lose the ending.</p>{:else if !$currentUser}<p class="hero-sub">For club players who win the middlegame and lose the ending. Take the free 5-minute test to get your endgame Elo, then learn the exact techniques you’re missing and prove them against an engine that fights back. Your first lesson is free, no account needed.</p>{/if}
  </header>

  {#if challenge && !freshGuest && !resultExamId}
    <a class="moment challenge-banner" href="/rating-test" on:click={() => track('challenge_banner_clicked', { beat: challenge })}>
      <span class="moment-icon" aria-hidden="true"><Icon name="target" size={22} /></span>
      <span><strong>A friend scored {challenge} endgame Elo.</strong> Take the test and see if you can beat it →</span>
    </a>
  {/if}

  {#if tierUp}
    <div class="moment tier-up" role="status">
      <span class="moment-icon" aria-hidden="true"><Icon name="trophy" size={22} /></span>
      <span><strong>You've reached {tierUp === 2000 ? '2000+' : tierUp} endgame Elo.</strong> A new tier. The {tierUp === 2000 ? '2000+' : tierUp} courses are your level now.</span>
      <button type="button" class="moment-close" aria-label="Dismiss" on:click={() => { tierUp = null; }}>×</button>
    </div>
  {/if}

  {#if freshGuest}
    <section class="start" aria-labelledby="start-title">
      {#if challenge}
        <div class="beat-it challenge">
          <span class="beat-label">A friend challenged you</span>
          <strong class="beat-number">{challenge}</strong>
          <span class="beat-sub">That’s their endgame Elo. Can you beat it?{#if community}{' '}The average is {community.average}.{/if}</span>
        </div>
      {:else if community}
        <div class="beat-it">
          <span class="beat-label">Average endgame Elo</span>
          <strong class="beat-number">{community.average}</strong>
          <span class="beat-sub">{community.tests.toLocaleString('en-GB')} players have taken the test. Can you beat it?</span>
        </div>
      {/if}
      <h2 id="start-title" class="sr-only">How it works</h2>
      <a class="hero-level-test start-cta" href="/rating-test" on:click={() => track('home_start_test_clicked', { has_community: !!community })}>Take the free Elo test →</a>
      <p class="start-note">5 minutes · no account needed</p>
      <ol class="start-steps">
        <li><span>1</span><div><strong>Take the test</strong><small>Find your endgame Elo and the technique costing you games.</small></div></li>
        <li><span>2</span><div><strong>Train your weak spots</strong><small>Three short puzzles a day on the techniques you missed.</small></div></li>
        <li><span>3</span><div><strong>Retest and watch it climb</strong><small>Learn the technique, prove it against an engine that fights back.</small></div></li>
      </ol>
      <DailyCard />
      <button type="button" class="browse-library" on:click={browseLibrary}>Or browse all courses ↓</button>
    </section>
  {:else}
  <EndgameProgress compact {estimate} change={estimateChange} {totals} {upNext} ready={progressReady} clearedTiers={journey.chapters.filter((c) => c.cleared).map((c) => c.level.id)} />
  <div class="elo-test-action">
    <a class="hero-level-test" href="/rating-test">Take the Elo test →</a>
    <DailyCard />
  </div>

  <section class="catalog-intro" id="course-library" aria-labelledby="catalog-title">
    <div>
      <h2 id="catalog-title">Courses</h2>
    </div>
    {#if $currentUser}
      <div class="catalog-progress" aria-label="Library progress">
        <span><Icon name="book" size={15} /><strong>{libraryLearned.done}/{libraryLearned.total}</strong> lessons learned</span>
        <span><Icon name="badge" size={15} /><strong>{libraryMastered.done}/{libraryMastered.total}</strong> mastered</span>
      </div>
    {/if}
  </section>

  {#each shownChapters as chapter (chapter.level.id)}
    <div class="tier-block path" class:here={hasProgress && chapter.level.id === currentLevel} class:mobile-collapsed={!$currentUser && !showAllMobileCourses && chapter.level.id !== 1000} id={`chapter-${chapter.level.id}`}>
      <h2 class="tier-head"><span>{TIERS.find((tier) => tier.id === chapter.level.id)?.label}</span> <small>{chapter.level.name}</small>{#if hasProgress && chapter.level.id === currentLevel}<em class="here-pill">{belowLadder ? 'Start here' : 'Your level'}</em>{/if}</h2>
      <section class="lesson-grid" aria-label={`${chapter.level.name} lessons`}>
        {#each chapter.skills as skill (skill.id)}
          {@const info = lessonInfo(skill)}
          {@const learned = examplesLearned(skill)}
          {@const mastered = isMastered(skill)}
          {@const reviewDue = skill.status.state === 'needs_review'}
          {@const current = !mastered && skill.id === recommendedSkillId}
          <a class="lesson-card" class:mastered class:review-due={reviewDue} class:current href={lessonsComplete(skill) ? skill.lessons[0]?.href ?? skill.href : skill.href} on:click={(event) => activateSkill(event, skill)}>
            <span class="mini-board">{#if info}<MiniBoard fen={info.fen} orientation={info.orientation} size={176} />{:else}<span class="board-fallback">♟</span>{/if}</span>
            <span class="lesson-info">
              <span class="lesson-title-row">
                <strong>{skill.name}</strong>
                <span class="badges">
                  {#if reviewDue}<em class="review-badge"><Icon name="book" size={12} />Review</em>{:else if mastered}<em class="mastered-badge"><Icon name="badge" size={12} />Mastered</em>{:else if lessonsComplete(skill)}<em class="practice-badge"><Icon name="target" size={12} />Practice</em>{:else if current}<em class="up-next"><Icon name="flame" size={12} />{progressReady && !estimate ? 'Start here' : 'Up next'}</em>{/if}
                </span>
              </span>
              <span class="hook">{HOOKS[skill.id] ?? chapter.level.tagline}</span>
              <span class="track-label"><span>Examples <b>{learned.done}/{learned.total}</b></span><span>Mastery <b>{masteredPositions(skill)}/3</b></span></span>
              <span class="smooth-track" role="img" aria-label={`Examples ${learned.done} of ${learned.total}; Mastery Test ${masteredPositions(skill)} of 3`}><i class:complete={mastered} class="progress-fill" style:width={`${courseWidth(skill)}%`}></i></span>
              <span class="card-action">{actionFor(skill)}</span>
            </span>
          </a>
        {/each}
      </section>
    </div>
  {:else}
    {#if !pathView}<section class="coming-soon"><span>♔</span><h2>This tier is being built.</h2><p>Every position is checked before it joins the journey.</p></section>{/if}
  {/each}

  {#if !$currentUser && shownChapters.length > 1}
    <button class="mobile-course-toggle" type="button" on:click={() => { showAllMobileCourses = !showAllMobileCourses; }}>
      {showAllMobileCourses ? 'Show fewer courses' : 'View all courses'}
    </button>
  {/if}
  {/if}

  {#if serverLoaded && serverPartial}<p class="warn" role="status">Some live progress could not load. Refresh to try again.</p>{/if}
  <p class="disclaimer">{LEVEL_DISCLAIMER}</p>
</main>
<Footer maxWidth={1320} />

<style>
  :global(body){background:#090a08}
  /* Above the consent banner (600), which would hide the way back on phones. */
  .correction-overlay{position:fixed;inset:0;z-index:650;box-sizing:border-box;overflow:auto;padding:18px;background:#090a08;color:#eeeae3;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .correction-back{display:block;margin:0 auto 14px;padding:9px 13px;border:1px solid #343630;border-radius:10px;background:#171814;color:#c7c9c2;font:inherit;font-size:.8rem;font-weight:800;cursor:pointer}
  .correction-back:hover{border-color:#55594f;color:#fff}
  .sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  .start{display:flex;flex-direction:column;align-items:center;max-width:640px;margin:0 auto 40px;text-align:center}
  .beat-it{display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;box-sizing:border-box;margin:0 0 20px;padding:18px 20px;border:1px solid rgba(98,219,132,.35);border-radius:16px;background:linear-gradient(180deg,rgba(98,219,132,.09),rgba(98,219,132,.03))}
  .beat-it.challenge{border-color:rgba(245,197,66,.45);background:linear-gradient(180deg,rgba(245,197,66,.1),rgba(245,197,66,.03))}
  .beat-it.challenge .beat-label{color:#f5c542}
  .challenge-banner{border:1px solid rgba(245,197,66,.45);background:#1d1a0e;color:#e8e5de}
  .beat-label{color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
  .beat-number{color:#fff;font-size:clamp(2.8rem,9vw,3.8rem);font-weight:950;line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
  .beat-sub{color:#b5b1a8;font-size:.92rem}
  .start-cta{margin-top:0;padding:15px 28px;font-size:1.02rem}
  .start-note{margin:8px 0 26px;color:#8f8b84;font-size:.78rem}
  .start-steps{display:grid;gap:12px;width:100%;margin:0 0 20px;padding:0;list-style:none;text-align:left}
  .start-steps li{display:grid;grid-template-columns:34px minmax(0,1fr);gap:12px;align-items:start;padding:12px 14px;border:1px solid #292a27;border-radius:12px;background:rgba(24,24,27,.6)}
  .start-steps li>span{display:grid;width:34px;height:34px;place-items:center;border-radius:50%;background:#132a19;color:#8ce88f;font-weight:900;box-shadow:inset 0 0 0 1px rgba(68,204,68,.35)}
  .start-steps strong{display:block;color:#fff;font-size:.95rem}
  .start-steps small{display:block;margin-top:2px;color:#a1a1aa;font-size:.8rem;line-height:1.4}
  .browse-library{padding:8px 12px;border:0;background:transparent;color:#a9a49b;font:inherit;font-size:.82rem;font-weight:700;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
  .browse-library:hover{color:#eeeae3}
  .browse-library:focus-visible{outline:2px solid #f5f3ee;outline-offset:3px;border-radius:6px}
  .hero-sub{max-width:640px;margin:10px 0 0;color:#b5b1a8;font-size:.95rem;line-height:1.5}
  .journey{width:min(1320px,calc(100% - 48px));margin:0 auto;padding:24px 0 80px;color:#eeeae3;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .hero{max-width:880px;margin:0 auto 22px;text-align:center}.hero h1{margin:3px 0 0;color:#fff;font-size:clamp(2.25rem,4.2vw,3.2rem);font-weight:950;letter-spacing:-.05em;line-height:1}
  .hero.compact{display:flex;flex-direction:column;align-items:center;margin-bottom:22px}.hero.compact h1{font-size:clamp(2.25rem,4.2vw,3.2rem)}
  .hero-level-test{display:inline-flex;margin-top:14px;padding:12px 20px;border-radius:11px;background:#62db84;color:#07150a;font-size:.9rem;font-weight:900;text-decoration:none;box-shadow:0 3px 0 #28753c;transition:background .15s,transform .15s}.hero-level-test:hover{background:#7ce899;transform:translateY(-1px)}
  .elo-test-action{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;margin:-8px 0 28px}.elo-test-action .hero-level-test{margin-top:0}
  .catalog-intro{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin:0 0 14px;scroll-margin-top:82px}.catalog-intro h2{margin:0 0 3px;color:#fff;font-size:1.35rem;letter-spacing:-.025em;line-height:1.1}
  .catalog-progress{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}.catalog-progress>span{display:inline-flex;align-items:center;gap:7px;padding:8px 11px;border:1px solid #30322d;border-radius:9px;background:#141512;color:#b2b5ad;font-size:.72rem;font-weight:750;white-space:nowrap}.catalog-progress strong{color:#f1f3ed;font-size:.78rem;font-variant-numeric:tabular-nums}
  .mobile-course-toggle{display:none}
  .tier-block.path{position:relative;margin:0 0 34px;padding-top:19px;border-top:1px solid #22241f;scroll-margin-top:76px}
  .tier-block.path::before{content:'';position:absolute;top:-1px;left:0;width:82px;height:2px;border-radius:999px;background:linear-gradient(90deg,#44cc44,rgba(68,204,68,0))}
  .tier-head{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:0 0 14px;color:#fff;font-size:1.15rem;font-weight:900}
  .tier-head span,.here-pill{white-space:nowrap}.tier-head small{color:#858980;font-size:.8rem;font-weight:700}
  .here-pill{padding:4px 10px;border-radius:999px;background:#44cc44;color:#0a1f0a;font-size:.68rem;font-style:normal;font-weight:900}
  .tier-block.here .tier-head span{color:#6de579}
  .lesson-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
  .lesson-card{display:grid;min-height:204px;grid-template-columns:176px minmax(0,1fr);gap:16px;padding:14px;overflow:hidden;border:1px solid #292a27;border-radius:16px;background:rgba(24,24,27,.8);color:inherit;text-decoration:none;transition:border-color .18s,background .18s,transform .18s;cursor:pointer}
  .lesson-card:hover,.lesson-card:focus-visible{transform:translateY(-2px);border-color:#62db84;background:#1b1d1a;outline:none}.lesson-card.current{border-color:rgba(68,204,68,.6);box-shadow:0 0 0 1px rgba(68,204,68,.16),0 0 28px rgba(68,204,68,.07)}.lesson-card.review-due{border-color:rgba(68,204,68,.45)}
.moment{display:flex;align-items:center;gap:12px;margin:0 auto 14px;padding:12px 16px;border-radius:14px;color:#e8e5de;font-size:.9rem;line-height:1.45;text-decoration:none;text-align:left}.moment strong{color:#fff}.moment-icon{flex:none;font-size:1.2rem}.moment-close{margin-left:auto;flex:none;border:0;background:none;color:#9a978f;font-size:1.3rem;line-height:1;cursor:pointer}.moment-close:hover{color:#fff}.tier-up{border:1px solid rgba(68,204,68,.45);background:#0f1a11}
  .mini-board{position:relative;display:block;width:176px;height:176px;flex:none;overflow:hidden;border-radius:8px;background:#0b0c0a;box-shadow:0 8px 22px rgba(0,0,0,.3)}.mini-board :global(.mini-board){width:176px!important;height:176px!important;border-radius:8px!important}.board-fallback{display:grid;width:100%;height:100%;place-items:center;color:#777;font-size:2rem}
  .lesson-info{display:flex;min-width:0;flex-direction:column;padding:2px 0}.lesson-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.lesson-title-row>strong{color:#fff;font-size:1.2rem;line-height:1.22;letter-spacing:-.01em}
  .badges{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}.badges em{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:999px;font-size:.66rem;font-style:normal;font-weight:850;white-space:nowrap}
  .mastered-badge{background:#1f1f1d;color:#a9a69f}.review-badge,.practice-badge,.up-next{background:#132a19;color:#8ce88f;box-shadow:inset 0 0 0 1px rgba(68,204,68,.35)}
  .hook{display:-webkit-box;margin-top:6px;overflow:hidden;color:#a1a1aa;font-size:.83rem;line-height:1.45;line-clamp:4;-webkit-box-orient:vertical;-webkit-line-clamp:4}
  .track-label{display:flex;justify-content:space-between;gap:10px;margin-top:auto;margin-bottom:7px;color:#8f8c85;font-size:.74rem;font-weight:700}.track-label b{color:#e4e1da;font-weight:850}.smooth-track{position:relative;display:block;height:8px;overflow:hidden;border-radius:999px;background:#27272a}.smooth-track i{position:absolute;top:0;bottom:0;left:0;border-radius:999px}
  .progress-fill{background:#44cc44;box-shadow:0 0 8px rgba(68,204,68,.5)}.progress-fill.complete{background:#5ee36a}
  .card-action{margin-top:10px;color:#d4d4d8;font-size:.8rem;font-weight:750;transition:color .15s}.lesson-card:hover .card-action{color:#fff}
  .coming-soon{display:flex;flex-direction:column;align-items:center;padding:60px 20px;border:1px dashed #363830;border-radius:18px;text-align:center}.coming-soon span{font-size:3rem;color:#777}.coming-soon h2{margin:10px 0 5px}.coming-soon p{margin:0;color:#858980}.warn,.disclaimer{margin:30px auto 0;color:#74776f;font-size:.7rem;text-align:center}.warn{color:#d5b550}.disclaimer{max-width:70ch}
  @media(max-width:767px){.lesson-grid{grid-template-columns:1fr}}
  @media(max-width:640px){.tier-block.path{scroll-margin-top:64px}.tier-block.mobile-collapsed{display:none}.mobile-course-toggle{display:block;width:100%;margin:4px 0 22px;padding:12px;border:1px solid #343730;border-radius:11px;background:#141512;color:#d9dcd4;font:inherit;font-size:.82rem;font-weight:850;cursor:pointer}}
  @media(max-width:560px){.journey{width:min(100% - 32px,1320px);padding:18px 0 48px}.hero{margin-bottom:20px}.hero.compact h1{font-size:2.05rem}.hero-level-test{margin-top:12px;padding:11px 18px;font-size:.86rem}.elo-test-action{flex-direction:column;margin:-7px 0 25px}.elo-test-action .hero-level-test{margin-top:0}.catalog-intro{align-items:flex-start;flex-direction:column;gap:10px;margin-bottom:14px}.catalog-intro h2{font-size:1.2rem}.catalog-progress{justify-content:flex-start}.catalog-progress>span{padding:7px 9px;font-size:.66rem}.lesson-grid{gap:14px}.lesson-card{grid-template-columns:112px minmax(0,1fr);gap:12px;min-height:152px;padding:12px}.mini-board{width:112px;height:112px}.mini-board :global(.mini-board){width:112px!important;height:112px!important}.lesson-title-row>strong{font-size:1rem}.hook{font-size:.74rem;-webkit-line-clamp:3;line-clamp:3}.badges em{padding:3px 6px;font-size:.6rem}.badges em :global(svg){display:none}.card-action{margin-top:8px;font-size:.74rem}}
  @media(prefers-reduced-motion:reduce){.lesson-card{transition:none}}
</style>
