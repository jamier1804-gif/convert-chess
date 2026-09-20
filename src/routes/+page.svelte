<script lang="ts">
  import { onMount } from 'svelte';
  import GameCard from '$lib/components/GameCard.svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import ForensicFindingCard from '$lib/components/ForensicFindingCard.svelte';
  import DiagnosisPreview from '$lib/components/DiagnosisPreview.svelte';
  import { currentUser } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import { authedFetch } from '$lib/authedFetch';
  import { track } from '$lib/analytics';
  import { GAMES } from '$lib/data/skills';
  import { diagnosis, saveDiagnosis } from '$lib/import/diagnosisStore';
  import {
    repairPlan,
    completedSessionCount,
    currentSessionNumber,
    REPAIR_PLAN_SESSIONS,
  } from '$lib/training/repairPlan';
  import { diagnosisHistory, recordSnapshot, previousCategoryStat } from '$lib/import/diagnosisHistory';
  import { sweepEndgames } from '$lib/import/blunderScan';
  import { diagnoseForensicPattern } from '$lib/import/forensic';
  import { diagnosisOutcome } from '$lib/import/diagnosisOutcome';
  import { getSharedStockfish } from '$lib/engine/sharedStockfish';
  import type { AccountAnalysis } from '$lib/import';
  import type { Platform, ReplayableEndgame, UnexplainedLoss } from '$lib/import/types';
  import '$lib/styles/theme.css';

  /* ───────────────────────── Connect / analyze flow ─────────────────────── */

  type Phase = 'connect' | 'analyzing' | 'done';

  let platform: Platform = 'lichess';
  let usernameInput = '';
  let phase: Phase = 'connect';
  let error = '';
  let modesEl: HTMLElement | null = null;
  let sweepDone = 0;
  let sweepTotal = 0;

  $: stored = $diagnosis;
  $: premium = $isPremium;

  $: weakestStat =
    stored?.diagnosis.weakest
      ? stored.diagnosis.categories.find((c) => c.category === stored!.diagnosis.weakest) ?? null
      : null;
  // 'strong' = a real, disproportionate leak. 'soft' = still their worst
  // bucket, just not dramatically so — the copy below softens accordingly.
  $: weakestConfidence = stored?.diagnosis.weaknesses[0]?.confidence ?? null;
  $: outcome = stored && weakestStat
    ? diagnosisOutcome(stored.positions, stored.unexplained, weakestStat.label)
    : null;
  $: outcomeEvidenceTotal = outcome?.mechanisms.reduce((sum, mechanism) => sum + mechanism.count, 0) ?? 0;
  $: alreadyBehindCount = outcome?.mechanisms.find((mechanism) => mechanism.mechanism === 'already_behind')?.count ?? 0;
  $: activeRepairPlan = $repairPlan?.diagnosisAt === stored?.storedAt ? $repairPlan : null;
  $: repairSessionsComplete = completedSessionCount(activeRepairPlan);
  $: nextRepairSession = currentSessionNumber(activeRepairPlan);
  $: repairPlanFinished = repairSessionsComplete >= REPAIR_PLAN_SESSIONS;

  // Before/after: the most recent prior analysis that had real data for this
  // SAME category, so "your weak spot" reads as a trend, not just a verdict.
  // null on someone's first-ever analysis, or the first time this category
  // has come up — there's nothing to compare against yet.
  $: previousWeakest =
    weakestStat && stored
      ? previousCategoryStat($diagnosisHistory, stored.username, weakestStat.category, stored.storedAt)
      : null;
  $: previousDaysAgo = previousWeakest
    ? Math.max(1, Math.round((Date.parse(stored!.storedAt) - Date.parse(previousWeakest.storedAt)) / 86_400_000))
    : 0;

  $: platformLabel = platform === 'chesscom' ? 'Chess.com' : 'Lichess';
  $: storedPlatformLabel = stored?.platform === 'chesscom' ? 'Chess.com' : 'Lichess';

  $: otherWeaknessLabels = (stored?.diagnosis.weaknesses ?? [])
    .slice(1)
    .map((w) => w.label.toLowerCase())
    .join(', ');
  $: analysisStage = sweepTotal === 0
    ? 0
    : sweepDone < Math.max(1, sweepTotal * 0.25)
      ? 1
      : sweepDone < Math.max(1, sweepTotal * 0.65)
        ? 2
        : sweepDone < sweepTotal
          ? 3
          : 4;
  const ANALYSIS_STAGES = [
    'Reading your recent games',
    'Finding endgame turning points',
    'Comparing the moves you chose',
    'Checking for repeated habits',
    'Building your report',
  ];

  async function analyze() {
    const name = usernameInput.trim();
    if (!name) return;
    phase = 'analyzing';
    error = '';
    track('diagnosis_started', { platform });
    try {
      // authedFetch attaches the Supabase session token when signed in, so a
      // Premium user's pull gets the deeper ANALYZE_GAME_LIMIT server-side —
      // and does nothing extra for a signed-out guest (still zero-friction).
      const res = await authedFetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: name, platform }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        error =
          body?.error === 'user_not_found'
            ? `No ${platformLabel} account "${name}".`
            : body?.error === 'rate_limited'
              ? `${platformLabel} is rate-limiting us — try again in a minute.`
              : body?.error === 'bad_username'
                ? 'That doesn’t look like a valid username.'
                : `Couldn’t reach ${platformLabel}. Try again shortly.`;
        phase = 'connect';
        return;
      }
      const analysis = body as AccountAnalysis;

      // Phase B — browser blunder sweep: eval each candidate's endgame line,
      // find the move that dropped a winning/holding position, keep the FEN
      // just before it. Losses with no clean blunder are classified instead
      // of dropped — see `unexplained` below.
      //
      // Free tier sweeps ONLY the diagnosed weak category — cheaper, and
      // keeps "Replay your slips" about the weakness the headline names
      // (otherwise the 5-rook-losses-but-2-drills mismatch reads as broken).
      // Premium sweeps EVERY category once, then the weakest-scoped subset
      // below is just a filter of that — no double-scanning — so the
      // homepage plan step stays exactly as focused as it is for free, while
      // /profile/losses gets the full breakdown from the same pass.
      const weakest = analysis.diagnosis.weakest;
      const sweepPool = premium
        ? analysis.sweepCandidates
        : weakest
          ? analysis.sweepCandidates.filter((c) => c.category === weakest)
          : analysis.sweepCandidates;
      sweepDone = 0;
      sweepTotal = sweepPool.length;
      let allPositions: ReplayableEndgame[] = [];
      let allUnexplained: UnexplainedLoss[] = [];
      if (sweepTotal > 0) {
        const { client, ready } = getSharedStockfish();
        await ready.catch(() => {});
        const swept = await sweepEndgames(sweepPool, client, {
          onProgress: (d, t) => { sweepDone = d; sweepTotal = t; },
        });
        allPositions = swept.replayable;
        allUnexplained = swept.unexplained;
      }
      const positions = weakest ? allPositions.filter((p) => p.category === weakest) : allPositions;
      const unexplained = weakest ? allUnexplained.filter((u) => u.category === weakest) : allUnexplained;
      const forensic = diagnoseForensicPattern(positions);

      saveDiagnosis(
        analysis, positions, unexplained,
        { scanned: sweepTotal, blundersFound: positions.length },
        premium ? { positions: allPositions, unexplained: allUnexplained } : null,
      );
      // Today's per-category numbers become tomorrow's "before" — see
      // `previousWeakest` above, which turns this into a trend on the next
      // analysis instead of a fresh, context-free verdict every time.
      recordSnapshot(analysis.username, analysis.diagnosis.categories);
      phase = 'done';
      track('diagnosis_completed', {
        platform,
        games_pulled: analysis.gamesPulled,
        reached_endgame: analysis.reachedEndgame,
        weakest: analysis.diagnosis.weakest,
        scanned: sweepTotal,
        blunders_found: positions.length,
        forensic_pattern: forensic?.pattern ?? null,
        forensic_evidence: forensic?.count ?? 0,
      });
    } catch {
      error = 'Something went wrong. Try again.';
      phase = 'connect';
    }
  }

  function reanalyze() {
    if (stored) usernameInput = stored.username;
    error = '';
    phase = 'connect';
    track('diagnosis_reanalyze_clicked');
  }

  function browseModes() {
    track('home_browse_modes_clicked');
    modesEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ───────────────────────── Mode grid stat badges ─────────────────────── */

  let statByGame: Record<string, string | null> = {};
  function readJson(key: string): any {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
  }
  const STAT_UNIT: Record<string, string> = {
    countdown: 'solved',
    'safe-or-blunder': 'pts',
    'mate-rush': 'pts',
    'convert-it': 'pts',
    'hold-the-draw': 'pts',
  };
  function bestFor(gameKey: string): string | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      let n = 0;
      if (gameKey === 'countdown') {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('countdown-best-')) { const v = parseInt(localStorage.getItem(k) ?? ''); if (!Number.isNaN(v) && v > n) n = v; }
        }
      } else if (gameKey === 'safe-or-blunder') {
        n = parseInt(localStorage.getItem('sob-best-run') ?? '') || 0;
      } else if (gameKey === 'mate-rush' || gameKey === 'convert-it' || gameKey === 'hold-the-draw') {
        n = readJson(`${gameKey}-stats`)?.bestScore || 0;
      }
      return n > 0 ? `${n} ${STAT_UNIT[gameKey] ?? 'pts'}` : null;
    } catch { /* ignore */ }
    return null;
  }

  onMount(() => {
    track('home_viewed');
    const map: Record<string, string | null> = {};
    for (const g of GAMES) map[g.key] = bestFor(g.key);
    statByGame = map;
    // Land returning visitors straight on their stored diagnosis; keep the
    // platform toggle on whatever it used so "Re-analyze" reopens the right tab.
    if ($diagnosis) {
      platform = $diagnosis.platform;
      phase = 'done';
    }
    // Warm the shared Stockfish worker as early as possible from the hub
    // page everyone lands on before picking a mode — was previously warmed
    // from the root layout on EVERY route (Pricing, Privacy, Support...),
    // most of which never touch the engine at all. getSharedStockfish() is
    // a module-level singleton, so a mode page's own call later is a no-op
    // if this already finished (or just awaits the same in-flight init).
    getSharedStockfish();
  });
</script>

<svelte:head>
  <title>ConvertChess — Find the endgame mistake you keep making</title>
  <meta name="description" content="Connect your Lichess or Chess.com account. ConvertChess compares verified turning points from your games and finds the endgame decision you repeat." />
  <meta property="og:title" content="The endgame mistake you don’t know you keep making" />
  <meta property="og:description" content="See the repeated decision in your own games, the move you played, and the move that held the result." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<div class="page-root">
  <section class="hero">
    {#if phase === 'done' && stored}
      <!-- ─────────────────────── Diagnosis hero ─────────────────────────── -->
      <div class="diag" class:diag-plan={outcome?.canPrescribe} class:diag-no-plan={outcome && !outcome.canPrescribe}>
        <p class="diag-eyebrow">
          {stored.gamesPulled} recent {storedPlatformLabel} game{stored.gamesPulled === 1 ? '' : 's'}
          · {stored.reachedEndgame} reached an endgame
          {#if stored.username}· <span class="diag-handle">{stored.username}</span>{/if}
        </p>

        {#if stored.reachedEndgame === 0}
          <h1 class="diag-title">Not enough to go on yet</h1>
          <p class="diag-lead">
            {#if stored.gamesPulled === 0}
              We couldn&rsquo;t find any rated rapid or classical games for that account.
              Try the other platform, or check the spelling.
            {:else}
              We scanned {stored.gamesPulled} games but none reached an endgame we could read.
              Play a few more rapid or classical games and re-analyze.
            {/if}
          </p>
          <div class="diag-cta">
            <button class="cta-tertiary" on:click={reanalyze}>Re-analyze / change account</button>
          </div>

        {:else}
          {#if weakestStat}
            {#if outcome?.kind === 'decided_earlier'}
              <div class="verdict-stat">
                <strong>{alreadyBehindCount}/{outcomeEvidenceTotal}</strong>
                <span>already worse before the ending</span>
              </div>
            {/if}
            <h1 class="diag-title">
              {outcome?.headline ?? `${weakestConfidence === 'soft' ? 'Your softest spot' : 'Your weak spot'}: ${weakestStat.label.toLowerCase()}`}
            </h1>
            <p class="diag-lead">
              {#if outcome}
                {outcome.explanation}
              {:else}
                Out of your last {stored.reachedEndgame} endgame game{stored.reachedEndgame === 1 ? '' : 's'},
                {weakestStat.reached} {weakestStat.reached === 1 ? 'was' : 'were'} {weakestStat.label.toLowerCase()}
                — and you {weakestStat.lost === weakestStat.reached ? 'lost every one of them' : `lost ${weakestStat.lost} of them`},
                a {weakestStat.lossRate}% loss rate
                {#if weakestConfidence === 'soft'}
                  — close to your {stored.diagnosis.weaknesses[0].baselinePct}% average, but still your worst.
                  Nothing dramatic, but worth a look.
                {:else}
                  versus your {stored.diagnosis.weaknesses[0].baselinePct}% average across all endgames.
                  Let&rsquo;s fix that.
                {/if}
                {#if otherWeaknessLabels} Also showing up: {otherWeaknessLabels}.{/if}
              {/if}
            </p>
            {#if outcome?.forensic}
              <ForensicFindingCard finding={outcome.forensic} compact={true} />
            {/if}
            {#if previousWeakest && outcome?.canPrescribe}
              <p
                class="diag-trend"
                class:trend-up={weakestStat.lossRate! > previousWeakest.stat.lossRate!}
                class:trend-down={weakestStat.lossRate! < previousWeakest.stat.lossRate!}
              >
                {#if weakestStat.lossRate! > previousWeakest.stat.lossRate!}
                  ↑ Trending worse — {previousWeakest.stat.lossRate}% {previousDaysAgo} day{previousDaysAgo === 1 ? '' : 's'} ago.
                {:else if weakestStat.lossRate! < previousWeakest.stat.lossRate!}
                  ↓ Trending better — {previousWeakest.stat.lossRate}% {previousDaysAgo} day{previousDaysAgo === 1 ? '' : 's'} ago.
                {:else}
                  Holding steady — same rate {previousDaysAgo} day{previousDaysAgo === 1 ? '' : 's'} ago.
                {/if}
              </p>
            {/if}
          {:else}
            <h1 class="diag-title">No endgame weakness stood out</h1>
            <p class="diag-lead">
              {#if stored.diagnosis.categories.some((c) => c.enoughData)}
                You&rsquo;re not losing meaningfully more in any one ending type — genuinely solid,
                well-rounded endgame play. Train freely below, or fix the specific games you threw.
              {:else}
                Not enough games in any one ending type yet to call it. Play a few more rated games
                and re-analyze, or train freely below in the meantime.
              {/if}
            </p>
          {/if}

          {#if weakestStat && outcome?.canPrescribe}
            <a class="repair-cta" href="/plan" on:click={() => track('repair_plan_opened', { source: 'diagnosis', category: weakestStat?.category, completed_sessions: repairSessionsComplete })}>
              <span class="repair-icon" aria-hidden="true">{repairSessionsComplete}/{REPAIR_PLAN_SESSIONS}</span>
              <span class="repair-copy">
                <span class="repair-eyebrow">
                  {repairPlanFinished ? 'Repair cycle complete' : repairSessionsComplete ? 'Continue your programme' : 'Your prescribed programme'}
                </span>
                <strong>
                  {repairPlanFinished
                    ? `Measure your ${weakestStat.label.toLowerCase()} again`
                    : repairSessionsComplete
                      ? `Session ${nextRepairSession}: keep repairing ${weakestStat.label.toLowerCase()}`
                      : `Start your ${weakestStat.label.toLowerCase()} repair plan`}
                </strong>
                <span>
                  {repairPlanFinished
                    ? 'Re-analyse your newest games and compare them with this starting point.'
                    : repairSessionsComplete
                      ? `${repairSessionsComplete} of ${REPAIR_PLAN_SESSIONS} sessions complete. Your next five positions are ready.`
                      : 'Fourteen focused sessions built from this diagnosis, with your real-game rematches included.'}
                </span>
              </span>
              <span class="repair-arrow" aria-hidden="true">→</span>
            </a>
          {:else if outcome?.kind === 'single_turning_point'}
            <a class="repair-cta review-only" href="/plan" on:click={() => track('single_turning_point_opened', { category: weakestStat?.category })}>
              <span class="repair-icon">1</span>
              <span class="repair-copy">
                <span class="repair-eyebrow">One verified moment</span>
                <strong>Replay it before calling it a weakness</strong>
                <span>Review the position from immediately before the result changed.</span>
              </span>
              <span class="repair-arrow" aria-hidden="true">→</span>
            </a>
          {:else if outcome}
            <a class="honest-result" href="/profile/losses">
              <span class="honest-icon" aria-hidden="true">↗</span>
              <div>
                <small>Your useful next step</small>
                <strong>See where those games actually went wrong</strong>
                <span>Open the game-by-game evidence and find the earlier moments costing you points.</span>
              </div>
              <span class="honest-arrow" aria-hidden="true">→</span>
            </a>
          {/if}

          <div class="diag-mini">
            <button class="cta-tertiary" on:click={reanalyze}>Re-analyze / change account</button>
            <span class="diag-mini-sep">·</span>
            <a class="cta-tertiary" href="/profile/losses">Every loss, explained →</a>
          </div>
        {/if}
      </div>
    {:else}
      <!-- ─────────────────────── Connect hero ───────────────────────────── -->
      <div class="connect">
        <div class="connect-copy">
          <span class="connect-eyebrow">Your games. Your recurring decisions.</span>
          <h1 class="connect-title">Find the endgame mistake you keep making.</h1>
          <p class="connect-sub">
            We compare critical moments from your recent games and show the exact
            decision pattern costing you points — with the positions to prove it.
          </p>

          <div class="conn-form">
            <div class="seg" role="group" aria-label="Platform">
              <button class="seg-btn" class:seg-on={platform === 'lichess'} on:click={() => (platform = 'lichess')}>Lichess</button>
              <button class="seg-btn" class:seg-on={platform === 'chesscom'} on:click={() => (platform = 'chesscom')}>Chess.com</button>
            </div>
            <input
              class="conn-input"
              type="text"
              placeholder="Your {platformLabel} username"
              bind:value={usernameInput}
              autocomplete="off"
              spellcheck="false"
              disabled={phase === 'analyzing'}
              on:keydown={(e) => e.key === 'Enter' && analyze()}
            />
            <button class="conn-btn" on:click={analyze} disabled={phase === 'analyzing' || !usernameInput.trim()}>
              {phase === 'analyzing' ? 'Analyzing…' : 'Find my pattern'}
              {#if phase !== 'analyzing'}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              {/if}
            </button>
          </div>

          <div class="trust-row" aria-label="Analysis details">
            <span>✓ No password</span><span>✓ No account required</span><span>✓ Analysis stays in this browser</span>
          </div>

          {#if phase === 'analyzing'}
            <div class="analysis-progress">
              <div class="conn-status"><span class="spinner" aria-hidden="true"></span><strong>{ANALYSIS_STAGES[analysisStage]}</strong>{#if sweepTotal > 0}<span>{sweepDone} / {sweepTotal}</span>{/if}</div>
              <div class="stage-row">
                {#each ANALYSIS_STAGES as stage, i}
                  <span class:active={i === analysisStage} class:done={i < analysisStage}>{i < analysisStage ? '✓' : i + 1}<small>{stage}</small></span>
                {/each}
              </div>
              <div class="sweep-bar"><span class="sweep-fill" style="width: {sweepTotal ? Math.max(8, Math.round((sweepDone / sweepTotal) * 100)) : 8}%"></span></div>
            </div>
          {:else if error}
            <p class="conn-error">{error}</p>
          {/if}

          <button class="conn-skip" on:click={browseModes}>Just want to practise? Browse the modes ↓</button>
        </div>
        <DiagnosisPreview />
      </div>
    {/if}
  </section>

  <!-- ── Practice modes — free practice, not tied to the diagnosis ───────── -->
  <section class="arcade" id="practice" bind:this={modesEl}>
    <div class="arcade-head">
      <div class="arcade-head-text">
        <span class="arcade-label">Training area</span>
        <span class="arcade-sub">
          Free practice on random endgame positions — play any of these any time.
        </span>
      </div>
      {#if $currentUser}
        <a class="progress-link" href="/profile">Your stats →</a>
      {/if}
    </div>
    <div class="arcade-grid">
      {#each GAMES as game (game.key)}
        <GameCard {game} stat={statByGame[game.key]} />
      {/each}
    </div>
  </section>

  <footer class="app-footer">
    <div class="footer-links">
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Service</a>
      <a href="/support">Support</a>
    </div>
    <div class="footer-copy">© 2026 ConvertChess. All rights reserved.</div>
  </footer>
</div>

<style>
  .page-root {
    position: relative;
    max-width: 1120px; margin: 0 auto; padding: 0 40px;
    font-family: 'Inter', sans-serif; min-height: 100vh;
    display: flex; flex-direction: column;
  }
  .page-root::before {
    content: ''; position: fixed; inset: 0; z-index: -1; pointer-events: none;
    background:
      radial-gradient(80% 46% at 50% -8%, rgba(67, 199, 106, 0.07), transparent 62%),
      radial-gradient(120% 70% at 50% -18%, rgba(255, 255, 255, 0.035), transparent 60%);
  }

  .hero { padding: clamp(24px, 3.5vw, 42px) 0 24px; }

  /* ── Connect hero ─────────────────────────────────────────────────────── */
  .connect { width: 100%; display: grid; grid-template-columns: minmax(0, 1.03fr) minmax(390px, 0.97fr); align-items: center; gap: clamp(34px, 5vw, 64px); margin: 0 auto; }
  .connect-copy { min-width: 0; }
  .connect-eyebrow { display: block; margin-bottom: 12px; color: #62db84; font-size: 0.7rem; font-weight: 900; letter-spacing: 0.13em; text-transform: uppercase; }
  .connect-title {
    font-size: clamp(2.35rem, 4.6vw, 3.55rem); font-weight: 900; letter-spacing: -0.045em;
    line-height: 1.02; margin: 0 0 17px; max-width: 12ch;
    background: linear-gradient(180deg, #ffffff, #cfcdc6);
    -webkit-background-clip: text; background-clip: text; color: transparent;
  }
  .connect-sub { color: #b1aea6; font-size: 1.02rem; line-height: 1.65; margin: 0 0 27px; max-width: 52ch; }

  .conn-form {
    display: grid; grid-template-columns: auto minmax(170px, 1fr); gap: 10px;
    max-width: 580px; margin: 0;
  }
  .seg { display: inline-flex; background: #151412; border: 1px solid #2a2928; border-radius: 12px; padding: 3px; }
  .seg-btn {
    border: none; background: none; cursor: pointer; font: inherit;
    font-size: 0.85rem; font-weight: 700; color: #8a8781; padding: 8px 14px; border-radius: 9px;
    transition: background 0.15s, color 0.15s;
  }
  .seg-btn.seg-on { background: #2b2a27; color: #f2f0ec; }
  .conn-input {
    flex: 1; min-width: 200px;
    background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.14);
    border-radius: 12px; padding: 11px 14px; color: #fff; font: inherit; font-size: 0.95rem;
  }
  .conn-input:focus { outline: none; border-color: rgba(67,199,106,0.55); }
  .conn-btn {
    display: inline-flex; align-items: center; gap: 7px;
    border: none; border-radius: 12px; cursor: pointer; padding: 11px 20px;
    background: #43c76a; color: #06140a; font: inherit; font-size: 0.92rem; font-weight: 800;
    box-shadow: 0 10px 26px -12px rgba(67, 199, 106, 0.6);
    transition: background 0.2s ease, transform 0.2s cubic-bezier(0.2,0.7,0.3,1);
  }
  .conn-form .conn-btn { grid-column: 1 / -1; justify-content: center; min-height: 48px; }
  .conn-btn svg { width: 15px; height: 15px; }
  .conn-btn:hover:not(:disabled) { background: #56d67d; transform: translateY(-2px); }
  .conn-btn:disabled { opacity: 0.55; cursor: default; }

  .trust-row { display: flex; flex-wrap: wrap; gap: 7px 15px; margin-top: 13px; color: #777b73; font-size: 0.69rem; font-weight: 650; }
  .trust-row span::first-letter { color: #43c76a; }
  .analysis-progress { margin-top: 17px; padding: 15px; background: rgba(255,255,255,0.025); border: 1px solid #292823; border-radius: 13px; }
  .conn-status { color: #aaa79f; font-size: 0.8rem; display: flex; align-items: center; gap: 8px; }
  .conn-status strong { color: #ddd9d1; }
  .conn-status > span:last-child:not(.spinner) { margin-left: auto; color: #73716a; font-variant-numeric: tabular-nums; }
  .stage-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 7px; margin-top: 14px; }
  .stage-row > span { display: flex; align-items: center; justify-content: center; height: 25px; border-radius: 999px; color: #57554f; background: #171613; border: 1px solid #292823; font-size: 0.65rem; font-weight: 900; }
  .stage-row > span.active { color: #06140a; background: #43c76a; border-color: #43c76a; }
  .stage-row > span.done { color: #62db84; background: #142319; border-color: #254c30; }
  .stage-row small { display: none; }
  .sweep-bar { margin: 11px 0 0; height: 4px; border-radius: 999px; background: #26252280; overflow: hidden; }
  .sweep-fill { display: block; height: 100%; background: #43c76a; border-radius: 999px; transition: width 0.3s ease; }
  .conn-error { margin: 16px 0 0; color: #f48080; font-size: 0.9rem; }
  .spinner {
    width: 13px; height: 13px; border-radius: 50%;
    border: 2px solid rgba(255,255,255,0.2); border-top-color: #43c76a;
    display: inline-block; animation: spin 0.8s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  .conn-skip {
    display: block; margin: 20px 0 0; padding: 0; background: none; border: none; cursor: pointer;
    color: #85827a; font: inherit; font-size: 0.85rem; font-weight: 600;
    transition: color 0.15s;
  }
  .conn-skip:hover { color: #a8a49c; text-decoration: underline; }

  /* ── Diagnosis hero ──────────────────────────────────────────────────── */
  .diag {
    position: relative; max-width: 1040px; margin: 0 auto; padding: clamp(24px, 4vw, 38px);
    overflow: hidden; border: 1px solid #2b2a26; border-radius: 22px;
    background: radial-gradient(circle at 94% 0%, rgba(255,255,255,0.055), transparent 34%), linear-gradient(145deg, #191815, #11110f);
    box-shadow: 0 26px 70px -48px rgba(0,0,0,0.95);
  }
  .diag::after { content: ''; position: absolute; inset: 0; pointer-events: none; border-radius: inherit; box-shadow: inset 0 1px rgba(255,255,255,0.035); }
  .diag.diag-plan { border-color: rgba(67,199,106,0.35); background: radial-gradient(circle at 92% 8%, rgba(67,199,106,0.16), transparent 36%), linear-gradient(145deg, #181b15, #10120f); }
  .diag.diag-no-plan { border-color: rgba(96,165,250,0.34); background: radial-gradient(circle at 92% 8%, rgba(96,165,250,0.17), transparent 36%), linear-gradient(145deg, #15191d, #101112); }
  .diag-eyebrow {
    font-size: 0.68rem; font-weight: 800; letter-spacing: 0.09em; text-transform: uppercase;
    color: #9a978f; margin: 0 0 13px;
  }
  .diag-handle { color: #c0bdb5; text-transform: none; letter-spacing: 0; }
  .diag-title {
    position: relative; z-index: 1; max-width: 17ch; font-size: clamp(2rem, 4.5vw, 3.1rem); font-weight: 900; letter-spacing: -0.045em;
    line-height: 1.03; margin: 0 0 14px; color: #fff;
  }
  .diag-lead { position: relative; z-index: 1; color: #bdb9b0; font-size: 0.98rem; line-height: 1.58; margin: 0 0 22px; max-width: 58ch; }
  .verdict-stat { position: absolute; z-index: 1; top: 34px; right: 38px; display: flex; width: 150px; flex-direction: column; padding: 18px; border: 1px solid rgba(96,165,250,0.28); border-radius: 16px; background: rgba(7,14,22,0.46); box-shadow: 0 18px 50px -30px rgba(96,165,250,0.8); }
  .verdict-stat strong { color: #93c5fd; font-size: 2rem; line-height: 1; letter-spacing: -0.06em; }
  .verdict-stat span { margin-top: 7px; color: #a8b4c2; font-size: 0.68rem; line-height: 1.35; }

  .diag-trend {
    margin: -14px 0 22px; font-size: 0.82rem; font-weight: 700; color: #8f8c85;
  }
  .diag-trend.trend-down { color: #43c76a; }
  .diag-trend.trend-up { color: #e0715c; }

  .diag-mini { display: flex; align-items: center; gap: 8px; margin-top: 18px; }
  .cta-tertiary {
    background: none; border: none; cursor: pointer;
    color: #6f6c66; font: inherit; font-size: 0.82rem; font-weight: 600; padding: 2px 0;
  }
  .cta-tertiary:hover { color: #a8a49c; text-decoration: underline; }

  .repair-cta {
    display: flex; align-items: center; gap: 14px; margin-top: 24px; padding: 17px;
    color: inherit; text-decoration: none; border-radius: 16px;
    background: linear-gradient(135deg, rgba(67,199,106,0.12), rgba(67,199,106,0.035));
    border: 1px solid rgba(67,199,106,0.32); transition: transform 0.18s, border-color 0.18s;
  }
  .repair-cta:hover { transform: translateY(-2px); border-color: rgba(67,199,106,0.55); }
  .repair-cta.review-only { border-color: rgba(167,139,250,0.35); background: linear-gradient(135deg, rgba(167,139,250,0.11), rgba(167,139,250,0.03)); }
  .repair-cta.review-only .repair-icon { color: #c4b5fd; background: rgba(167,139,250,0.13); box-shadow: inset 0 0 0 1px rgba(167,139,250,0.28); }
  .repair-cta.review-only .repair-eyebrow, .repair-cta.review-only .repair-arrow { color: #c4b5fd; }
  .repair-icon {
    width: 46px; height: 46px; flex: 0 0 46px; display: grid; place-items: center;
    border-radius: 50%; background: #18341f; color: #53d278; font-size: 0.9rem; font-weight: 900;
    box-shadow: inset 0 0 0 1px rgba(83,210,120,0.28);
  }
  .repair-copy { min-width: 0; display: flex; flex: 1; flex-direction: column; gap: 3px; }
  .repair-eyebrow { color: #53d278; font-size: 0.65rem; font-weight: 900; letter-spacing: 0.1em; text-transform: uppercase; }
  .repair-copy strong { color: #f2f0ec; font-size: 0.98rem; }
  .repair-copy > span:last-child { color: #8f8c85; font-size: 0.8rem; line-height: 1.45; }
  .repair-arrow { color: #53d278; font-size: 1.3rem; font-weight: 900; }
  .honest-result { position: relative; z-index: 1; display: flex; align-items: center; gap: 13px; max-width: 670px; margin-top: 20px; padding: 16px 17px; color: inherit; text-decoration: none; border: 1px solid rgba(96,165,250,0.38); border-radius: 15px; background: linear-gradient(120deg, rgba(96,165,250,0.14), rgba(96,165,250,0.045)); transition: transform 0.18s, border-color 0.18s, background 0.18s; }
  .honest-result:hover { transform: translateY(-2px); border-color: rgba(96,165,250,0.7); background: linear-gradient(120deg, rgba(96,165,250,0.2), rgba(96,165,250,0.07)); }
  .honest-icon { width: 42px; height: 42px; flex: 0 0 42px; display: grid; place-items: center; border-radius: 12px; color: #bfdbfe; background: rgba(96,165,250,0.17); border: 1px solid rgba(147,197,253,0.22); font-weight: 900; }
  .honest-result div { display: flex; flex-direction: column; gap: 3px; }
  .honest-result small { color: #7fb7f7; font-size: 0.6rem; font-weight: 900; letter-spacing: 0.1em; text-transform: uppercase; }
  .honest-result strong { color: #f1f5f9; font-size: 0.9rem; }
  .honest-result div span { color: #9ca8b5; font-size: 0.75rem; line-height: 1.45; }
  .honest-arrow { margin-left: auto; color: #93c5fd; font-size: 1.25rem; font-weight: 900; }

  /* ── Modes grid ──────────────────────────────────────────────────────── */
  .arcade { flex-grow: 1; width: 100%; max-width: 1040px; margin: 0 auto; padding: 18px 0 0; scroll-margin-top: 16px; }
  .arcade-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin: 0 0 14px; }
  .arcade-head-text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .arcade-label {
    font-size: 0.7rem; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: #77746d;
  }
  .arcade-sub { font-size: 0.86rem; color: #918e86; line-height: 1.45; }
  .arcade-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 18px; }
  .arcade-grid > :global(*) { flex: 1 1 calc(33.333% - 12px); max-width: calc(33.333% - 12px); }
  .arcade-grid > :global(.game-card) { min-height: 196px; padding: 22px; opacity: 0.88; }
  .arcade-grid > :global(.game-card:hover) { opacity: 1; }
  @media (max-width: 900px) { .arcade-grid > :global(*) { flex-basis: calc(50% - 9px); max-width: calc(50% - 9px); } }
  @media (max-width: 560px) { .arcade-grid > :global(*) { flex-basis: 100%; max-width: 100%; } }

  .progress-link { font-size: 0.82rem; font-weight: 700; color: #a8a49c; text-decoration: none; }
  .progress-link:hover { color: #e6e3db; }

  .app-footer {
    border-top: 1px solid #1a1917; padding: 26px 4px; margin-top: 44px;
    display: flex; justify-content: space-between; align-items: center;
    color: #747169; font-size: 0.8rem; font-weight: 500;
  }
  .footer-links { display: flex; gap: 24px; }
  .footer-links a { color: inherit; text-decoration: none; }
  .footer-links a:hover { color: #8f8c85; }

  @media (max-width: 640px) {
    .page-root { padding: 0 16px; }
    .arcade-grid { gap: 14px; }
    .conn-form { flex-direction: column; }
    .seg { justify-content: center; }
    .app-footer { flex-direction: column; gap: 18px; text-align: center; }
    .footer-links { justify-content: center; flex-wrap: wrap; gap: 16px; }
  }
  @media (max-width: 900px) {
    .connect { grid-template-columns: 1fr; max-width: 650px; }
    .connect-title { max-width: 14ch; }
    .verdict-stat { position: static; width: auto; max-width: 230px; margin: 0 0 18px; }
  }
  @media (max-width: 640px) {
    .conn-form { display: flex; flex-direction: column; }
    .conn-form .conn-btn { min-height: 46px; }
    .stage-row { gap: 5px; }
    .diag { padding: 22px 19px; border-radius: 18px; }
    .diag-title { font-size: 2rem; }
    .honest-result { align-items: flex-start; }
    .honest-arrow { display: none; }
  }
</style>
