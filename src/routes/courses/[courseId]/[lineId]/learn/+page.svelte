<script lang="ts">
  // Learn mode: walk the verified main line step by step. The defender's
  // replies (mainLine steps where mover === 'black') play automatically;
  // the player supplies every White (attacking) move. A wrong move gets a
  // gentle nudge and a retry. The move stays hidden until the learner asks
  // for a hint; instructional visuals are then revealed on demand.
  import { onMount, onDestroy, tick } from 'svelte';
  import { page } from '$app/stores';
  import { SITE_URL } from '$lib/siteUrl';
  import type { PublicLessonGuide } from '$lib/content/publicLessonGuides';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { celebrateLessonComplete } from '$lib/confetti';
  import MoveEffect from '$lib/components/MoveEffect.svelte';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { track } from '$lib/analytics';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { markLearnComplete, readLineProgress, rememberCourseHref } from '$lib/courses/progress';
  import { freeLessonKeys, isFreeLesson, remainingFreeLessons, type FreeLessonRef } from '$lib/courses/entitlements';
  import { coachParagraphs, displayCoachText, splitPlayLine } from '$lib/courses/coachCopy';
  import { lessonVisuals } from '$lib/courses/lessonVisuals';
  import { authedFetch } from '$lib/authedFetch';
  import { authLoading, currentUser, showSignInModal } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { trackRedditEvent } from '$lib/redditPixel';
  import { PRICE_DISPLAY, pricingVariant } from '$lib/experiments/pricing';
  import { loadReviewFlags, isLineUnderReview } from '$lib/courses/reviewFlags';
  import { validatePosition } from '$lib/trainer/validatePosition';
  import type { Course, CourseLevelListing, Line, MainLineStep } from '$lib/courses/types';
  import { acceptedMoveSan, classifyLearnMove, isPromotionMove } from '$lib/courses/acceptedMoves';
  import { lessonStageProgress, shouldPauseForStage } from '$lib/courses/lessonStages';
  import { recordActivity, type ActivityResult } from '$lib/journey/activity';
  import { skillForLesson } from '$lib/levels';
  import { SKILL_SESSION_SIZE } from '$lib/limits';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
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
  };

  const courseId = $page.params.courseId as string;
  const initialLessonUrl = `/api/lessons/${encodeURIComponent(courseId)}/${encodeURIComponent($page.params.lineId as string)}`;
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

  type Phase = 'loading' | 'not-found' | 'premium-locked' | 'under-review' | 'guard-failed' | 'prompt' | 'auto' | 'alternative' | 'wrong' | 'promotion' | 'refuted' | 'better' | 'stage-break' | 'example-complete' | 'complete';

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
  let userStepNumber = 0; // 1-based count of White steps completed, for the progress counter
  let lastStageBreakAt = 0;
  // Number of plies currently shown on the board. Normally this follows
  // stepIndex (the live lesson position); it can trail it while the learner
  // reviews moves they have already played.
  let reviewIndex = 0;

  let boardEl: HTMLDivElement | null = null;
  let moveEffect: { dest: string; correct: boolean; id: number } | null = null;

  function showMoveEffect(dest: string, correct: boolean) {
    const id = Date.now();
    moveEffect = { dest, correct, id };
    setTimeout(() => {
      if (moveEffect?.id === id) moveEffect = null;
    }, 500);
  }
  let panelEl: HTMLDivElement | null = null;
  let coachBubbleEl: HTMLDivElement | null = null;
  let coachHasOverflow = false;
  let coachScrolledToEnd = true;
  let hintRevealed = false;
  let hintStepKey = '';
  const engine = createTrainerEngine();
  let wrongAttempts = 0;
  let correctAlternativeSan: string | null = null;
  let copyOverrides: CourseCopyOverrides = { version: 1, courseId, lines: {} };
  // Set when this lesson has a Lesson Challenge; the completion screen then
  // offers it as an optional extra next to the usual next-lesson button.
  let practiceHref: string | null = null;
  let lucenaMastery: { mastered: number | null; total: number } | null = null;

  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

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
      await delay(500);
      const result = engine.playStep({ move: step.moveSan, uci: step.moveUci });
      if (!result.ok) { console.error('[learn] failed to apply defender move', step); break; }
      if (!guardOrFail(engine.getFen())) return;
      playSound(result.capture ? 'capture' : 'move');
      await delay(350);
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
          void resetPanelScroll();
          return;
        }
      }

      phase = 'complete';
      void resetPanelScroll();
      celebrateLessonComplete();
      if (line) {
        // A multi-example level is only ever listed on the course page
        // under its first example's id (see customLevels.ts) — progress,
        // "next level" and analytics all need to key off that entry id
        // even while the player is actually sitting on the last example.
        const progressLineId = line.sequenceId ?? lineId;
        markLearnComplete(courseId, progressLineId);
        void recordActivity({ kind: 'lesson', courseId, lessonId: progressLineId }).then((result) => { reward = result; });
        const completedIndex = learnLines.findIndex((candidate) => candidate.id === progressLineId);
        const followingLine = completedIndex >= 0 ? learnLines[completedIndex + 1] : null;
        if (followingLine) rememberCourseHref(`/courses/${courseId}/${followingLine.id}/learn`);
        countStep('lesson_completed');
        track('course_learn_completed', { courseId, lineId: progressLineId });
        track('activation_completed', { kind: 'course', course_id: courseId, line_id: progressLineId });
        if (practiceHref) track('lesson_challenge_offered', { courseId, lineId: progressLineId });
        if (showPremiumOffer) {
          track('premium_offer_viewed', { source: 'lesson_complete', course_id: courseId, line_id: progressLineId });
          void loadFreeNextStep(progressLineId, followingLine?.id ?? null);
        }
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
    engine.setAutoArrowsAndSquares([], []);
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

  // Back to the same decision the better move was offered from.
  function dismissBetterMove() {
    if (phase !== 'better') return;
    betterMoveText = null;
    phase = 'prompt';
    engine.enableUserMoves();
    void resetPanelScroll();
  }

  async function onUserMove(orig: string, dest: string) {
    if (phase !== 'prompt') return;
    // Claim the input synchronously. Without this, another drag/click can be
    // delivered before the async reply sequence locks the board, leaving the
    // visual board ahead of the lesson state.
    phase = 'auto';
    engine.disableUserMoves();
    engine.cancelPremove();
    unlockAudio();
    const step = currentStep();
    if (!step || step.mover !== (line?.sideToMove ?? 'white')) return;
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
        await delay(700);
        const reply = verdict.reply;
        const fenBeforeReply = engine.getFen();
        engine.applyMoveToGame(reply.slice(0, 2), reply.slice(2, 4), reply[4]);
        engine.syncBoard([reply.slice(0, 2) as any, reply.slice(2, 4) as any]);
        playMoveSound(fenBeforeReply, reply.slice(0, 2), reply.slice(2, 4), reply[4]);
        await delay(400);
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
      engine.revertToCurrent();
      engine.disableUserMoves();
      playMoveSound(engine.getFen(), orig, dest, promotion);
      showMoveEffect(dest, true);
      betterMoveText = verdict.text;
      phase = 'better';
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
        showMoveEffect(dest, true);
        void resetPanelScroll();
        await delay(1600);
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
      wrongAttempts++;
      phase = 'wrong';
      playSound('fail');
      showMoveEffect(dest, false);
      void resetPanelScroll();
      await delay(2400);
      if (currentStep() === step && phase === 'wrong') {
        phase = 'prompt';
        engine.enableUserMoves();
        void resetPanelScroll();
      }
      return;
    }
    const fenBeforeMove = engine.getFen();
    engine.applyMoveToGame(orig, dest, promotion);
    if (!guardOrFail(engine.getFen())) return;
    engine.syncBoard([orig as any, dest as any]);
    playMoveSound(fenBeforeMove, orig, dest, promotion);
    showMoveEffect(dest, true);
    engine.setAutoArrowsAndSquares([], []);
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
    engine.setAutoArrowsAndSquares(reviewVisuals?.arrows ?? [], reviewVisuals?.squares ?? []);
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
      engine.setAutoArrowsAndSquares([], []);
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

  function revealHint() {
    if (!line || !step || !playerTurn) return;
    hintRevealed = true;
    const lineIndex = learnLines.findIndex((candidate) => candidate.id === (line!.sequenceId ?? line!.id));
    const visuals = lessonVisuals(courseId, line, stepIndex, lineIndex);
    engine.setAutoArrowsAndSquares(visuals?.arrows ?? [], visuals?.squares ?? []);
    track('lesson_hint_revealed', { courseId, lineId: line.sequenceId ?? line.id, step: stepIndex });
  }

  async function continueStage() {
    if (phase !== 'stage-break') return;
    phase = 'auto';
    await playAutoSteps();
  }

  // Finishing a free lesson is when a learner is most likely to want the rest:
  // offer Premium here, next to the free save-progress path (not instead of it).
  $: showPremiumOffer = !$isPremium && ($tierState.loaded || (!$authLoading && !$currentUser));

  // Free learners otherwise only ever see locked lessons after the first
  // section's two free ones — point them at the free lessons they have left.
  let nextFree: FreeLessonRef | null = null;
  let freeLeft = 0;
  let nextLineLocked = false;

  async function loadFreeNextStep(finishedLineId: string, followingLineId: string | null) {
    try {
      const res = await fetch('/lesson-catalog.json');
      if (!res.ok) return;
      const tracks = await res.json();
      const left = remainingFreeLessons(
        tracks,
        (c, l) => !!readLineProgress(c, l).learnCompletedAt,
        { courseId, lineId: finishedLineId },
      );
      nextFree = left[0] ?? null;
      freeLeft = left.length;
      nextLineLocked = !!followingLineId && !isFreeLesson(freeLessonKeys(tracks), courseId, followingLineId);
    } catch { /* keep the default next-lesson link */ }
  }

  $: freeContinue = showPremiumOffer && nextLineLocked && nextFree ? nextFree : null;

  // Where this lesson sits in the Endgame Journey, for the completion screen.
  let reward: ActivityResult | null = null;
  $: journeySkill = skillForLesson(courseId, line?.sequenceId ?? lineId);
  $: journeyLessonIndex = journeySkill
    ? Math.max(0, journeySkill.skill.lessons.findIndex((ref) => ref.courseId === courseId && ref.lessonId === (line?.sequenceId ?? lineId)))
    : 0;
  $: skillLessonsDone = phase === 'complete' && journeySkill
    ? journeySkill.skill.lessons.filter((ref) => (ref.courseId === courseId && ref.lessonId === (line?.sequenceId ?? lineId)) || !!readLineProgress(ref.courseId, ref.lessonId).learnCompletedAt).length
    : 0;
  $: journeyHref = journeySkill ? `/journey#chapter-${journeySkill.level.id}` : '/journey';

  function premiumOfferClicked() {
    countStep('premium_offer_clicked');
    track('premium_offer_clicked', { source: 'lesson_complete', course_id: courseId, line_id: line?.sequenceId ?? lineId, authenticated: !!$currentUser });
    trackRedditEvent('Custom', { customEventName: 'PremiumOfferClick' });
  }

  function promptSaveProgress() {
    countStep('save_free_clicked');
    track('authentication_prompted', { trigger: 'course_completion', course_id: courseId, line_id: lineId });
    showSignInModal();
  }

  async function loadCopyOverrides() {
    try {
      const res = await authedFetch(`/api/course-copy-overrides?courseId=${encodeURIComponent(courseId)}&lineId=${encodeURIComponent($page.params.lineId as string)}`);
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

    rememberCourseHref(`/courses/${courseId}/${lineId}/learn`);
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
      engine.setPremoveEnabled(false);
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
      track('activation_started', { kind: 'course', course_id: courseId, line_id: lineId });
    }
    await playAutoSteps();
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
        : `/api/lessons/${encodeURIComponent(courseId)}/${encodeURIComponent(requestedLineId)}`;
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
      const payload = await response.json() as { course: Course; hasChallenge: boolean };
      course = payload.course;
      if (payload.hasChallenge) {
        practiceHref = data.lucenaPracticeEnabled
          ? `/courses/${courseId}/${requestedLineId}/practise`
          : `/courses/${courseId}/${requestedLineId}/practice`;
      }
      void loadCopyOverrides();
      const initialLine = course?.lines.find((l) => l.id === lineId) ?? null;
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

  onMount(() => {
    if (!data.lucenaPracticeEnabled) return;
    let active = true;
    const unsubscribe = currentUser.subscribe((user) => {
      if (user === undefined) return;
      void authedFetch('/api/practice/lucena/progress', { cache: 'no-store' })
        .then(async (response) => response.ok ? await response.json() : null)
        .then((progress) => { if (active && progress) lucenaMastery = progress; })
        .catch(() => { /* Progress copy is optional; the practise link remains usable. */ });
    });
    return () => { active = false; unsubscribe(); };
  });

  onDestroy(() => engine.destroy());

  onMount(() => {
    const update = () => requestAnimationFrame(updateCoachScrollState);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  });

  // Deliberately NOT `$: step = currentStep()` — currentStep() reads
  // `line`/`stepIndex` through closure, which Svelte's compiler can't see
  // as reactive dependencies (only identifiers passed directly in the
  // reactive statement's own expression are tracked), so that form only
  // ever evaluates once and then goes stale forever. Passing them as
  // visible arguments restores proper reactivity.
  $: step = line?.mainLine[stepIndex] ?? null;
  $: activeStepOverride = line && step ? copyOverrides.lines[line.id]?.steps[String(step.ply)] : undefined;
  $: activeCoachText = activeStepOverride?.coachText ?? step?.coachText ?? '';
  $: activeCoachPrompt = activeStepOverride?.coachPrompt ?? step?.coachPrompt ?? '';
  $: completionCopy = line ? copyOverrides.lines[line.id]?.completionText ?? line.completionText ?? '' : '';
  $: coachText = activeCoachText && step
      ? displayCoachText(activeCoachText, step.moveSan, {
        isOpeningMove: step === line?.mainLine.find((candidate) => candidate.mover === (line?.sideToMove ?? 'white')),
        isCheckpoint: !!step.checkpointId,
        includeMovePrompt: !activeStepOverride && !activeCoachPrompt,
      })
    : (step && step.mover === (line?.sideToMove ?? 'white') ? `Play ${step.moveSan}.` : null);
  $: coachSplit = splitPlayLine(coachParagraphs(coachText));
  $: playerTurn = !!step && step.mover === (line?.sideToMove ?? 'white') && !['wrong', 'refuted', 'alternative', 'better', 'auto'].includes(phase);
  $: safeCoachParagraphs = coachSplit.body.filter((paragraph) => !step?.moveSan || !paragraph.includes(step.moveSan)).slice(-1);
  $: coachScrollKey = `${line?.id ?? ''}:${stepIndex}:${phase}`;
  $: coachScrollKey, void resetCoachScroll();
  $: if (hintStepKey !== `${line?.id ?? ''}:${stepIndex}`) {
    hintStepKey = `${line?.id ?? ''}:${stepIndex}`;
    hintRevealed = false;
  }
  $: checkpointLabel = step?.checkpointId
    ? line?.planCheckpoints.find((c) => c.id === step!.checkpointId)?.label
    : null;
  // A multi-example custom level is only ever listed under its first
  // example's id (see customLevels.ts) — "Level N Complete!" and "Next
  // level" need that entry id even while `line` is sitting on the last
  // example, so resolve through sequenceId rather than line.id directly.
  $: currentLineIndex = line ? learnLines.findIndex((candidate) => candidate.id === (line!.sequenceId ?? line!.id)) : -1;
  $: courseLibraryHref = '/journey';
  $: stageProgress = lessonStageProgress(userStepNumber, userSteps.length);
  // Each count names itself: which example of the lesson, and how many of
  // this example's moves are played.
  $: progressLabel = [
    line?.sequenceCount ? `Example ${line.sequenceIndex} of ${line.sequenceCount}` : null,
    stageProgress.totalStages > 1 ? `Stage ${stageProgress.currentStage} of ${stageProgress.totalStages}` : null,
    `Moves ${userStepNumber}/${userSteps.length}`,
  ].filter(Boolean).join(' · ');
  $: isReviewing = reviewIndex !== stepIndex;
  $: reviewedPromptStep = line && isReviewing && line.mainLine[reviewIndex]?.mover === (line?.sideToMove ?? 'white')
    ? line.mainLine[reviewIndex]
    : null;
  $: reviewedStepOverride = line && reviewedPromptStep
    ? copyOverrides.lines[line.id]?.steps[String(reviewedPromptStep.ply)]
    : undefined;
  $: reviewedCoachTextRaw = reviewedStepOverride?.coachText ?? reviewedPromptStep?.coachText ?? '';
  $: reviewedCoachPrompt = reviewedStepOverride?.coachPrompt ?? reviewedPromptStep?.coachPrompt ?? '';
  $: reviewedCoachText = reviewedCoachTextRaw && reviewedPromptStep
    ? displayCoachText(reviewedCoachTextRaw, reviewedPromptStep.moveSan, {
      isOpeningMove: reviewedPromptStep === line?.mainLine.find((candidate) => candidate.mover === (line?.sideToMove ?? 'white')),
      isCheckpoint: !!reviewedPromptStep.checkpointId,
      includeMovePrompt: !reviewedStepOverride && !reviewedCoachPrompt,
    })
    : null;
  $: reviewedSlideNumber = line && reviewedPromptStep
    ? line.mainLine.slice(0, reviewIndex + 1).filter((candidate) => candidate.mover === (line?.sideToMove ?? 'white')).length
    : 0;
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
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Interactive chess endgame lessons', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: data.trackTitle, item: `${SITE_URL}/journey` },
          { '@type': 'ListItem', position: 3, name: data.course.title, item: `${SITE_URL}/courses/${data.course.id}` },
          { '@type': 'ListItem', position: 4, name: data.lesson.title, item: canonicalUrl },
        ],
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
  <Navbar
    showStreakAndProfile={true}
    mobileTitle={line?.name ?? data.lesson.title}
    mobileBackHref={journeyHref}
  />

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
      <div class="empty">
        <h2>Learn {data.lesson.title}.</h2>
        <p>{data.lesson.description}</p>
        <p>This interactive lesson and its practice are included with Premium. Monthly plans start at {PRICE_DISPLAY[pricingVariant()].monthly.amount}/month, with a 7-day free trial. Card required.</p>
        <a class="empty-cta" href={`/pricing?from=locked_lesson&course=${courseId}&lesson=${lineId}`} on:click={() => track('locked_lesson_trial_clicked', { course_id: courseId, line_id: lineId, source: 'direct' })}>Start my 7-day free trial →</a>
        <p class="trial-disclosure">No payment today. Cancel anytime before the trial ends.</p>
        <a class="empty-secondary" href="/journey" on:click={() => track('locked_lesson_free_alternative_clicked', { course_id: courseId, line_id: lineId })}>Try a free lesson instead</a>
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
    <div class="arena-grid">
      <div class="arena-board-container">
        <a class="journey-back" href={journeyHref}><span aria-hidden="true">←</span> Back to Journey</a>
        <div
          class="board-square"
          class:pieces-custom={$pieceSet === 'custom'}
          class:board-brown={$boardTheme === 'brown'}
          class:board-blue={$boardTheme === 'blue'}
          class:board-pink={$boardTheme === 'pink'}
        >
          <Board bind:el={boardEl} failed={phase === 'wrong'} />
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
            <MoveEffect dest={moveEffect.dest} correct={moveEffect.correct} orientation={line?.sideToMove ?? 'white'} />
          {/if}
        </div>
      </div>

      <div
        class="arena-panel"
        class:arena-panel-active={phase !== 'complete'}
        bind:this={panelEl}
      >
        <div class="lesson-head">
          <span class="lesson-name">{line?.name}</span>
          <span class="lesson-progress">
            {progressLabel}
          </span>
        </div>
        {#if journeySkill}
          <div class="skill-steps" aria-label="Skill progress">
            {#each journeySkill.skill.lessons as lesson, i}
              <span class:done={i < journeyLessonIndex || !!readLineProgress(lesson.courseId, lesson.lessonId).learnCompletedAt} class:current={i === journeyLessonIndex} aria-current={i === journeyLessonIndex ? 'step' : undefined}>
                <i>{i < journeyLessonIndex || !!readLineProgress(lesson.courseId, lesson.lessonId).learnCompletedAt ? '✓' : i + 1}</i> Lesson {i + 1}/{journeySkill.skill.lessons.length}
              </span>
            {/each}
            <a href={`/practice/skill/${journeySkill.skill.id}`}><i>◇</i> Mastery Test</a>
          </div>
        {/if}
        {#if data.lucenaPracticeEnabled}
          <div class="lucena-practise">
            <div>
              <strong>Practise the full Lucena</strong>
              {#if lucenaMastery && lucenaMastery.mastered !== null}
                <span>Lucena: {lucenaMastery.mastered} / {lucenaMastery.total} mastered</span>
              {:else}
                <span>Five positions against a tablebase defender</span>
              {/if}
            </div>
            <a href={`/courses/${courseId}/${lineId}/practise`}>Practise →</a>
          </div>
        {/if}
        <div class="lesson-track"><span class="lesson-fill" style="width: {userSteps.length ? Math.round((userStepNumber / userSteps.length) * 100) : 0}%"></span></div>
        <div class="move-nav" aria-label="Lesson move navigation">
          <button class="move-nav-btn" on:click={reviewBackward} disabled={reviewIndex <= 0 || phase === 'auto' || phase === 'wrong' || phase === 'alternative' || phase === 'better'} aria-label="Previous move" title="Previous move">‹</button>
          <span class="move-nav-label">{isReviewing ? `Slide ${reviewedSlideNumber} of ${userSteps.length}` : 'Current position'}</span>
          <button class="move-nav-btn" on:click={reviewForward} disabled={reviewIndex >= stepIndex || phase === 'auto' || phase === 'wrong' || phase === 'alternative' || phase === 'better'} aria-label="Next move" title="Next move">›</button>
        </div>

        {#if isReviewing}
          <div class="bubble bubble-review">
            <div class="bubble-text">
              {#if reviewedCoachText}
                {#each coachParagraphs(reviewedCoachText) as paragraph}
                  <p>{paragraph}</p>
                {/each}
              {/if}
              {#if reviewedCoachPrompt}<p class="coach-prompt"><strong>{reviewedCoachPrompt}</strong></p>{/if}
            </div>
          </div>
        {:else if phase === 'example-complete'}
          <div class="bubble bubble-complete">
            <div class="bubble-text">
              <strong>Example {line?.sequenceIndex} of {line?.sequenceCount} complete</strong>
              {#each coachParagraphs(completionCopy) as paragraph}
                <p>{paragraph}</p>
              {/each}
            </div>
          </div>
          <div class="lesson-footer-actions">
            <button class="btn btn-primary" on:click={continueSequence}>Continue →</button>
          </div>
        {:else if phase === 'complete'}
          <div class="reward-card" role="status">
            <span class="reward-check" aria-hidden="true"><svg viewBox="0 0 24 24"><polyline points="5 12.5 10 17 19 7" /></svg></span>
            <span class="reward-eyebrow">Lesson complete</span>
            <strong class="reward-title">{data.lesson.title}</strong>
            <div class="reward-chips">
              {#if reward && reward.awarded > 0}
                <span class="chip-xp">+{reward.awarded} XP</span>
              {/if}
              {#if reward && reward.current > 0}
                <span class="chip-streak"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5 .2 1.8 1 2.8 2 3.2C11 8.5 11.5 5 12 2Z" /></svg>{reward.current}-day streak</span>
              {/if}
              {#if journeySkill}
                <span class="chip-skill">{journeySkill.skill.name} · {skillLessonsDone >= journeySkill.skill.lessons.length ? 'Ready for mastery' : `${skillLessonsDone} of ${journeySkill.skill.lessons.length} lessons`}</span>
              {/if}
            </div>
            <div class="reward-stats">
              <div><strong>{userSteps.length}</strong><span>key moves played</span></div>
              <div><strong>{reward ? reward.xp.toLocaleString() : '—'}</strong><span>total XP</span></div>
            </div>
            {#if journeySkill}
              <div class="milestone-progress">
                <div><span>Progress to mastering {journeySkill.skill.name}</span><strong>{skillLessonsDone}/{journeySkill.skill.lessons.length}</strong></div>
                <span class="milestone-track"><i style:width={`${Math.round((skillLessonsDone / journeySkill.skill.lessons.length) * 100)}%`}></i></span>
              </div>
            {/if}
            {#if journeySkill?.skill.examTheme}
              <p class="reward-prove">Got the hang of it? Beat {SKILL_SESSION_SIZE} fresh positions to earn the mastery badge.</p>
            {/if}
            {#if !$currentUser}<p class="reward-note">Sign in to keep XP and a training streak.</p>{/if}
          </div>
          <div class="bubble bubble-complete">
            <div class="bubble-text">
              {#each coachParagraphs(completionCopy) as paragraph}
                <p>{paragraph}</p>
              {/each}
            </div>
          </div>
          {#if practiceHref}
            <a class="btn btn-practice" href={journeySkill ? `/practice/skill/${journeySkill.skill.id}` : practiceHref} on:click={() => track('lesson_challenge_clicked', { courseId, lineId: line?.sequenceId ?? lineId })}>Start Mastery Challenge →</a>
          {/if}
          {#if showPremiumOffer}
            <div class="premium-offer">
              <strong>Unlock every lesson</strong>
              <p>Premium includes all 28 lessons, practice built from your own games and unlimited practice runs.</p>
              <a class="btn btn-primary" href="/pricing?from=lesson-complete" on:click={premiumOfferClicked}>Start my 7-day free trial →</a>
              {#if nextFree}
                <p class="free-left">
                  You still have {freeLeft} free lesson{freeLeft === 1 ? '' : 's'} to try.
                  Next up: <a href={nextFree.href} data-sveltekit-reload>{nextFree.title} →</a>
                </p>
              {/if}
            </div>
          {/if}
          <div class="lesson-footer-actions">
            <!-- The journey picks the next step (lesson, review or exam) from all progress. -->
            <a class="btn btn-primary btn-continue" href={journeyHref} on:click={() => track('lesson_continue_journey', { courseId, lineId: line?.sequenceId ?? lineId })}>See what’s next →</a>
            {#if freeContinue}
              <!-- The next lesson uses the same dynamic route component. Force a
                   fresh mount so its captured line id and chess engine reset. -->
              <a class="btn btn-ghost" href={freeContinue.href} data-sveltekit-reload>Next free lesson →</a>
            {/if}
            {#if !$currentUser}
              <button class="btn btn-ghost" on:click={promptSaveProgress}>Save my progress for free</button>
            {/if}
          </div>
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
          <div class="coach-bubble-wrap">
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
                  <p><strong>Not quite.</strong> {coachText ?? 'Try this position again.'}</p>
                  <p class="bubble-hint">Try this position again.</p>
                {:else if phase === 'refuted' && refutedText}
                  {#each coachParagraphs(refutedText) as paragraph}
                    <p>{paragraph}</p>
                  {/each}
                {:else if phase === 'better' && betterMoveText}
                  {#each coachParagraphs(betterMoveText) as paragraph}
                    <p>{paragraph}</p>
                  {/each}
                {:else if phase === 'alternative'}
                  <p><strong>{correctAlternativeSan}</strong> works too. This lesson follows <strong>{step?.moveSan}</strong> to demonstrate its plan.</p>
                {:else if phase === 'auto'}
                  <p>Watching the defense…</p>
                {:else if coachText}
                  {#each safeCoachParagraphs as paragraph}
                    <p>{paragraph}</p>
                  {/each}
                  {#if !safeCoachParagraphs.length}<p>Study the position before you commit.</p>{/if}
                {/if}
              </div>
            </div>
            {#if coachHasOverflow && !coachScrolledToEnd}
              <div class="coach-scroll-cue" aria-hidden="true">
                <span>Scroll for more</span>
                <span class="coach-scroll-arrow">↓</span>
              </div>
            {/if}
          </div>
          {#if playerTurn}
            <div class="turn-prompt">
              <span><strong>Your Turn:</strong> Find the best continuation</span>
              <button type="button" on:click={revealHint} disabled={hintRevealed}>{hintRevealed ? 'Hint shown' : 'Hint'}</button>
            </div>
            {#if hintRevealed && coachSplit.play}
              <p class="hint-reveal"><span aria-hidden="true">↳</span> {coachSplit.play}</p>
            {/if}
          {/if}

          {#if phase === 'refuted'}
            <div class="lesson-footer-actions">
              <button class="btn btn-primary" on:click={retryAfterRefutation}>Try again</button>
            </div>
          {:else if phase === 'better'}
            <div class="lesson-footer-actions">
              <button class="btn btn-primary" on:click={dismissBetterMove}>Got it</button>
            </div>
          {/if}
        {/if}
      </div>
    </div>
  {/if}
</div>

<section class="lesson-overview" aria-labelledby="lesson-overview-title">
  <nav class="lesson-breadcrumbs" aria-label="Breadcrumb">
    <a href="/">Chess endgame lessons</a>
    <span aria-hidden="true">›</span>
    <a href="/journey">{data.trackTitle}</a>
    <span aria-hidden="true">›</span>
    <a href={`/courses/${data.course.id}`}>{data.course.title}</a>
    <span aria-hidden="true">›</span>
    <span aria-current="page">{data.lesson.title}</span>
  </nav>
  <p class="lesson-overview-label">Interactive chess endgame lesson</p>
  <h1 id="lesson-overview-title">Learn {data.lesson.title}</h1>
  <p class="lesson-overview-summary">{data.lesson.description}</p>
  {#if data.guide}
    <div class="lesson-guide">
      <h2>Understanding {data.lesson.title}</h2>
      <p>{data.guide.overview}</p>
      <h3>Key ideas to remember</h3>
      <ul>
        {#each data.guide.keyIdeas as idea}
          <li>{idea}</li>
        {/each}
      </ul>
    </div>
  {/if}
  <p class="lesson-overview-course">
    Part of <strong>{data.course.title}</strong>. {data.course.description}
  </p>
  <p class="lesson-access-note">
    {data.isFree
      ? 'This complete interactive lesson is available free, with no account required.'
      : 'The introduction is public. Premium members can open the complete interactive lesson.'}
  </p>
  <nav class="lesson-related" aria-label="Related lessons and practice">
    {#if data.previousLesson}
      <a href={`/courses/${courseId}/${data.previousLesson.id}/learn`} data-sveltekit-reload>← {data.previousLesson.title}</a>
    {/if}
    <a href="/practice">Play Arcade</a>
    {#if data.nextLesson}
      <a href={`/courses/${courseId}/${data.nextLesson.id}/learn`} data-sveltekit-reload>{data.nextLesson.title} →</a>
    {/if}
  </nav>
</section>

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
  .locked-wrap { margin-top: clamp(16px, 3vh, 36px); }
  .loading-text { color: #9a978f; }
  .trial-disclosure { color: #77736c !important; font-size: .76rem; }
  .empty-secondary { display: block; margin-top: 12px; color: #aaa69e; font-size: .85rem; }
  .empty h2 { font-size: 1.6rem; font-weight: 900; color: #f2f0ec; margin: 0 0 10px; }
  .empty p { color: #9a978f; margin: 0 0 20px; }
  .empty-cta { display: inline-block; background: #43c76a; color: #06140a; font-weight: 800; text-decoration: none; padding: 11px 20px; border-radius: 12px; }

  .lesson-overview {
    box-sizing: border-box; width: min(760px, calc(100% - 32px)); margin: 0 auto;
    padding: 48px 0 64px; font-family: 'Inter', sans-serif; color: #d8d4cb;
  }
  .lesson-breadcrumbs { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 24px; color: #77736c; font-size: 0.78rem; }
  .lesson-breadcrumbs a, .lesson-related a { color: #9d9990; text-decoration: none; }
  .lesson-breadcrumbs a:hover, .lesson-related a:hover { color: #7ee29a; }
  .lesson-overview-label { margin: 0 0 8px; color: #62db84; font-size: 0.72rem; font-weight: 850; letter-spacing: 0.12em; text-transform: uppercase; }
  .lesson-overview h1 { margin: 0 0 14px; color: #f5f3ee; font-size: clamp(1.8rem, 4vw, 2.5rem); line-height: 1.12; letter-spacing: -0.025em; }
  .lesson-overview-summary { margin: 0; color: #d0ccc3; font-size: 1.06rem; line-height: 1.65; }
  .lesson-guide { margin-top: 28px; padding: 24px; border: 1px solid #292722; border-radius: 16px; background: #171613; }
  .lesson-guide h2 { margin: 0 0 12px; color: #f0eee8; font-size: 1.3rem; }
  .lesson-guide h3 { margin: 22px 0 10px; color: #d8d4cb; font-size: 0.95rem; }
  .lesson-guide p { margin: 0; color: #b9b5ac; line-height: 1.7; }
  .lesson-guide ul { display: grid; gap: 8px; margin: 0; padding-left: 20px; color: #aaa69d; line-height: 1.55; }
  .lesson-guide li::marker { color: #62db84; }
  .lesson-overview-course { margin: 20px 0 0; color: #aaa69d; font-size: 0.94rem; line-height: 1.65; }
  .lesson-overview-course strong { color: #d8d4cb; }
  .lesson-access-note { margin: 14px 0 0; color: #8f8c85; font-size: 0.86rem; line-height: 1.55; }
  .lesson-related { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px 22px; margin-top: 28px; padding-top: 20px; border-top: 1px solid #24221f; font-size: 0.86rem; font-weight: 750; }

  .arena-grid {
    margin: auto; display: grid; grid-template-columns: auto 410px;
    background: #262421; border-radius: 4px; overflow: hidden;
  }
  .arena-board-container {
    position: relative; background: #161512; width: 85vh; height: 85vh;
    display: flex; align-items: center; justify-content: center; padding: 30px 24px;
  }
  .journey-back { position: absolute; z-index: 8; top: 7px; left: 12px; color: #aaa69e; font-family: 'Inter',sans-serif; font-size: .72rem; font-weight: 800; text-decoration: none; }
  .journey-back:hover { color: #fff; }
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

  .arena-panel { padding: 20px; display: flex; flex-direction: column; gap: 14px; font-family: 'Inter', sans-serif; }

  .lesson-head { display: flex; align-items: baseline; justify-content: space-between; gap: 14px; min-width: 0; }
  /* min-width: 0 + overflow-wrap: a flex child's default min-width is its
     content's own natural width, not 0 — a long lesson name (levels range
     from "Level 1" to "Level 12 — The Sharp Key-Square Hold") could refuse
     to shrink and force this row, then the grid around it, wider than the
     viewport. That's the actual mechanism behind the reported horizontal
     shift: body has overflow-x: hidden (see app.html), which crops that
     overflow on the right rather than preventing it, so the whole board
     reads as shifted left on longer-named levels. */
  .lesson-name { font-size: 0.68rem; font-weight: 800; line-height: 1.45; text-transform: uppercase; letter-spacing: 0.1em; color: #62db84; min-width: 0; overflow-wrap: anywhere; }
  .lesson-progress { font-size: 0.82rem; font-weight: 800; color: #b7b4ac; font-variant-numeric: tabular-nums; }
  .skill-steps { display: flex; align-items: stretch; gap: 4px; overflow-x: auto; scrollbar-width: none; }
  .skill-steps::-webkit-scrollbar { display: none; }
  .skill-steps span,.skill-steps a { position: relative; display: flex; flex: 1 0 auto; align-items: center; justify-content: center; gap: 5px; min-width: 95px; padding: 8px 7px; border: 1px solid #34322e; border-radius: 9px; background: #1d1c19; color: #817e77; font-size: .66rem; font-weight: 850; text-align: center; text-decoration: none; }
  .skill-steps span.current { border-color: #397047; color: #dff5e5; background: #142018; }
  .skill-steps span.done { color: #7bd996; }
  .skill-steps a:hover { color: #eeeae3; border-color: #4d4a43; }
  .skill-steps i { display: grid; place-items: center; width: 17px; height: 17px; border-radius: 50%; background: #2b2924; color: inherit; font-size: .6rem; font-style: normal; }
  .lucena-practise { display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:1px solid #315a39;border-radius:12px;background:#111a12; }
  .lucena-practise div { display:flex;min-width:0;flex-direction:column;gap:3px; }
  .lucena-practise strong { color:#e8e5de;font-size:.86rem; }
  .lucena-practise span { color:#8eaa94;font-size:.72rem; }
  .lucena-practise a { flex-shrink:0;padding:8px 11px;border-radius:8px;background:#62db84;color:#07150a;font-size:.76rem;font-weight:900;text-decoration:none; }
  .lesson-track { height: 8px; border-radius: 999px; background: #26252280; overflow: hidden; }
  .lesson-fill { display: block; height: 100%; border-radius: 999px; background: #44cc44; transition: width 0.4s cubic-bezier(0.2, 0.7, 0.3, 1); }
  .move-nav { display: flex; align-items: center; justify-content: center; gap: 10px; }
  .move-nav-label { min-width: 110px; color: #8f8c85; font-size: 0.75rem; font-weight: 700; text-align: center; }
  .move-nav-btn {
    width: 34px; height: 30px; padding: 0; border-radius: 8px;
    border: 1px solid #3a3833; background: #1c1b18; color: #d8d4cb;
    cursor: pointer; font: inherit; font-size: 1.45rem; line-height: 1;
  }
  .move-nav-btn:hover:not(:disabled) { border-color: rgba(68,204,68,0.55); color: #62db84; background: rgba(68,204,68,0.07); }
  .move-nav-btn:disabled { opacity: 0.28; cursor: default; }

  .bubble {
    display: flex; gap: 14px; padding: 17px 18px; border-radius: 14px;
    background: rgba(68,204,68,0.07); border: 1px solid rgba(68,204,68,0.24);
    transition: background 0.2s, border-color 0.2s;
  }
  .bubble.bubble-wrong { background: rgba(239,68,68,0.08); border-color: rgba(239,68,68,0.28); }
  .bubble.bubble-complete { background: rgba(67,199,106,0.08); border-color: rgba(67,199,106,0.28); }
  .bubble-complete .bubble-text > p { margin-top: 8px; }
  .bubble.bubble-stage-break { background: rgba(98,219,132,0.08); border-color: rgba(98,219,132,0.34); }
  .bubble.bubble-better { background: rgba(98,219,132,0.08); border-color: rgba(98,219,132,0.34); }
  .bubble.bubble-review { background: rgba(255,255,255,0.035); border-color: #393732; }
  .coach-bubble-wrap { min-width: 0; width: 100%; }
  .coach-scroll-cue { display: none; }
  .bubble-text { min-width: 0; width: 100%; }
  .bubble-checkpoint {
    display: inline-block; margin-bottom: 4px; font-size: 0.62rem; font-weight: 900; letter-spacing: 0.08em;
    text-transform: uppercase; color: #62db84; background: rgba(68,204,68,0.14);
    border: 1px solid rgba(68,204,68,0.32); border-radius: 999px; padding: 2px 8px;
  }
  .bubble-text p { margin: 0; font-size: 1.05rem; color: #f0ede6; line-height: 1.58; white-space: pre-line; }
  .bubble-text p + p { margin-top: 14px; }
  .bubble-text p.coach-prompt { margin-top: 8px; }
  .bubble-text strong { font-size: 1.08rem; }
  .bubble-hint { margin-top: 8px !important; color: #aaa69d !important; font-size: 0.95rem !important; }


  .lesson-footer-actions { display: flex; gap: 8px; }
  .premium-offer {
    margin: 0 0 10px; padding: 12px 14px; border: 1px solid #2f2d29; border-radius: 12px; background: #1a1915;
  }
  .premium-offer strong { display: block; color: #f0f0ec; font-size: 0.92rem; }
  .premium-offer p { margin: 4px 0 10px; color: #a8a69e; font-size: 0.8rem; line-height: 1.45; }
  .premium-offer .btn { display: block; width: 100%; text-align: center; }
  .premium-offer .free-left { margin: 10px 0 0; }
  .premium-offer .free-left a { color: #d8d4cb; font-weight: 700; text-decoration: underline; text-underline-offset: 2px; }
  .lesson-footer-actions .btn { flex: 1; }

  .btn {
    width: 100%; padding: 13px; border-radius: 12px; border: none; cursor: pointer;
    font: inherit; font-size: 0.95rem; font-weight: 800; text-align: center;
    text-decoration: none; display: block;
  }
  .btn-primary { background: #43c76a; color: #06140a; }
  .btn-primary:hover { background: #56d67d; }
  .btn-ghost { background: none; color: #8f8c85; border: 1px solid #2f2d29; }
  .btn-ghost:hover { color: #d8d4cb; }
  .btn-practice { background: rgba(68,204,68,0.08); color: #7ee29a; border: 1px solid rgba(68,204,68,0.4); }
  .btn-practice:hover { background: rgba(68,204,68,0.14); color: #9eedb4; }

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
    .arena-panel-active .lesson-name { display: none; }
    .arena-panel-active .lesson-track { flex-shrink: 0; }
    .arena-panel-active .move-nav { flex-shrink: 0; }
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
    .bubble-text p { font-size: 0.95rem; line-height: 1.42; }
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
    .arena-panel .lesson-name { display: none; }
    .lesson-progress { font-size: 0.8rem; color: #96939c; }
    .move-nav { display: none; }
    .lesson-track { height: 6px; margin: 0; background: #2b2b2e; flex-shrink: 0; }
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
    .bubble.bubble-complete,
    .bubble.bubble-stage-break,
    .bubble.bubble-better { background: #172119; border-color: #2f5938; }
    .bubble.bubble-review { background: #1b1a18; border-color: #34322e; }
    .bubble-text p {
      color: #f0ede6;
      font-size: 1rem;
      line-height: 1.42;
      overflow-wrap: normal;
    }
    .bubble-text p + p { margin-top: 6px; }
    .bubble-text p.coach-prompt { margin-top: 8px; }
    .bubble-text strong { color: #fff; font-size: 1em; }
    .bubble-hint { color: #aaa69d !important; font-size: 0.86rem !important; }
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
  .turn-prompt { display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px 0 10px;padding:10px 12px;border:1px solid rgba(67,199,106,.45);border-radius:10px;background:rgba(67,199,106,.1);color:#e9f6ec;font-size:.88rem }
  .turn-prompt strong{color:#73e493}.turn-prompt button{padding:6px 11px;border:1px solid #4c5049;border-radius:8px;background:#22231f;color:#c5c8c0;font:inherit;font-size:.76rem;font-weight:850;cursor:pointer}.turn-prompt button:hover:not(:disabled){border-color:#71db8d;color:#fff}.turn-prompt button:disabled{opacity:.6;cursor:default}
  .hint-reveal{margin:-3px 0 10px;padding:8px 12px;border-radius:9px;background:#1a1d18;color:#bbc1b7;font-size:.82rem;font-weight:750}.hint-reveal span{color:#65dc84}

  .reward-card { position: relative; display: flex; flex-direction: column; align-items: center; gap: 9px; padding: 22px 18px 19px; overflow: hidden; border: 1px solid #377d4a; border-radius: 20px; background: radial-gradient(100% 120% at 50% 0%, #21482c 0%, #14241a 42%, #101712 78%); text-align: center; box-shadow: 0 18px 45px rgba(0,0,0,.22), inset 0 1px rgba(255,255,255,.04); animation: reward-in .4s cubic-bezier(.2, .8, .2, 1); }
  .reward-card:before, .reward-card:after { content: ''; position: absolute; width: 4px; height: 4px; border-radius: 50%; background: #8ce8a6; box-shadow: 50px 16px #d9bd62, -64px 38px #62db84, 92px 55px #62db84, -105px 80px #d9bd62; opacity: .65; animation: reward-particles 1.2s ease-out both; }
  .reward-card:before { top: 25px; left: 35%; }.reward-card:after { top: 12px; right: 35%; transform: rotate(35deg); }
  .reward-check { position: relative; z-index: 1; display: grid; place-items: center; width: 54px; height: 54px; margin-bottom: 2px; border: 1px solid #9cf0b3; border-radius: 18px; background: linear-gradient(145deg,#70e592,#43bd66); color: #07150a; box-shadow: 0 7px 0 #287c43,0 0 30px rgba(98,219,132,.26); animation: reward-check .55s cubic-bezier(.2,1.45,.4,1) both; }
  .reward-check svg { width: 29px; height: 29px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
  .reward-eyebrow { color: #8fd9a6; font-size: .7rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  .reward-title { position: relative; z-index: 1; color: #f5f3ee; font-size: 1.35rem; line-height: 1.15; }
  .reward-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .reward-chips span { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; font-size: .78rem; font-weight: 900; }
  .chip-xp { background: #62db84; color: #07150a; animation: xp-pop .5s .15s cubic-bezier(.2, 1.6, .4, 1) both; }
  .chip-streak { background: #3a2a12; color: #ffc46b; }
  .chip-streak svg { width: 13px; height: 13px; fill: currentColor; }
  .chip-skill { background: #1c3a26; color: #cfeedd; }
  .reward-stats { display: grid; grid-template-columns: 1fr 1fr; width: 100%; margin-top: 3px; border: 1px solid rgba(255,255,255,.07); border-radius: 13px; background: rgba(5,12,7,.25); }
  .reward-stats div { display: flex; flex-direction: column; gap: 2px; padding: 10px; }.reward-stats div + div { border-left: 1px solid rgba(255,255,255,.07); }
  .reward-stats strong { color: #f3f0e9; font-size: 1rem; }.reward-stats span { color: #8e9d91; font-size: .67rem; font-weight: 750; text-transform: uppercase; letter-spacing: .06em; }
  .milestone-progress { width: 100%; margin-top: 2px; }.milestone-progress>div { display: flex; justify-content: space-between; gap: 10px; color: #afbbb1; font-size: .7rem; font-weight: 750; text-align: left; }.milestone-progress>div strong { color: #d7e9db; }
  .milestone-track { display: block; height: 6px; margin-top: 7px; overflow: hidden; border-radius: 99px; background: #273129; }.milestone-track i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg,#46c369,#7ee49b); animation: reward-fill .8s .25s cubic-bezier(.2,.8,.2,1) both; transform-origin: left; }
  .reward-prove { margin: 0; color: #8ce8a6; font-size: .78rem; font-weight: 750; }
  .reward-note { margin: 0; color: #a8a49c; font-size: .8rem; }
  .btn-continue { min-height: 50px !important; font-size: 1rem !important; }
  @keyframes reward-in { from { opacity: 0; transform: translateY(6px); } }
  @keyframes xp-pop { from { opacity: 0; transform: scale(.6); } }
  @keyframes reward-check { from { opacity: 0; transform: scale(.45) rotate(-8deg); } }
  @keyframes reward-particles { from { transform: translateY(18px) scale(.3); opacity: 0; } to { transform: translateY(-14px) scale(1); opacity: .65; } }
  @keyframes reward-fill { from { transform: scaleX(0); } }
  @media (prefers-reduced-motion: reduce) { .reward-card, .chip-xp, .reward-check, .reward-card:before, .reward-card:after, .milestone-track i { animation: none; } }
</style>
