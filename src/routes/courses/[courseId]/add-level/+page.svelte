<script lang="ts">
  // Temporary, unauthenticated "paste your own game" level builder. Open to
  // anyone who finds the URL — no nav link to it by design, same posture as
  // the Learn page's copy-edit mode (see src/routes/api/course-copy-overrides).
  //
  // Paste a PGN exported from chess.com analysis (with or without a [FEN]
  // header), write a per-move explanation, and save it — it appears
  // immediately as a real level on this course's page and Learn flow via
  // src/lib/courses/customLevels.ts merging in rows from the custom_levels
  // table. Delete this route + src/routes/api/custom-levels +
  // src/lib/courses/customLevels.ts (and its two call sites) + the
  // custom_levels table when you're done using it.

  import { onMount } from 'svelte';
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

  interface SavedLevel {
    id: string;
    name: string;
    techniqueSummary: string;
    startFen: string;
    sideToMove: 'white' | 'black';
    completionText: string;
    mainLine: StepDraft[];
  }

  let existingLevels: SavedLevel[] = [];
  let loadingExisting = true;

  async function loadExisting() {
    loadingExisting = true;
    try {
      const res = await fetch(`/api/custom-levels?courseId=${encodeURIComponent(courseId)}`);
      if (res.ok) existingLevels = (await res.json()).levels ?? [];
    } finally {
      loadingExisting = false;
    }
  }
  onMount(() => {
    restoreDraft();
    loadExisting();
  });

  let lineId = '';
  let name = '';
  let techniqueSummary = '';
  let completionText = '';
  let pgnInput = '';
  let parseError = '';
  let steps: StepDraft[] = [];
  let startFen = '';
  let sideToMove: 'white' | 'black' = 'white';

  let saving = false;
  let saveError = '';
  let savedOk = false;

  function slugify(s: string): string {
    return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  }
  $: if (name && !lineId) lineId = slugify(name);

  // Autosave the in-progress draft to this browser so a wrong URL, a
  // refresh, or navigating away mid-edit never loses the explanations
  // you've already written. Restored on mount below, cleared once a save
  // to the server actually succeeds.
  const DRAFT_KEY = `custom-level-draft:${courseId}`;
  let restoredDraftNotice = false;
  let draftSaveTimer: ReturnType<typeof setTimeout>;

  function persistDraft() {
    clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({
          lineId, name, techniqueSummary, completionText, pgnInput, steps, startFen, sideToMove,
        }));
      } catch { /* storage full/unavailable — draft just won't survive, not fatal */ }
    }, 300);
  }
  $: draftSnapshot = { lineId, name, techniqueSummary, completionText, pgnInput, steps, startFen, sideToMove };
  $: if (draftSnapshot.pgnInput || draftSnapshot.steps.length) persistDraft();

  function restoreDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      lineId = d.lineId ?? '';
      name = d.name ?? '';
      techniqueSummary = d.techniqueSummary ?? '';
      completionText = d.completionText ?? '';
      pgnInput = d.pgnInput ?? '';
      steps = d.steps ?? [];
      startFen = d.startFen ?? '';
      sideToMove = d.sideToMove ?? 'white';
      if (steps.length) restoredDraftNotice = true;
    } catch { /* ignore a corrupt draft */ }
  }

  function clearDraft() {
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
  }

  function discardDraft() {
    clearDraft();
    lineId = ''; name = ''; techniqueSummary = ''; completionText = '';
    pgnInput = ''; steps = []; startFen = ''; sideToMove = 'white';
    restoredDraftNotice = false;
  }

  function parsePgn() {
    parseError = '';
    steps = [];
    if (!pgnInput.trim()) { parseError = 'Paste a PGN first.'; return; }

    const game = new Chess();
    try {
      game.loadPgn(pgnInput.trim());
    } catch {
      // Not real PGN movetext (or chess.com gave us a bare FEN) — try
      // treating the whole input as a starting FEN with no moves.
      try {
        game.load(pgnInput.trim());
      } catch {
        parseError = "Couldn't parse that as PGN or FEN. Paste the PGN export from chess.com's analysis board (Share → PGN).";
        return;
      }
    }

    const history = game.history({ verbose: true });
    if (history.length === 0) {
      parseError = 'No moves found — this looks like a single position, not a game. This builder needs at least one move.';
      return;
    }

    startFen = history[0].before;
    sideToMove = startFen.split(' ')[1] === 'b' ? 'black' : 'white';

    steps = history.map((m, i) => ({
      ply: i + 1,
      mover: m.color === 'w' ? 'white' : 'black',
      moveSan: m.san,
      moveUci: `${m.from}${m.to}${m.promotion ?? ''}`,
      fenBefore: m.before,
      fenAfter: m.after,
      coachText: '',
      coachPrompt: '',
    }));
  }

  function loadForEdit(level: SavedLevel) {
    lineId = level.id;
    name = level.name;
    techniqueSummary = level.techniqueSummary;
    completionText = level.completionText;
    startFen = level.startFen;
    sideToMove = level.sideToMove;
    steps = level.mainLine.map((s) => ({ ...s, coachText: s.coachText ?? '', coachPrompt: s.coachPrompt ?? '' }));
    pgnInput = '';
    parseError = '';
    savedOk = false;
    saveError = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function removeLevel(id: string) {
    if (!confirm(`Delete custom level "${id}"? This can't be undone.`)) return;
    await fetch(`/api/custom-levels?courseId=${encodeURIComponent(courseId)}&lineId=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadExisting();
  }

  async function save() {
    saveError = '';
    savedOk = false;
    if (!lineId.trim()) { saveError = 'Level id is required.'; return; }
    if (!name.trim()) { saveError = 'Name is required.'; return; }
    if (steps.length === 0) { saveError = 'Parse a PGN first.'; return; }

    saving = true;
    try {
      const res = await fetch('/api/custom-levels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId,
          lineId: slugify(lineId),
          name: name.trim(),
          techniqueSummary,
          startFen,
          sideToMove,
          completionText,
          mainLine: steps,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        saveError = body?.message ?? `Save failed (${res.status})`;
        return;
      }
      savedOk = true;
      clearDraft();
      await loadExisting();
    } finally {
      saving = false;
    }
  }
</script>

<svelte:head>
  <title>Add custom level — {courseId}</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<Navbar showStreakAndProfile={true} backHref={`/courses/${courseId}`} backLabel="Back to course" />

<div class="page-root">
  <p class="temp-banner">
    Temporary admin tool — not linked from anywhere else. Adding a level to
    course: <strong>{courseId}</strong>. If that's not the course you meant,
    fix the URL before you type anything — switching courses here does not
    move your draft.
  </p>

  {#if restoredDraftNotice}
    <p class="draft-banner">
      Restored an unsaved draft from this browser ({steps.length} plies, "{name || 'untitled'}").
      <button type="button" class="link-btn" on:click={() => (restoredDraftNotice = false)}>Keep editing</button>
      <button type="button" class="link-btn danger" on:click={discardDraft}>Discard it</button>
    </p>
  {/if}

  <section class="existing" class:empty={!loadingExisting && existingLevels.length === 0}>
    <h2>Existing custom levels on this course</h2>
    {#if loadingExisting}
      <p class="muted">Loading…</p>
    {:else if existingLevels.length === 0}
      <p class="muted">None yet.</p>
    {:else}
      <ul>
        {#each existingLevels as lvl (lvl.id)}
          <li>
            <a href={`/courses/${courseId}/${lvl.id}/learn`} target="_blank" rel="noopener">{lvl.name}</a>
            <span class="muted">({lvl.id}, {lvl.mainLine.length} plies)</span>
            <button type="button" class="link-btn" on:click={() => loadForEdit(lvl)}>Edit</button>
            <button type="button" class="link-btn danger" on:click={() => removeLevel(lvl.id)}>Delete</button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section class="builder">
    <h2>1. Paste your PGN</h2>
    <p class="muted">From chess.com: open the analysis board → Share → PGN. Include the <code>[FEN]</code> header if the game didn't start from the normal position — it's parsed automatically.</p>
    <textarea bind:value={pgnInput} rows="8" placeholder={'1. e4 e5 2. Nf3 ...'}></textarea>
    <button type="button" on:click={parsePgn}>Parse moves</button>
    {#if parseError}<p class="error">{parseError}</p>{/if}

    {#if steps.length > 0}
      <h2>2. Level details</h2>
      <label>
        Name
        <input type="text" bind:value={name} placeholder="e.g. My Queen vs Rook escape" />
      </label>
      <label>
        Level id (used in the URL)
        <input type="text" bind:value={lineId} />
      </label>
      <label>
        Technique summary <span class="muted">(shown under the title on the course page)</span>
        <input type="text" bind:value={techniqueSummary} />
      </label>
      <label>
        Completion text <span class="muted">(shown when the level is finished)</span>
        <textarea bind:value={completionText} rows="2"></textarea>
      </label>

      <h2>3. Explain each move</h2>
      <p class="muted">{steps.length} plies parsed, starting as {sideToMove} to move. Black's moves play automatically — the Learn page never shows an explanation for them, so there's nothing to write here for those.</p>
      <div class="steps">
        {#each steps as step (step.ply)}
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

      <h2>4. Save</h2>
      <button type="button" on:click={save} disabled={saving}>{saving ? 'Saving…' : 'Save as level'}</button>
      {#if saveError}<p class="error">{saveError}</p>{/if}
      {#if savedOk}
        <p class="success">
          Saved. <a href={`/courses/${courseId}/${slugify(lineId)}/learn`} target="_blank" rel="noopener">Open the level →</a>
        </p>
      {/if}
    {/if}
  </section>
</div>

<style>
  .page-root { max-width: 820px; margin: 0 auto; padding: 24px 24px 80px; font-family: 'Inter', sans-serif; color: #e8e6df; }
  .temp-banner {
    background: #241b0a; border: 1px solid #4a3a16; color: #e8c97a;
    border-radius: 10px; padding: 12px 16px; font-size: 0.85rem; line-height: 1.5;
  }
  .draft-banner {
    margin-top: 10px; background: #0e1c13; border: 1px solid #1f4030; color: #9adfb6;
    border-radius: 10px; padding: 12px 16px; font-size: 0.85rem; line-height: 1.5;
  }
  .draft-banner .link-btn { margin-left: 10px; }
  h2 { font-size: 1.05rem; font-weight: 800; margin: 28px 0 10px; color: #f2f0ec; }
  .muted { color: #8a877e; font-size: 0.82rem; }
  .existing { margin-top: 20px; padding: 16px; border: 1px solid #2b2925; border-radius: 12px; background: #141210; }
  .existing ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .existing li { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 0.88rem; }
  .existing a { color: #62db84; font-weight: 700; text-decoration: none; }
  .existing a:hover { text-decoration: underline; }
  .link-btn {
    background: none; border: none; color: #8a877e; font-size: 0.8rem; cursor: pointer;
    text-decoration: underline; padding: 0;
  }
  .link-btn.danger { color: #e06a6a; }

  .builder { margin-top: 8px; }
  textarea, input[type="text"] {
    width: 100%; background: #121110; border: 1px solid #2b2925; border-radius: 8px;
    color: #f2f0ec; padding: 9px 11px; font-family: inherit; font-size: 0.88rem; margin-top: 4px;
  }
  textarea { resize: vertical; }
  label { display: block; margin-top: 12px; font-size: 0.85rem; color: #c3c0b8; }

  button {
    margin-top: 10px; background: #43c76a; color: #06140a; border: none;
    font-weight: 800; padding: 10px 18px; border-radius: 10px; cursor: pointer; font-size: 0.88rem;
  }
  button:disabled { opacity: 0.6; cursor: not-allowed; }
  .error { color: #e06a6a; font-size: 0.85rem; margin-top: 8px; }
  .success { color: #62db84; font-size: 0.88rem; margin-top: 10px; }
  .success a { color: inherit; text-decoration: underline; }

  .steps { display: flex; flex-direction: column; gap: 10px; margin-top: 10px; }
  .step-row {
    display: flex; gap: 14px; padding: 12px; border: 1px solid #2b2925; border-radius: 10px; background: #141210;
  }
  .step-row-auto { opacity: 0.6; padding: 8px 12px; }
  .step-row-auto .step-board { transform: scale(0.7); transform-origin: top left; }
  .step-board { flex-shrink: 0; }
  .step-fields { flex: 1; min-width: 0; }
  .step-move { font-size: 0.85rem; color: #c3c0b8; margin-bottom: 2px; }
  .step-move strong { color: #f2f0ec; }
</style>
