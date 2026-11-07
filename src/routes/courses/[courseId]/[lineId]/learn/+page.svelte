<script lang="ts">
  import EmojiText from '$lib/components/EmojiText.svelte';
  import { MASTERY_SETS, masteryEvidenceMatches } from '$lib/journey/masterySets';
  // Learn mode: walk the verified main line step by step. The defender's
  // replies (mainLine steps where mover === 'black') play automatically;
  // the player supplies every White (attacking) move. A wrong move gets a
  // gentle nudge and a retry. The move stays hidden until the learner asks
  // for a hint; instructional visuals are then revealed on demand.
  import { onMount, onDestroy, tick } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/stores';
  import { SITE_URL } from '$lib/siteUrl';
  import type { PublicLessonGuide } from '$lib/content/publicLessonGuides';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { celebrateLessonComplete } from '$lib/confetti';
  import MoveEffect from '$lib/components/MoveEffect.svelte';
  import { pieceSet, boardTheme, coachTone, arrowMode } from '$lib/stores/progress';
  import { retryLine, wrongLine } from '$lib/voice';
  import { track } from '$lib/analytics';
  import { authLoading, authModalRequested, currentUser, setAuthReturnPath, showSignInModal } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import { showFeaturePaywall } from '$lib/stores/paywall';
  import { fetchServerJourney } from '$lib/journey/loader';
  import { isFreeLessonRef, nextPremiumGain, type NextGain } from '$lib/journey/ratingResult';
  import { loadJourneyProfile } from '$lib/journey/profileStore';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { lessonLearned, markExamplesDone, markLearnComplete, readLineProgress, rememberCourseHref } from '$lib/courses/progress';
  import { learnedLessonFromUrl, withLearnedLesson, withoutLearnedParam } from '$lib/courses/learnedReturn';
  import { coachParagraphs, displayCoachText, splitPlayLine } from '$lib/courses/coachCopy';
  import { arrowsForMode, lessonVisuals } from '$lib/courses/lessonVisuals';
  import { authedFetch } from '$lib/authedFetch';
  import { priceFrom, priceSummary, pricingVariant } from '$lib/experiments/pricing';
  import { loadReviewFlags, isLineUnderReview } from '$lib/courses/reviewFlags';
  import { validatePosition } from '$lib/trainer/validatePosition';
  import type { Course, CourseLevelListing, Line, MainLineStep } from '$lib/courses/types';
  import { acceptedMoveSan, classifyLearnMove, isPromotionMove } from '$lib/courses/acceptedMoves';
  import { lessonStageProgress, shouldPauseForStage } from '$lib/courses/lessonStages';
  import { recordActivity } from '$lib/journey/activity';
  import { LEVELS, skillForLesson } from '$lib/levels';
  import Icon from '$lib/components/Icon.svelte';
  import LessonSettings from '$lib/components/LessonSettings.svelte';
  import { courseGameSolved } from '$lib/courses/gameProgress';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import { promptSignup } from '$lib/signupPrompt';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  export let data: {
    course: { id: string; trackId: string; title: string; description: string; levels: CourseLevelListing[] };
    lesson: CourseLevelListing;
    lessonIndex: number;
    previousLesson: CourseLevelListing | null;
    nextLesson: CourseLevelListing | null;
    trackTitle: string;
    trackDescription: string;
    isFree: boolean;
    seoTitle: string;
    metaDescription: string;
    guide: PublicLessonGuide | null;
    lucenaPracticeEnabled: boolean;
    convertItCount?: number;
    holdTheDrawCount?: number;
    puzzleCount?: number;
    safeOrBlunderCount?: number;
    courseExampleCounts?: Record<string, number>;
    skillExamples?: Array<{ courseId: string; lessonId: string; title: string; examples: number }>;
  };

  const courseId = $page.params.courseId as string;
  // A finished rating test may grant this exact diagnosed lesson as a single
  // personalized sample. The API verifies ownership and the missed skill;
  // this query value is only a reference, never authorization by itself.
  const resultExamId = $page.url.searchParams.get('result');
  const resultAccessQuery = resultExamId ? `?result=${encodeURIComponent(resultExamId)}` : '';
  const initialLessonUrl = `/api/lessons/${encodeURIComponent(courseId)}/${encodeURIComponent($page.params.lineId as string)}${resultAccessQuery}`;
  // Mutable: continueSequence() below advances this (and `line`) in place,
  // without a route change, when the current Line is one example of a
  // multi-example custom level (see Line.sequenceId in $lib/courses/types).
  let lineId = $page.params.lineId as string;

  // Coaching-copy edits saved earlier through the (now removed) in-page
  // editor live in Supabase and are layered over the course JSON at load
  // time. To retire them: run `node scripts/courses/apply-copy-overrides.mjs
  // <courseId>` to fold them into content/courses/<courseId>.json, then delete
  // loadCopyOverrides(), the API route, and drop the table.
  interface StepCopyOverride {
    coachText: string;
    coachPrompt: string;
  }

  interface LineCopyOverride {
    steps: Record<string, StepCopyOverride>;
    completionText?: string;
  }

  interface CourseCopyOverrides {
    version: 1;
    courseId: string;
    lines: Record<string, LineCopyOverride>;
  }

  // A lesson that's free in full, for visitors who aren't buying yet.
  const FREE_STARTER = { course: 'pawn-endgame-fundamentals', line: 'rule-of-the-square-box' };

  type Phase = 'loading' | 'not-found' | 'premium-locked' | 'under-review' | 'guard-failed' | 'prompt' | 'auto' | 'alternative' | 'wrong' | 'promotion' | 'refuted' | 'better' | 'stage-break' | 'example-complete' | 'preview-end' | 'complete';

  // T003b step 5: validatePosition() is the runtime guard — it works from
  // the FEN alone, independently of static/course-review-flags.json (which
  // can only be as fresh as its last regeneration). Every place a position
  // reaches the board goes through this first; on failure the board never
  // renders that position at all.
  function guardOrFail(fen: string): boolean {
    const result = validatePosition(fen);
    if (!result.valid) {
      console.error('[learn] validatePosition rejected a position', fen, result.reasons, result.parseError);
      phase = 'guard-failed';
      return false;
    }
    return true;
  }
  let phase: Phase = 'loading';

  let course: Course | null = null;
  const learnLines = data.course.levels;
  let line: Line | null = null;
  let userSteps: MainLineStep[] = []; // the White (attacker) steps the player actually plays
  let stepIndex = 0; // index into line.mainLine (both colors)
  // The funny tone is the default, so the first lesson says once how to switch
  // to plain English. Seen after a tap, a dismissal or the first move.
  const TONE_HINT_KEY = 'cc-tone-hint-seen';
  let toneHintSeen = true; // until storage has been read in the browser
  function markToneHintSeen() {
    toneHintSeen = true;
    try { localStorage.setItem(TONE_HINT_KEY, '1'); } catch { /* storage unavailable */ }
  }
  function switchToClassic() { coachTone.set('classic'); markToneHintSeen(); track('tone_hint_switched', { courseId, lineId }); }
  $: showToneHint = !toneHintSeen && $coachTone === 'funny' && stepIndex === 0 && !!coachText;
  $: if (!toneHintSeen && stepIndex > 0) markToneHintSeen();
  let userStepNumber = 0; // 1-based count of White steps completed, for the progress counter
  let lastStageBreakAt = 0;
  // Number of plies currently shown on the board. Normally this follows
  // stepIndex (the live lesson position); it can trail it while the learner
  // reviews moves they have already played.
  let reviewIndex = 0;

  let boardEl: HTMLDivElement | null = null;
  let moveEffect: { dest: string; correct: boolean; neutral: boolean; id: number } | null = null;

  function showMoveEffect(dest: string, correct: boolean, neutral = false) {
    const id = Date.now();
    moveEffect = { dest, correct, neutral, id };
    setTimeout(() => {
      if (moveEffect?.id === id) moveEffect = null;
    }, 500);
  }
  let panelEl: HTMLDivElement | null = null;
  let coachBubbleEl: HTMLDivElement | null = null;
  let coachHasOverflow = false;
  let coachScrolledToEnd = true;
  const engine = createTrainerEngine();
  let wrongAttempts = 0;
  let correctAlternativeSan: string | null = null;
  let wrongSan: string | null = null;
  let boardFailFlash = false;
  let copyOverrides: CourseCopyOverrides = { version: 1, courseId, lines: {} };
  // Set when this lesson has a Lesson Challenge; the completion screen then
  // offers it as an optional extra next to the usual next-lesson button.
  let practiceHref: string | null = null;
  let skillMasterySolved = 0;
  let boardFlipped = false;
  let trainingModeChosen = false;
  let trialOfferCelebrated = false;

  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  function prepareBoardInput() {
    engine.refreshBounds();
    if ((phase === 'prompt' || phase === 'better') && reviewIndex === stepIndex) {
      engine.enableUserMoves();
    }
  }

  function refreshBoardBoundsOnPointerdown(node: HTMLElement) {
    node.addEventListener('pointerdown', prepareBoardInput, { capture: true });
    return {
      destroy: () => node.removeEventListener('pointerdown', prepareBoardInput, { capture: true })
    };
  }

  async function resetPanelScroll() {
    await tick();
    panelEl?.scrollTo({ top: 0 });
  }

  function updateCoachScrollState() {
    if (!coachBubbleEl) {
      coachHasOverflow = false;
      coachScrolledToEnd = true;
      return;
    }
    coachHasOverflow = coachBubbleEl.scrollHeight > coachBubbleEl.clientHeight + 2;
    coachScrolledToEnd = coachBubbleEl.scrollTop + coachBubbleEl.clientHeight >= coachBubbleEl.scrollHeight - 2;
  }

  // Phones: a step too long for the small coach box grows to fill most of the
  // screen, so it reads in one go instead of scrolling inside a few lines. The
  // board shrinks to a small copy underneath while it's open; "Back to board"
  // returns.
  let coachExpanded = false;
  function openCoach() {
    coachExpanded = true;
    track('coach_expand_clicked', { courseId, lineId: line?.sequenceId ?? lineId, step: stepIndex });
    window.scrollTo({ top: 0 });
  }
  async function closeCoach() {
    coachExpanded = false;
    await tick();
    updateCoachScrollState();
    window.scrollTo({ top: 0 });
  }
  // A new step or state starts back on the board.
  $: if (stepIndex >= 0 && phase) coachExpanded = false;

  async function resetCoachScroll() {
    await tick();
    if (!coachBubbleEl) return;
    coachBubbleEl.scrollTop = 0;
    updateCoachScrollState();
    requestAnimationFrame(updateCoachScrollState);
  }

  function currentStep(): MainLineStep | null {
    return line?.mainLine[stepIndex] ?? null;
  }

  async function playAutoSteps() {
    // Auto-play every consecutive Black step, landing on the next White
    // step (or the end of the line).
    while (true) {
      // Course data is validated at build time, but the runtime must never
      // ask for another move after checkmate, stalemate or insufficient
      // material. A repetition is only claimable, so a lesson that
      // demonstrates one plays on.
      if (engine.isBoardTerminal()) {
        stepIndex = line?.mainLine.length ?? stepIndex;
        break;
      }
      const step = currentStep();
      if (!step || step.mover === (line?.sideToMove ?? 'white')) break;
      phase = 'auto';
      await delay(220);
      const result = engine.playStep({ move: step.moveSan, uci: step.moveUci });
      if (!result.ok) { console.error('[learn] failed to apply defender move', step); break; }
      if (!guardOrFail(engine.getFen())) return;
      playSound(result.capture ? 'capture' : 'move');
      stepIndex++;
      reviewIndex = stepIndex;
    }
    const next = currentStep();
    if (!next) {
      // A multi-example custom level: more examples left in this line's
      // sequence, so pause on a lightweight "Continue" instead of the full
      // completion screen — see continueSequence() and Line.sequenceId.
      if (line?.sequenceId && line.sequenceIndex && line.sequenceCount && line.sequenceIndex < line.sequenceCount) {
        const hasNext = course?.lines.some(
          (candidate) => candidate.sequenceId === line!.sequenceId && candidate.sequenceIndex === line!.sequenceIndex! + 1,
        );
        if (hasNext) {
          phase = 'example-complete';
          // Save it, so leaving now resumes at the next example rather than
          // starting the lesson over.
          markExamplesDone(courseId, line.sequenceId, line.sequenceIndex);
          rememberCourseHref(`/courses/${courseId}/${line.sequenceId}/learn?example=${line.sequenceIndex + 1}`);
          if (line.sequenceCount >= 5 && line.sequenceIndex % PART_SIZE === 0) {
            celebrateLessonComplete();
            track('lesson_part_completed', { courseId, lineId: line.sequenceId, part: line.sequenceIndex / PART_SIZE, parts: Math.ceil(line.sequenceCount / PART_SIZE) });
          }
          void resetPanelScroll();
          return;
        }
      }

      // A free preview ends after its one example: offer the rest, and
      // don't mark a lesson finished that they've only sampled.
      if (previewTotal) {
        phase = 'preview-end';
        if (line?.sequenceId) markExamplesDone(courseId, line.sequenceId, line.sequenceIndex ?? 2);
        countStep('lesson_preview_completed');
        track('lesson_preview_completed', { courseId, lineId: line?.sequenceId ?? lineId, total: previewTotal });
        void resetPanelScroll();
        return;
      }

      phase = 'complete';
      void resetPanelScroll();
      celebrateLessonComplete();
      // A guest has just learned something worth keeping: ask, once the confetti lands.
      promptSignup('lesson-save', 'lesson_completed', { delayMs: 1800 });
      if (line) {
        // A multi-example level is only ever listed on the course page
        // under its first example's id (see customLevels.ts) — progress,
        // "next level" and analytics all need to key off that entry id
        // even while the player is actually sitting on the last example.
        const progressLineId = line.sequenceId ?? lineId;
        markLearnComplete(courseId, progressLineId);
        void recordActivity({ kind: 'lesson', courseId, lessonId: progressLineId });
        const completedIndex = learnLines.findIndex((candidate) => candidate.id === progressLineId);
        const followingLine = completedIndex >= 0 ? learnLines[completedIndex + 1] : null;
        if (followingLine) rememberCourseHref(`/courses/${courseId}/${followingLine.id}/learn`);
        countStep('lesson_completed');
        if (resultExamId) countStepOnce('rating_result_lesson_completed');
        track('course_learn_completed', { courseId, lineId: progressLineId });
        track('activation_completed', { kind: 'course', course_id: courseId, line_id: progressLineId });
        if (practiceHref) track('lesson_challenge_offered', { courseId, lineId: progressLineId });
      }
      return;
    }
    if (shouldPauseForStage(userStepNumber, userSteps.length, lastStageBreakAt)) {
      lastStageBreakAt = userStepNumber;
      engine.disableUserMoves();
      phase = 'stage-break';
      void resetPanelScroll();
      track('course_learn_stage_completed', {
        courseId,
        lineId,
        completedMoves: userStepNumber,
        totalMoves: userSteps.length,
      });
      return;
    }
    wrongAttempts = 0;
    correctAlternativeSan = null;
    betterMoveText = null;
    const lineIndex = line ? learnLines.findIndex((candidate) => candidate.id === (line!.sequenceId ?? line!.id)) : -1;
    // The coach text refers to these ("Gold shows the box…"), so they are
    // part of the lesson, not a hint.
    const visuals = line ? lessonVisuals(courseId, line, stepIndex, lineIndex) : null;
    drawVisuals(visuals, stepIndex);
    engine.enableUserMoves();
    phase = 'prompt';
    void resetPanelScroll();
  }

  // A pawn that reaches the last rank waits here until the learner picks a piece.
  let pendingPromotion: { orig: string; dest: string } | null = null;
  const promotionChoices = [
    { piece: 'q', name: 'queen' },
    { piece: 'r', name: 'rook' },
    { piece: 'b', name: 'bishop' },
    { piece: 'n', name: 'knight' },
  ] as const;
  $: promotionColor = pendingPromotion?.dest[1] === '1' ? 'black' : 'white';
  $: promotionMenuFromTop = pendingPromotion
    ? ((line?.sideToMove ?? 'white') === 'white'
      ? pendingPromotion.dest[1] === '8'
      : pendingPromotion.dest[1] === '1')
    : true;
  $: promotionMenuStyle = pendingPromotion
    ? `left: ${(((line?.sideToMove ?? 'white') === 'white'
      ? 'abcdefgh'.indexOf(pendingPromotion.dest[0])
      : 7 - 'abcdefgh'.indexOf(pendingPromotion.dest[0])) * 12.5)}%;`
    : '';
  // Explanation for a legal move the lesson calls instructively wrong.
  let refutedText: string | null = null;
  let refutedFen: string | null = null;
  // Explanation for a legal move that is better than the scene's test move.
  let betterMoveText: string | null = null;

  // Back to the decision the refuted move was played from.
  function retryAfterRefutation() {
    if (phase !== 'refuted' || !refutedFen) return;
    engine.loadFen(refutedFen);
    engine.syncBoard();
    refutedText = null;
    refutedFen = null;
    phase = 'prompt';
    engine.enableUserMoves();
  }

  async function onUserMove(orig: string, dest: string) {
    // A result-preserving move may be better than the lesson's teaching
    // move. Keep that explanation on screen, but do not turn it into a
    // modal acknowledgement: the learner can immediately play the move
    // the example is designed to demonstrate.
    // A move dragged while a reply is still animating: queue it as a premove
    // (played once the prompt is back) rather than leave the board out of step.
    if (phase !== 'prompt' && phase !== 'better' && phase !== 'wrong') { engine.holdMove(orig, dest); return; }
    betterMoveText = null;
    trainingModeChosen = true;
    // Claim the input synchronously. Without this, another drag/click can be
    // delivered before the async reply sequence locks the board, leaving the
    // visual board ahead of the lesson state.
    phase = 'auto';
    engine.disableUserMoves();
    engine.cancelPremove();
    unlockAudio();
    const step = currentStep();
    if (!step || step.mover !== (line?.sideToMove ?? 'white')) {
      engine.revertToCurrent();
      engine.enableUserMoves();
      phase = 'prompt';
      return;
    }
    if (isPromotionMove(step, orig, dest)) {
      engine.revertToCurrent();
      pendingPromotion = { orig, dest };
      phase = 'promotion';
      return;
    }
    await evaluateLearnerMove(step, orig, dest, undefined);
  }

  async function choosePromotion(piece: string) {
    const pending = pendingPromotion;
    const step = currentStep();
    if (!pending || !step) return;
    pendingPromotion = null;
    phase = 'auto';
    engine.disableUserMoves();
    await evaluateLearnerMove(step, pending.orig, pending.dest, piece);
  }

  function cancelPromotion() {
    if (!pendingPromotion) return;
    pendingPromotion = null;
    phase = 'prompt';
    engine.enableUserMoves();
  }

  async function evaluateLearnerMove(step: MainLineStep, orig: string, dest: string, promotion: string | undefined) {
    countStepOnce('first_play'); // first move the learner actually tries
    const verdict = classifyLearnMove(step, orig, dest, promotion);
    if (verdict.kind === 'refuted') {
      // Play the move out so the learner sees it, explain why it fails, then
      // return to this same decision rather than restarting the level.
      engine.revertToCurrent();
      engine.disableUserMoves();
      engine.applyMoveToGame(orig, dest, promotion);
      engine.syncBoard([orig as any, dest as any]);
      showMoveEffect(dest, false);
      if (verdict.reply) {
        // Show the punishment, not just the claim that one exists.
        await delay(350);
        const reply = verdict.reply;
        const fenBeforeReply = engine.getFen();
        engine.applyMoveToGame(reply.slice(0, 2), reply.slice(2, 4), reply[4]);
        engine.syncBoard([reply.slice(0, 2) as any, reply.slice(2, 4) as any]);
        playMoveSound(fenBeforeReply, reply.slice(0, 2), reply.slice(2, 4), reply[4]);
      }
      playSound('fail');
      refutedText = verdict.text;
      refutedFen = step.fenBefore;
      phase = 'refuted';
      void resetPanelScroll();
      return;
    }
    if (verdict.kind === 'better-move') {
      // This move is genuinely better than the scene's test move. Show why,
      // without the fail sound or attempt count the test move itself earns.
      // The position is reset, but remains playable so the explanation does
      // not add an unnecessary "Got it" step.
      engine.revertToCurrent();
      playMoveSound(engine.getFen(), orig, dest, promotion);
      showMoveEffect(dest, true, true);
      betterMoveText = verdict.text;
      phase = 'better';
      engine.enableUserMoves();
      void resetPanelScroll();
      return;
    }
    if (verdict.kind !== 'teaching-line') {
      engine.revertToCurrent();
      engine.disableUserMoves();
      if (verdict.kind === 'correct-alternative') {
        correctAlternativeSan = acceptedMoveSan(step, verdict.uci);
        phase = 'alternative';
        playMoveSound(engine.getFen(), orig, dest, promotion);
        showMoveEffect(dest, true, true);
        void resetPanelScroll();
        await delay(700);
        if (currentStep() === step) {
          correctAlternativeSan = null;
          phase = 'prompt';
          engine.enableUserMoves();
        }
        return;
      }
      // A genuine wrong move: show the explanation, then return to this exact
      // decision. Earlier correct moves stay completed; making the learner
      // replay the whole level turns one slip into unnecessary busywork.
      // The message stays up until the next try, and the board takes that
      // try straight away, so it can't vanish before it has been read.
      wrongAttempts++;
      wrongSan = acceptedMoveSan(step, orig + dest + (promotion ?? ''));
      phase = 'wrong';
      boardFailFlash = true;
      setTimeout(() => { boardFailFlash = false; }, 900);
      playSound('fail');
      showMoveEffect(dest, false);
      engine.enableUserMoves();
      void resetPanelScroll();
      return;
    }
    const fenBeforeMove = engine.getFen();
    engine.applyMoveToGame(orig, dest, promotion);
    if (!guardOrFail(engine.getFen())) return;
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(fenBeforeMove, orig, dest, promotion);
    showMoveEffect(dest, true);
    engine.setAutoArrowsAndSquares([], []);
    wrongAttempts = 0;
    wrongSan = null;
    userStepNumber++;
    stepIndex++;
    reviewIndex = stepIndex;
    await tick();
    await playAutoSteps();
  }

  function showReviewPosition(nextIndex: number) {
    if (!line || phase === 'auto' || phase === 'wrong' || phase === 'alternative' || phase === 'better') return;
    const bounded = Math.max(0, Math.min(stepIndex, nextIndex));
    reviewIndex = bounded;
    const fen = bounded === 0 ? line.startFen : line.mainLine[bounded - 1].fenAfter;
    engine.cancelPremove();
    engine.loadFen(fen);
    const reviewedMove = bounded > 0 ? line.mainLine[bounded - 1].moveUci : null;
    const lineIndex = learnLines.findIndex((candidate) => candidate.id === (line!.sequenceId ?? line!.id));
    const reviewVisuals = lessonVisuals(courseId, line, bounded, lineIndex);
    drawVisuals(reviewVisuals, bounded);
    // syncBoard turns dragging back on whenever it's White's turn in
    // whatever FEN was just loaded — true for every reviewed slide, since
    // each one is a position where White is about to move. Reviewing a
    // past slide must NOT leave the board draggable: the underlying
    // chess.js game is now sitting at that stale position while stepIndex
    // still points at the live one, so completing a move there gets
    // classified against the live expected step and corrupts the lesson.
    // enableUserMoves()/disableUserMoves() below always has the final say.
    engine.syncBoard(reviewedMove
      ? [reviewedMove.slice(0, 2) as any, reviewedMove.slice(2, 4) as any]
      : undefined);
    if (bounded === stepIndex && phase === 'prompt') {
      const visuals = lessonVisuals(courseId, line, stepIndex, lineIndex);
      drawVisuals(visuals, stepIndex);
      engine.enableUserMoves();
    } else {
      engine.disableUserMoves();
    }
  }

  function reviewBackward() {
    if (!line) return;
    const previousSlide = line.mainLine
      .map((candidate, index) => candidate.mover === (line?.sideToMove ?? 'white') ? index : -1)
      .filter((index) => index >= 0 && index < reviewIndex)
      .at(-1);
    if (previousSlide !== undefined) showReviewPosition(previousSlide);
  }

  function reviewForward() {
    if (!line) return;
    const nextSlide = line.mainLine
      .map((candidate, index) => candidate.mover === (line?.sideToMove ?? 'white') ? index : -1)
      .find((index) => index > reviewIndex && index <= stepIndex);
    showReviewPosition(nextSlide ?? stepIndex);
  }

  // Draws a step's arrows and squares, honouring the player's arrow setting.
  function drawVisuals(visuals: ReturnType<typeof lessonVisuals>, index: number) {
    engine.setAutoArrowsAndSquares(
      // get(), not $arrowMode: when the setting changes, the component's copy updates after the redraw.
      arrowsForMode(visuals?.arrows ?? [], line?.mainLine[index]?.moveUci, get(arrowMode)),
      visuals?.squares ?? [],
    );
  }

  // Changing the setting redraws the current prompt straight away.
  function redrawArrows() {
    if (!line || phase !== 'prompt' || reviewIndex !== stepIndex) return;
    const lineIndex = learnLines.findIndex((candidate) => candidate.id === (line!.sequenceId ?? line!.id));
    drawVisuals(lessonVisuals(courseId, line, stepIndex, lineIndex), stepIndex);
  }
  onMount(() => {
    try { toneHintSeen = localStorage.getItem(TONE_HINT_KEY) === '1'; } catch { toneHintSeen = true; }
    let first = true;
    return arrowMode.subscribe(() => {
      if (first) { first = false; return; }
      redrawArrows();
    });
  });

  function flipLessonBoard() {
    boardFlipped = !boardFlipped;
    engine.flipBoard();
  }

  async function loadSkillMastery(skillId: string) {
    const response = await fetch('/api/journey/progress', { cache: 'no-store' }).catch(() => null);
    if (!response?.ok) return;
    const body = await response.json() as { evidence?: { skillId: string; positionId: string; passed: boolean }[] };
    skillMasterySolved = new Set((body.evidence ?? [])
      .filter((item) => masteryEvidenceMatches(skillId, item) && item.passed)
      .map((item) => item.positionId)).size;
  }

  async function continueStage() {
    if (phase !== 'stage-break') return;
    phase = 'auto';
    await playAutoSteps();
  }

  function openLessonTrialOffer() {
    countStep('lesson_preview_paywall_clicked');
    track('lesson_preview_paywall_clicked', { courseId, lineId: line?.sequenceId ?? lineId });
    if (!trialOfferCelebrated) {
      trialOfferCelebrated = true;
      celebrateLessonComplete();
    }
    showFeaturePaywall('premium_lesson');
  }

  // Count each rendered offer without introducing a visitor identifier.
  function trackOfferShown(_node: HTMLElement, event: string) {
    track(event);
  }

  // Where this lesson sits in the Endgame Journey, for the completion screen.
  $: journeySkill = skillForLesson(courseId, line?.sequenceId ?? lineId);
  // Positions to solve for mastery: a fixed set's size, else the rule's 3.
  $: skillMasteryTotal = (journeySkill && MASTERY_SETS[journeySkill.skill.id]?.length) || 3;
  $: journeyLessonIndex = journeySkill
    ? Math.max(0, journeySkill.skill.lessons.findIndex((ref) => ref.courseId === courseId && ref.lessonId === (line?.sequenceId ?? lineId)))
    : 0;
  // Long lessons are played in parts of PART_SIZE examples, each ending on a
  // checkpoint with a clean place to stop: a 9-example lesson in one sitting
  // is what most players abandoned. Short lessons stay one part.
  const PART_SIZE = 3;
  $: partCount = (line?.sequenceCount ?? 1) >= 5 ? Math.ceil((line?.sequenceCount ?? 1) / PART_SIZE) : 1;
  $: partIndex = Math.ceil((line?.sequenceIndex ?? 1) / PART_SIZE);
  $: atCheckpoint = phase === 'example-complete' && partCount > 1 && (line?.sequenceIndex ?? 0) % PART_SIZE === 0;
  $: resumeNextHref = line?.sequenceId && line.sequenceIndex ? `/courses/${courseId}/${line.sequenceId}/learn?example=${line.sequenceIndex + 1}` : journeyHref;

  // This lesson's examples done so far.
  $: examplesDoneHere = phase === 'complete' || (line && readLineProgress(courseId, line.sequenceId ?? lineId).learnCompletedAt)
    ? (line?.sequenceCount ?? 1)
    : Math.max(0, (line?.sequenceIndex ?? 1) - 1 + (phase === 'example-complete' || phase === 'preview-end' ? 1 : 0));
  // The Learn card counts every example in the course (all its lessons),
  // the same total the course card on the Courses page shows.
  $: courseExamples = (() => {
    const here = `${courseId}.${line?.sequenceId ?? lineId}`;
    let done = 0;
    let total = 0;
    for (const [key, count] of Object.entries(data.courseExampleCounts ?? {})) {
      total += count;
      if (key === here) { done += Math.min(count, examplesDoneHere); continue; }
      const [refCourse, refLesson] = key.split('.');
      const progress = readLineProgress(refCourse, refLesson);
      done += progress.learnCompletedAt ? count : Math.min(count, progress.examplesDone ?? 0);
    }
    return total ? { done, total } : { done: examplesDoneHere, total: line?.sequenceCount ?? 1 };
  })();
  // A skill with lessons still to go leads on to the next one: the Mastery
  // Test covers the whole skill, so taking it after one lesson is a wall.
  $: nextSkillLessonHref = (() => {
    if (!journeySkill || phase !== 'complete') return null;
    const here = line?.sequenceId ?? lineId;
    const next = journeySkill.skill.lessons.find((ref) => !(ref.courseId === courseId && ref.lessonId === here) && !lessonLearned(ref.courseId, ref.lessonId));
    return next ? `/courses/${next.courseId}/${next.lessonId}/learn` : null;
  })();
  // A guest who closes the sign-up box on the finished-lesson screen has
  // answered: the big button becomes the way on, not the same box again.
  let saveBoxSeen = false;
  let saveDeclined = false;
  $: if (phase === 'complete' && $authModalRequested) saveBoxSeen = true;
  $: if (saveBoxSeen && !$authModalRequested && !$currentUser) saveDeclined = true;
  $: askToSave = !$authLoading && !$currentUser && !saveDeclined;
  $: displayOrientation = boardFlipped ? ((line?.sideToMove ?? 'white') === 'white' ? 'black' : 'white') : (line?.sideToMove ?? 'white');
  // How many of the course's own positions are solved in each game (signed-in
  // players only: it reads the same saved progress as the Learn count).
  let progressSyncs = 0;
  onMount(() => {
    const bump = () => { progressSyncs += 1; };
    window.addEventListener('cc-progress-synced', bump);
    return () => window.removeEventListener('cc-progress-synced', bump);
  });
  $: gameDone = (() => {
    void $currentUser; void phase; void progressSyncs; // re-read once sign-in settles, after a lesson, and when a sync arrives
    const id = journeySkill?.skill.id;
    return id
      ? {
          convert: courseGameSolved('convert-it', id),
          hold: courseGameSolved('hold-the-draw', id),
          sob: courseGameSolved('safe-or-blunder', id),
          puzzles: courseGameSolved('puzzles', id),
        }
      : { convert: 0, hold: 0, sob: 0, puzzles: 0 };
  })();
  // Phones: while a lesson is being played, the slim header and control row
  // replace the site navbar. Loading, locked and finished screens keep the navbar.
  $: phoneLesson = !!journeySkill && !['loading', 'not-found', 'premium-locked', 'under-review', 'guard-failed', 'complete'].includes(phase);
  // Phones: the mode list behind the control row's mode button (like ChessReps').
  let modesOpen = false;
  $: modeRows = (() => {
    const id = journeySkill?.skill.id;
    if (!id) return [];
    const back = `&back=${encodeURIComponent($page.url.pathname)}`;
    const rows: { key: string; label: string; value: string; unit: string; href: string | null; tone: string; icon: 'book' | 'target' | 'bolt' | 'bulb' | 'badge' }[] = [
      { key: 'learn', label: 'Learn', value: `${courseExamples.done}/${courseExamples.total}`, unit: 'learned', href: null, tone: 'green', icon: 'book' },
      { key: 'practice', label: 'Practice', value: `${Math.min(skillMasteryTotal, skillMasterySolved)}/${skillMasteryTotal}`, unit: 'mastered', href: masteryHref, tone: 'amber', icon: 'target' },
    ];
    if (data.convertItCount) rows.push({ key: 'convert-it', label: 'Convert It', value: `${Math.min(gameDone.convert, data.convertItCount)}/${data.convertItCount}`, unit: 'solved', href: `/convert-it?course=${encodeURIComponent(id)}${back}`, tone: 'orange', icon: 'bolt' });
    if (data.safeOrBlunderCount) rows.push({ key: 'safe-or-blunder', label: 'Safe or Blunder', value: `${Math.min(gameDone.sob, data.safeOrBlunderCount)}/${data.safeOrBlunderCount}`, unit: 'solved', href: `/safe-or-blunder?course=${encodeURIComponent(id)}${back}`, tone: 'green', icon: 'bulb' });
    if (data.holdTheDrawCount) rows.push({ key: 'hold-the-draw', label: 'Hold the Draw', value: `${Math.min(gameDone.hold, data.holdTheDrawCount)}/${data.holdTheDrawCount}`, unit: 'held', href: `/hold-the-draw?course=${encodeURIComponent(id)}${back}`, tone: 'cyan', icon: 'badge' });
    if (data.puzzleCount) rows.push({ key: 'puzzles', label: 'Puzzles', value: `${Math.min(gameDone.puzzles, data.puzzleCount)}/${data.puzzleCount}`, unit: 'solved', href: `/puzzles?course=${encodeURIComponent(id)}${back}`, tone: 'purple', icon: 'bulb' });
    return rows;
  })();
  let settingsOpen = false;
  let settingsFen = '';
  function openSettings() {
    try { settingsFen = engine.getFen(); } catch { settingsFen = line?.startFen ?? ''; }
    settingsOpen = true;
  }
  $: journeyHref = journeySkill ? `/#chapter-${journeySkill.level.id}` : '/';
  $: masteryHref = journeySkill
    ? `/practice/skill/${journeySkill.skill.id}${resultExamId ? '?from=rating_result' : ''}`
    : journeyHref;
  $: showTrackCrumb = data.trackTitle.trim().toLowerCase() !== data.course.title.trim().toLowerCase();

  // Returning from Google OAuth after "Save & start the next lesson →" (see
  // learnedReturn.ts: the reload drops a guest's in-memory progress) carries
  // the just-finished lesson here as a `learned` query param. Record it only
  // once sign-in is confirmed (guests keep the lock: no stored progress).
  let consumedLearnedParam = false;
  function consumeLearnedParam(signedIn: boolean) {
    if (consumedLearnedParam || !signedIn) return;
    consumedLearnedParam = true;
    const url = new URL(window.location.href);
    if (!url.searchParams.has('learned')) return;
    const match = learnedLessonFromUrl(url, journeySkill?.skill.lessons ?? []);
    if (match) markLearnComplete(match.courseId, match.lessonId);
    history.replaceState(history.state, '', withoutLearnedParam(url));
  }
  async function loadCopyOverrides() {
    try {
      const res = await authedFetch(`/api/course-copy-overrides?courseId=${encodeURIComponent(courseId)}&lineId=${encodeURIComponent($page.params.lineId as string)}${resultExamId ? `&result=${encodeURIComponent(resultExamId)}` : ''}`);
      if (!res.ok) return;
      const body = await res.json() as { overrides: { lineId: string; ply: number; field: string; value: string }[] };
      const lines: Record<string, LineCopyOverride> = {};
      for (const row of body.overrides) {
        const existingLine = lines[row.lineId] ?? { steps: {} };
        if (row.field === 'completionText') {
          lines[row.lineId] = { ...existingLine, completionText: row.value };
        } else {
          lines[row.lineId] = {
            ...existingLine,
            steps: {
              ...existingLine.steps,
              [String(row.ply)]: {
                ...existingLine.steps[String(row.ply)],
                [row.field]: row.value,
              } as StepCopyOverride,
            },
          };
        }
      }
      copyOverrides = { version: 1, courseId, lines };
    } catch { /* Offline or unreachable — fall back to the course JSON as shipped. */ }
  }


  // Loads a Line into the board and starts it. Shared by the initial mount
  // and by continueSequence() (below), which advances to the next example
  // of a multi-example custom level in place, with no route change — the
  // isInitial flag only gates the one-time engine mount/activation tracking.
  async function loadLine(targetLine: Line, isInitial: boolean) {
    line = targetLine;
    lineId = targetLine.id;
    boardFlipped = false;
    const mappedSkill = skillForLesson(courseId, targetLine.sequenceId ?? targetLine.id);
    if (mappedSkill) void loadSkillMastery(mappedSkill.skill.id);

    // Never let an illegal position reach the board (AGENTS.md's whole
    // reason for existing) — two independent checks, both before
    // engine.loadFen, not after: the pre-generated manifest (cheap, but
    // only as fresh as its last regeneration) and validatePosition()
    // itself (works from the FEN alone, so it still catches a position
    // the manifest doesn't know about yet).
    const reviewFlags = await loadReviewFlags();
    if (isLineUnderReview(reviewFlags, courseId, lineId)) {
      phase = 'under-review';
      return;
    }
    if (!validatePosition(line.startFen).valid) {
      phase = 'guard-failed';
      return;
    }

    rememberCourseHref(targetLine.sequenceId && targetLine.sequenceIndex && targetLine.sequenceIndex > 1
      ? `/courses/${courseId}/${targetLine.sequenceId}/learn?example=${targetLine.sequenceIndex}`
      : `/courses/${courseId}/${targetLine.sequenceId ?? lineId}/learn`);
    userSteps = line.mainLine.filter((s) => s.mover === (line?.sideToMove ?? 'white'));
    stepIndex = 0;
    reviewIndex = 0;
    userStepNumber = 0;
    wrongAttempts = 0;
    correctAlternativeSan = null;
    betterMoveText = null;
    lastStageBreakAt = 0;

    // Board only exists in the DOM once phase leaves 'loading' — flip
    // first, then tick, so boardEl is actually bound before we mount.
    phase = 'auto';
    if (isInitial) {
      await tick();
      if (boardEl) engine.mount(boardEl, (o, d) => void onUserMove(o, d));
    }
    engine.loadFen(line.startFen);
    engine.setOrientation((line?.sideToMove ?? 'white'));
    engine.syncBoard();
    // Count a real activation only after entitlement, content loading and
    // board mounting have all succeeded. Page hits and locked previews are
    // deliberately excluded.
    track('course_learn_opened', { courseId, lineId, accessible: true });
    if (isInitial) {
      countStep('lesson_started');
      if (resultExamId) countStepOnce('rating_result_lesson_started');
      track('activation_started', { kind: 'course', course_id: courseId, line_id: lineId });
    }
    await playAutoSteps();
  }

  // A free preview of a Premium lesson: how many examples the full lesson has.
  let previewTotal = 0;
  /** Opened part-way through a multi-example lesson (offers "start over"). */
  let resumedAt = 0;
  let changingExample = false;
  let exampleMenuOpen = false;
  let examplePicker: HTMLDivElement | null = null;

  $: sequenceExamples = line?.sequenceId && course
    ? course.lines
        .filter((candidate) => candidate.sequenceId === line?.sequenceId)
        .sort((a, b) => (a.sequenceIndex ?? 0) - (b.sequenceIndex ?? 0))
    : [];
  $: currentExampleIndex = line?.sequenceIndex ?? 1;
  $: canChangeExample = !changingExample && phase !== 'loading' && phase !== 'auto' && phase !== 'promotion';
  $: courseExampleItems = (data.skillExamples?.length ? data.skillExamples : [{
    courseId,
    lessonId: lineId,
    title: data.lesson.title,
    examples: Math.max(1, data.lesson.examples ?? 1),
  }]).flatMap((lesson) => {
    const count = Math.max(1, lesson.examples ?? 1);
    return Array.from({ length: count }, (_, offset) => {
      const example = offset + 1;
      return {
        courseId: lesson.courseId,
        lessonId: lesson.lessonId,
        example,
        label: count > 1 ? `${lesson.title} · ${example}/${count}` : lesson.title,
        href: `/courses/${encodeURIComponent(lesson.courseId)}/${encodeURIComponent(lesson.lessonId)}/learn${example > 1 ? `?example=${example}` : ''}`,
      };
    });
  });
  $: selectedCourseExample = Math.max(0, courseExampleItems.findIndex(
    (item) => item.courseId === courseId && item.lessonId === lineId && item.example === currentExampleIndex,
  ));

  async function openExample(index: number) {
    if (!canChangeExample || !line?.sequenceId) return;
    const target = sequenceExamples.find((candidate) => candidate.sequenceIndex === index);
    if (!target || target === line) return;
    changingExample = true;
    resumedAt = index;
    try {
      await loadLine(target, false);
    } finally {
      changingExample = false;
    }
  }

  function exampleComplete(item: typeof courseExampleItems[number]) {
    if (item.courseId === courseId && item.lessonId === lineId) return item.example <= examplesDoneHere;
    const progress = readLineProgress(item.courseId, item.lessonId);
    return !!progress.learnCompletedAt || item.example <= (progress.examplesDone ?? 0);
  }

  async function toggleExampleMenu() {
    if (!canChangeExample) return;
    exampleMenuOpen = !exampleMenuOpen;
    if (exampleMenuOpen) {
      await tick();
      examplePicker?.querySelector<HTMLElement>('.example-option.current')?.scrollIntoView({ block: 'nearest' });
    }
  }

  async function openCourseExample(itemIndex: number) {
    exampleMenuOpen = false;
    if (!canChangeExample) return;
    const item = courseExampleItems[itemIndex];
    if (!item || itemIndex === selectedCourseExample) return;
    track('lesson_example_navigated', {
      courseId,
      from_lesson: lineId,
      from_example: currentExampleIndex,
      to_lesson: item.lessonId,
      to_example: item.example,
    });
    if (item.courseId === courseId && item.lessonId === lineId) {
      const target = sequenceExamples.find((candidate) => candidate.sequenceIndex === item.example);
      if (target) {
        await openExample(item.example);
      } else if (previewTotal && item.example > 2 && examplesDoneHere >= 2) {
        // The paywall's copy congratulates finishing example 1, so it must
        // not fire from jumping ahead in the picker before that's true.
        showFeaturePaywall('premium_lesson');
      }
      return;
    }
    window.location.assign(item.href);
  }

  // Which example to open: ?example=N, else the one after the last finished
  // (unless the whole lesson is done, then from the start).
  function resumeExample(entry: Line): Line {
    if (!entry.sequenceId || !course) return entry;
    const asked = Number($page.url.searchParams.get('example'));
    const progress = readLineProgress(courseId, entry.sequenceId);
    const target = asked > 1 ? asked : progress.learnCompletedAt ? 1 : (progress.examplesDone ?? 0) + 1;
    if (target <= 1) return entry;
    const found = course.lines.find((candidate) => candidate.sequenceId === entry.sequenceId && candidate.sequenceIndex === target);
    if (found) resumedAt = target;
    return found ?? entry;
  }

  async function startOver() {
    const first = course?.lines.find((candidate) => candidate.sequenceId === line?.sequenceId && candidate.sequenceIndex === 1);
    if (!first) return;
    resumedAt = 0;
    track('lesson_start_over', { courseId, lineId: line?.sequenceId });
    await loadLine(first, false);
  }

  // Advances from one example of a multi-example custom level to the next
  // (see Line.sequenceId in $lib/courses/types) — triggered by the
  // "Continue" button on the 'example-complete' phase.
  async function continueSequence() {
    if (!line?.sequenceId || line.sequenceIndex == null) return;
    const nextExample = course?.lines.find(
      (candidate) => candidate.sequenceId === line!.sequenceId && candidate.sequenceIndex === line!.sequenceIndex! + 1,
    ) ?? null;
    if (!nextExample) return;
    await loadLine(nextExample, false);
  }

  onMount(async () => {
    try {
      const requestedLineId = lineId;
      const lessonUrl = requestedLineId === ($page.params.lineId as string)
        ? initialLessonUrl
        : `/api/lessons/${encodeURIComponent(courseId)}/${encodeURIComponent(requestedLineId)}${resultAccessQuery}`;
      // Free lesson content is intentionally public and edge-cacheable. Avoid
      // attaching a session header so browsers/CDNs can reuse that response;
      // Premium lessons still go through the authenticated server check.
      const response = data.isFree ? await fetch(lessonUrl) : await authedFetch(lessonUrl);
      if (response.status === 403) {
        phase = 'premium-locked';
        track('locked_lesson_viewed', { course_id: courseId, line_id: lineId, source: 'direct' });
        return;
      }
      if (!response.ok) { phase = 'not-found'; return; }
      const payload = await response.json() as { course: Course; hasChallenge: boolean; preview?: { totalExamples: number } };
      course = payload.course;
      if (payload.hasChallenge) {
        practiceHref = data.lucenaPracticeEnabled
          ? `/courses/${courseId}/${requestedLineId}/practise`
          : `/courses/${courseId}/${requestedLineId}/practice`;
      }
      void loadCopyOverrides();
      if (payload.preview) {
        previewTotal = payload.preview.totalExamples;
        countStep('lesson_preview_started');
        track('lesson_preview_started', { courseId, lineId, total: previewTotal });
      }
      const entryLine = course?.lines.find((l) => l.id === lineId) ?? null;
      const initialLine = entryLine ? resumeExample(entryLine) : null;
      if (!initialLine) {
        // A deployed course rewrite can remove old line ids while Safari's
        // back-forward cache still holds the previous course listing. Recover
        // stale bookmarked/cached lesson links with a full navigation so the
        // browser also discards the old in-memory course page.
        window.location.replace(`/courses/${courseId}?content=latest`);
        return;
      }
      await loadLine(initialLine, true);
    } catch {
      phase = 'not-found';
    }
  });

  onDestroy(() => engine.destroy());

  onMount(() => {
    // Waits for the user, not authLoading: a slow session check can report
    // signed-out first and sign in a moment later.
    return currentUser.subscribe((user) => consumeLearnedParam(!!user));
  });

  onMount(() => {
    const update = () => requestAnimationFrame(updateCoachScrollState);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  });

  onMount(() => {
    const closeMenu = (event: PointerEvent) => {
      if (exampleMenuOpen && !examplePicker?.contains(event.target as Node)) exampleMenuOpen = false;
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') exampleMenuOpen = false;
    };
    document.addEventListener('pointerdown', closeMenu);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeMenu);
      document.removeEventListener('keydown', closeOnEscape);
    };
  });

  // Deliberately NOT `$: step = currentStep()` — currentStep() reads
  // `line`/`stepIndex` through closure, which Svelte's compiler can't see
  // as reactive dependencies (only identifiers passed directly in the
  // reactive statement's own expression are tracked), so that form only
  // ever evaluates once and then goes stale forever. Passing them as
  // visible arguments restores proper reactivity.
  $: step = line?.mainLine[stepIndex] ?? null;
  $: activeStepOverride = line && step ? copyOverrides.lines[line.id]?.steps[String(step.ply)] : undefined;
  $: activeCoachText = ($coachTone === 'classic'
    ? activeStepOverride?.coachText ?? step?.classicCoachText ?? step?.coachText
    : step?.funnyCoachText ?? activeStepOverride?.coachText ?? step?.coachText) ?? '';
  $: activeCoachPrompt = activeStepOverride?.coachPrompt ?? step?.coachPrompt ?? '';
  // Free players and guests finishing a lesson: their next biggest Elo gain,
  // when it's a Premium lesson (loaded once, when the lesson completes).
  let premiumNext: NextGain | null = null;
  let premiumNextLoaded = false;
  // The Elo gain needs a rating test's misses; most players now start with
  // lessons and have none, so without one it's the next Premium skill on the
  // journey (no gain shown). Either way every finished lesson shows the offer.
  function nextPremiumSkill(): NextGain | null {
    const skills = LEVELS.flatMap((level) => level.skills);
    const from = journeySkill ? skills.findIndex((skill) => skill.id === journeySkill?.skill.id) : -1;
    const next = skills.slice(from + 1).find((skill) => skill.lessons[0] && !isFreeLessonRef(skill.lessons[0].courseId, skill.lessons[0].lessonId));
    const lesson = next?.lessons[0];
    return next && lesson ? { skillId: next.id, name: next.name, gain: 0, free: false, href: `/courses/${lesson.courseId}/${lesson.lessonId}/learn` } : null;
  }
  $: if (phase === 'complete' && !premiumNextLoaded && !$authLoading && !$isPremium) {
    premiumNextLoaded = true;
    void Promise.all([fetchServerJourney(), loadJourneyProfile(!!$currentUser).catch(() => null)]).then(([server, profile]) => {
      const found = server.partial ? null : nextPremiumGain({ evidence: server.evidence, exams: server.exams, tests: server.tests, ratingValue: profile?.ratingValue ?? null }, journeySkill ? [journeySkill.skill.id] : []);
      premiumNext = found && !found.free ? found : nextPremiumSkill();
    }).catch(() => { premiumNext = nextPremiumSkill(); });
  }
  $: completionCopy = line
    ? ($coachTone === 'classic'
      ? copyOverrides.lines[line.id]?.completionText ?? line.classicCompletionText ?? line.completionText
      : line.funnyCompletionText ?? copyOverrides.lines[line.id]?.completionText ?? line.completionText) ?? ''
    : '';
  $: basicMateCompletion = courseId === 'basic-checkmates' && ['queen-shrink-the-box', 'rook-build-the-barrier', 'two-rook-ladder', 'queen-rook-ladder'].includes(line?.id ?? '');
  $: coachText = activeCoachText && step
      ? displayCoachText(activeCoachText, step.moveSan, {
        isOpeningMove: step === line?.mainLine.find((candidate) => candidate.mover === (line?.sideToMove ?? 'white')),
        isCheckpoint: !!step.checkpointId,
        includeMovePrompt: !activeStepOverride && !activeCoachPrompt,
      })
    : (step && step.mover === (line?.sideToMove ?? 'white') ? `Play ${step.moveSan}.` : null);
  $: coachSplit = splitPlayLine(coachParagraphs(coachText));
  $: reviewLocked = phase === 'auto' || phase === 'wrong' || phase === 'alternative' || phase === 'better';
  $: playerTurn = !!step && step.mover === (line?.sideToMove ?? 'white') && !['wrong', 'refuted', 'alternative', 'better', 'auto'].includes(phase);
  $: coachScrollKey = `${line?.id ?? ''}:${stepIndex}:${phase}`;
  $: coachScrollKey, void resetCoachScroll();
  $: checkpointLabel = step?.checkpointId
    ? line?.planCheckpoints.find((c) => c.id === step!.checkpointId)?.label
    : null;
  // A multi-example custom level is only ever listed under its first
  // example's id (see customLevels.ts) — "Level N Complete!" and "Next
  // level" need that entry id even while `line` is sitting on the last
  // example, so resolve through sequenceId rather than line.id directly.
  $: currentLineIndex = line ? learnLines.findIndex((candidate) => candidate.id === (line!.sequenceId ?? line!.id)) : -1;
  $: courseLibraryHref = '/';
  $: stageProgress = lessonStageProgress(userStepNumber, userSteps.length);
  $: isReviewing = reviewIndex !== stepIndex;
  $: reviewedPromptStep = line && isReviewing && line.mainLine[reviewIndex]?.mover === (line?.sideToMove ?? 'white')
    ? line.mainLine[reviewIndex]
    : null;
  $: reviewedStepOverride = line && reviewedPromptStep
    ? copyOverrides.lines[line.id]?.steps[String(reviewedPromptStep.ply)]
    : undefined;
  $: reviewedCoachTextRaw = ($coachTone === 'classic'
    ? reviewedStepOverride?.coachText ?? reviewedPromptStep?.classicCoachText ?? reviewedPromptStep?.coachText
    : reviewedPromptStep?.funnyCoachText ?? reviewedStepOverride?.coachText ?? reviewedPromptStep?.coachText) ?? '';
  $: reviewedCoachPrompt = reviewedStepOverride?.coachPrompt ?? reviewedPromptStep?.coachPrompt ?? '';
  $: reviewedCoachText = reviewedCoachTextRaw && reviewedPromptStep
    ? displayCoachText(reviewedCoachTextRaw, reviewedPromptStep.moveSan, {
      isOpeningMove: reviewedPromptStep === line?.mainLine.find((candidate) => candidate.mover === (line?.sideToMove ?? 'white')),
      isCheckpoint: !!reviewedPromptStep.checkpointId,
      includeMovePrompt: !reviewedStepOverride && !reviewedCoachPrompt,
    })
    : null;
  $: canonicalUrl = `${SITE_URL}/courses/${encodeURIComponent(courseId)}/${encodeURIComponent($page.params.lineId as string)}/learn`;
  $: lessonStructuredData = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LearningResource',
        '@id': `${canonicalUrl}#lesson`,
        name: data.lesson.title,
        description: data.metaDescription,
        url: canonicalUrl,
        inLanguage: 'en-GB',
        learningResourceType: 'Interactive lesson',
        educationalUse: 'Practice',
        teaches: data.lesson.title,
        isAccessibleForFree: data.isFree,
        isPartOf: {
          '@type': 'Course',
          name: data.course.title,
          description: data.course.description,
          provider: { '@type': 'Organization', name: 'ConvertChess', url: SITE_URL },
        },
      },
      {
        '@type': 'BreadcrumbList',
        // A track named like its only course (Expert Endgames) gets one crumb, not two.
        itemListElement: [
          { name: 'Interactive chess endgame lessons', item: SITE_URL },
          ...(showTrackCrumb ? [{ name: data.trackTitle, item: SITE_URL }] : []),
          { name: data.course.title, item: `${SITE_URL}/courses/${data.course.id}` },
          { name: data.lesson.title, item: canonicalUrl },
        ].map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })),
      },
    ],
  }).replace(/</g, '\\u003c');
  $: lessonStructuredDataTag = '<script type="application/ld+json">' + lessonStructuredData + '</scr' + 'ipt>';
</script>

<svelte:head>
  <title>{data.seoTitle}</title>
  <meta name="description" content={data.metaDescription} />
  <meta property="og:title" content={data.seoTitle} />
  <meta property="og:description" content={data.metaDescription} />
  <meta name="twitter:title" content={data.seoTitle} />
  <meta name="twitter:description" content={data.metaDescription} />
  {#if data.isFree}
    <link rel="preload" href={initialLessonUrl} as="fetch" type="application/json" crossorigin="anonymous" />
  {/if}
  {@html lessonStructuredDataTag}
</svelte:head>

<div class="page">
  <div class="site-nav" class:hide-on-phone={phoneLesson}>
    <Navbar
      showStreakAndProfile={true}
      mobileTitle={line?.name ?? data.lesson.title}
      mobileBackHref={journeyHref}
    />
  </div>

  {#if phase === 'loading'}
    <div class="wrap"><p class="loading-text">Loading the lesson…</p></div>
  {:else if phase === 'not-found'}
    <div class="wrap">
      <div class="empty">
        <h2>Couldn't load this lesson</h2>
        <p>It may have moved after a course update.</p>
        <a class="empty-cta" href={courseLibraryHref}>Back to courses →</a>
      </div>
    </div>
  {:else if phase === 'premium-locked'}
    <div class="wrap locked-wrap">
      <div class="empty locked-empty">
        <span class="locked-board" aria-hidden="true"><MiniBoard fen={data.lesson.startFen} orientation={data.lesson.startFen.split(' ')[1] === 'b' ? 'black' : 'white'} size={200} /></span>
        <h2>Learn {data.lesson.title}.</h2>
        <p>{data.lesson.description}</p>
        {#if data.guide}
          <div class="locked-ideas">
            <h3>What you'll learn</h3>
            <ul>{#each data.guide.keyIdeas as idea}<li>{idea}</li>{/each}</ul>
          </div>
        {/if}
        <p>This interactive lesson and its practice are included with Premium: {priceSummary(pricingVariant())}, with a 7-day free trial.</p>
        <a class="empty-cta" href={`/pricing?from=locked_lesson&course=${courseId}&lesson=${lineId}`} on:click={() => track('locked_lesson_trial_clicked', { course_id: courseId, line_id: lineId, source: 'direct' })}>Go Premium →</a>
        <p class="trial-disclosure">Cancel any time.</p>
        <a class="empty-secondary" href={lineId === FREE_STARTER.line && courseId === FREE_STARTER.course ? '/' : `/courses/${FREE_STARTER.course}/${FREE_STARTER.line}/learn`} on:click={() => track('locked_lesson_free_alternative_clicked', { course_id: courseId, line_id: lineId })}>Try a free lesson instead</a>
      </div>
    </div>
  {:else if phase === 'under-review'}
    <div class="wrap">
      <div class="empty">
        <h2>This course is under review</h2>
        <p>We found an issue with this position and pulled it while we check it. Nothing is lost — it'll come back once it's verified.</p>
        <a class="empty-cta" href={courseLibraryHref}>Back to courses →</a>
      </div>
    </div>
  {:else if phase === 'guard-failed'}
    <div class="wrap">
      <div class="empty">
        <h2>This lesson is temporarily unavailable while we check it.</h2>
        <a class="empty-cta" href={courseLibraryHref}>Back to courses →</a>
      </div>
    </div>
  {:else}
    {#if phoneLesson}
      <!-- Phones: a slim header, like ChessReps': back arrow and course progress. -->
      <div class="phone-head">
        <a class="ph-back" href={journeyHref} aria-label="Back to courses">←</a>
        <div class="ph-bar" role="progressbar" aria-label="Course progress" aria-valuemin="0" aria-valuemax={courseExamples.total} aria-valuenow={courseExamples.done}><i style={`width:${courseExamples.total ? Math.min(100, (courseExamples.done / courseExamples.total) * 100) : 0}%`}></i></div>
      </div>
    {/if}
    <div class="arena-grid" class:coach-reading={coachExpanded}>
      <div class="arena-board-container">
        <div
          class="board-square"
          use:refreshBoardBoundsOnPointerdown
          class:pieces-custom={$pieceSet === 'custom'}
          class:board-brown={$boardTheme === 'brown'}
          class:board-blue={$boardTheme === 'blue'}
          class:board-pink={$boardTheme === 'pink'}
        >
          <Board bind:el={boardEl} failed={phase === 'wrong' && boardFailFlash} />
          {#if pendingPromotion}
            <div
              class="promotion-menu cg-wrap"
              class:promotion-menu-bottom={!promotionMenuFromTop}
              style={promotionMenuStyle}
              aria-label="Choose promotion piece"
            >
              {#each promotionChoices as choice}
                <button
                  type="button"
                  class="promotion-choice"
                  aria-label={`Promote to ${choice.name}`}
                  on:click={() => choosePromotion(choice.piece)}
                >
                  <piece class={choice.name} class:white={promotionColor === 'white'} class:black={promotionColor === 'black'} aria-hidden="true"></piece>
                </button>
              {/each}
              <button type="button" class="promotion-cancel" aria-label="Cancel promotion" on:click={cancelPromotion}>×</button>
            </div>
          {/if}
          {#if moveEffect}
            <!-- Keyed so every move gets a fresh element and the animation replays. -->
            {#key moveEffect.id}
              <MoveEffect dest={moveEffect.dest} correct={moveEffect.correct} neutral={moveEffect.neutral} orientation={displayOrientation} />
            {/key}
          {/if}
        </div>
      </div>

      <div
        class="arena-panel"
        class:arena-panel-active={phase !== 'complete'}
        class:coach-open={coachExpanded}
        bind:this={panelEl}
      >
        <div class="lesson-head">
          {#if resumedAt > 1 && line?.sequenceIndex === resumedAt && (phase === 'prompt' || phase === 'auto')}<button type="button" class="start-over" on:click={startOver}>Start over</button>{/if}
        </div>

        {#if courseExampleItems.length <= 1 && journeySkill}
          <div class="phone-title"><Icon name="book" size={16} /><strong>Learn</strong><span>{journeySkill.skill.name}</span></div>
        {/if}
        {#if courseExampleItems.length > 1}
          <nav class="example-nav" aria-label="Lesson examples">
            <button
              type="button"
              aria-label="Previous example"
              title="Previous example"
              disabled={!canChangeExample || selectedCourseExample <= 0}
              on:click={() => void openCourseExample(selectedCourseExample - 1)}
            >‹</button>
            <span class="phone-title phone-title-inline"><Icon name="book" size={16} /><strong>Learn</strong><span>{journeySkill?.skill.name ?? ''}</span></span>
            <div class="example-picker" bind:this={examplePicker}>
              <button
                class="example-trigger"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={exampleMenuOpen}
                disabled={!canChangeExample}
                on:click={toggleExampleMenu}
              >
                <span>{selectedCourseExample + 1}. {courseExampleItems[selectedCourseExample]?.label}</span>
                <span class="example-chevron" aria-hidden="true">⌄</span>
              </button>
              {#if exampleMenuOpen}
                <div class="example-menu" role="listbox" aria-label="Choose an example">
                  {#each courseExampleItems as example, index}
                    {@const completed = exampleComplete(example)}
                    <button
                      class="example-option"
                      class:current={index === selectedCourseExample}
                      class:completed
                      type="button"
                      role="option"
                      aria-selected={index === selectedCourseExample}
                      on:click={() => void openCourseExample(index)}
                    >
                      <span>{index + 1}. {example.label}</span>
                      {#if completed}<span class="example-tick" aria-label="Completed">✓</span>{/if}
                    </button>
                  {/each}
                </div>
              {/if}
            </div>
            <button
              type="button"
              aria-label="Next example"
              title="Next example"
              disabled={!canChangeExample || selectedCourseExample >= courseExampleItems.length - 1}
              on:click={() => void openCourseExample(selectedCourseExample + 1)}
            >›</button>
          </nav>
        {/if}

        {#if isReviewing}
          <div class="coach-row">
            <div class="bubble bubble-review">
              <div class="bubble-text">
                {#if reviewedCoachText}
                  {#each coachParagraphs(reviewedCoachText) as paragraph}
                    <p><EmojiText text={paragraph} /></p>
                  {/each}
                {/if}
                {#if reviewedCoachPrompt}<p class="coach-prompt"><strong>{reviewedCoachPrompt}</strong></p>{/if}
              </div>
            </div>
          </div>
        {:else if phase === 'preview-end'}
          <div class="bubble bubble-complete">
            <div class="bubble-text">
              <strong>Example {line?.sequenceIndex ?? 2} of {previewTotal} complete</strong>
              {#each coachParagraphs(completionCopy) as paragraph}
                <p><EmojiText text={paragraph} /></p>
              {/each}
            </div>
          </div>
          <div class="lesson-footer-actions stacked" use:trackOfferShown={'lesson_preview_offer_shown'}>
            <p class="preview-note">Free preview complete. Unlock {previewTotal - 2} more {previewTotal - 2 === 1 ? 'example' : 'examples'} to finish learning this technique with Premium.</p>
            <button class="btn btn-primary" type="button" on:click={openLessonTrialOffer}>See Premium options →</button>
            <a class="preview-back" href={journeyHref}>Back to free lessons</a>
          </div>
        {:else if phase === 'example-complete'}
          <div class="bubble bubble-complete">
            <div class="bubble-text">
              {#if atCheckpoint}
                <span class="bubble-checkpoint">Part {partIndex} of {partCount} done</span>
              {/if}
              <strong>Example {line?.sequenceIndex} of {line?.sequenceCount} complete</strong>
              {#each coachParagraphs(completionCopy) as paragraph}
                <p><EmojiText text={paragraph} /></p>
              {/each}
            </div>
          </div>
          <div class="lesson-footer-actions" class:stacked={atCheckpoint}>
            <button class="btn btn-primary" on:click={continueSequence}>{atCheckpoint ? `Start part ${partIndex + 1} →` : 'Continue →'}</button>
            {#if atCheckpoint}
              {#if !$authLoading && !$currentUser}
                <!-- A finished part is a win: the moment to offer saving it. -->
                <button class="btn btn-ghost" on:click={() => { track('lesson_save_clicked', { courseId, lineId: line?.sequenceId ?? lineId, source: 'lesson_part' }); setAuthReturnPath(resumeNextHref); showSignInModal('lesson-save'); }}>Save my progress, free</button>
              {:else}
                <a class="btn btn-ghost" href={journeyHref}>Take a break</a>
              {/if}
            {/if}
          </div>
        {:else if phase === 'complete'}
          <div class="coach-row" role="status">
            <div class="bubble bubble-complete">
              <div class="bubble-text">
                <p><strong><EmojiText text={$coachTone === 'funny' && basicMateCompletion
                  ? (nextSkillLessonHref
                    ? 'BOOM! You just put a king in timeout. One more lesson and this checkmate skill is yours. 💀👑'
                    : 'BOOM! You’ve learned to put a king in timeout. Now prove it against Maia—or get humbled by a bunch of code. 🤖🔥')
                  : (nextSkillLessonHref
                    ? 'Boom! You’ve got the technique down. One more lesson and this skill is yours.'
                    : 'Boom! You’ve got the technique down. Ready to prove it against Maia, our human-like AI?')} /></strong></p>
              </div>
            </div>
          </div>
          {#if premiumNext}
            <a class="premium-next" use:trackOfferShown={'lesson_end_premium_offer_shown'} href={`/pricing?from=lesson_end&skill=${encodeURIComponent(premiumNext.name)}`} on:click={() => { countStep('lesson_end_premium_clicked'); track('lesson_end_premium_gaps_clicked', { courseId, skill: premiumNext?.skillId, gain: premiumNext?.gain }); }}>
              <span class="premium-next-label">Keep learning with Premium</span>
              <span class="premium-next-row"><strong>{premiumNext.name}</strong>{#if premiumNext.gain > 0}<span class="premium-next-gain">▲ +{premiumNext.gain}</span>{:else}<span class="premium-next-tag">Premium</span>{/if}</span>
              <span class="premium-next-description">Unlock this lesson and the full Premium library.</span>
              <span class="premium-next-cta">See Premium options · {priceFrom(pricingVariant())} →</span>
            </a>
          {/if}
          {#if journeySkill && nextSkillLessonHref}
            <div class="lesson-footer-actions stacked">
              {#if askToSave}
                <button class="btn btn-primary" on:click={() => { track('lesson_save_clicked', { courseId, lineId: line?.sequenceId ?? lineId, source: 'lesson_next' }); setAuthReturnPath(withLearnedLesson(nextSkillLessonHref ?? journeyHref, courseId, line?.sequenceId ?? lineId)); showSignInModal('lesson-save'); }}>Save &amp; start the next lesson →</button>
                <a class="btn btn-ghost" href={nextSkillLessonHref} on:click={() => track('lesson_next_clicked', { courseId, lineId: line?.sequenceId ?? lineId, saved: false })}>Next lesson without saving</a>
              {:else}
                <a class="btn btn-primary" href={nextSkillLessonHref} on:click={() => track('lesson_next_clicked', { courseId, lineId: line?.sequenceId ?? lineId, saved: true })}>Next lesson →</a>
              {/if}
            </div>
          {:else if journeySkill}
            <div class="lesson-footer-actions" class:stacked={askToSave}>
              {#if askToSave}
                <!-- A guest's first win: the moment to ask them to save (their
                     rating test and lesson progress come with the account).
                     The second link is the way on for anyone who'd rather not;
                     closing the box here drops the ask (see saveDeclined). -->
                <button class="btn btn-primary" on:click={() => { track('lesson_save_clicked', { courseId, lineId: line?.sequenceId ?? lineId, source: resultExamId ? 'rating_result' : 'lesson' }); setAuthReturnPath(withLearnedLesson(masteryHref, courseId, line?.sequenceId ?? lineId)); showSignInModal('lesson-save'); }}>Save &amp; start practice →</button>
                <a class="btn btn-ghost" href={masteryHref} on:click={() => track('lesson_challenge_clicked', { courseId, lineId: line?.sequenceId ?? lineId, source: 'lesson_no_save' })}>Practise without saving</a>
              {:else}
                <a class="btn btn-primary" href={masteryHref} on:click={() => track('lesson_challenge_clicked', { courseId, lineId: line?.sequenceId ?? lineId, source: resultExamId ? 'rating_result' : 'lesson' })}>Start practice mode →</a>
              {/if}
            </div>
          {/if}
        {:else if phase === 'stage-break'}
          <div class="bubble bubble-stage-break">
            <div class="bubble-text">
              <span class="bubble-checkpoint">Stage {stageProgress.currentStage - 1} complete</span>
              <p>You kept the result through {userStepNumber} moves. Take a breath, then continue from this exact position.</p>
            </div>
          </div>
          <div class="lesson-footer-actions">
            <button class="btn btn-primary" on:click={continueStage}>Continue to stage {stageProgress.currentStage} →</button>
          </div>
        {:else}
          <div class="coach-row">
            <div class="coach-bubble-wrap" class:has-prompt={playerTurn}>
              <div
                class="bubble"
                class:bubble-wrong={phase === 'wrong'}
                class:bubble-better={phase === 'better'}
                bind:this={coachBubbleEl}
                on:scroll={updateCoachScrollState}
              >
                <div class="bubble-text">
                  {#if checkpointLabel}<span class="bubble-checkpoint">{checkpointLabel}</span>{/if}
                  {#if phase === 'wrong'}
                    <p><strong><EmojiText text={wrongLine($coachTone, stepIndex + wrongAttempts, wrongSan)} /></strong></p>
                    {#each coachSplit.body as paragraph}<p><EmojiText text={paragraph} /></p>{/each}
                    <p class="coach-immediate"><strong>{wrongAttempts >= 2 && step ? `Play ${step.moveSan}.` : retryLine($coachTone)}</strong></p>
                  {:else if phase === 'refuted' && refutedText}
                    {#each coachParagraphs(refutedText) as paragraph}<p><EmojiText text={paragraph} /></p>{/each}
                  {:else if phase === 'better' && betterMoveText}
                    {#each coachParagraphs(betterMoveText) as paragraph}<p><EmojiText text={paragraph} /></p>{/each}
                  {:else if phase === 'alternative'}
                    <p><strong>{correctAlternativeSan}</strong> works too. This lesson follows <strong>{step?.moveSan}</strong> to demonstrate its plan.</p>
                  {:else if phase === 'auto'}
                    <p>Watch how the defender replies.</p>
                  {:else if coachText}
                    {#each coachSplit.body as paragraph}<p><EmojiText text={paragraph} /></p>{/each}
                    {#if activeCoachPrompt}<p class="coach-prompt"><strong>{activeCoachPrompt}</strong></p>{/if}
                  {/if}
                  {#if playerTurn}<p class="coach-immediate"><strong>{coachSplit.play ?? `Play ${step?.moveSan}.`}</strong></p>{/if}
                </div>
              </div>
              {#if coachHasOverflow && !coachScrolledToEnd}<div class="coach-scroll-cue" aria-hidden="true"><span>Scroll for more</span><span class="coach-scroll-arrow">↓</span></div>{/if}
              {#if journeySkill}
                <!-- Phones: "Read all" sits in the card's corner when the text overflows. -->
                <div class="coach-tools">
                  {#if coachHasOverflow && !coachExpanded}<button type="button" class="coach-expand" on:click={openCoach}>Read all</button>{/if}
                </div>
              {/if}
              {#if coachExpanded}<button type="button" class="coach-close" on:click={closeCoach}>Back to board</button>{/if}
            </div>
            {#if showToneHint}
              <div class="tone-hint" role="note">
                <span>Prefer plain English?</span>
                <button type="button" class="tone-hint-switch" on:click={switchToClassic}>Switch to Classic</button>
                <button type="button" class="tone-hint-x" aria-label="Dismiss" on:click={markToneHintSeen}>×</button>
              </div>
            {/if}
          </div>

          {#if phase === 'refuted'}
            <div class="lesson-footer-actions">
              <button class="btn btn-primary" on:click={retryAfterRefutation}>Try again</button>
            </div>
          {/if}
        {/if}

        {#if journeySkill && !trainingModeChosen && phase !== 'complete'}
          <div class="mode-stack" aria-label="Training modes">
            <!-- The two ways through a course: learn it, then prove it. -->
            <!-- The two ways through a course: learn it, then prove it. -->
            <div class="hero-row">
            <div class="hero-card hero-learn" aria-current="page">
              <span class="hero-icon"><Icon name="book" size={22} /></span>
              <span class="hero-text"><strong>Learn</strong><small>discover the technique</small></span>
              <span class="hero-count"><b>{courseExamples.done}/{courseExamples.total}</b><small>learned</small></span>
              <i class="hero-bar" style={`width:${courseExamples.total ? Math.min(100, (courseExamples.done / courseExamples.total) * 100) : 0}%`}></i>
            </div>
            <a class="hero-card hero-practice" href={masteryHref} on:click={() => track('lesson_challenge_clicked', { courseId, lineId: line?.sequenceId ?? lineId, source: resultExamId ? 'rating_result' : 'lesson' })}>
              <span class="hero-icon"><Icon name="target" size={22} /></span>
              <span class="hero-text"><strong>Practice</strong><small>perfect the positions</small></span>
              <span class="hero-count"><b>{Math.min(skillMasteryTotal, skillMasterySolved)}/{skillMasteryTotal}</b><small>mastered</small></span>
              <i class="hero-bar" style={`width:${skillMasteryTotal ? Math.min(100, (skillMasterySolved / skillMasteryTotal) * 100) : 0}%`}></i>
            </a>
            </div>
            {#if journeySkill && (data.convertItCount || data.safeOrBlunderCount || data.holdTheDrawCount || data.puzzleCount)}
              <!-- More ways to play this course's own positions. -->
              <div class="game-grid">
                {#if data.convertItCount}
                  <a class="game-tile tone-orange" href={`/convert-it?course=${encodeURIComponent(journeySkill.skill.id)}&back=${encodeURIComponent($page.url.pathname)}`} on:click={() => track('lesson_mode_clicked', { courseId, lineId: line?.sequenceId ?? lineId, mode: 'convert-it' })}>
                    <span class="game-icon"><Icon name="bolt" size={17} /></span><span class="game-text"><strong>Convert It</strong><b>{Math.min(gameDone.convert, data.convertItCount)}/{data.convertItCount}</b></span>
                  </a>
                {/if}
                {#if data.holdTheDrawCount}
                  <a class="game-tile tone-cyan" href={`/hold-the-draw?course=${encodeURIComponent(journeySkill.skill.id)}&back=${encodeURIComponent($page.url.pathname)}`} on:click={() => track('lesson_mode_clicked', { courseId, lineId: line?.sequenceId ?? lineId, mode: 'hold-the-draw' })}>
                    <span class="game-icon"><Icon name="badge" size={17} /></span><span class="game-text"><strong>Hold the Draw</strong><b>{Math.min(gameDone.hold, data.holdTheDrawCount)}/{data.holdTheDrawCount}</b></span>
                  </a>
                {/if}
                {#if data.puzzleCount}
                  <a class="game-tile tone-purple" href={`/puzzles?course=${encodeURIComponent(journeySkill.skill.id)}&back=${encodeURIComponent($page.url.pathname)}`} on:click={() => track('lesson_mode_clicked', { courseId, lineId: line?.sequenceId ?? lineId, mode: 'puzzles' })}>
                    <span class="game-icon"><Icon name="flame" size={17} /></span><span class="game-text"><strong>Puzzles</strong><b>{Math.min(gameDone.puzzles, data.puzzleCount)}/{data.puzzleCount}</b></span>
                  </a>
                {/if}
                {#if data.safeOrBlunderCount}
                  <a class="game-tile tone-green" href={`/safe-or-blunder?course=${encodeURIComponent(journeySkill.skill.id)}&back=${encodeURIComponent($page.url.pathname)}`} on:click={() => track('lesson_mode_clicked', { courseId, lineId: line?.sequenceId ?? lineId, mode: 'safe-or-blunder' })}>
                    <span class="game-icon"><Icon name="bulb" size={17} /></span><span class="game-text"><strong>Safe or Blunder</strong><b>{Math.min(gameDone.sob, data.safeOrBlunderCount)}/{data.safeOrBlunderCount}</b></span>
                  </a>
                {/if}
              </div>
            {/if}
          </div>
        {/if}

        {#if journeySkill}
          <div class="utility-bar" aria-label="Board controls">
            <button type="button" on:click={openSettings} aria-label="Settings" title="Settings"><Icon name="gear" size={16} glow={false} tone="inherit" /></button>
            <button type="button" on:click={flipLessonBoard} aria-label="Flip board" title="Flip board"><Icon name="flip" size={15} glow={false} /> <span>Flip</span></button>
            <button type="button" on:click={reviewBackward} disabled={reviewIndex <= 0 || reviewLocked} aria-label="Previous move" title="Previous move">‹</button>
            <button type="button" on:click={reviewForward} disabled={reviewIndex >= stepIndex || reviewLocked} aria-label="Next move" title="Next move">›</button>
          </div>
        {/if}
      </div>
      {#if phoneLesson}
        <!-- Phones: the control row under the board, like ChessReps': settings, flip, modes, prev/next. -->
        <div class="phone-controls">
          <button type="button" class="pc-btn" on:click={openSettings} aria-label="Settings"><Icon name="gear" size={18} glow={false} tone="inherit" /></button>
          <button type="button" class="pc-btn" on:click={flipLessonBoard} aria-label="Flip board"><Icon name="flip" size={17} glow={false} tone="inherit" /></button>
          <span class="pc-spacer"></span>
          <div class="pc-modes">
            <button type="button" class="pc-btn" class:on={modesOpen} aria-haspopup="menu" aria-expanded={modesOpen} aria-label="Modes" on:click={() => (modesOpen = !modesOpen)}><Icon name="target" size={18} glow={false} tone="inherit" /></button>
            {#if modesOpen}
              <button type="button" class="pc-scrim" aria-label="Close modes" on:click={() => (modesOpen = false)}></button>
              <div class="pc-menu" role="menu">
                {#each modeRows as row (row.key)}
                  {#if row.href}
                    <a class={`pc-row tone-${row.tone}`} role="menuitem" href={row.href} on:click={() => track('lesson_mode_clicked', { courseId, lineId: line?.sequenceId ?? lineId, mode: row.key, from: 'phone_menu' })}>
                      <span class="pc-icon"><Icon name={row.icon} size={20} /></span><strong>{row.label}</strong><span class="pc-val"><b>{row.value}</b><small>{row.unit}</small></span>
                    </a>
                  {:else}
                    <div class={`pc-row pc-current tone-${row.tone}`} role="menuitem" aria-current="true">
                      <span class="pc-icon"><Icon name={row.icon} size={20} /></span><strong>{row.label}</strong><span class="pc-val"><b>{row.value}</b><small>{row.unit}</small></span>
                    </div>
                  {/if}
                {/each}
              </div>
            {/if}
          </div>
          <button type="button" class="pc-btn" on:click={reviewBackward} disabled={reviewIndex <= 0 || reviewLocked} aria-label="Previous move">‹</button>
          <button type="button" class="pc-btn" on:click={reviewForward} disabled={reviewIndex >= stepIndex || reviewLocked} aria-label="Next move">›</button>
        </div>
      {/if}
    </div>
  {/if}
</div>

<LessonSettings bind:open={settingsOpen} fen={settingsFen} courseTitle={journeySkill?.skill.name ?? data.course.title} />

<style>
  /* dvh after vh (not instead of) — iOS Safari's vh is the LARGEST possible
     viewport (toolbar hidden), so 100vh reserves more height than is
     actually visible whenever the toolbar is showing. dvh tracks the real,
     current visual viewport; browsers that don't understand it just ignore
     this second declaration and keep the vh one. */
  .page {
    min-height: 100vh; min-height: 100dvh; background: #0a0a09;
    display: flex; flex-direction: column; overflow-anchor: none;
  }
  .wrap { max-width: 640px; margin: 10vh auto 0; padding: 0 24px; font-family: 'Inter', sans-serif; text-align: center; }
  .locked-board { display: block; width: 200px; height: 200px; margin: 0 auto 20px; overflow: hidden; border-radius: 12px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45); }
  .locked-ideas { max-width: 440px; margin: 0 auto 20px; padding: 14px 18px; border: 1px solid #2a2a26; border-radius: 12px; background: #141412; text-align: left; }
  .locked-ideas h3 { margin: 0 0 8px; color: #8fc95f; font-size: 0.72rem; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase; }
  .locked-ideas ul { margin: 0; padding-left: 18px; color: #c8c5bd; font-size: 0.88rem; line-height: 1.55; }
  .locked-wrap { margin-top: clamp(16px, 3vh, 36px); }
  .loading-text { color: #9a978f; }
  .trial-disclosure { color: #77736c !important; font-size: .76rem; }
  .empty-secondary { display: block; margin-top: 4px; padding: 12px 8px; min-height: 20px; color: #aaa69e; font-size: .9rem; }
  .empty h2 { font-size: 1.6rem; font-weight: 900; color: #f2f0ec; margin: 0 0 10px; }
  .empty p { color: #9a978f; margin: 0 0 20px; }
  .empty-cta { display: inline-block; background: #43c76a; color: #06140a; font-weight: 800; text-decoration: none; padding: 11px 20px; border-radius: 12px; }


  .arena-grid {
    margin: auto; display: grid; grid-template-columns: auto clamp(440px, calc(100vw - 85vh - 48px), 540px);
    background: #262421; border-radius: 4px; overflow: hidden;
  }
  .arena-board-container {
    position: relative; background: #161512; width: min(85vh, calc(100vw - 440px)); height: min(85vh, calc(100vw - 440px));
    /* Equal inset keeps the playable board square. With 30px vertically but
       24px horizontally, the 1:1 child hit its max-height first and stretched
       12px wider than tall on desktop. */
    display: flex; align-items: center; justify-content: center; padding: 24px;
  }
  .board-square { position: relative; aspect-ratio: 1/1; width: 100%; max-height: 100%; }
  .promotion-menu {
    position: absolute; top: 0; width: 12.5%; z-index: 20;
    display: flex; flex-direction: column; overflow: hidden;
    background: #f4f4f4; border-radius: 0 0 6px 6px;
    box-shadow: 0 4px 14px rgba(0,0,0,0.45);
  }
  .promotion-menu-bottom {
    top: auto; bottom: 0; flex-direction: column-reverse;
    border-radius: 6px 6px 0 0;
    box-shadow: 0 -4px 14px rgba(0,0,0,0.45);
  }
  .promotion-choice,
  .promotion-cancel {
    position: relative; width: 100%; aspect-ratio: 1; flex: 0 0 auto;
    display: grid; place-items: center; padding: 0; border: 0;
    background: #f4f4f4; color: #777; cursor: pointer;
  }
  .promotion-choice:hover,
  .promotion-choice:focus-visible,
  .promotion-cancel:hover,
  .promotion-cancel:focus-visible { background: #dedede; outline: none; }
  .promotion-choice piece {
    position: relative; inset: auto; width: 100%; height: 100%;
    display: block; background-size: contain; background-position: center;
    background-repeat: no-repeat; pointer-events: none;
  }
  .promotion-cancel { font: 400 2rem/1 'Inter', sans-serif; }

  .arena-panel { max-height:85vh;padding:20px;display:flex;flex-direction:column;gap:12px;overflow-y:auto;background:#181714;font-family:'Inter',sans-serif; }

  .lesson-head { display: flex; align-items: baseline; justify-content: space-between; gap: 14px; min-width: 0; }
  /* min-width: 0 + overflow-wrap: a flex child's default min-width is its
     content's own natural width, not 0 — a long lesson name (levels range
     from "Level 1" to "Level 12 — The Sharp Key-Square Hold") could refuse
     to shrink and force this row, then the grid around it, wider than the
     viewport. That's the actual mechanism behind the reported horizontal
     shift: body has overflow-x: hidden (see app.html), which crops that
     overflow on the right rather than preventing it, so the whole board
     reads as shifted left on longer-named levels. */
  .start-over { margin-left: 6px; padding: 2px 4px; border: 0; background: none; color: #8f8b84; font: inherit; font-size: .72rem; font-weight: 750; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
  .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
  .example-nav{display:grid;grid-template-columns:40px minmax(0,1fr) 40px;align-items:center;gap:7px;position:relative;z-index:6}.example-nav>button,.example-trigger{height:36px;border:1px solid #45423b;border-radius:9px;background:#24221e;color:#ece9e2;font:inherit;font-weight:800;cursor:pointer}.example-nav>button{display:grid;place-items:center;padding:0;font-size:1.3rem}.example-nav button:hover:not(:disabled){border-color:#6a665d;background:#2d2b26}.example-nav button:disabled{opacity:.4;cursor:default}.example-picker{position:relative;min-width:0}.example-trigger{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;padding:0 10px;font-size:.78rem;text-align:left}.example-trigger>span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.example-chevron{flex:none;color:#aaa7a0;font-size:1rem}.example-menu{position:absolute;z-index:20;top:calc(100% + 6px);left:0;width:100%;max-height:min(360px,calc(100vh - 170px));padding:5px;overflow-y:auto;overscroll-behavior:contain;border:1px solid #4b4841;border-radius:11px;background:#1b1d23;box-shadow:0 16px 38px rgba(0,0,0,.55)}.example-option{display:flex!important;width:100%;height:auto!important;min-height:34px;align-items:center;justify-content:space-between;gap:10px;padding:7px 9px!important;border:0!important;border-radius:7px!important;background:transparent!important;color:#d7d8dc!important;font:inherit!important;font-size:.76rem!important;font-weight:750!important;line-height:1.25;text-align:left;cursor:pointer}.example-option:hover,.example-option.current{background:#282c34!important;color:#fff!important}.example-option.completed{color:#e9ece8!important}.example-tick{flex:none;color:#62db84;font-size:.9rem;font-weight:950}
  .coach-row{display:block;min-width:0}
  .bubble { display:flex;gap:14px;padding:14px 15px;border:1px solid #34322e;border-radius:13px;background:#1b1a18;color:#eeeae3;transition:background .2s,border-color .2s; }
  .bubble.bubble-wrong { background:#241718;border-color:#5c292c; }
  .bubble.bubble-complete { background:#1b1a18;border-color:#34322e; }
  .arena-panel:not(.arena-panel-active) .bubble.bubble-complete { background:#1b1a18;border-color:#34322e; }
  .bubble-complete .bubble-text > p { margin-top: 8px; }
  .bubble.bubble-stage-break,.bubble.bubble-better { background:#172119;border-color:#2f5938; }
  .bubble.bubble-review { background:#1b1a18;border-color:#34322e; }
  .coach-bubble-wrap { min-width: 0; width: 100%; }
  .tone-hint { display: flex; align-items: center; gap: 8px; margin-top: 8px; color: #8d8a82; font-size: .8rem; font-weight: 600; }
  .tone-hint-switch { padding: 3px 10px; border: 1px solid #3a3833; border-radius: 999px; background: #1c1b18; color: #7ee29a; font: inherit; font-weight: 800; cursor: pointer; }
  .tone-hint-x { margin-left: auto; padding: 0 6px; border: 0; background: none; color: #6f6d67; font: inherit; font-size: 1.1rem; line-height: 1; cursor: pointer; }
  .coach-scroll-cue { display: none; }
  .bubble-text { min-width: 0; width: 100%; }
  .bubble-checkpoint {
    display: inline-block; margin-bottom: 4px; font-size: 0.62rem; font-weight: 900; letter-spacing: 0.08em;
    text-transform: uppercase; color: #62db84; background: rgba(68,204,68,0.14);
    border: 1px solid rgba(68,204,68,0.32); border-radius: 999px; padding: 2px 8px;
  }
  .bubble-text p { margin:0;color:#eeeae3;font-size:1rem;line-height:1.42;white-space:pre-line; }
  /* One sentence per paragraph: close spacing reads as one explanation, not a list. */
  .bubble-text p + p { margin-top: 6px; }
  .bubble-text p.coach-prompt { margin-top: 8px; }
  /* The move to play: green, so it stands out from the explanation. */
  .bubble-text .coach-prompt strong, .bubble-text .coach-immediate strong { color: #62db84; }
  .bubble-hint { margin-top: 8px !important; color: #aaa69d !important; font-size: 0.82rem !important; }
  .bubble-text strong { color:#fff;font-size:1em; }
  .coach-immediate{margin-top:10px!important;padding-top:9px;border-top:1px solid #34322e;color:#62db84!important}


  .lesson-footer-actions { display: flex; gap: 8px; }
  .lesson-footer-actions .btn { flex: 1; }
  .lesson-footer-actions.stacked { flex-direction: column; align-items: stretch; }
  .preview-note { margin: 0; color: #d1cdc5; font-size: .86rem; font-weight: 700; text-align: center; }
  .preview-back { align-self: center; padding: 4px; color: #8f8b84; font-size: .84rem; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }

  .btn {
    width: 100%; padding: 13px; border-radius: 12px; border: none; cursor: pointer;
    font: inherit; font-size: 0.95rem; font-weight: 800; text-align: center;
    text-decoration: none; display: block;
  }
  .btn-primary { background: #43c76a; color: #06140a; }
  .btn-primary:hover { background: #56d67d; }
  .btn-ghost { background: none; color: #8f8c85; border: 1px solid #2f2d29; }
  .btn-ghost:hover { color: #d8d4cb; }

  /* Learn / Mastery Test as one slim row of tabs, so the coaching text gets the panel. */
  .mode-stack{display:flex;flex-direction:column;gap:6px}
  .hero-row{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .hero-card{position:relative;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px;min-height:48px;box-sizing:border-box;padding:6px 12px 9px;overflow:hidden;border:1px solid #2e2d29;border-radius:13px;background:#1c1b18;color:#e9e6df;text-decoration:none;font-family:'Inter',sans-serif}
  .hero-icon{display:grid;place-items:center;width:24px;color:inherit}
  .hero-text{display:flex;flex-direction:column;min-width:0}
  .hero-text strong{font-size:.98rem;font-weight:850;letter-spacing:-.01em;line-height:1.15}
  .hero-text small{display:none}
  .hero-count{display:flex;flex-direction:column;align-items:flex-end;font-variant-numeric:tabular-nums}
  .hero-count b{font-size:1.2rem;font-weight:900;line-height:1;letter-spacing:-.02em}
  .hero-count small{margin-top:2px;font-size:.66rem;font-weight:600;opacity:.7}
  .hero-bar{position:absolute;left:0;bottom:0;height:3px;border-radius:0 4px 0 0;transition:width .3s}
  .hero-learn{border-color:#2f9e4f;background:linear-gradient(135deg,#2fb352,#1d8a3d);color:#fff;box-shadow:0 6px 18px rgba(47,179,82,.22)}
  .hero-learn .hero-bar{background:rgba(255,255,255,.7)}
  .hero-practice{cursor:pointer;transition:border-color .15s,background .15s}
  .hero-practice:hover{border-color:#4a4943;background:#22211d}
  .hero-practice .hero-count b{color:#f8c24a}
  .hero-practice .hero-bar{background:#f8c24a}
  .game-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
  .game-tile{display:flex;align-items:center;gap:8px;min-width:0;height:46px;box-sizing:border-box;padding:0 10px;border:1px solid #2b2a26;border-radius:12px;background:#1b1a17;color:#dcd9d1;font-family:'Inter',sans-serif;text-decoration:none;cursor:pointer;transition:border-color .15s,background .15s,transform .15s}
  .game-tile:hover{border-color:var(--tone);background:#201f1b;transform:translateY(-1px)}
    .game-icon{display:grid;flex:none;place-items:center}
  .game-text{display:flex;flex-direction:column;min-width:0;line-height:1.15}
  .game-tile strong{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.74rem;font-weight:800;color:#bdb9b0}
  .game-tile b{margin-top:2px;color:var(--tone);font-size:.95rem;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}
  .tone-orange{--tone:#ff8a3d}.tone-green{--tone:#5ee36a}.tone-cyan{--tone:#4de3ff}.tone-purple{--tone:#c18bff}
  @media (max-width:640px){
    .hero-card{min-height:44px;padding:5px 10px 9px;gap:6px}
    .hero-text strong{font-size:.9rem}.hero-count b{font-size:1.05rem}
    .game-tile{height:42px;padding:0 8px}.game-tile strong{font-size:.68rem}.game-tile b{font-size:.84rem}
  }
  .utility-bar{display:flex;align-items:center;gap:8px;margin-top:auto;padding-top:4px}.utility-bar button{display:flex;min-width:40px;height:34px;align-items:center;justify-content:center;gap:5px;padding:0 12px;border:1px solid #57534b;border-radius:9px;background:#24221e;color:#ece9e2;font:inherit;font-size:.92rem;text-decoration:none;cursor:pointer}.utility-bar button:hover:not(:disabled){border-color:#8a857b;background:#2d2b26;color:#fff}.utility-bar button:disabled{opacity:.45;cursor:default}.utility-bar span{font-size:.7rem;font-weight:800}.utility-bar button:nth-last-child(-n+2){margin-left:auto;font-size:1.35rem}.utility-bar button:last-child{margin-left:0}

  @media (max-width: 1000px) {
    .page {
      --mobile-nav-height: 58px;
      --mobile-panel-height: clamp(200px, 30vh, 260px);
      --mobile-panel-height: clamp(200px, 30svh, 260px);
      --mobile-bottom-space: max(12px, env(safe-area-inset-bottom, 0px));
      --mobile-arena-size: min(100vw, calc(100vh - var(--mobile-nav-height) - var(--mobile-panel-height) - var(--mobile-bottom-space)));
      --mobile-arena-size: min(100vw, calc(100svh - var(--mobile-nav-height) - var(--mobile-panel-height) - var(--mobile-bottom-space)));
      padding-bottom: var(--mobile-bottom-space);
    }
    /* Neither axis depends on the current message. The panel owns a stable
       viewport-derived slot and scrolls internally only when copy is long. */
    .arena-grid {
      grid-template-columns: minmax(0, 1fr); margin: 0 auto;
      width: max(280px, var(--mobile-arena-size)); max-width: min(100%, 480px);
    }
    .arena-board-container {
      width: 100%; height: auto; aspect-ratio: 1; padding: 12px;
      order: 2; min-width: 0;
    }
    .arena-panel {
      position: relative; order: 1; min-width: 0; height: var(--mobile-panel-height);
      padding: 12px 16px; gap: 8px; overflow-y: auto;
      overscroll-behavior: contain; overflow-anchor: none;
    }
    /* The compact navbar already names the lesson. During play, reuse that
       duplicated title row for progress so the coach bubble gets the
       space instead, without changing the panel or board position. */
    /* Non-active panels (currently just 'complete') show static, often
       multi-paragraph copy with no board interaction to protect — let the
       panel grow to fit it instead of squeezing it into the fixed in-play
       panel height, which cramped longer completion text against the
       bubble's bottom edge. */
    .arena-panel:not(.arena-panel-active) { height: auto; min-height: var(--mobile-panel-height); }
    .arena-panel-active { overflow-y: hidden; }
    .arena-panel-active .lesson-head {
      min-height: 28px; flex-shrink: 0; justify-content: flex-end;
      padding-left: 82px;
    }
    .arena-panel-active > .bubble,
    .arena-panel-active .coach-bubble-wrap {
      flex: 1 1 auto; min-height: 0; overflow-y: auto;
      overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
    }
    .arena-panel-active .coach-bubble-wrap {
      position: relative;
      overflow: hidden;
    }
    .arena-panel-active .coach-bubble-wrap .bubble {
      height: 100%; min-height: 0; overflow-y: auto;
      overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
    }
    .coach-scroll-cue {
      position: absolute; z-index: 2; left: 1px; right: 1px; bottom: 1px;
      height: 54px; padding: 25px 14px 7px;
      display: flex; align-items: flex-end; justify-content: center; gap: 6px;
      border-radius: 0 0 13px 13px;
      background: linear-gradient(to bottom, rgba(27,26,24,0), rgba(27,26,24,0.97) 62%);
      color: #c8c4bb; font-size: 0.72rem; font-weight: 800;
      letter-spacing: 0.02em; pointer-events: none;
    }
    .coach-scroll-arrow { color: #62db84; font-size: 0.9rem; line-height: 1; }
    .bubble { min-height: 72px; padding: 12px 14px; }
    .bubble-text { overflow-wrap: anywhere; }
    .bubble-text p { font-size: 0.98rem; line-height: 1.48; }
    .btn { padding: 10px 12px; }
  }

  /* Phones: the board has the same size and position as in the practice
     modes (convert-it etc.) — the same --mobile-arena-size formula, an 8px
     frame, and a fixed-height panel above it so the board never moves
     between steps. Coach copy longer than the panel scrolls inside it. */
  @media (max-width: 640px) {
    .page {
      --mobile-nav-height: 48px;
      --mobile-bottom-space: max(12px, env(safe-area-inset-bottom, 0px));
      --mobile-board-lift: 26px;
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100vh - 48px - 12px - var(--mobile-bottom-space) - 300px)));
      --mobile-panel-height: max(266px, min(300px, calc(100vh - 48px - 12px - var(--mobile-bottom-space) - var(--mobile-board-lift) - var(--mobile-arena-size))));
      --mobile-arena-size: max(280px, min(100vw, 480px, calc(100svh - 48px - 12px - var(--mobile-bottom-space) - 300px)));
      --mobile-panel-height: max(266px, min(300px, calc(100svh - 48px - 12px - var(--mobile-bottom-space) - var(--mobile-board-lift) - var(--mobile-arena-size))));
      padding: 12px 0 var(--mobile-bottom-space);
    }
    .arena-grid {
      width: min(100%, var(--mobile-arena-size));
      max-width: 480px;
      margin: 0 auto;
      background: #0a0a09;
      border-radius: 0;
      overflow: visible;
    }
    .arena-panel {
      order: 1;
      padding: 10px 12px;
      gap: 8px;
      background: #0a0a09;
    }
    .arena-panel-active {
      height: var(--mobile-panel-height);
      min-height: 0;
      overflow: hidden;
    }
    .arena-panel:not(.arena-panel-active) {
      height: auto;
      min-height: var(--mobile-panel-height);
      overflow: visible;
    }
    .arena-panel .lesson-head {
      min-height: 32px;
      padding: 0;
      align-items: center;
      justify-content: flex-end;
      flex-shrink: 0;
    }
    .arena-panel-active > .bubble,
    .arena-panel-active .coach-bubble-wrap {
      flex: 1 1 auto; min-height: 0; margin: 0;
    }
    .arena-panel-active > .bubble,
    .arena-panel-active .coach-bubble-wrap .bubble {
      height: 100%; overflow-y: auto;
      overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
    }
    .bubble {
      display: block;
      box-sizing: border-box;
      min-height: 0;
      padding: 12px 14px;
      border: 1px solid #34322e;
      border-radius: 12px;
      background: #1b1a18;
    }
    .coach-scroll-cue { border-radius: 0 0 11px 11px; }
    .bubble.bubble-wrong { background: #241718; border-color: #5c292c; }
    .bubble.bubble-complete { background: #1b1a18; border-color: #34322e; }
    .bubble.bubble-stage-break,
    .bubble.bubble-better { background: #172119; border-color: #2f5938; }
    .arena-panel:not(.arena-panel-active) .bubble.bubble-complete { background:#1b1a18;border-color:#34322e; }
    .bubble.bubble-review { background: #1b1a18; border-color: #34322e; }
    .bubble-text p {
      color: #f0ede6;
      font-size: 0.95rem;
      line-height: 1.48;
      overflow-wrap: normal;
    }
    .bubble-text p + p { margin-top: 6px; }
    .bubble-text p.coach-prompt { margin-top: 8px; }
    .bubble-text strong { color: #fff; font-size: 1em; }
    .bubble-checkpoint { color: #7ee29a; background: #1e3825; border-color: #356b43; }
    .arena-board-container {
      order: 2;
      width: 100%;
      height: auto;
      aspect-ratio: 1;
      margin: 0;
      padding: 8px;
      background: #0a0a09;
    }
    .lesson-footer-actions {
      position: static;
      display: flex;
      gap: 8px;
      margin: 0;
      flex-shrink: 0;
    }
    .btn { margin: 0; width: auto; min-height: 44px; padding: 10px 12px; }
    .lesson-footer-actions .btn { flex: 1; }
  }

  /* Desktop: the panel is capped at the board's height, so long coaching
     copy scrolls inside the bubble while the mode cards and board controls
     stay pinned and visible below it. */
  @media (min-width: 1001px) {
    .arena-panel-active { overflow: hidden; }
    .arena-panel-active .lesson-head,
    .arena-panel-active .mode-stack,
    .arena-panel-active .utility-bar,
    .arena-panel-active .lesson-footer-actions { flex: none; }
    /* The bubble is as tall as its words (no empty box), and only scrolls
       once they outgrow the panel's free height. */
    .arena-panel-active .coach-row { display: flex; flex: 0 1 auto; min-height: 0; }
    .arena-panel-active .coach-bubble-wrap { position: relative; display: flex; min-height: 0; max-height: 100%; }
    .arena-panel-active .coach-bubble-wrap .bubble { min-height: 0; width: 100%; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; }
    .coach-scroll-cue {
      position: absolute; z-index: 2; left: 1px; right: 1px; bottom: 1px;
      height: 50px; padding: 22px 14px 7px;
      display: flex; align-items: flex-end; justify-content: center; gap: 6px;
      border-radius: 0 0 12px 12px;
      background: linear-gradient(to bottom, rgba(27,26,24,0), rgba(27,26,24,.97) 60%);
      color: #c8c4bb; font-size: .72rem; font-weight: 800; pointer-events: none;
    }
    .coach-scroll-arrow { color: #62db84; font-size: .9rem; line-height: 1; }
    /* The move prompt stays pinned at the bottom of the bubble while the
       explanation above it scrolls. Its 16px backdrop hides text scrolling
       underneath, so the gap above the divider must be wider than that or
       the backdrop paints over the last line's descenders (g, y, p). */
    .arena-panel-active .coach-immediate { position: sticky; bottom: -14px; margin-top: 20px !important; margin-bottom: -14px !important; padding-bottom: 14px; background: #1b1a18; box-shadow: 0 -16px 0 #1b1a18; }
    .arena-panel-active .bubble-wrong .coach-immediate { background: #241718; box-shadow: 0 -16px 0 #241718; }
    .arena-panel-active .bubble-better .coach-immediate { background: #172119; box-shadow: 0 -16px 0 #172119; }
    .has-prompt .coach-scroll-cue { bottom: 60px; height: 40px; padding-top: 14px; border-radius: 0; }
  }
  /* Keep the board anchored while the coach copy and available controls
     change between moves. Only the coach bubble scrolls; the panel itself
     always occupies the same slot above the board. */
  @media (max-width: 1000px) {
    .arena-panel-active {
      height: max(300px, var(--mobile-panel-height));
      min-height: max(300px, var(--mobile-panel-height));
      max-height: max(300px, var(--mobile-panel-height));
      overflow: hidden;
    }
    .arena-panel-active .lesson-head {
      padding-left: 0;
      justify-content: space-between;
    }
    .arena-panel-active .coach-row {
      flex: 1 1 auto;
      min-height: 0;
      overflow: hidden;
    }
    .arena-panel-active > .bubble,
    .arena-panel-active .coach-bubble-wrap {
      flex: 1 1 auto;
      min-height: 0;
      overflow: hidden;
    }
    .arena-panel-active > .bubble,
    .arena-panel-active .coach-row > .bubble,
    .arena-panel-active .coach-bubble-wrap .bubble {
      height: 100%;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
    }
  }

  @media (max-width: 640px) {
    /* Board and panel share the visible height, so the whole board is
       always on screen (it was 19px short on an iPhone 13 and 104px on an
       SE). The panel gets what a full-width board leaves, 230-340px; the
       board shrinks only when the panel would drop below 230px. */
    .page {
      --mobile-avail: calc(100vh - 48px - 12px - var(--mobile-bottom-space));
      --mobile-avail: calc(100svh - 48px - 12px - var(--mobile-bottom-space));
      --mobile-panel-height: clamp(230px, calc(var(--mobile-avail) - min(100vw, 480px) - 8px), 340px);
      --mobile-arena-size: max(240px, min(100vw, 480px, calc(var(--mobile-avail) - var(--mobile-panel-height) - 8px)));
    }
    .arena-panel-active {
      height: var(--mobile-panel-height);
      min-height: var(--mobile-panel-height);
      max-height: var(--mobile-panel-height);
    }
    /* Mid-lesson, every pixel of the panel goes to the coach's words: the
       Learn / Mastery Test cards, example picker and board controls are
       hidden on phones. The lesson's end screen offers the Mastery Test. */
    .arena-panel-active .mode-stack,
    .arena-panel-active .example-nav,
    .arena-panel-active .utility-bar { display: none; }
    /* The coach box spans the whole screen width, not just the board's. */
    .arena-grid { width: 100%; max-width: 480px; }
    .arena-board-container { width: var(--mobile-arena-size); max-width: 100%; margin: 0 auto; }
    .arena-panel-active { padding: 8px 10px; }
    /* A right gutter for the "scroll for more" arrow, so it never sits on a word. */
    .arena-panel-active .bubble { padding: 12px 26px 12px 14px; }
    .arena-panel-active .bubble-text p { font-size: 0.96rem; line-height: 1.5; }
    .arena-panel-active .bubble-text p + p { margin-top: 8px; }
    /* The coach box fits the panel and scrolls inside it, with the move to
       play pinned at its bottom. Without this it grew past the panel and was
       cropped, hiding "Play X." on phones. */
    .arena-panel-active .coach-row { display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; }
    .arena-panel-active .coach-bubble-wrap { position: relative; display: flex; flex: 1 1 auto; min-height: 0; height: auto; }
    .arena-panel-active .coach-bubble-wrap .bubble { height: auto; min-height: 0; width: 100%; overflow-y: auto; overscroll-behavior: contain; }
    .arena-panel-active .coach-immediate { position: sticky; bottom: -12px; margin-top: 14px !important; margin-bottom: -12px !important; padding-bottom: 12px; background: #1b1a18; box-shadow: 0 -12px 0 #1b1a18; }
    .arena-panel-active .bubble-wrong .coach-immediate { background: #241718; box-shadow: 0 -12px 0 #241718; }
    .arena-panel-active .bubble-better .coach-immediate { background: #172119; box-shadow: 0 -12px 0 #172119; }
    /* "Scroll for more" sits just above the pinned move, not on top of it. */
    .has-prompt .coach-scroll-cue { bottom: 56px; height: 20px; padding: 0 12px 1px; justify-content: flex-end; border-radius: 0; background: linear-gradient(to bottom, rgba(27,26,24,0), rgba(27,26,24,0.9)); }
    /* The words overlapped the copy in the short slot; the arrow says it. */
    .has-prompt .coach-scroll-cue > span:first-child { display: none; }
    .arena-panel-active .coach-bubble-wrap .bubble { scrollbar-width: none; }
    .arena-panel-active .coach-bubble-wrap .bubble::-webkit-scrollbar { display: none; }
    .arena-panel .lesson-head { justify-content: space-between; }
    .bubble,
    .bubble.bubble-review {
      border-color: #34322e;
      background: #1b1a18;
    }
    .bubble.bubble-wrong { border-color: #5c292c; background: #241718; }
    .bubble.bubble-complete { border-color: #34322e; background: #1b1a18; }
    .bubble.bubble-stage-break,
    .bubble.bubble-better { border-color: #2f5938; background: #172119; }
    .arena-panel:not(.arena-panel-active) .bubble.bubble-complete { background:#1b1a18;border-color:#34322e; }
    .bubble-text p { color: #eeeae3; font-size: 0.95rem; line-height: 1.48; }
    .bubble-text strong { color: #fff; }
    .utility-bar span { display: none; }
  }

  /* On phones and narrow windows, introduce the position before asking the
     learner to act: coach explanation first, then the interactive board. */
  @media (max-width: 1000px) {
    .arena-panel { order: 1; }
    .arena-board-container { order: 2; }
    .arena-panel .lesson-head { order: 0; }
    .arena-panel .coach-row,
    .arena-panel > .bubble,
    .arena-panel .lesson-footer-actions,
    .arena-panel .premium-next { order: 1; }
    .arena-panel .utility-bar { order: 2; margin-top: 0; padding-top: 0; }
    .arena-panel .mode-stack { order: 3; }
  }
  /* Tablet portrait has room the phone slot doesn't: let the panel grow to
     its content and use the full width, so the coach text isn't squeezed to
     a line with the controls on top of it. */
  @media (min-width: 641px) and (max-width: 1000px) {
    .arena-grid { max-width: min(100%, 720px); width: min(100%, 720px); }
    .arena-panel-active {
      height: auto; min-height: 0; max-height: none; overflow: visible;
    }
    .arena-panel-active .coach-row,
    .arena-panel-active .coach-bubble-wrap { flex: 0 0 auto; overflow: visible; }
    .arena-panel-active > .bubble,
    .arena-panel-active .coach-row > .bubble,
    .arena-panel-active .coach-bubble-wrap .bubble { height: auto; overflow: visible; }
    .coach-scroll-cue { display: none; }
    .arena-panel-active .coach-immediate { position: static; box-shadow: none; margin-bottom: 0 !important; }
  }
  @media (max-width: 640px) {
    /* The nav already shows the lesson name; keep just "Example 3 of 9". */
    .arena-panel .lesson-head { min-height: 0; }
    .arena-panel .lesson-head:not(:has(.start-over)) { display: none; }
  }
  @media (max-width: 640px) {
    /* The explanation remains a stable, internally scrolling slot while the
       board uses all available phone width. */
    .arena-grid { width: min(100%, 480px); max-width: 480px; }
  }
  /* Phones: one square-wide column gave ~36px buttons down five squares of
     the board. A row of thumb-sized buttons along the promoting edge instead. */
  .premium-next { display: flex; flex-direction: column; gap: 6px; margin-top: 12px; padding: 14px 16px; border: 1px solid rgba(245, 196, 81, .45); border-radius: 12px; background: #23221d; color: #eeeae3; text-decoration: none; }
  .premium-next:hover { border-color: #f5c451; }
  .premium-next-label { color: #f5c451; font-size: .72rem; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; }
  .premium-next-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 1.05rem; }
  .premium-next-gain { color: #62db84; font-weight: 900; white-space: nowrap; }
  .premium-next-tag { padding: 2px 8px; border: 1px solid rgba(248,194,74,.45); border-radius: 999px; color: #f8c24a; font-size: .72rem; font-weight: 900; letter-spacing: .04em; text-transform: uppercase; white-space: nowrap; }
  .premium-next-description { color: #d1cdc5; font-size: .85rem; line-height: 1.4; }
  .premium-next-cta { color: #62db84; font-weight: 850; }
  /* Phones: flip, settings and "Read all" sit in the coach card's bottom corner
     (the board controls are hidden on phones mid-lesson); "Read all" grows the
     coach box (see openCoach). */
  .coach-tools, .coach-close { display: none; }
  @media (max-width: 640px) {
    .arena-panel-active .coach-scroll-cue { display: none; }
    .arena-panel-active .coach-tools { display: flex; align-items: center; gap: 6px; position: absolute; right: 8px; bottom: 7px; z-index: 3; }
    .arena-panel-active:not(.coach-open) .coach-immediate { padding-right: 150px; }
    .coach-tool, .coach-expand { display: inline-flex; align-items: center; justify-content: center; height: 28px; border: 1px solid #55524a; border-radius: 999px; background: #2b2a26; color: #f0ede6; font: inherit; font-size: .7rem; font-weight: 800; cursor: pointer; box-shadow: 0 2px 8px rgba(0, 0, 0, .4); }
    .coach-tool { width: 28px; padding: 0; }
    .coach-expand { padding: 0 11px; }
    /* The text box grows and the board shrinks to a small, still-visible copy
       underneath (arrows included), so the position is never hidden. */
    .arena-panel-active.coach-open { height: calc(100vh - 48px - 28px - var(--mobile-arena-size) * .45); height: calc(100svh - 48px - 28px - var(--mobile-arena-size) * .45); min-height: 0; max-height: none; }
    .arena-grid.coach-reading .arena-board-container { transform: scale(.45); transform-origin: top center; margin-bottom: calc(var(--mobile-arena-size) * -.55); pointer-events: none; }
    .arena-panel-active.coach-open .coach-bubble-wrap .bubble { padding: 36px 18px 12px; }
    .arena-panel-active.coach-open .bubble-text p { font-size: 1rem; line-height: 1.5; }
    .arena-panel-active.coach-open .coach-tools { display: none; }
    .arena-panel-active.coach-open .coach-close { display: inline-flex; align-items: center; position: absolute; top: 8px; right: 10px; z-index: 4; padding: 5px 12px; border: 1px solid #55524a; border-radius: 999px; background: #2b2a26; color: #f0ede6; font: inherit; font-size: .72rem; font-weight: 800; cursor: pointer; }
  }
  /* Short phones (iPhone SE and smaller): a little more text per screen. */
  @media (max-width: 640px) and (max-height: 700px) {
    .arena-panel-active .bubble-text p { font-size: 0.86rem; line-height: 1.38; }
    .arena-panel-active .bubble-text p + p { margin-top: 5px; }
    .arena-panel-active .bubble { padding-top: 9px; padding-bottom: 9px; }
  }
  /* Phone layout, copied from ChessReps': slim header (back arrow + progress),
     title row with the example picker, a compact coach box, an edge-to-edge
     board, and a control row with a mode list. Desktop never sees these. */
  .phone-head, .phone-title, .phone-controls { display: none; }
  @media (max-width: 640px) {
    .site-nav.hide-on-phone { display: none; }
    .page {
      --pl-head: 40px;
      --pl-ctrl: 54px;
      --mobile-avail: calc(100vh - var(--pl-head) - var(--pl-ctrl) - 6px - var(--mobile-bottom-space));
      --mobile-avail: calc(100svh - var(--pl-head) - var(--pl-ctrl) - 6px - var(--mobile-bottom-space));
      --mobile-panel-height: clamp(150px, calc(var(--mobile-avail) - min(100vw, 480px)), 300px);
      --mobile-arena-size: max(240px, min(100vw, 480px, calc(var(--mobile-avail) - var(--mobile-panel-height))));
      padding: 0 0 var(--mobile-bottom-space);
    }
    .phone-head { display: flex; align-items: center; gap: 12px; width: 100%; height: var(--pl-head); box-sizing: border-box; padding: 0 14px; max-width: 480px; margin: 0 auto; }
    .ph-back { display: grid; place-items: center; width: 28px; height: 28px; color: #f0ede6; font-size: 1.35rem; font-weight: 800; text-decoration: none; }
    .ph-bar { flex: 1; min-width: 0; height: 12px; border-radius: 999px; background: #34332f; overflow: hidden; }
    .ph-bar i { display: block; height: 100%; border-radius: 999px; background: #44cc44; transition: width .3s; }
    /* The title row: Learn, the course, and the example picker on the right. */
    .arena-panel-active .lesson-head { min-height: 0; padding: 0; }
    .arena-panel-active .example-nav { display: flex; align-items: center; gap: 8px; min-height: 32px; flex-shrink: 0; }
    .arena-panel-active .example-nav > button { display: none; }
    /* No example dropdown on phones: the title row is just "Learn · course". */
    .arena-panel-active .example-picker { display: none; }
    .phone-title { display: flex; align-items: center; gap: 8px; min-width: 0; color: #f0ede6; font-size: .95rem; }
    .arena-panel-active > .phone-title { min-height: 32px; flex-shrink: 0; }
    .phone-title strong { font-weight: 850; }
    .phone-title span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #a9a59d; font-weight: 600; }
    .arena-panel-active .phone-title-inline { display: flex; }
    /* Board edge to edge. */
    .arena-board-container { padding: 0; }
    .arena-grid { max-width: 480px; }
    /* Controls under the board. */
    .phone-controls { order: 3; display: flex; align-items: center; gap: 8px; height: var(--pl-ctrl); box-sizing: border-box; padding: 8px 10px; position: relative; }
    .pc-spacer { flex: 1; }
    .pc-btn { display: grid; place-items: center; min-width: 44px; height: 40px; padding: 0 10px; border: 1px solid #2f2e2a; border-radius: 12px; background: #1c1b18; color: #e9e6df; font: inherit; font-size: 1.4rem; line-height: 1; cursor: pointer; }
    .pc-btn:disabled { opacity: .4; }
    .pc-btn.on { border-color: #44cc44; }
    .pc-scrim { position: fixed; inset: 0; z-index: 70; border: 0; background: transparent; }
    /* Anchored to the whole control row (not the button), so it stays on screen. */
    .pc-menu { position: absolute; z-index: 71; right: 10px; bottom: calc(100% + 8px); width: min(300px, calc(100% - 20px)); padding: 6px; border: 1px solid #2f2e2a; border-radius: 16px; background: #181714; box-shadow: 0 16px 44px rgba(0, 0, 0, .6); }
    .pc-row { display: grid; grid-template-columns: 28px 1fr auto; align-items: center; gap: 10px; min-height: 50px; box-sizing: border-box; padding: 6px 12px; border-radius: 12px; color: #e9e6df; text-decoration: none; }
    .pc-row strong { font-size: .95rem; font-weight: 800; }
    .pc-icon { display: grid; place-items: center; }
    .pc-val { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.1; }
    .pc-val b { font-size: 1.05rem; font-weight: 900; font-variant-numeric: tabular-nums; color: var(--t, #e9e6df); }
    .pc-val small { font-size: .62rem; font-weight: 600; opacity: .7; }
    .tone-green { --t: #5ee36a; } .tone-amber { --t: #f8c24a; } .tone-orange { --t: #ff8a3d; } .tone-cyan { --t: #4de3ff; } .tone-purple { --t: #c18bff; }
    .pc-current { background: linear-gradient(135deg, #2fb352, #1d8a3d); color: #fff; }
    .pc-current .pc-val b { color: #fff; }
    a.pc-row:active { background: #22211d; }
    /* The coach card fills what's between the title row and the board. */
    .arena-panel-active .coach-tools { right: 8px; bottom: 6px; }
    .arena-panel-active.coach-open { height: calc(100vh - var(--pl-head) - var(--pl-ctrl) - var(--mobile-arena-size) * .45 - 14px); height: calc(100svh - var(--pl-head) - var(--pl-ctrl) - var(--mobile-arena-size) * .45 - 14px); }
    .phone-controls { transition: opacity .15s; }
    .arena-grid.coach-reading .phone-controls { opacity: .5; pointer-events: none; }
  }
  /* Short phones (an SE, a small Android): the words matter more than the title
     row, so it goes, and the board gives the coach box a little more height. */
  @media (max-width: 640px) and (max-height: 720px) {
    .arena-panel-active > .phone-title, .arena-panel-active .example-nav, .arena-panel-active .lesson-head { display: none; }
    .page { --mobile-panel-height: clamp(215px, calc(var(--mobile-avail) - min(100vw, 480px)), 300px); }
  }
</style>
