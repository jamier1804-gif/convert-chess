<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import Icon from '$lib/components/Icon.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import { currentUser, authLoading, setAuthReturnPath, showSignInModal } from '$lib/stores/auth';
  import { coachTone } from '$lib/stores/progress';
  import { promptSignup } from '$lib/signupPrompt';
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
  import type { SessionPosition } from '$lib/components/session/types';
  import type { SkillEvidence } from '$lib/journey/mastery';
  import { LEVEL_DISCLAIMER, skillById, type LevelId } from '$lib/levels';
  import { FREE_LESSON_CTA_EVENT, FREE_LESSON_CTA_HREF, FREE_LESSON_CTA_LABEL, showFreeLessonCta } from '$lib/home/freeLessonCta';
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
  let mobileOpenTier: number | null = null;
  let mobileTierInitialized = false;
  let mobileCourseChoice: JourneySkill | null = null;
  /** The course the result card sent the player to, lit up for a moment. */
  let highlightSkillId: string | null = null;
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
  let postCloseAwaitingEngagement = false;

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
  const TIER_ACCENTS = ['#62db84', '#62b9ff', '#a98cff', '#f0b95a', '#f0786f', '#e05ca9'];

  const HOOKS: Record<string, string> = {
    "queen-mate": "Learn how to checkmate a lone king with a queen and king by restricting its movement and avoiding stalemate.",
    "rook-mate": "Master the technique of checkmating with a rook and king by cutting off escape squares and coordinating your pieces.",
    "ladder-mates": "Learn how to use two major pieces together to restrict the enemy king and deliver checkmate along the edge of the board.",
    "square": "Understand how to determine whether a king can catch a passed pawn using the rule of the square.",
    "opposition": "Learn how to use opposition and precise king positioning to gain space and make progress in pawn endgames.",
    "passed-pawns": "Discover how to create, advance and support passed pawns, including when to use your king to assist promotion.",
    "pawn-race": "Learn to calculate pawn races accurately by counting tempi, comparing promotion times and recognising forcing checks.",
    "sixth-rank": "Learn when an advanced king wins and where exceptions lead to a draw.",
    "shouldering-triangulation": "Block the enemy king and use triangulation to gain a tempo.",
    "connected-passers": "Coordinate connected passed pawns and discover their tactical resources.",
    "outside-passers-reti": "Use outside passed pawns and double threats to stretch the defender.",
    "kp-draws": "Explore essential defensive techniques for securing draws in king and pawn endgames, even when material is unequal.",
    "king-manoeuvres": "Use opposition and outflanking to get past the defending king.",
    "pawn-play": "Use pawn sacrifices to break through and create a passed pawn.",
    "queen-vs-pawn": "Learn how to stop advanced pawns from promoting using queen checks, pins, blockades and coordinated king support.",
    "lucena": "Master the Lucena position and learn how to build a bridge with your rook to shield your king and promote your pawn.",
    "philidor": "Learn the Philidor defensive technique, using third-rank control and timely rook checks to secure a draw.",
    "rook-activity": "Understand how rook placement and activity influence endgames, including passive defence and supporting passed pawns.",
    "corresponding-squares": "Learn how corresponding squares and mutual zugzwang determine king movements and influence the outcome of pawn endgames.",
    "queen-vs-pawn-draws": "Explore the defensive resources of advanced rook and bishop pawns, including stalemate and underpromotion tactics.",
    "bn-mate": "Learn how to coordinate your king, bishop and knight to drive the enemy king into the correct corner and deliver checkmate.",
    "vancura": "Master the Vancura defence and short-side defensive principles to hold difficult rook and pawn endgames.",
    "queen-vs-rook": "Learn how to coordinate your queen and king, use the Philidor position and triangulation, and win the defending rook.",
  };

  const FUNNY_HOOKS: Record<string, string> = {
    "queen-mate": "Trap the king, shrink his personal space, and DON'T stalemate him. We're here for checkmate, not charity. 💀",
    "rook-mate": "Cut off the king, bring yours closer, and hit him with the waiting move. Bro's running out of real estate.",
    "ladder-mates": "Two heavy pieces take turns sweeping the board. It's basically an escalator to checkmate, and the king can't get off.",
    "square": "Can your king catch that runaway pawn? Draw an imaginary square and find out. No need to sprint on vibes.",
    "opposition": "Two kings having the world's most awkward staring contest. Make the other guy move first and steal his squares.",
    "passed-pawns": "Create a pawn with no enemy pawns in its way, then escort it to glory. Main-character energy, actual king support.",
    "pawn-race": "Count the moves, check the promotion squares, and watch for sneaky checks. One miscount and your queen gets ratioed.",
    "sixth-rank": "Get your king to the sixth rank, but watch out for the corner.",
    "shouldering-triangulation": "Block the shortcut and make the other king move first.",
    "connected-passers": "Two passed pawns stick together while the king panics.",
    "outside-passers-reti": "Make the king cover two threats at once. He only gets one move.",
    "kp-draws": "Down a pawn? Find the one king square that ruins their entire winning plan. Half-point robbery in broad daylight.",
    "king-manoeuvres": "Find a way around the king and invade his position.",
    "pawn-play": "Break through pawn traffic, even if somebody has to be sacrificed.",
    "queen-vs-pawn": "One tiny pawn is about to become a QUEEN. Check it, pin it, block it, and summon your king before disaster strikes. 😭",
    "lucena": "Your pawn's ready to promote, but the rook won't stop checking. Build a bridge. Yes, we're doing chess construction.",
    "philidor": "Hold the third rank, wait for the pawn to advance, then check from behind. The ultimate half-point heist.",
    "rook-activity": "Active rooks win games. Passive rooks sometimes save them. Learn when to attack, defend or absolutely NOT move.",
    "corresponding-squares": "Two kings, matching squares, and a horrible case of zugzwang. Make them move first. Their pawn pays the price.",
    "queen-vs-pawn-draws": "Corner stalemates, knight underpromotions, and one pawn somehow terrorising an entire queen. Absolutely cursed.",
    "bn-mate": "Herd the king into the right corner while your knight does a W-shaped dance. Final boss of basic checkmates. 💀",
    "vancura": "Attack sideways, check from miles away, and park your king on the short side. Maximum annoyance, minimum panic.",
    "queen-vs-rook": "Trap the king, triangulate with your queen, and split the rook from its bestie. Divorce proceedings have begun.",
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
  $: if (!mobileTierInitialized && shownChapters.length) {
    mobileOpenTier = currentLevel;
    mobileTierInitialized = true;
  }
  $: recommendedSkillId = resultSummary?.recommendedSkill?.id ?? ('skillId' in journey.next ? journey.next.skillId : null);
  // Returning players get a "pick up where you left off" strip instead of the full pitch.
  $: hasProgress = completed.size > 0 || evidence.length > 0 || exams.size > 0 || !!resumeHref;

  $: totals = journeyTotals(journey);
  $: community = data.community ?? null;
  // Library totals: every Learn example counts as one lesson, and every
  // Mastery Test position as one mastered (3 per course).
  $: allCourses = journey.chapters.flatMap((chapter) => chapter.skills);
  $: libraryLearned = allCourses.reduce((sum, skill) => {
    const learned = examplesLearned(skill);
    return { done: sum.done + learned.done, total: sum.total + learned.total };
  }, { done: 0, total: 0 });
  $: libraryMastered = { done: allCourses.reduce((sum, skill) => sum + masteredPositions(skill), 0), total: allCourses.reduce((sum, skill) => sum + toMaster(skill), 0) };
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
  $: resultLessonHref = resultSummary && resultExamId && resultSummary.recommendedAction === 'lesson'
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
  // Everything solved and no free lesson fits: Up next matches the card's Convert It button.
  $: upNext = resultSummary?.recommendedAction === 'convert-it'
    ? { title: 'Convert It', level: 'Ready for a challenge', href: resultSummary.recommendedHref, boss: false, review: false }
    : resultSummary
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
    postCloseAwaitingEngagement = true;
    removeResultParam();
    if (tier) {
      void tick().then(() => document.getElementById(`chapter-${tier.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }

  /**
   * "View recommended courses": no navigation, just close the card and bring
   * the recommended course on this page into view, lit up, so they can see
   * it in its place among the others before choosing.
   */
  async function showRecommendedCourse() {
    finishResultCardPath();
    countStep('result_courses_clicked');
    const skillId = resultSummary?.recommendedSkill?.id ?? null;
    const tier = resultSummary?.recommendedTier?.id ?? null;
    showResultCard = false;
    postCloseAwaitingEngagement = true;
    removeResultParam();
    if (tier) mobileOpenTier = tier;
    await tick();
    const target = (skillId && document.getElementById(`skill-${skillId}`))
      || (tier && document.getElementById(`chapter-${tier}`))
      || document.getElementById('course-library');
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    highlightSkillId = skillId;
    promptSignup('rating-save', 'rating_result', { delayMs: 2600 });
    setTimeout(() => { if (highlightSkillId === skillId) highlightSkillId = null; }, 2600);
  }

  /** The card's save link: a free account keeps this result (guest tests are claimed on sign-up). */
  function saveRatingResult() {
    countStep('rating_test_save_clicked');
    setAuthReturnPath('/');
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
    // Not started: the card is the link, so it says nothing.
    if (skill.status.state === 'not_started' && masteredPositions(skill) === 0) return '';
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
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches) {
      event.preventDefault();
      mobileCourseChoice = skill;
      return;
    }
    if (!isProGate(skill)) return;
    event.preventDefault();
    showFeaturePaywall('premium_lesson');
  }

  function learnHref(skill: JourneySkill) {
    return lessonsComplete(skill) ? skill.lessons[0]?.href ?? skill.href : skill.href;
  }

  function openLearn(event: MouseEvent, skill: JourneySkill) {
    if (!isProGate(skill)) return;
    event.preventDefault();
    mobileCourseChoice = null;
    showFeaturePaywall('premium_lesson');
  }

  function lessonInfo(skill: JourneySkill) {
    const lesson = skill.lessons[0];
    return lesson ? data.lessonInfo[`${lesson.courseId}.${lesson.lessonId}`] : null;
  }

  const toMaster = (skill: JourneySkill) => skill.status.toMaster ?? 3;
  const masteredPositions = (skill: JourneySkill) => isMastered(skill) ? toMaster(skill) : Math.min(toMaster(skill), skill.status.distinctSolved);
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
    : Math.round(50 * (examplesLearned(skill).done / Math.max(1, examplesLearned(skill).total)) + 50 * (masteredPositions(skill) / toMaster(skill)));
  onMount(() => {
    readLocal();
    // A guest coming back with progress only on this device: offer to keep it,
    // once per visit (the first homepage view in this tab).
    try {
      if (!sessionStorage.getItem('cc_home_seen')) {
        sessionStorage.setItem('cc_home_seen', '1');
        // hasProgress settles after readLocal; never over a rating result card.
        const fromTest = new URLSearchParams(location.search).has('result');
        if (!fromTest) void tick().then(() => { if (hasProgress) promptSignup('welcome-back', 'return_visit', { delayMs: 4000 }); });
      }
    } catch { /* storage unavailable */ }
    pathView = isPathView(location.search);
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

<svelte:head>
  <title>ConvertChess — Endgames for People Who Hate Endgames</title>
  <meta name="description" content="The endgame trainer for people who hate studying endgames. Real technique, explained like your group chat, then tested against Maia, a human-like AI that never resigns. Start free." />
  <meta property="og:title" content="ConvertChess — Endgames for People Who Hate Endgames" />
  <meta property="og:description" content="Endgames are the vegetables of chess. We made them actually fun. Learn real technique, then beat Maia, a human-like AI that never resigns." />
</svelte:head>

{#if showResultCard && resultSummary}
  <ResultCard
    rating={resultRating}
    solved={resultSummary.solved}
    total={resultSummary.total}
    on:close={closeResultCard}
    on:courses={showRecommendedCourse}
    on:save={saveRatingResult}
    guest={!$authLoading && !$currentUser}
  />
{/if}



<Navbar showStreakAndProfile={true} sticky />

<main class="journey">
  <!-- Keep the promise compact so the actual courses are visible immediately. -->
  <header class="hero compact cc-rise">
    <h1>The endgame trainer for people who hate studying endgames.</h1>
    {#if !$currentUser}<p class="hero-sub">Endgames are the vegetables of chess. We made them actually fun. Real technique, explained like your group chat, then you prove it against Maia, a human-like AI that never resigns. First checkmates to 2000+, and the first two examples of every lesson are free.</p>{:else}<p class="hero-sub">Learn endgames. Cook in the Arcade. Stop donating draws. 💀</p>{/if}
    {#if showFreeLessonCta({ signedIn: !!$currentUser, hasContinue: !!(upNext && hasProgress) })}
      <a class="hero-level-test hero-free-lesson" href={FREE_LESSON_CTA_HREF} on:click={() => track(FREE_LESSON_CTA_EVENT)}>{FREE_LESSON_CTA_LABEL}</a>
    {/if}
  </header>

  {#if tierUp}
    <div class="moment tier-up" role="status">
      <span class="moment-icon" aria-hidden="true"><Icon name="trophy" size={22} /></span>
      <span><strong>You've reached {tierUp === 2000 ? '2000+' : tierUp} endgame Elo.</strong> A new tier. The {tierUp === 2000 ? '2000+' : tierUp} courses are your level now.</span>
      <button type="button" class="moment-close" aria-label="Dismiss" on:click={() => { tierUp = null; }}>×</button>
    </div>
  {/if}

  <EndgameProgress compact {estimate} change={estimateChange} {totals} {upNext} ready={progressReady} clearedTiers={journey.chapters.filter((c) => c.cleared).map((c) => c.level.id)} />
  <!-- Lessons are the front door; the Elo test lives in the Arcade. -->
  {#if upNext && hasProgress}
    <div class="elo-test-action cc-rise" style="--i: 2">
      <a class="hero-level-test" href={upNext.href} on:click={() => track('home_start_clicked', { lesson: upNext?.title, guest: !$currentUser })}>Continue: {upNext.title} →</a>
    </div>
  {/if}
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

  {#each shownChapters as chapter, chapterIndex (chapter.level.id)}
    <div class="tier-block path cc-fade" style={`--i: ${Math.min(chapterIndex, 4) + 3}; --tier-accent: ${TIER_ACCENTS[chapterIndex % TIER_ACCENTS.length]}`} class:here={hasProgress && chapter.level.id === currentLevel} id={`chapter-${chapter.level.id}`}>
      <div class="tier-head tier-toggle">
        <span>{TIERS.find((tier) => tier.id === chapter.level.id)?.label}</span>
        <small>{chapter.level.name}</small>
        {#if hasProgress && chapter.level.id === currentLevel}<em class="here-pill">{belowLadder ? 'Start here' : 'Your level'}</em>{/if}
      </div>
      <section class="lesson-grid" aria-label={`${chapter.level.name} lessons`}>
        {#each chapter.skills as skill, skillIndex (skill.id)}
          {@const info = lessonInfo(skill)}
          {@const learned = examplesLearned(skill)}
          {@const mastered = isMastered(skill)}
          {@const reviewDue = skill.status.state === 'needs_review'}
          {@const current = !mastered && skill.id === recommendedSkillId}
          <a class="lesson-card cc-rise" style={`--i: ${Math.min(chapterIndex, 4) + 3 + skillIndex}`} id={`skill-${skill.id}`} class:spotlight={skill.id === highlightSkillId} class:mastered class:review-due={reviewDue} class:current href={lessonsComplete(skill) ? skill.lessons[0]?.href ?? skill.href : skill.href} on:click={(event) => activateSkill(event, skill)}>
            <span class="mini-board">{#if info}<MiniBoard fen={info.fen} orientation={info.orientation} size={176} />{:else}<span class="board-fallback">♟︎</span>{/if}</span>
            <span class="lesson-info">
              <span class="lesson-title-row">
                <strong>{skill.name}</strong>
                <span class="badges">
                  {#if reviewDue}<em class="review-badge"><Icon name="book" size={12} />Review</em>{:else if mastered}<em class="mastered-badge"><Icon name="badge" size={12} />Mastered</em>{:else if lessonsComplete(skill)}<em class="practice-badge"><Icon name="target" size={12} />Practice</em>{:else if current}<em class="up-next"><Icon name="flame" size={12} />{progressReady && !estimate ? 'Start here' : 'Up next'}</em>{/if}
                  <!-- Said up front, so the offer after the free first example isn't a surprise. -->
                  
                </span>
              </span>
              <span class="hook">{($coachTone === 'funny' ? FUNNY_HOOKS[skill.id] : HOOKS[skill.id]) ?? chapter.level.tagline}</span>
              <span class="track-label"><span>Examples <b>{learned.done}/{learned.total}</b></span><span>Mastery <b>{masteredPositions(skill)}/{toMaster(skill)}</b></span></span>
              <span class="smooth-track" role="img" aria-label={`Examples ${learned.done} of ${learned.total}; Mastery Test ${masteredPositions(skill)} of ${toMaster(skill)}`}><i class:complete={mastered} class="progress-fill" style:width={`${courseWidth(skill)}%`}></i></span>
              {#if actionFor(skill)}<span class="card-action">{actionFor(skill)}</span>{/if}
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
{#if mobileCourseChoice}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div class="course-choice-scrim" on:click={() => { mobileCourseChoice = null; }}></div>
  <div class="course-choice" role="dialog" aria-modal="true" aria-labelledby="course-choice-title">
    <button class="course-choice-close" type="button" aria-label="Close" on:click={() => { mobileCourseChoice = null; }}>×</button>
    <p class="course-choice-kicker">Choose your mode</p>
    <h2 id="course-choice-title">{mobileCourseChoice.name}</h2>
    <a class="course-choice-action learn" href={learnHref(mobileCourseChoice)} on:click={(event) => openLearn(event, mobileCourseChoice!)}>
      <span><strong>Learn</strong><small>Work through guided examples</small></span><b>→</b>
    </a>
    {#if mobileCourseChoice.status.measurable}
      <a class="course-choice-action mastery" href={`/practice/skill/${mobileCourseChoice.id}`}>
        <span><strong>Mastery Test</strong><small>Prove it in fresh positions</small></span><b>→</b>
      </a>
    {/if}
  </div>
{/if}
<Footer maxWidth={1320} />

<style>
  :global(body){background-color:#090a08}
  .correction-overlay{position:fixed;inset:0;z-index:650;box-sizing:border-box;overflow:auto;padding:18px;background:#090a08;color:#eeeae3;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .hero-sub{max-width:680px;margin:12px 0 0;color:#aaa9a2;font-size:.94rem;line-height:1.6;text-wrap:balance}
  .journey{position:relative;isolation:isolate;width:min(1320px,calc(100% - 48px));margin:0 auto;padding:34px 0 80px;color:#eeeae3;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .journey::before{content:'';position:absolute;z-index:-1;top:-150px;left:50%;width:min(900px,100vw);height:520px;transform:translateX(-50%);background:radial-gradient(ellipse at center,rgba(68,204,68,.095),rgba(68,204,68,.025) 38%,transparent 70%);pointer-events:none}
  .hero{max-width:880px;margin:0 auto 26px;text-align:center}.hero h1{margin:8px 0 0;color:#f7f8f4;background:linear-gradient(180deg,#ffffff 30%,#bdf0cb);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;font-size:clamp(2.35rem,4.5vw,3.45rem);font-weight:950;letter-spacing:-.055em;line-height:1.02;padding-bottom:.18em;margin-bottom:-.14em;text-wrap:balance}
  .hero.compact{display:flex;flex-direction:column;align-items:center;margin-bottom:26px}.hero.compact h1{font-size:clamp(2.35rem,4.5vw,3.45rem)}
  .hero-level-test{position:relative;display:inline-flex;margin-top:14px;padding:12px 20px;overflow:hidden;border-radius:11px;background:linear-gradient(180deg,#72e293,#55c879);color:#07150a;font-size:.9rem;font-weight:900;text-decoration:none;box-shadow:0 3px 0 #28753c,0 10px 28px rgba(68,204,68,.13);transition:background .15s,box-shadow .18s,transform .15s}.hero-level-test::after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 20%,rgba(255,255,255,.3) 45%,transparent 70%);transform:translateX(-130%);transition:transform .5s ease}.hero-level-test:hover{background:linear-gradient(180deg,#83eba0,#60d183);box-shadow:0 4px 0 #28753c,0 14px 32px rgba(68,204,68,.2);transform:translateY(-1px)}.hero-level-test:hover::after{transform:translateX(130%)}
  .hero-free-lesson{display:none;margin-top:12px}
  .elo-test-action{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;margin:-8px 0 28px}.elo-test-action .hero-level-test{margin-top:0}
  .catalog-intro{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin:0 0 14px;scroll-margin-top:82px}.catalog-intro h2{margin:0 0 3px;color:#f7f8f4;font-size:1.45rem;letter-spacing:-.035em;line-height:1.1}
  .catalog-progress{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}.catalog-progress>span{display:inline-flex;align-items:center;gap:7px;padding:8px 11px;border:1px solid #30322d;border-radius:9px;background:#141512;color:#b2b5ad;font-size:.72rem;font-weight:750;white-space:nowrap}.catalog-progress strong{color:#f1f3ed;font-size:.78rem;font-variant-numeric:tabular-nums}
  .tier-block.path{position:relative;margin:0 0 46px;padding-top:18px;border-top:3px solid var(--tier-accent);scroll-margin-top:76px}
  .tier-block.path::before{content:'';position:absolute;top:-3px;right:0;left:0;height:3px;background:var(--tier-accent);box-shadow:0 0 18px color-mix(in srgb,var(--tier-accent) 35%,transparent)}
  .tier-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:5px 12px;margin:0 0 18px;color:#fff;font-size:1.55rem;font-weight:950;letter-spacing:-.025em}
  .tier-toggle{width:100%;padding:0;border:0;background:transparent;text-align:left;font-family:inherit;cursor:default}
  .tier-head span,.here-pill{white-space:nowrap}.tier-head>span{color:var(--tier-accent)}.tier-head small{color:#a7aaa2;font-size:.92rem;font-weight:750;letter-spacing:0}
  .here-pill{padding:4px 10px;border-radius:999px;background:#44cc44;color:#0a1f0a;font-size:.68rem;font-style:normal;font-weight:900}
  .tier-block.here .tier-head span{color:#6de579}
  .lesson-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
  .lesson-card{position:relative;display:grid;min-height:204px;grid-template-columns:176px minmax(0,1fr);gap:16px;padding:14px;overflow:hidden;border:1px solid #292c27;border-radius:18px;background:linear-gradient(145deg,rgba(25,26,23,.96),rgba(18,19,17,.92));color:inherit;text-decoration:none;box-shadow:0 12px 34px rgba(0,0,0,.13);transition:border-color .22s,background .22s,box-shadow .22s,transform .22s cubic-bezier(.2,.8,.2,1);cursor:pointer}
  .lesson-card::after{content:'';position:absolute;inset:0;background:radial-gradient(420px circle at 25% 0%,rgba(98,219,132,.07),transparent 52%);opacity:0;transition:opacity .22s;pointer-events:none}
  .lesson-card:hover,.lesson-card:focus-visible{transform:translateY(-4px);border-color:rgba(98,219,132,.7);background:linear-gradient(145deg,#1d211c,#171916);box-shadow:0 18px 42px rgba(0,0,0,.28),0 0 0 1px rgba(98,219,132,.08);outline:none}.lesson-card:hover::after,.lesson-card:focus-visible::after{opacity:1}.lesson-card.current{border-color:rgba(98,219,132,.7);background:linear-gradient(145deg,rgba(30,42,31,.98),rgba(19,24,19,.95));box-shadow:0 0 0 1px rgba(68,204,68,.14),0 14px 38px rgba(0,0,0,.18),0 0 34px rgba(68,204,68,.07)}.lesson-card.current::before{content:'';position:absolute;z-index:2;top:0;left:22px;width:68px;height:2px;border-radius:0 0 999px 999px;background:#62db84;box-shadow:0 0 14px rgba(98,219,132,.8)}.lesson-card.review-due{border-color:rgba(68,204,68,.45)}
.moment{display:flex;align-items:center;gap:12px;margin:0 auto 14px;padding:12px 16px;border-radius:14px;color:#e8e5de;font-size:.9rem;line-height:1.45;text-decoration:none;text-align:left}.moment strong{color:#fff}.moment-icon{flex:none;font-size:1.2rem}.moment-close{margin-left:auto;flex:none;border:0;background:none;color:#9a978f;font-size:1.3rem;line-height:1;cursor:pointer}.moment-close:hover{color:#fff}.tier-up{border:1px solid rgba(68,204,68,.45);background:#0f1a11}
  .mini-board{position:relative;z-index:1;display:block;width:176px;height:176px;flex:none;overflow:hidden;border-radius:10px;background:#0b0c0a;box-shadow:0 10px 26px rgba(0,0,0,.36),0 0 0 1px rgba(255,255,255,.04);transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .25s}.mini-board :global(.mini-board){width:176px!important;height:176px!important;border-radius:10px!important}.lesson-card:hover .mini-board{transform:scale(1.015);box-shadow:0 14px 30px rgba(0,0,0,.42),0 0 0 1px rgba(255,255,255,.06)}.board-fallback{display:grid;width:100%;height:100%;place-items:center;color:#777;font-size:2rem}
  .lesson-info{display:flex;min-width:0;flex-direction:column;padding:2px 0}.lesson-title-row{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.lesson-title-row>strong{color:#fff;font-size:1.2rem;line-height:1.22;letter-spacing:-.01em}
  .badges{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:4px}.badges em{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:999px;font-size:.66rem;font-style:normal;font-weight:850;white-space:nowrap}
  .mastered-badge{background:#1f1f1d;color:#a9a69f}.review-badge,.practice-badge,.up-next{background:#132a19;color:#8ce88f;box-shadow:inset 0 0 0 1px rgba(68,204,68,.35)}
  .hook{display:-webkit-box;margin-top:6px;overflow:hidden;color:#a1a1aa;font-size:.83rem;line-height:1.45;line-clamp:4;-webkit-box-orient:vertical;-webkit-line-clamp:4}
  .track-label{display:flex;justify-content:space-between;gap:10px;margin-top:auto;margin-bottom:7px;color:#8f8c85;font-size:.74rem;font-weight:700}.track-label b{color:#e4e1da;font-weight:850}.smooth-track{position:relative;display:block;height:7px;overflow:hidden;border-radius:999px;background:#292b27;box-shadow:inset 0 1px 2px rgba(0,0,0,.4)}.smooth-track i{position:absolute;top:0;bottom:0;left:0;border-radius:999px;transition:width .65s cubic-bezier(.2,.8,.2,1)}
  .progress-fill{background:linear-gradient(90deg,#38b95e,#73e690);box-shadow:0 0 10px rgba(68,204,68,.45)}.progress-fill.complete{background:linear-gradient(90deg,#50d86a,#92f09f)}
  .card-action{margin-top:10px;color:#d4d4d8;font-size:.8rem;font-weight:750;transition:color .15s}.lesson-card:hover .card-action{color:#fff}
  .coming-soon{display:flex;flex-direction:column;align-items:center;padding:60px 20px;border:1px dashed #363830;border-radius:18px;text-align:center}.coming-soon span{font-size:3rem;color:#777}.coming-soon h2{margin:10px 0 5px}.coming-soon p{margin:0;color:#858980}.warn,.disclaimer{margin:30px auto 0;color:#74776f;font-size:.7rem;text-align:center}.warn{color:#d5b550}.disclaimer{max-width:70ch}
  @media(max-width:767px){.lesson-grid{grid-template-columns:1fr}}
  .course-choice-scrim,.course-choice{display:none}
  @media(max-width:640px){
    .hero-free-lesson{display:inline-flex}
    .tier-block.path{margin-bottom:10px;padding-top:0;border:1px solid color-mix(in srgb,var(--tier-accent) 28%,#252721);border-radius:15px;background:color-mix(in srgb,var(--tier-accent) 5%,#11120f);scroll-margin-top:64px;overflow:hidden}.tier-block.path::before{display:none}
    .tier-head{min-height:64px;margin:0;padding:12px 14px;}.tier-head>span{color:var(--tier-accent)}.tier-head small{flex-basis:100%;margin-top:-7px}.lesson-grid{padding:0 10px 10px}
    .course-choice-scrim{display:block;position:fixed;inset:0;z-index:710;background:rgba(0,0,0,.68);backdrop-filter:blur(3px)}
    .course-choice{display:block;position:fixed;z-index:711;right:10px;bottom:10px;left:10px;padding:20px;border:1px solid #383b33;border-radius:22px;background:#171814;color:#f5f3ee;box-shadow:0 24px 70px rgba(0,0,0,.62);animation:choice-up .18s ease-out}
    .course-choice-kicker{margin:0 34px 5px 0;color:#62db84;font-size:.68rem;font-weight:950;letter-spacing:.11em;text-transform:uppercase}.course-choice h2{margin:0 34px 17px 0;font-size:1.3rem;letter-spacing:-.025em}.course-choice-close{position:absolute;top:12px;right:12px;width:34px;height:34px;padding:0;border:0;border-radius:10px;background:#24261f;color:#a7aaa1;font:inherit;font-size:1.3rem}.course-choice-action{display:flex;align-items:center;justify-content:space-between;gap:15px;margin-top:10px;padding:14px 15px;border-radius:14px;color:#0c160e;text-decoration:none;box-shadow:0 3px 0 #27673c}.course-choice-action.learn{background:#62db84}.course-choice-action.mastery{border:1px solid #45483f;background:#252720;color:#f2f0ea;box-shadow:0 3px 0 #0d0e0c}.course-choice-action span{display:grid;gap:3px}.course-choice-action strong{font-size:.94rem}.course-choice-action small{font-size:.72rem;font-weight:700;opacity:.7}.course-choice-action>b{font-size:1.15rem}@keyframes choice-up{from{opacity:0;transform:translateY(12px)}}
  }
  @media(max-width:560px){.journey{width:min(100% - 32px,1320px);padding:24px 0 48px}.journey::before{top:-110px;height:400px}.hero{margin-bottom:22px}.hero.compact h1{font-size:2.15rem}.hero-sub{font-size:.86rem;line-height:1.55}.hero-level-test{margin-top:12px;padding:11px 18px;font-size:.86rem}.elo-test-action{flex-direction:column;margin:-7px 0 25px}.elo-test-action .hero-level-test{margin-top:0}.catalog-intro{align-items:flex-start;flex-direction:column;gap:10px;margin-bottom:14px}.catalog-intro h2{font-size:1.2rem}.catalog-progress{justify-content:flex-start}.catalog-progress>span{padding:7px 9px;font-size:.66rem}.lesson-grid{gap:14px}.lesson-card{grid-template-columns:112px minmax(0,1fr);gap:12px;min-height:152px;padding:12px;border-radius:15px}.lesson-card:hover,.lesson-card:focus-visible{transform:translateY(-2px)}.mini-board{width:112px;height:112px}.mini-board :global(.mini-board){width:112px!important;height:112px!important}.lesson-title-row>strong{font-size:1rem}.hook{font-size:.74rem;-webkit-line-clamp:3;line-clamp:3}.badges em{padding:3px 6px;font-size:.6rem}.badges em :global(svg){display:none}.card-action{margin-top:8px;font-size:.74rem}}
  @media(prefers-reduced-motion:reduce){.lesson-card,.mini-board,.smooth-track i,.hero-level-test::after{transition:none}.lesson-card:hover,.lesson-card:focus-visible,.lesson-card:hover .mini-board{transform:none}}
  /* Arrived from the result card's "View recommended courses": light it up. */
  .lesson-card.spotlight{border-color:#62db84;box-shadow:0 0 0 2px rgba(98,219,132,.55),0 0 46px rgba(98,219,132,.28);animation:spotlight 1.3s ease 2}
  @keyframes spotlight{50%{box-shadow:0 0 0 4px rgba(98,219,132,.35),0 0 60px rgba(98,219,132,.4)}}
  @media(prefers-reduced-motion:reduce){.lesson-card.spotlight{animation:none}}
</style>
