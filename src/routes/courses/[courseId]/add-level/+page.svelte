<script lang="ts">
  // Temporary "paste your own game" level builder. The page can be viewed by
  // anyone who finds the URL, but save/delete requests are authenticated and
  // restricted to the configured admin allowlist.
  //
  // Paste a PGN exported from chess.com analysis (with or without a [FEN]
  // header), write a per-move explanation, and save it — it appears
  // immediately as a real level on this course's page and Learn flow via
  // src/lib/courses/customLevels.ts merging in rows from the custom_levels
  // table. Delete this route + src/routes/api/custom-levels +
  // src/lib/courses/customLevels.ts (and its two call sites) + the
  // custom_levels table when you're done using it.
  //
  // A "level" can hold several examples (several pasted PGNs). Each example
  // is still saved as its own ordinary custom_levels row (own id, own name
  // suffixed "Example N of M") — there's no multi-position Line in the data
  // model — but rows from one save batch share a sequenceId/sequenceIndex/
  // sequenceCount (see types.ts Line fields) so only the first one appears
  // on the course page, and the Learn page's "Continue" button chains
  // straight into the next example without a full completion screen. See
  // supabase/20261005_custom_levels_sequence.sql. Editing an existing level
  // always edits one example at a time: each row is independent once saved.

  import { onMount } from 'svelte';
  import { authedFetch } from '$lib/authedFetch';
  import { page } from '$app/stores';
  import { Chess } from 'chess.js';
  import Navbar from '$lib/components/Navbar.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';

  const courseId = $page.params.courseId as string;

  interface StepDraft {
    ply: number;
    mover: 'white' | 'black';
    moveSan: string;
    moveUci: string;
    fenBefore: string;
    fenAfter: string;
    coachText: string;
    coachPrompt: string;
  }

  interface ExampleDraft {
    pgnInput: string;
    parseError: string;
    steps: StepDraft[];
    startFen: string;
    sideToMove: 'white' | 'black';
    completionText: string;
    // Only set when this example was loaded from an existing saved row
    // that's already part of a sequence — preserved on re-save so editing
    // one example of a multi-example level doesn't detach it from the
    // chain (see save()).
    sequenceId?: string;
    sequenceIndex?: number;
    sequenceCount?: number;
  }

  interface SavedLevel {
    id: string;
    name: string;
    techniqueSummary: string;
    startFen: string;
    sideToMove: 'white' | 'black';
    completionText: string;
    mainLine: StepDraft[];
    sequenceId?: string;
    sequenceIndex?: number;
    sequenceCount?: number;
  }

  function freshExample(): ExampleDraft {
    return { pgnInput: '', parseError: '', steps: [], startFen: '', sideToMove: 'white', completionText: '' };
  }

  let existingLevels: SavedLevel[] = [];
  let loadingExisting = true;

  async function loadExisting() {
    loadingExisting = true;
    try {
      const res = await authedFetch(`/api/custom-levels?courseId=${encodeURIComponent(courseId)}`);
      if (res.ok) existingLevels = (await res.json()).levels ?? [];
    } finally {
      loadingExisting = false;
    }
  }
  onMount(() => {
    restoreDraft();
    loadExisting();
  });

  let lineIdBase = '';
  let name = '';
  let techniqueSummary = '';
  let examples: ExampleDraft[] = [freshExample()];

  let saving = false;
  let saveError = '';
  let savedOk = false;
  let savedLinks: { id: string; name: string }[] = [];

  function slugify(s: string): string {
    return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  }
  $: if (name && !lineIdBase) lineIdBase = slugify(name);

  function addExample() {
    examples = [...examples, freshExample()];
  }
  function removeExample(index: number) {
    if (examples.length <= 1) return;
    examples = examples.filter((_, i) => i !== index);
  }

  // Autosave the in-progress draft to this browser so a wrong URL, a
  // refresh, or navigating away mid-edit never loses the explanations
  // you've already written. Restored on mount below, cleared only once a
  // save to the server actually succeeds.
  const DRAFT_KEY = `custom-level-draft:${courseId}`;
  let restoredDraftNotice = false;
  let draftSaveTimer: ReturnType<typeof setTimeout>;

  function persistDraft() {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ lineIdBase, name, techniqueSummary, examples }));
      } catch { /* storage full/unavailable — draft just won't survive, not fatal */ }
    }, 300);
  }
  $: draftSnapshot = { lineIdBase, name, techniqueSummary, examples };
  $: if (draftSnapshot.examples.some((ex) => ex.pgnInput || ex.steps.length)) persistDraft();

  function restoreDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      lineIdBase = d.lineIdBase ?? '';
      name = d.name ?? '';
      techniqueSummary = d.techniqueSummary ?? '';
      examples = Array.isArray(d.examples) && d.examples.length ? d.examples : [freshExample()];
      if (examples.some((ex) => ex.steps.length)) restoredDraftNotice = true;
    } catch { /* ignore a corrupt draft */ }
  }

  function clearDraft() {
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
  }

  function discardDraft() {
    clearDraft();
    lineIdBase = ''; name = ''; techniqueSummary = '';
    examples = [freshExample()];
    restoredDraftNotice = false;
  }

  function parseExample(index: number) {
    const ex = examples[index];
    ex.parseError = '';
    ex.steps = [];
    if (!ex.pgnInput.trim()) { ex.parseError = 'Paste a PGN first.'; examples = examples; return; }

    const game = new Chess();
    try {
      game.loadPgn(ex.pgnInput.trim());
    } catch {
      // Not real PGN movetext (or chess.com gave us a bare FEN) — try
      // treating the whole input as a starting FEN with no moves.
      try {
        game.load(ex.pgnInput.trim());
      } catch {
        ex.parseError = "Couldn't parse that as PGN or FEN. Paste the PGN export from chess.com's analysis board (Share → PGN).";
        examples = examples;
        return;
      }
    }

    const history = game.history({ verbose: true });
    if (history.length === 0) {
      ex.parseError = 'No moves found — this looks like a single position, not a game. This builder needs at least one move.';
      examples = examples;
      return;
    }

    ex.startFen = history[0].before;
    ex.sideToMove = ex.startFen.split(' ')[1] === 'b' ? 'black' : 'white';
    ex.steps = history.map((m, i) => ({
      ply: i + 1,
      mover: m.color === 'w' ? 'white' : 'black',
      moveSan: m.san,
      moveUci: `${m.from}${m.to}${m.promotion ?? ''}`,
      fenBefore: m.before,
      fenAfter: m.after,
      coachText: '',
      coachPrompt: '',
    }));
    examples = examples;
  }

  function loadForEdit(level: SavedLevel) {
    lineIdBase = level.id;
    name = level.name;
    techniqueSummary = level.techniqueSummary;
    examples = [{
      pgnInput: '',
      parseError: '',
      steps: level.mainLine.map((s) => ({ ...s, coachText: s.coachText ?? '', coachPrompt: s.coachPrompt ?? '' })),
      startFen: level.startFen,
      sideToMove: level.sideToMove,
      completionText: level.completionText,
      sequenceId: level.sequenceId,
      sequenceIndex: level.sequenceIndex,
      sequenceCount: level.sequenceCount,
    }];
    savedOk = false;
    saveError = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function removeLevel(id: string) {
    if (!confirm(`Delete custom course "${id}"? This can't be undone.`)) return;
    await authedFetch(`/api/custom-levels?courseId=${encodeURIComponent(courseId)}&lineId=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadExisting();
  }

  async function save() {
    saveError = '';
    savedOk = false;
    savedLinks = [];
    if (!lineIdBase.trim()) { saveError = 'Course id is required.'; return; }
    if (!name.trim()) { saveError = 'Name is required.'; return; }
    const valid = examples.filter((ex) => ex.steps.length > 0);
    if (valid.length === 0) { saveError = 'Parse at least one PGN first.'; return; }

    saving = true;
    try {
      const multi = valid.length > 1;
      const links: { id: string; name: string }[] = [];
      for (let i = 0; i < valid.length; i++) {
        const ex = valid[i];
        const exLineId = multi ? `${slugify(lineIdBase)}-${i + 1}` : slugify(lineIdBase);
        const exName = multi ? `${name.trim()} (Example ${i + 1} of ${valid.length})` : name.trim();
        // Saving several examples at once always (re)writes the sequence
        // fields as a fresh group. Saving just one preserves whatever
        // sequence fields it already had (e.g. editing example 2 of 3 from
        // the list below) instead of detaching it from its chain.
        const sequenceId = multi ? slugify(lineIdBase) : (ex.sequenceId ?? null);
        const sequenceIndex = multi ? i + 1 : (ex.sequenceIndex ?? null);
        const sequenceCount = multi ? valid.length : (ex.sequenceCount ?? null);
        const res = await authedFetch('/api/custom-levels', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseId,
            lineId: exLineId,
            name: exName,
            techniqueSummary,
            startFen: ex.startFen,
            sideToMove: ex.sideToMove,
            completionText: ex.completionText,
            mainLine: ex.steps,
            sequenceId,
            sequenceIndex,
            sequenceCount,
          }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          saveError = `Example ${i + 1}: ${body?.message ?? `save failed (${res.status})`}`;
          return;
        }
        links.push({ id: exLineId, name: exName });
      }
      savedOk = true;
      savedLinks = links;
      clearDraft();
      await loadExisting();
    } finally {
      saving = false;
    }
  }
</script>

<svelte:head>
  <title>Add custom course — {courseId}</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<Navbar showStreakAndProfile={true} backHref={`/courses/${courseId}`} backLabel="Back to course" />

<div class="page-root">
  <p class="temp-banner">
    Temporary admin tool — not linked from anywhere else. Adding a course to
    course: <strong>{courseId}</strong>. If that's not the course you meant,
    fix the URL before you type anything — switching courses here does not
    move your draft.
  </p>

  {#if restoredDraftNotice}
    <p class="draft-banner">
      Restored an unsaved draft from this browser ({examples.length} example{examples.length === 1 ? '' : 's'}, "{name || 'untitled'}").
      <button type="button" class="link-btn" on:click={() => (restoredDraftNotice = false)}>Keep editing</button>
      <button type="button" class="link-btn danger" on:click={discardDraft}>Discard it</button>
    </p>
  {/if}

  <section class="existing" class:empty={!loadingExisting && existingLevels.length === 0}>
    <h2>Existing custom courses on this course</h2>
    {#if loadingExisting}
      <p class="muted">Loading…</p>
    {:else if existingLevels.length === 0}
      <p class="muted">None yet.</p>
    {:else}
      <ul>
        {#each existingLevels as lvl (lvl.id)}
          <li>
            <a href={`/courses/${courseId}/${lvl.id}/learn`} target="_blank" rel="noopener">{lvl.name}</a>
            <span class="muted">
              ({lvl.id}, {lvl.mainLine.length} plies{#if lvl.sequenceCount}, example {lvl.sequenceIndex} of {lvl.sequenceCount}{#if lvl.sequenceIndex !== 1} — not on the course page, reached via Continue{/if}{/if})
            </span>
            <button type="button" class="link-btn" on:click={() => loadForEdit(lvl)}>Edit</button>
            <button type="button" class="link-btn danger" on:click={() => removeLevel(lvl.id)}>Delete</button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section class="builder">
    <h2>1. Course details</h2>
    <p class="muted">One course can hold several examples (several pasted PGNs) — they show up as one compact entry on the course page, and the player clicks "Continue" at the end of each example to move straight into the next.</p>
    <label>
      Name
      <input type="text" bind:value={name} placeholder="e.g. My Queen vs Rook escape" />
    </label>
    <label>
      Course id (used in the URL, and as a prefix if there's more than one example)
      <input type="text" bind:value={lineIdBase} />
    </label>
    <label>
      Technique summary <span class="muted">(shown under the title on the course page, shared by every example)</span>
      <input type="text" bind:value={techniqueSummary} />
    </label>

    <h2>2. Examples</h2>
    {#each examples as example, index (index)}
      <div class="example-block">
        <div class="example-head">
          <strong>Example {index + 1}{examples.length > 1 ? ` of ${examples.length}` : ''}</strong>
          {#if examples.length > 1}
            <button type="button" class="link-btn danger" on:click={() => removeExample(index)}>Remove this example</button>
          {/if}
        </div>

        <label>
          Paste PGN <span class="muted">(chess.com: analysis board → Share → PGN. Include <code>[FEN]</code> if it's not a normal start — parsed automatically.)</span>
          <textarea bind:value={example.pgnInput} rows="6" placeholder={'1. e4 e5 2. Nf3 ...'}></textarea>
        </label>
        <button type="button" on:click={() => parseExample(index)}>Parse moves</button>
        {#if example.parseError}<p class="error">{example.parseError}</p>{/if}

        {#if example.steps.length > 0}
          <label>
            Completion text for this example <span class="muted">(shown when it's finished)</span>
            <textarea bind:value={example.completionText} rows="2"></textarea>
          </label>

          <p class="muted">{example.steps.length} plies parsed, starting as {example.sideToMove} to move. Black's moves play automatically — the Learn page never shows an explanation for them, so there's nothing to write here for those.</p>
          <div class="steps">
            {#each example.steps as step (step.ply)}
              <div class="step-row" class:step-row-auto={step.mover === 'black'}>
                <div class="step-board"><MiniBoard fen={step.fenBefore} size={84} /></div>
                <div class="step-fields">
                  <div class="step-move">
                    Ply {step.ply} — {step.mover} plays <strong>{step.moveSan}</strong>
                    {#if step.mover === 'black'}<span class="muted">(auto-played)</span>{/if}
                  </div>
                  {#if step.mover === 'white'}
                    <label>
                      Coach text <span class="muted">(shown before this move)</span>
                      <textarea bind:value={step.coachText} rows="2"></textarea>
                    </label>
                    <label>
                      Coach prompt <span class="muted">(short nudge, optional)</span>
                      <input type="text" bind:value={step.coachPrompt} />
                    </label>
                  {/if}
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/each}

    <button type="button" class="btn-secondary" on:click={addExample}>+ Add another example</button>

    <h2>3. Save</h2>
    <button type="button" on:click={save} disabled={saving}>{saving ? 'Saving…' : `Save ${examples.filter((ex) => ex.steps.length > 0).length > 1 ? 'all examples' : 'as course'}`}</button>
    {#if saveError}<p class="error">{saveError}</p>{/if}
    {#if savedOk}
      <p class="success">
        Saved.
        {#each savedLinks as link, i (link.id)}
          {i > 0 ? ' · ' : ' '}<a href={`/courses/${courseId}/${link.id}/learn`} target="_blank" rel="noopener">Open {savedLinks.length > 1 ? `example ${i + 1}` : 'the course'} →</a>
        {/each}
      </p>
    {/if}
  </section>
</div>

<style>
  .page-root { max-width: 820px; margin: 0 auto; padding: 24px 24px 80px; font-family: 'Nunito Variable', sans-serif; color: #e8e6df; }
  .temp-banner {
    background: #241b0a; border: 1px solid #4a3a16; color: #e8c97a;
    border-radius: 10px; padding: 12px 16px; font-size: 0.85rem; line-height: 1.5;
  }
  .draft-banner {
    margin-top: 10px; background: #253c2e; border: 1px solid #1f4030; color: #b6eb88;
    border-radius: 10px; padding: 12px 16px; font-size: 0.85rem; line-height: 1.5;
  }
  .draft-banner .link-btn { margin-left: 10px; }
  h2 { font-size: 1.05rem; font-weight: 800; margin: 28px 0 10px; color: #f2f0ec; }
  .muted { color: #8a877e; font-size: 0.82rem; }
  .existing { margin-top: 20px; padding: 16px; border: 1px solid #253c2e; border-radius: 12px; background: #1c2e23; }
  .existing ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .existing li { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 0.88rem; }
  .existing a { color: #b6eb88; font-weight: 700; text-decoration: none; }
  .existing a:hover { text-decoration: underline; }
  .link-btn {
    background: none; border: none; color: #8a877e; font-size: 0.8rem; cursor: pointer;
    text-decoration: underline; padding: 0;
  }
  .link-btn.danger { color: #e06a6a; }

  .builder { margin-top: 8px; }
  textarea, input[type="text"] {
    width: 100%; background: #1c2d22; border: 1px solid #253c2e; border-radius: 8px;
    color: #f2f0ec; padding: 9px 11px; font-family: inherit; font-size: 0.88rem; margin-top: 4px;
  }
  textarea { resize: vertical; }
  label { display: block; margin-top: 12px; font-size: 0.85rem; color: #c3c0b8; }

  button {
    margin-top: 10px; background: #b6eb88; color: #1e3124; border: none;
    font-weight: 800; padding: 10px 18px; border-radius: 10px; cursor: pointer; font-size: 0.88rem;
  }
  button:disabled { opacity: 0.6; cursor: not-allowed; }
  .btn-secondary { background: none; border: 1px dashed #324d39; color: #c3c0b8; }
  .error { color: #e06a6a; font-size: 0.85rem; margin-top: 8px; }
  .success { color: #b6eb88; font-size: 0.88rem; margin-top: 10px; }
  .success a { color: inherit; text-decoration: underline; }

  .example-block {
    margin-top: 16px; padding: 14px 16px; border: 1px solid #253c2e; border-radius: 12px; background: #1f3326;
  }
  .example-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .example-head strong { color: #f2f0ec; }

  .steps { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }
  .step-row {
    display: flex; gap: 14px; padding: 12px; border: 1px solid #253c2e; border-radius: 10px; background: #1c2e23;
  }
  .step-row-auto { opacity: 0.6; padding: 8px 12px; }
  .step-row-auto .step-board { transform: scale(0.7); transform-origin: top left; }
  .step-board { flex-shrink: 0; }
  .step-fields { flex: 1; min-width: 0; }
  .step-move { font-size: 0.85rem; color: #c3c0b8; margin-bottom: 2px; }
  .step-move strong { color: #f2f0ec; }
</style>
