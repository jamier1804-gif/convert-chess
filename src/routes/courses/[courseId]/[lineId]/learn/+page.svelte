<script lang="ts">
  // Learn mode: walk the verified main line step by step. The defender's
  // replies (mainLine steps where mover === 'black') play automatically;
  // the player supplies every White (attacking) move. A wrong move gets a
  // gentle nudge and a retry; the hint button reveals the target square
  // first, then the move itself on a second ask.
  import { onMount, onDestroy, tick } from 'svelte';
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { celebrateLessonComplete } from '$lib/confetti';
  import MoveEffect from '$lib/components/MoveEffect.svelte';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { track } from '$lib/analytics';
  import { markLearnComplete, rememberCourseHref } from '$lib/courses/progress';
  import { coachPages, coachParagraphs, displayCoachText, splitPlayLine } from '$lib/courses/coachCopy';
  import { lessonVisuals } from '$lib/courses/lessonVisuals';
  import { isFreeCourse } from '$lib/courses/entitlements';
  import { currentUser, authLoading, showSignInModal } from '$lib/stores/auth';
  import { isPremium, tierState, loadUserTier } from '$lib/stores/tier';
  import { get } from 'svelte/store';
  import { loadReviewFlags, isLineUnderReview } from '$lib/courses/reviewFlags';
  import { validatePosition } from '$lib/trainer/validatePosition';
  import type { Course, Line, MainLineStep } from '$lib/courses/types';
  import { acceptedMoveSan, classifyLearnMove, isPromotionMove } from '$lib/courses/acceptedMoves';
  import { authedFetch } from '$lib/authedFetch';
  import { lessonStageProgress, shouldPauseForStage } from '$lib/courses/lessonStages';
  import { courseLearnLines } from '$lib/courses/learnLines';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  export let data: { course: Course };

  const courseId = $page.params.courseId as string;
  // Mutable: continueSequence() below advances this (and `line`) in place,
  // without a route change, when the current Line is one example of a
  // multi-example custom level (see Line.sequenceId in $lib/courses/types).
  let lineId = $page.params.lineId as string;
  // Temporary authoring mode while the coaching copy is rewritten across
  // the full catalog. The controls are currently visible to visitors, but
  // autosave requests are authenticated and restricted to the configured
  // admin allowlist. Edits autosave to Supabase via
  // /api/course-copy-overrides (see supabase/20261002_course_copy_overrides.sql
  // for the schema and the removal plan). When the wording pass is done:
  // run `node scripts/courses/apply-copy-overrides.mjs <courseId>` to fold
  // the edits into static/courses/<courseId>.json, then delete this editor
  // block, the API route, and drop the table.
  const copyEditMode = true;

  interface StepCopyDraft {
    coachText: string;
    coachPrompt: string;
  }

  interface LineCopyDraft {
    steps: Record<string, StepCopyDraft>;
    completionText?: string;
  }

  interface CourseCopyDraft {
    version: 1;
    courseId: string;
    lines: Record<string, LineCopyDraft>;
  }

  type Phase = 'loading' | 'not-found' | 'premium-locked' | 'under-review' | 'guard-failed' | 'prompt' | 'auto' | 'alternative' | 'wrong' | 'promotion' | 'refuted' | 'stage-break' | 'example-complete' | 'complete';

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

  let course: Course | null = data.course;
  let learnLines: Line[] = course ? courseLearnLines(course) : [];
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
  const engine = createTrainerEngine();
  // Each tap reveals one more: the step's authored hints, then the arrow, then the move.
  let hintLevel = 0;
  let wrongAttempts = 0;
  let correctAlternativeSan: string | null = null;
  let copyDraft: CourseCopyDraft = { version: 1, courseId, lines: {} };

  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  async function resetPanelScroll() {
    await tick();
    panelEl?.scrollTo({ top: 0 });
  }

  function waitForAuth(): Promise<void> {
    if (!get(authLoading)) return Promise.resolve();
    return new Promise((resolve) => {
      const unsubscribe = authLoading.subscribe((loading) => {
        if (!loading) { unsubscribe(); resolve(); }
      });
    });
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
        const completedIndex = learnLines.findIndex((candidate) => candidate.id === progressLineId);
        const followingLine = completedIndex >= 0 ? learnLines[completedIndex + 1] : null;
        rememberCourseHref(followingLine
          ? `/courses/${courseId}/${followingLine.id}/learn`
          : `/courses/${courseId}/practice`);
        track('course_learn_completed', { courseId, lineId: progressLineId });
        track('activation_completed', { kind: 'course', course_id: courseId, line_id: progressLineId });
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
    hintLevel = 0;
    wrongAttempts = 0;
    correctAlternativeSan = null;
    const lineIndex = course && line ? course.lines.findIndex((candidate) => candidate.id === line!.id) : -1;
    const visuals = line ? lessonVisuals(courseId, line, stepIndex, lineIndex) : null;
    engine.setAutoArrowsAndSquares(visuals?.arrows ?? [], visuals?.squares ?? []);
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
    if (!line || phase === 'auto' || phase === 'wrong' || phase === 'alternative') return;
    const bounded = Math.max(0, Math.min(stepIndex, nextIndex));
    reviewIndex = bounded;
    const fen = bounded === 0 ? line.startFen : line.mainLine[bounded - 1].fenAfter;
    engine.cancelPremove();
    engine.loadFen(fen);
    const reviewedMove = bounded > 0 ? line.mainLine[bounded - 1].moveUci : null;
    const lineIndex = course?.lines.findIndex((candidate) => candidate.id === line!.id) ?? -1;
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
      const liveStep = currentStep();
      if (liveStep && hintLevel > (liveStep.hints?.length ?? 0)) {
        engine.setAutoArrowsAndSquares([{
          orig: liveStep.moveUci.slice(0, 2),
          dest: liveStep.moveUci.slice(2, 4),
          brush: 'g',
        }], []);
      } else {
        const visuals = lessonVisuals(courseId, line, stepIndex, lineIndex);
        engine.setAutoArrowsAndSquares(visuals?.arrows ?? [], visuals?.squares ?? []);
      }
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

  function showHint() {
    const step = currentStep();
    if (!step || step.mover !== (line?.sideToMove ?? 'white')) return;
    const stages = step.hints?.length ?? 0;
    hintLevel = Math.min(stages + 2, hintLevel + 1);
    if (hintLevel <= stages) return;
    const from = step.moveUci.slice(0, 2);
    const to = step.moveUci.slice(2, 4);
    engine.setAutoArrowsAndSquares([{ orig: from, dest: to, brush: 'g' }], []);
    engine.syncBoard();
  }

  async function continueStage() {
    if (phase !== 'stage-break') return;
    phase = 'auto';
    await playAutoSteps();
  }

  function promptSaveProgress() {
    track('authentication_prompted', { trigger: 'course_completion', course_id: courseId, line_id: lineId });
    showSignInModal();
  }

  // Live, cross-device autosave to Supabase (see onMount's doc comment on
  // copyEditMode for the full removal plan). One debounce timer per
  // (line, ply, field) so fast edits to two different boxes never clobber
  // each other's pending save.
  const COMPLETION_PLY = 0;
  const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();

  async function loadCopyDraft() {
    try {
      const res = await fetch(`/api/course-copy-overrides?courseId=${encodeURIComponent(courseId)}`);
      if (!res.ok) return;
      const body = await res.json() as { overrides: { lineId: string; ply: number; field: string; value: string }[] };
      const lines: Record<string, LineCopyDraft> = {};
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
              } as StepCopyDraft,
            },
          };
        }
      }
      copyDraft = { version: 1, courseId, lines };
    } catch { /* Offline or the editor API is unreachable — start blank. */ }
  }

  function saveOverride(targetLineId: string, ply: number, field: string, value: string) {
    const key = `${targetLineId}:${ply}:${field}`;
    const existing = saveTimers.get(key);
    if (existing) clearTimeout(existing);
    saveTimers.set(key, setTimeout(async () => {
      saveTimers.delete(key);
      try {
        await authedFetch('/api/course-copy-overrides', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ courseId, lineId: targetLineId, ply, field, value }),
        });
      } catch { /* Best-effort — the in-memory draft already holds the edit. */ }
    }, 1200));
  }

  function updateStepCopy(field: keyof StepCopyDraft, value: string, targetStep: MainLineStep | null = step) {
    if (!line || !targetStep) return;
    const existingLine = copyDraft.lines[line.id] ?? { steps: {} };
    const existingStep = existingLine.steps[String(targetStep.ply)] ?? {
      coachText: targetStep.coachText ?? '',
      coachPrompt: targetStep.coachPrompt ?? '',
    };
    copyDraft = {
      ...copyDraft,
      lines: {
        ...copyDraft.lines,
        [line.id]: {
          ...existingLine,
          steps: {
            ...existingLine.steps,
            [String(targetStep.ply)]: { ...existingStep, [field]: value },
          },
        },
      },
    };
    saveOverride(line.id, targetStep.ply, field, value);
  }

  function updateCompletionCopy(value: string) {
    if (!line) return;
    const existingLine = copyDraft.lines[line.id] ?? { steps: {} };
    copyDraft = {
      ...copyDraft,
      lines: {
        ...copyDraft.lines,
        [line.id]: { ...existingLine, completionText: value },
      },
    };
    saveOverride(line.id, COMPLETION_PLY, 'completionText', value);
  }

  function downloadCopyDraft() {
    const payload = {
      ...copyDraft,
      exportedAt: new Date().toISOString(),
      guidedLineIds: learnLines.map((candidate) => candidate.id),
    };
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${courseId}-coaching-copy.json`;
    anchor.click();
    URL.revokeObjectURL(url);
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
    hintLevel = 0;
    wrongAttempts = 0;
    correctAlternativeSan = null;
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
    if (isInitial) track('activation_started', { kind: 'course', course_id: courseId, line_id: lineId });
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
      void loadCopyDraft();
      if (!isFreeCourse(courseId)) {
        await waitForAuth();
        const user = get(currentUser);
        if (user && !get(tierState).loaded) await loadUserTier(user.id);
        if (!get(isPremium)) { phase = 'premium-locked'; return; }
      }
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

  onDestroy(() => engine.destroy());

  // On phones the coach box is a fixed size, so a long explanation becomes a
  // short book: whole paragraphs grouped into pages, flipped with ‹ ›, with
  // the "Play X." instruction pinned underneath. Wider screens show it all.
  const PHONE_PAGE_CHARS = 210;
  let isPhone = false;
  let coachPageIndex = 0;
  onMount(() => {
    const query = window.matchMedia('(max-width: 640px)');
    const update = () => { isPhone = query.matches; };
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  // Deliberately NOT `$: step = currentStep()` — currentStep() reads
  // `line`/`stepIndex` through closure, which Svelte's compiler can't see
  // as reactive dependencies (only identifiers passed directly in the
  // reactive statement's own expression are tracked), so that form only
  // ever evaluates once and then goes stale forever. Passing them as
  // visible arguments restores proper reactivity.
  $: step = line?.mainLine[stepIndex] ?? null;
  $: activeStepDraft = line && step ? copyDraft.lines[line.id]?.steps[String(step.ply)] : undefined;
  $: activeCoachText = activeStepDraft?.coachText ?? step?.coachText ?? '';
  $: activeCoachPrompt = activeStepDraft?.coachPrompt ?? step?.coachPrompt ?? '';
  $: completionCopy = line ? copyDraft.lines[line.id]?.completionText ?? line.completionText ?? '' : '';
  $: coachText = activeCoachText && step
      ? displayCoachText(activeCoachText, step.moveSan, {
        isOpeningMove: step === line?.mainLine.find((candidate) => candidate.mover === (line?.sideToMove ?? 'white')),
        isCheckpoint: !!step.checkpointId,
        includeMovePrompt: !activeStepDraft && !activeCoachPrompt,
      })
    : (step && step.mover === (line?.sideToMove ?? 'white') ? `Play ${step.moveSan}.` : null);
  $: coachSplit = splitPlayLine(coachParagraphs(coachText));
  $: coachBookPages = isPhone ? coachPages(coachSplit.body, PHONE_PAGE_CHARS) : [coachSplit.body];
  // A new step always opens on its first page.
  $: coachText, (coachPageIndex = 0);
  $: coachPage = coachBookPages[Math.min(coachPageIndex, Math.max(coachBookPages.length - 1, 0))] ?? [];
  $: checkpointLabel = step?.checkpointId
    ? line?.planCheckpoints.find((c) => c.id === step!.checkpointId)?.label
    : null;
  $: learnLines = course ? courseLearnLines(course) : [];
  // A multi-example custom level is only ever listed under its first
  // example's id (see customLevels.ts) — "Level N Complete!" and "Next
  // level" need that entry id even while `line` is sitting on the last
  // example, so resolve through sequenceId rather than line.id directly.
  $: currentLineIndex = line ? learnLines.findIndex((candidate) => candidate.id === (line!.sequenceId ?? line!.id)) : -1;
  $: nextLine = currentLineIndex >= 0 ? learnLines[currentLineIndex + 1] ?? null : null;
  $: nextHref = nextLine
    ? `/courses/${courseId}/${nextLine.id}/learn`
    : `/courses/${courseId}/practice`;
  $: nextLabel = nextLine ? 'Next course' : 'Start practice';
  $: stageProgress = lessonStageProgress(userStepNumber, userSteps.length);
  $: isReviewing = reviewIndex !== stepIndex;
  $: hintStageCount = step?.hints?.length ?? 0;
  $: hintButtonLabel = hintLevel < hintStageCount
    ? (hintLevel === 0 ? 'Hint' : 'Another hint')
    : hintLevel === hintStageCount
      ? (hintStageCount === 0 ? 'Hint' : 'Show the arrow')
      : hintLevel === hintStageCount + 1
        ? 'Show the move'
        : 'Hint shown';
  $: reviewedPromptStep = line && isReviewing && line.mainLine[reviewIndex]?.mover === (line?.sideToMove ?? 'white')
    ? line.mainLine[reviewIndex]
    : null;
  $: reviewedStepDraft = line && reviewedPromptStep
    ? copyDraft.lines[line.id]?.steps[String(reviewedPromptStep.ply)]
    : undefined;
  $: reviewedCoachTextRaw = reviewedStepDraft?.coachText ?? reviewedPromptStep?.coachText ?? '';
  $: reviewedCoachPrompt = reviewedStepDraft?.coachPrompt ?? reviewedPromptStep?.coachPrompt ?? '';
  $: reviewedCoachText = reviewedCoachTextRaw && reviewedPromptStep
    ? displayCoachText(reviewedCoachTextRaw, reviewedPromptStep.moveSan, {
      isOpeningMove: reviewedPromptStep === line?.mainLine.find((candidate) => candidate.mover === (line?.sideToMove ?? 'white')),
      isCheckpoint: !!reviewedPromptStep.checkpointId,
      includeMovePrompt: !reviewedStepDraft && !reviewedCoachPrompt,
    })
    : null;
  $: reviewedSlideNumber = line && reviewedPromptStep
    ? line.mainLine.slice(0, reviewIndex + 1).filter((candidate) => candidate.mover === (line?.sideToMove ?? 'white')).length
    : 0;
</script>

<svelte:head>
  <title>{line ? `Learn: ${line.name}` : 'Learn'} — ConvertChess</title>
</svelte:head>

<div class="page">
  <Navbar
    showStreakAndProfile={true}
    mobileTitle={line?.name ?? course?.title ?? null}
    mobileBackHref="/courses/{courseId}"
  />

  {#if phase === 'loading'}
    <div class="wrap"><p class="loading-text">Loading the lesson…</p></div>
  {:else if phase === 'not-found'}
    <div class="wrap">
      <div class="empty">
        <h1>Couldn't load this lesson</h1>
        <p>It may have moved after a course update.</p>
        <a class="empty-cta" href="/courses/{courseId}?content=latest">Back to course →</a>
      </div>
    </div>
  {:else if phase === 'premium-locked'}
    <div class="wrap">
      <div class="empty">
        <h1>Unlock this course</h1>
        <p>Premium includes the complete guided course library, every final course test, detailed technique recommendations, and unlimited training modes.</p>
        <a class="empty-cta" href="/pricing">Start 7-day free trial →</a>
      </div>
    </div>
  {:else if phase === 'under-review'}
    <div class="wrap">
      <div class="empty">
        <h1>This course is under review</h1>
        <p>We found an issue with this position and pulled it while we check it. Nothing is lost — it'll come back once it's verified.</p>
        <a class="empty-cta" href="/courses/{courseId}">Back to the course →</a>
      </div>
    </div>
  {:else if phase === 'guard-failed'}
    <div class="wrap">
      <div class="empty">
        <h1>This lesson is temporarily unavailable while we check it.</h1>
        <a class="empty-cta" href="/courses/{courseId}">Back to the course →</a>
      </div>
    </div>
  {:else}
    <div class="arena-grid">
      <div class="arena-board-container">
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
        class:copy-edit-panel={copyEditMode}
        bind:this={panelEl}
      >
        <div class="lesson-head">
          <span class="lesson-name">{line?.name}</span>
          <span class="lesson-progress">
            {#if line?.sequenceCount}Example {line.sequenceIndex}/{line.sequenceCount} · {/if}{#if stageProgress.totalStages > 1}Stage {stageProgress.currentStage}/{stageProgress.totalStages} · {/if}{userStepNumber} / {userSteps.length}
          </span>
        </div>
        {#if copyEditMode}
          <span class="copy-mode-badge">Copy edit mode · autosaving live for everyone</span>
        {/if}
        <div class="lesson-track"><span class="lesson-fill" style="width: {userSteps.length ? Math.round((userStepNumber / userSteps.length) * 100) : 0}%"></span></div>
        <div class="move-nav" aria-label="Lesson move navigation">
          <button class="move-nav-btn" on:click={reviewBackward} disabled={reviewIndex <= 0 || phase === 'auto' || phase === 'wrong' || phase === 'alternative'} aria-label="Previous move" title="Previous move">‹</button>
          <span class="move-nav-label">{isReviewing ? `Slide ${reviewedSlideNumber} of ${userSteps.length}` : 'Current position'}</span>
          <button class="move-nav-btn" on:click={reviewForward} disabled={reviewIndex >= stepIndex || phase === 'auto' || phase === 'wrong' || phase === 'alternative'} aria-label="Next move" title="Next move">›</button>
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
          {#if copyEditMode && reviewedPromptStep}
            <div class="copy-editor">
              <div class="copy-editor-head">
                <strong>Editing slide {reviewedSlideNumber}</strong>
                <span>Autosaved</span>
              </div>
              <label>
                <span>Explanation</span>
                <textarea
                  rows="6"
                  value={reviewedCoachTextRaw}
                  on:input={(event) => updateStepCopy('coachText', event.currentTarget.value, reviewedPromptStep)}
                ></textarea>
              </label>
              <label>
                <span>Bold instruction</span>
                <textarea
                  rows="2"
                  value={reviewedCoachPrompt}
                  on:input={(event) => updateStepCopy('coachPrompt', event.currentTarget.value, reviewedPromptStep)}
                ></textarea>
              </label>
            </div>
          {/if}
        {:else if phase === 'example-complete'}
          <div class="bubble bubble-complete">
            <div class="bubble-text">
              <strong>Example {line?.sequenceIndex} of {line?.sequenceCount} complete</strong>
              {#each coachParagraphs(completionCopy) as paragraph}
                <p>{paragraph}</p>
              {/each}
            </div>
          </div>
          {#if copyEditMode}
            <div class="copy-editor">
              <div class="copy-editor-head">
                <strong>Edit completion message</strong>
                <span>Autosaved</span>
              </div>
              <label>
                <span>Completion text</span>
                <textarea
                  rows="5"
                  value={completionCopy}
                  on:input={(event) => updateCompletionCopy(event.currentTarget.value)}
                ></textarea>
              </label>
            </div>
          {/if}
          <div class="lesson-footer-actions">
            <button class="btn btn-primary" on:click={continueSequence}>Continue →</button>
          </div>
        {:else if phase === 'complete'}
          <div class="bubble bubble-complete">
            <div class="bubble-text">
              <strong>Course {currentLineIndex + 1} Complete!</strong>
              {#each coachParagraphs(completionCopy) as paragraph}
                <p>{paragraph}</p>
              {/each}
            </div>
          </div>
          {#if copyEditMode}
            <div class="copy-editor">
              <div class="copy-editor-head">
                <strong>Edit completion message</strong>
                <span>Autosaved</span>
              </div>
              <label>
                <span>Completion text</span>
                <textarea
                  rows="5"
                  value={completionCopy}
                  on:input={(event) => updateCompletionCopy(event.currentTarget.value)}
                ></textarea>
              </label>
            </div>
            {#if !nextLine}
              <button class="btn btn-primary copy-download-btn" on:click={downloadCopyDraft}>Download all coaching edits</button>
            {/if}
          {/if}
          <div class="lesson-footer-actions">
            {#if !$currentUser}
              <button class="btn btn-primary" on:click={promptSaveProgress}>Save progress →</button>
              <a class="btn btn-ghost" href={nextHref} data-sveltekit-reload>Keep learning</a>
            {:else}
            <!-- The next lesson uses the same dynamic route component. Force a
                 fresh mount so its captured line id and chess engine reset. -->
              <a class="btn btn-primary" href={nextHref} data-sveltekit-reload>{nextLabel} →</a>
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
          <div class="bubble" class:bubble-wrong={phase === 'wrong'}>
            <div class="bubble-text">
              {#if checkpointLabel}<span class="bubble-checkpoint">{checkpointLabel}</span>{/if}
              {#if phase === 'wrong'}
                <p><strong>Not quite.</strong> {coachText ?? 'Try this position again.'}</p>
                <p class="bubble-hint">Try this position again.</p>
              {:else if phase === 'refuted' && refutedText}
                {#each coachParagraphs(refutedText) as paragraph}
                  <p>{paragraph}</p>
                {/each}
              {:else if phase === 'alternative'}
                <p><strong>{correctAlternativeSan}</strong> works too. This lesson follows <strong>{step?.moveSan}</strong> to demonstrate its plan.</p>
              {:else if phase === 'auto'}
                <p>Watching the defense…</p>
              {:else if coachText}
                {#each coachPage as paragraph}
                  <p>{paragraph}</p>
                {/each}
                {#if coachBookPages.length > 1}
                  <div class="coach-pager">
                    <button class="coach-page-btn" aria-label="Previous page" disabled={coachPageIndex === 0} on:click={() => (coachPageIndex -= 1)}>‹</button>
                    <span class="coach-page-count">{coachPageIndex + 1} / {coachBookPages.length}</span>
                    <button class="coach-page-btn" aria-label="Next page" disabled={coachPageIndex >= coachBookPages.length - 1} on:click={() => (coachPageIndex += 1)}>›</button>
                  </div>
                {/if}
                {#if coachSplit.play}<p class="coach-play">{coachSplit.play}</p>{/if}
                {#if activeCoachPrompt}<p class="coach-prompt"><strong>{activeCoachPrompt}</strong></p>{/if}
              {/if}
              {#if phase === 'prompt' && step?.hints}
                {#each step.hints.slice(0, hintLevel) as hint}
                  <p class="bubble-hint">{hint}</p>
                {/each}
              {/if}
              {#if step && hintLevel >= (step.hints?.length ?? 0) + 2}
                <p class="bubble-hint">It's <strong>{step.moveSan}</strong>.</p>
              {/if}
            </div>
          </div>

          {#if copyEditMode && phase === 'prompt' && step}
            <div class="copy-editor">
              <div class="copy-editor-head">
                <strong>Editing slide {userStepNumber + 1}</strong>
                <span>Autosaved</span>
              </div>
              <label>
                <span>Explanation</span>
                <textarea
                  rows="6"
                  value={activeCoachText}
                  on:input={(event) => updateStepCopy('coachText', event.currentTarget.value)}
                ></textarea>
              </label>
              <label>
                <span>Bold instruction</span>
                <textarea
                  rows="2"
                  value={activeCoachPrompt}
                  on:input={(event) => updateStepCopy('coachPrompt', event.currentTarget.value)}
                ></textarea>
              </label>
            </div>
          {/if}

          {#if phase === 'refuted'}
            <div class="lesson-footer-actions">
              <button class="btn btn-primary" on:click={retryAfterRefutation}>Try again</button>
            </div>
          {/if}
          {#if phase === 'prompt'}
            <button class="btn btn-ghost hint-btn" on:click={showHint}>
              {hintButtonLabel}
            </button>
          {/if}
        {/if}
      </div>
    </div>
  {/if}
</div>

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
  .loading-text { color: #9a978f; }
  .empty h1 { font-size: 1.6rem; font-weight: 900; color: #f2f0ec; margin: 0 0 10px; }
  .empty p { color: #9a978f; margin: 0 0 20px; }
  .empty-cta { display: inline-block; background: #43c76a; color: #06140a; font-weight: 800; text-decoration: none; padding: 11px 20px; border-radius: 12px; }

  .arena-grid {
    margin: auto; display: grid; grid-template-columns: auto 410px;
    background: #262421; border-radius: 4px; overflow: hidden;
  }
  .arena-board-container {
    position: relative; background: #161512; width: 85vh; height: 85vh;
    display: flex; align-items: center; justify-content: center; padding: 30px 24px;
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

  .arena-panel { padding: 20px; display: flex; flex-direction: column; gap: 14px; font-family: 'Inter', sans-serif; }
  .arena-panel.copy-edit-panel { max-height: 85vh; overflow-y: auto; }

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
  .copy-mode-badge {
    align-self: flex-start; color: #e8c85b; background: rgba(232,200,91,0.09);
    border: 1px solid rgba(232,200,91,0.3); border-radius: 999px; padding: 4px 9px;
    font-size: 0.62rem; font-weight: 900; letter-spacing: 0.05em; text-transform: uppercase;
  }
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
  .bubble.bubble-review { background: rgba(255,255,255,0.035); border-color: #393732; }
  .bubble-text { min-width: 0; width: 100%; }
  .bubble-checkpoint {
    display: inline-block; margin-bottom: 4px; font-size: 0.62rem; font-weight: 900; letter-spacing: 0.08em;
    text-transform: uppercase; color: #62db84; background: rgba(68,204,68,0.14);
    border: 1px solid rgba(68,204,68,0.32); border-radius: 999px; padding: 2px 8px;
  }
  .bubble-text p { margin: 0; font-size: 1.05rem; color: #f0ede6; line-height: 1.58; white-space: pre-line; }
  .bubble-text p + p { margin-top: 14px; }
  .bubble-text p.coach-prompt { margin-top: 8px; }
  .coach-pager { display: flex; align-items: center; justify-content: center; gap: 14px; margin-top: 12px; }
  .coach-page-btn {
    width: 34px; height: 30px; border-radius: 8px; border: 1px solid #3a3833;
    background: #1c1b18; color: #d8d4cb; font-size: 1.15rem; line-height: 1; cursor: pointer;
  }
  .coach-page-btn:disabled { opacity: 0.35; cursor: default; }
  .coach-page-count { color: #8f8c85; font-size: 0.8rem; font-variant-numeric: tabular-nums; }
  .bubble-text strong { font-size: 1.08rem; }
  .bubble-hint { margin-top: 8px !important; color: #aaa69d !important; font-size: 0.95rem !important; }
  .bubble-hint strong { color: #e6e3db; }

  .copy-editor {
    display: flex; flex-direction: column; gap: 10px; padding: 12px;
    border: 1px solid rgba(232,200,91,0.28); border-radius: 12px; background: #1b1a17;
  }
  .copy-editor-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
  .copy-editor-head strong { color: #f1ede4; font-size: 0.82rem; }
  .copy-editor-head span { color: #8f8c85; font-size: 0.68rem; }
  .copy-editor label { display: flex; flex-direction: column; gap: 5px; }
  .copy-editor label > span { color: #b7b4ac; font-size: 0.7rem; font-weight: 800; }
  .copy-editor textarea {
    box-sizing: border-box; width: 100%; resize: vertical; padding: 9px 10px;
    border: 1px solid #3a3833; border-radius: 8px; outline: none;
    background: #11110f; color: #f0ede6; font: inherit; font-size: 0.82rem; line-height: 1.45;
  }
  .copy-editor textarea:focus { border-color: rgba(232,200,91,0.75); box-shadow: 0 0 0 2px rgba(232,200,91,0.1); }

  .hint-btn { align-self: flex-start; }

  .lesson-footer-actions { display: flex; gap: 8px; }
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
       duplicated title row for Hint + progress so the coach bubble gets the
       space instead, without changing the panel or board position. */
    /* Non-active panels (currently just 'complete') show static, often
       multi-paragraph copy with no board interaction to protect — let the
       panel grow to fit it instead of squeezing it into the fixed in-play
       panel height, which cramped longer completion text against the
       bubble's bottom edge. */
    .arena-panel:not(.arena-panel-active) { height: auto; min-height: var(--mobile-panel-height); }
    .arena-panel-active { overflow-y: hidden; }
    .arena-panel-active.copy-edit-panel { overflow-y: auto; }
    .arena-panel-active .lesson-head {
      min-height: 28px; flex-shrink: 0; justify-content: flex-end;
      padding-left: 82px;
    }
    .arena-panel-active .lesson-name { display: none; }
    .arena-panel-active .lesson-track { flex-shrink: 0; }
    .arena-panel-active .move-nav { flex-shrink: 0; }
    .arena-panel-active .bubble {
      flex: 1 1 auto; min-height: 0; overflow-y: auto;
      overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
    }
    .arena-panel-active.copy-edit-panel .bubble { flex: 0 0 auto; overflow-y: visible; }
    .arena-panel-active .hint-btn {
      position: absolute; z-index: 1; top: 8px; left: 16px;
      width: auto; padding: 7px 12px;
    }
    .bubble { min-height: 72px; padding: 12px 14px; }
    .bubble-text { overflow-wrap: anywhere; }
    .bubble-text p { font-size: 0.95rem; line-height: 1.42; }
    .btn { padding: 10px 12px; }
  }

  @media (max-width: 640px) {
    .page {
      --mobile-nav-height: 56px;
      padding-bottom: max(10px, env(safe-area-inset-bottom, 0px));
    }
    .arena-grid {
      width: 100%;
      max-width: 480px;
      background: #0a0a09;
      border-radius: 0;
      overflow: visible;
    }
    .arena-panel,
    .arena-panel.copy-edit-panel,
    .arena-panel-active,
    .arena-panel-active.copy-edit-panel,
    .arena-panel:not(.arena-panel-active) {
      height: auto;
      min-height: 0;
      padding: 12px 0 10px;
      gap: 10px;
      overflow: visible;
      background: #0a0a09;
    }
    .arena-panel,
    .arena-panel.copy-edit-panel,
    .arena-panel-active,
    .arena-panel-active.copy-edit-panel,
    .arena-panel:not(.arena-panel-active) { padding-bottom: 68px; }
    .arena-panel .lesson-head {
      min-height: 34px;
      padding: 0 16px 0 104px;
      align-items: center;
      justify-content: flex-end;
    }
    .arena-panel .lesson-name { display: none; }
    .lesson-progress { font-size: 0.82rem; color: #96939c; }
    .copy-mode-badge,
    .copy-editor,
    .move-nav { display: none; }
    .lesson-track {
      height: 7px;
      margin: 0 16px 12px;
      background: #2b2b2e;
    }
    .arena-panel-active .hint-btn {
      top: 10px;
      left: 16px;
      padding: 7px 14px;
      border-color: #343438;
      border-radius: 999px;
      color: #d2cfd6;
      margin-left: 0;
    }
    .bubble,
    .arena-panel-active .bubble,
    .arena-panel-active.copy-edit-panel .bubble {
      display: block;
      flex: none;
      box-sizing: border-box;
      height: clamp(190px, 24svh, 220px);
      min-height: 190px;
      margin: 0;
      padding: 15px 18px 16px;
      border: 1px solid #34322e;
      border-radius: 13px;
      overflow-y: auto;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      background: #1b1a18;
    }
    .bubble.bubble-wrong { background: #241718; border-color: #5c292c; }
    .bubble.bubble-complete,
    .bubble.bubble-stage-break { background: #172119; border-color: #2f5938; }
    .bubble.bubble-review { background: #1b1a18; border-color: #34322e; }
    .bubble-text p {
      color: #f0ede6;
      font-size: 1rem;
      line-height: 1.34;
      overflow-wrap: normal;
    }
    .bubble-text p + p { margin-top: 10px; }
    .bubble-text p.coach-prompt { margin-top: 10px; }
    .bubble-text strong { color: #fff; font-size: 1.02rem; }
    .bubble-hint { color: #aaa69d !important; font-size: 0.9rem !important; }
    .bubble-hint strong { color: #f0ede6; }
    .bubble-checkpoint { color: #7ee29a; background: #1e3825; border-color: #356b43; }
    .arena-board-container { padding: 0; background: #0a0a09; }
    .btn { margin-left: 16px; width: calc(100% - 32px); }
    .lesson-footer-actions {
      position: absolute;
      z-index: 2;
      left: 16px;
      right: 16px;
      bottom: 10px;
      gap: 8px;
    }
    .lesson-footer-actions .btn { width: auto; margin-left: 0; padding: 10px 8px; }
    .copy-download-btn { display: none; }
  }
</style>
