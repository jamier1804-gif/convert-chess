<script lang="ts">
  import { onDestroy, onMount, tick } from 'svelte';
  import { Chess } from 'chess.js';
  import Navbar from '$lib/components/Navbar.svelte';
  import Board from '$lib/components/Board.svelte';
  import PositionEditor from '$lib/components/PositionEditor.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { validatePosition } from '$lib/trainer/validatePosition';
  import type { BuilderStep, CourseBuilderDraft } from '$lib/courses/builder';
  import type { TracksFile } from '$lib/courses/types';
  import '$lib/styles/theme.css';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';

  type CourseChoice = { id: string; title: string; lessons: string[] };

  const defaultFen = '8/8/8/4k3/8/8/4P3/4K3 w - - 0 1';
  const engine = createTrainerEngine();
  const recordingGame = new Chess();

  let draftId = '';
  let createdAt = '';
  let courseId = '';
  let courseTitle = '';
  let lessonTitle = '';
  let lessonSummary = '';
  let expectedResult: 'win' | 'draw' = 'win';
  let startFen = defaultFen;
  let steps: BuilderStep[] = [];
  let completionText = '';
  let courses: CourseChoice[] = [];
  let boardEl: HTMLDivElement | null = null;
  let recording = false;
  let editorKey = 0;
  let positionError = '';
  let loadState: 'idle' | 'loading' | 'loaded' | 'error' = 'idle';
  let saveState: 'idle' | 'saving' | 'saved' | 'error' = 'idle';
  let notice = '';

  $: selectedCourse = courses.find((course) => course.id === courseId);
  $: lessonSuggestions = selectedCourse?.lessons ?? [];
  $: shareUrl = draftId && typeof window !== 'undefined'
    ? `${window.location.origin}/course-builder?id=${draftId}`
    : '';

  function newId(): string {
    return crypto.randomUUID();
  }

  function onCourseChange() {
    const course = courses.find((item) => item.id === courseId);
    if (course) courseTitle = course.title;
  }

  function positionMessage(): string {
    const result = validatePosition(startFen);
    if (result.valid) return '';
    if (result.parseError) return result.parseError;
    return `Illegal position: ${result.reasons.map((reason) => reason.toLowerCase().replaceAll('_', ' ')).join(', ')}.`;
  }

  async function beginRecording() {
    positionError = positionMessage();
    if (positionError) return;
    try {
      recordingGame.load(startFen);
      recording = true;
      await tick();
      if (!boardEl) throw new Error('Board unavailable');
      engine.destroy();
      engine.setOrientation('white');
      engine.setAnalysisMode(true);
      engine.mount(boardEl, recordMove);
      engine.loadFen(startFen);
      for (const step of steps) {
        const from = step.moveUci.slice(0, 2);
        const to = step.moveUci.slice(2, 4);
        const promotion = step.moveUci.slice(4) || 'q';
        recordingGame.move({ from, to, promotion });
        engine.applyMoveToGame(from, to, promotion);
      }
      engine.syncBoard();
      engine.enableUserMoves();
      notice = steps.length ? 'Existing moves loaded. Keep playing to extend the line.' : 'Play both sides to record the lesson line.';
    } catch (error) {
      recording = false;
      positionError = error instanceof Error ? error.message : 'Could not start recording.';
    }
  }

  function recordMove(from: string, to: string) {
    const fenBefore = recordingGame.fen();
    const mover = recordingGame.turn() === 'w' ? 'white' : 'black';
    try {
      const move = recordingGame.move({ from, to, promotion: 'q' });
      if (!move) throw new Error('Illegal move');
      if (!engine.applyMoveToGame(from, to, move.promotion || 'q')) throw new Error('Move could not be recorded');
      steps = [...steps, {
        ply: steps.length + 1,
        mover,
        moveSan: move.san,
        moveUci: `${move.from}${move.to}${move.promotion ?? ''}`,
        fenBefore,
        fenAfter: recordingGame.fen(),
        coachText: '',
        coachPrompt: '',
      }];
      engine.syncBoard();
      engine.enableUserMoves();
      saveState = 'idle';
      notice = `${move.san} recorded.`;
    } catch {
      engine.syncBoard();
      engine.enableUserMoves();
      notice = 'That move is not legal in this position.';
    }
  }

  async function undoMove() {
    if (!steps.length) return;
    steps = steps.slice(0, -1).map((step, index) => ({ ...step, ply: index + 1 }));
    engine.destroy();
    recording = false;
    await tick();
    await beginRecording();
    notice = 'Last move removed.';
  }

  function stopRecording() {
    engine.destroy();
    recording = false;
    notice = 'Recording paused. Your moves are still here.';
  }

  function updateStep(index: number, field: 'coachText' | 'coachPrompt', value: string) {
    steps[index] = { ...steps[index], [field]: value };
    steps = steps;
    saveState = 'idle';
  }

  function buildDraft(): CourseBuilderDraft {
    const now = new Date().toISOString();
    if (!draftId) draftId = newId();
    if (!createdAt) createdAt = now;
    return {
      version: 1,
      id: draftId,
      courseId,
      courseTitle: courseTitle.trim(),
      lessonTitle: lessonTitle.trim(),
      lessonSummary: lessonSummary.trim(),
      expectedResult,
      startFen,
      steps,
      completionText: completionText.trim(),
      createdAt,
      updatedAt: now,
    };
  }

  function checkBeforeSave(): string {
    if (!courseTitle.trim()) return 'Choose a course.';
    if (!lessonTitle.trim()) return 'Add a lesson title.';
    const invalidPosition = positionMessage();
    if (invalidPosition) return invalidPosition;
    if (!steps.length) return 'Record at least one move.';
    if (!steps.some((step) => step.mover === 'white')) return 'Record at least one learner move for White.';
    return '';
  }

  async function saveDraft() {
    const validation = checkBeforeSave();
    if (validation) {
      notice = validation;
      saveState = 'error';
      return;
    }
    saveState = 'saving';
    notice = '';
    const draft = buildDraft();
    try {
      const response = await fetch('/api/course-builder', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ draft }),
      });
      if (!response.ok) throw new Error(await response.text());
      history.replaceState({}, '', `/course-builder?id=${draft.id}`);
      saveState = 'saved';
      notice = 'Draft saved. Anyone with this link can view and edit it.';
    } catch {
      saveState = 'error';
      notice = 'Could not save online. Nothing was cleared—download the draft as a backup and try again.';
    }
  }

  async function copyShareLink() {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    notice = 'Share link copied.';
  }

  function downloadDraft() {
    const draft = buildDraft();
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${lessonTitle.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'course-level'}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    notice = 'Draft downloaded.';
  }

  function applyDraft(draft: CourseBuilderDraft) {
    draftId = draft.id;
    createdAt = draft.createdAt;
    courseId = draft.courseId;
    courseTitle = draft.courseTitle;
    lessonTitle = draft.lessonTitle;
    lessonSummary = draft.lessonSummary;
    expectedResult = draft.expectedResult;
    startFen = draft.startFen;
    steps = draft.steps;
    completionText = draft.completionText;
    editorKey += 1;
  }

  async function loadDraft(id: string) {
    loadState = 'loading';
    try {
      const response = await fetch(`/api/course-builder?id=${encodeURIComponent(id)}`);
      if (!response.ok) throw new Error('Draft not found');
      const payload = await response.json();
      applyDraft(payload.draft);
      loadState = 'loaded';
      notice = 'Draft loaded. Anyone with this link can edit and resave it.';
    } catch {
      loadState = 'error';
      notice = 'This draft could not be loaded. You can start a new one below.';
    }
  }

  onMount(async () => {
    try {
      const response = await fetch('/tracks.json');
      const data: TracksFile = await response.json();
      courses = data.tracks.flatMap((track) => track.courses.map((course) => ({
        id: course.id,
        title: course.title,
        lessons: course.lessons ?? [],
      })));
      if (!courseId && courses[0]) {
        courseId = courses[0].id;
        courseTitle = courses[0].title;
      }
    } catch {
      courses = [];
    }
    const id = new URLSearchParams(window.location.search).get('id');
    if (id) await loadDraft(id);
  });

  onDestroy(() => engine.destroy());
</script>

<svelte:head>
  <title>Course Builder — ConvertChess</title>
  <meta name="description" content="Build a chess lesson by setting a position, recording legal moves, and adding your own explanations." />
</svelte:head>

<Navbar backHref="/" backLabel="Home" sticky={true} />

<main class="builder-page">
  <header class="intro">
    <span class="eyebrow">Public course builder</span>
    <h1>Build a chess level on the board.</h1>
    <p>Set the position, play the teaching line, then explain each learner move. No code needed.</p>
    <div class="public-note"><strong>Public drafts:</strong> anyone with a draft link can view and edit it. Don’t include personal information. Saved drafts do not change the published courses.</div>
  </header>

  {#if loadState === 'loading'}<div class="notice">Loading draft…</div>{/if}
  {#if notice}<div class:bad={saveState === 'error' || loadState === 'error'} class="notice" aria-live="polite">{notice}</div>{/if}

  <section class="panel">
    <div class="step-number">1</div>
    <div class="panel-content">
      <h2>Name the level</h2>
      <div class="form-grid two">
        <label>Course
          <select bind:value={courseId} on:change={onCourseChange}>
            {#each courses as course}<option value={course.id}>{course.title}</option>{/each}
            {#if !courses.length}<option value="">Loading courses…</option>{/if}
          </select>
        </label>
        <label>Expected result
          <select bind:value={expectedResult}>
            <option value="win">Win</option>
            <option value="draw">Draw</option>
          </select>
        </label>
      </div>
      <label>Lesson title
        <input bind:value={lessonTitle} list="lesson-titles" placeholder="e.g. Rule of the Square" />
        <datalist id="lesson-titles">{#each lessonSuggestions as lesson}<option value={lesson}></option>{/each}</datalist>
      </label>
      <label>Short summary <span>optional</span>
        <textarea bind:value={lessonSummary} rows="2" placeholder="What will the learner understand after this level?"></textarea>
      </label>
    </div>
  </section>

  <section class="panel">
    <div class="step-number">2</div>
    <div class="panel-content">
      <h2>Set the starting position</h2>
      <p class="hint">Choose a piece, then tap squares to place it. The current course player is White.</p>
      {#if recording}
        <div class="record-layout">
          <div class="live-board"><Board bind:el={boardEl} /></div>
          <div class="record-controls">
            <span class="recording-dot">● Recording</span>
            <strong>{steps.length} {steps.length === 1 ? 'move' : 'moves'} captured</strong>
            <p>Play both sides. Promotions are recorded as queens.</p>
            <button type="button" class="secondary" on:click={undoMove} disabled={!steps.length}>Undo last move</button>
            <button type="button" class="secondary" on:click={stopRecording}>Pause recording</button>
          </div>
        </div>
      {:else}
        {#key editorKey}
          <PositionEditor fen={startFen} on:change={(event) => { startFen = event.detail.fen; positionError = ''; saveState = 'idle'; }} />
        {/key}
        {#if positionError}<p class="field-error">{positionError}</p>{/if}
        <button type="button" class="primary" on:click={beginRecording}>{steps.length ? 'Open board and continue line' : 'Start recording moves'}</button>
      {/if}
    </div>
  </section>

  <section class="panel">
    <div class="step-number">3</div>
    <div class="panel-content">
      <h2>Write the teaching</h2>
      {#if !steps.length}
        <div class="empty">Recorded moves will appear here.</div>
      {:else}
        <div class="move-list">
          {#each steps as step, index (step.ply)}
            <article class:learner={step.mover === 'white'} class="move-card">
              <div class="move-head">
                <span class="move-number">{step.ply}</span>
                <strong>{step.moveSan}</strong>
                <span>{step.mover === 'white' ? 'Learner move' : 'Reply'}</span>
              </div>
              <label>Explanation
                <textarea rows="2" value={step.coachText} on:input={(event) => updateStep(index, 'coachText', event.currentTarget.value)} placeholder={step.mover === 'white' ? 'Why is this the right move?' : 'Explain the defender’s reply (optional).'}></textarea>
              </label>
              {#if step.mover === 'white'}
                <label>Prompt shown before the move <span>optional</span>
                  <input value={step.coachPrompt} on:input={(event) => updateStep(index, 'coachPrompt', event.currentTarget.value)} placeholder="e.g. Can the pawn queen before the king catches it?" />
                </label>
              {/if}
            </article>
          {/each}
        </div>
      {/if}
      <label>Completion message
        <textarea bind:value={completionText} rows="3" placeholder="Summarise what the learner should remember."></textarea>
      </label>
    </div>
  </section>

  <section class="publish-panel">
    <div>
      <h2>Save your draft</h2>
      <p>This creates a shareable working draft, not a live course.</p>
    </div>
    <div class="actions">
      <button type="button" class="secondary" on:click={downloadDraft}>Download JSON</button>
      {#if shareUrl}<button type="button" class="secondary" on:click={copyShareLink}>Copy share link</button>{/if}
      <button type="button" class="primary" on:click={saveDraft} disabled={saveState === 'saving'}>{saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Save changes' : 'Save online'}</button>
    </div>
  </section>
</main>

<style>
  :global(body) { background: #0d0d0b; color: #f3f0e8; }
  .builder-page { width: min(1060px, calc(100% - 32px)); margin: 0 auto; padding: 52px 0 90px; display: grid; gap: 22px; }
  .intro { max-width: 760px; margin-bottom: 8px; }
  .eyebrow { color: #44cc44; text-transform: uppercase; letter-spacing: .14em; font-size: .74rem; font-weight: 900; }
  h1 { font-size: clamp(2.1rem, 6vw, 4rem); line-height: 1; letter-spacing: -.045em; margin: 12px 0 16px; }
  .intro > p { color: #aaa69d; font-size: 1.08rem; line-height: 1.6; margin: 0 0 18px; }
  .public-note { background: #171611; border: 1px solid #3e3925; color: #c8c1ad; padding: 13px 15px; border-radius: 10px; font-size: .86rem; line-height: 1.5; }
  .panel { display: grid; grid-template-columns: 44px 1fr; gap: 18px; background: #171613; border: 1px solid #292823; border-radius: 16px; padding: 24px; }
  .step-number { width: 38px; height: 38px; border-radius: 50%; background: #244725; color: #74e374; display: grid; place-items: center; font-weight: 900; }
  .panel-content { min-width: 0; display: grid; gap: 16px; }
  h2 { margin: 0; font-size: 1.3rem; letter-spacing: -.02em; }
  .hint, .publish-panel p, .record-controls p { margin: -7px 0 0; color: #918e86; line-height: 1.5; font-size: .9rem; }
  .form-grid { display: grid; gap: 14px; }
  .form-grid.two { grid-template-columns: 1.5fr 1fr; }
  label { color: #cbc7be; font-size: .81rem; font-weight: 800; display: grid; gap: 7px; }
  label span { color: #77746d; font-weight: 600; }
  input, textarea, select { width: 100%; box-sizing: border-box; background: #0e0e0c; color: #f1eee7; border: 1px solid #393731; border-radius: 9px; padding: 11px 12px; font: inherit; resize: vertical; }
  input:focus, textarea:focus, select:focus { outline: 2px solid rgba(68,204,68,.35); border-color: #44cc44; }
  button { font: inherit; }
  .primary, .secondary { border-radius: 9px; padding: 11px 16px; font-weight: 900; cursor: pointer; }
  .primary { background: #44cc44; color: #071107; border: 1px solid #5add5a; }
  .secondary { background: #24231f; color: #e4e0d7; border: 1px solid #3b3933; }
  button:disabled { opacity: .45; cursor: not-allowed; }
  .panel-content > .primary { justify-self: start; }
  .field-error { color: #f87171; margin: 0; font-size: .85rem; }
  .record-layout { display: grid; grid-template-columns: minmax(280px, 560px) 1fr; gap: 24px; align-items: start; }
  .live-board { width: 100%; aspect-ratio: 1; }
  .record-controls { display: grid; gap: 13px; align-content: start; }
  .recording-dot { color: #ef6464; font-size: .84rem; font-weight: 900; }
  .move-list { display: grid; gap: 10px; }
  .move-card { display: grid; gap: 12px; background: #11110f; border: 1px solid #2e2c27; border-radius: 11px; padding: 14px; }
  .move-card.learner { border-left: 3px solid #44cc44; }
  .move-head { display: flex; align-items: center; gap: 9px; }
  .move-head > span:last-child { color: #77746d; font-size: .76rem; font-weight: 800; margin-left: auto; }
  .move-number { width: 24px; height: 24px; display: grid; place-items: center; border-radius: 50%; background: #292823; color: #aaa69d; font-size: .72rem; }
  .empty { border: 1px dashed #34322c; border-radius: 10px; color: #77746d; padding: 28px; text-align: center; }
  .publish-panel { display: flex; justify-content: space-between; align-items: center; gap: 20px; background: linear-gradient(135deg, #182519, #151612); border: 1px solid #2d4a2e; border-radius: 16px; padding: 24px; }
  .publish-panel > div:first-child { display: grid; gap: 8px; }
  .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 9px; }
  .notice { position: sticky; top: 70px; z-index: 5; background: #17331a; border: 1px solid #326f37; color: #b9efbd; border-radius: 10px; padding: 11px 14px; font-size: .88rem; }
  .notice.bad { background: #351919; border-color: #753333; color: #ffc2c2; }
  @media (max-width: 740px) {
    .builder-page { width: min(100% - 20px, 1060px); padding-top: 30px; }
    .panel { grid-template-columns: 1fr; padding: 17px; }
    .form-grid.two, .record-layout { grid-template-columns: 1fr; }
    .step-number { width: 32px; height: 32px; }
    .publish-panel { align-items: stretch; flex-direction: column; }
    .actions { justify-content: stretch; }
    .actions button { flex: 1; }
  }
</style>
