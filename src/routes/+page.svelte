<script lang="ts">
  import { onMount } from 'svelte';
  import GameCard from '$lib/components/GameCard.svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { goto } from '$app/navigation';
  import { currentUser } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import { authedFetch } from '$lib/authedFetch';
  import { track } from '$lib/analytics';
  import { GAMES } from '$lib/data/skills';
  import { asEndgameCategory } from '$lib/endgame/categories';
  import { diagnosis, saveDiagnosis } from '$lib/import/diagnosisStore';
  import { diagnosisHistory, recordSnapshot, previousCategoryStat } from '$lib/import/diagnosisHistory';
  import { startReplaySession, replaySession } from '$lib/import/replayStore';
  import { buildPack, trainHref } from '$lib/training/pack';
  import { packRuns, replayKey, doneSince } from '$lib/training/packRuns';
  import { mastery, masteryFor, MASTERY_TARGET, isMastered } from '$lib/training/mastery';
  import { sweepEndgames } from '$lib/import/blunderScan';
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

  // ── Your plan: two ordered steps, both reset by a fresh analysis ───────
  // Everything below keys off `stored.storedAt`, so re-analyzing automatically
  // un-ticks both steps and hands the player a fresh set of work.
  // The training task is an endless themed drill session (/train), graded
  // against a mastery bar — NOT a checklist of runs. "Done" means you actually
  // hit the benchmark, not that you clicked through four modes.
  $: pack = stored?.diagnosis.weakest ? buildPack(stored.diagnosis.weakest) : null;
  $: bar = pack && stored ? masteryFor($mastery, pack.category, stored.storedAt) : null;
  $: packComplete = !!bar && isMastered(bar);
  $: masteryPct = bar ? Math.round((bar.score / MASTERY_TARGET) * 100) : 0;

  $: otherWeaknessLabels = (stored?.diagnosis.weaknesses ?? [])
    .slice(1)
    .map((w) => w.label.toLowerCase())
    .join(', ');

  // Replay task — done once the whole set has been played through since this
  // analysis. An account with no mistakes found counts as already clear.
  $: rsession = $replaySession;
  $: sameRunSession =
    !!rsession && !!stored && rsession.username === stored.username && Array.isArray(rsession.positions);
  $: replayTotal = stored?.positions.length ?? 0;
  $: replayLeft = sameRunSession
    ? Math.max(0, rsession!.positions.length - rsession!.index)
    : replayTotal;
  $: replayComplete =
    !!stored &&
    (replayTotal === 0 || doneSince($packRuns, replayKey(stored.username), stored.storedAt));
  // Games replayed so far this set — feeds the step's progress ring.
  $: replayDone = replayComplete ? replayTotal : Math.max(0, replayTotal - replayLeft);
  // Losses the sweep looked at but couldn't turn into a replay (already scoped
  // to the weakest category when there is one, same as `positions`) — surfaced
  // instead of silently dropped, so "2 of 5" doesn't read as 3 missing games.
  $: unexplainedCount = stored?.unexplained.length ?? 0;
  $: unexplainedAlreadyBehind = stored?.unexplained.filter((u) => u.reason === 'already_behind').length ?? 0;
  $: unexplainedSlowBleed = stored?.unexplained.filter((u) => u.reason === 'slow_bleed').length ?? 0;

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

  function onTrainClick() {
    track('train_session_clicked', { category: pack?.category, score: bar?.score ?? 0 });
  }

  /** Start (or resume) the replay-your-losses session and go to /replay. */
  function replayLosses(opts: { fresh?: boolean } = {}) {
    if (!stored || stored.positions.length === 0) return;
    const resumable =
      !opts.fresh && sameRunSession && rsession!.index > 0 && rsession!.index < rsession!.positions.length;
    if (!resumable) {
      startReplaySession(stored.positions, {
        username: stored.username,
        source: '/',
        focusCategory: asEndgameCategory(stored.diagnosis.weakest),
      });
    }
    track('diagnosis_replay_clicked', {
      positions: stored.positions.length,
      resumed: resumable,
      focus: stored.diagnosis.weakest,
    });
    goto('/replay');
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
  <title>ConvertChess — Train the endgames you actually lose</title>
  <meta name="description" content="Connect your Lichess or Chess.com account. We scan your recent rated games, find the endgame type you lose most often, and build you a plan to fix it." />
  <meta property="og:title" content="ConvertChess — Train the endgames you actually lose" />
  <meta property="og:description" content="Connect your Lichess or Chess.com account and find the endgame type you lose most often." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<div class="page-root">
  <section class="hero">
    {#if phase === 'done' && stored}
      <!-- ─────────────────────── Diagnosis hero ─────────────────────────── -->
      <div class="diag">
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
            <h1 class="diag-title">
              {weakestConfidence === 'soft' ? 'Your softest spot' : 'Your weak spot'}: {weakestStat.label.toLowerCase()}
            </h1>
            <p class="diag-lead">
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
            </p>
            {#if previousWeakest}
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

          <!-- ── Your plan: an ordered two-step list, ticked green as you go ── -->
          <div class="plan-head">
            <span class="plan-label">Your plan</span>
          </div>

          <ol class="plan-steps">
            <!-- The plan: the endless themed drill session, graded on mastery.
                 This is the real training vehicle — primary weight. -->
            {#if pack && bar}
              <li>
                <a
                  class="plan-step"
                  class:done={packComplete}
                  style="--acc: #43c76a"
                  href={trainHref(pack.category)}
                  on:click={onTrainClick}
                >
                  <span class="ps-num" aria-hidden="true">{packComplete ? '✓' : '1'}</span>
                  <span class="ps-body">
                    <span class="ps-title">{pack.label}</span>
                    <span class="ps-line">
                      {#if packComplete}
                        Cleared it — {bar.correct} of {bar.attempts} drills right.
                      {:else}
                        Non-stop drills from every mode — a miss costs one.
                      {/if}
                    </span>
                    {#if !packComplete}
                      <span class="mastery-track" aria-hidden="true">
                        <span class="mastery-fill" style="width: {masteryPct}%"></span>
                      </span>
                    {/if}
                  </span>
                  <span class="ps-ring">
                    {packComplete ? '✓' : `${bar.score}/${MASTERY_TARGET}`}
                  </span>
                </a>
              </li>
            {/if}

            <!-- Bonus: spot-check a couple of your actual games against it —
                 not a second equal-weight step, so it's styled lighter and
                 carries no number of its own. BUT only relative to the pack
                 step above — when there's no single weakness (pack is null),
                 this is the only item in the plan, so it gets full weight
                 instead of reading as an orphaned "Also" with nothing above it. -->
            <li>
              <button
                class="plan-step"
                class:secondary={!!(pack && bar)}
                class:done={replayComplete}
                class:muted={replayTotal === 0}
                style="--acc: #a78bfa"
                on:click={() => replayLosses()}
                disabled={replayTotal === 0}
              >
                <span class="ps-body">
                  <span class="ps-title">
                    {#if pack && bar}<span class="ps-eyebrow">Also</span>{/if}
                    Replay your {weakestStat ? `${weakestStat.label.toLowerCase()} ` : ''}slips
                  </span>
                  <span class="ps-line">
                    {#if replayTotal === 0}
                      {#if weakestStat && unexplainedCount > 0}
                        None of your {weakestStat.lost} {weakestStat.label.toLowerCase()} losses had one move to
                        point to —
                        {#if unexplainedAlreadyBehind && unexplainedSlowBleed}
                          {unexplainedAlreadyBehind} were already worse going in, {unexplainedSlowBleed} slipped away over several moves.
                        {:else if unexplainedSlowBleed}
                          they slipped away over several moves, not one.
                        {:else}
                          they were already worse going in.
                        {/if}
                      {:else}
                        No clean slips found — nice.
                      {/if}
                    {:else if replayComplete}
                      Replayed all {replayTotal}. Re-analyze for a fresh set.
                    {:else if weakestStat}
                      {replayTotal} of your {weakestStat.lost} losses came down to one bad move — play each from right before it.
                      {#if unexplainedAlreadyBehind && unexplainedSlowBleed}
                        {unexplainedAlreadyBehind} more were already worse going in, {unexplainedSlowBleed} slipped away over several moves.
                      {:else if unexplainedSlowBleed}
                        The other {unexplainedSlowBleed} slipped away over several moves, not one.
                      {:else if unexplainedAlreadyBehind}
                        The other {unexplainedAlreadyBehind} {unexplainedAlreadyBehind === 1 ? 'was' : 'were'} already worse going in.
                      {/if}
                    {:else}
                      You were winning, then let slip — play each from the move before.
                    {/if}
                  </span>
                </span>
                {#if replayTotal > 0}
                  <span class="ps-ring">
                    {replayComplete ? '✓' : `${replayDone}/${replayTotal}`}
                  </span>
                {/if}
              </button>
            </li>
          </ol>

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
        <h1 class="connect-title">Train the endgames you actually lose.</h1>
        <p class="connect-sub">
          Connect your Lichess or Chess.com account. We scan your recent rated games,
          find the endgame types you keep drawing and losing, and point you at the one
          mode that fixes it. Usually under a minute — no install, no sign-up.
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
            {phase === 'analyzing' ? 'Analyzing…' : 'Analyze my games'}
            {#if phase !== 'analyzing'}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            {/if}
          </button>
        </div>

        {#if phase === 'analyzing'}
          <div class="conn-status">
            <span class="spinner" aria-hidden="true"></span>
            {#if sweepTotal > 0}
              Pinpointing your endgame mistakes… {sweepDone} / {sweepTotal}
            {:else}
              Reading your recent games…
            {/if}
          </div>
          {#if sweepTotal > 0}
            <div class="sweep-bar"><span class="sweep-fill" style="width: {Math.round((sweepDone / sweepTotal) * 100)}%"></span></div>
          {/if}
        {:else if error}
          <p class="conn-error">{error}</p>
        {/if}

        <button class="conn-skip" on:click={browseModes}>Just want to browse? Jump to the modes ↓</button>
      </div>
    {/if}
  </section>

  <!-- ── Training area — free practice, not tied to the diagnosis ────────── -->
  <section class="arcade" bind:this={modesEl}>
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

  .hero { padding: clamp(28px, 5vw, 56px) 0 clamp(24px, 4vw, 40px); border-bottom: 1px solid #1a1917; }

  /* ── Connect hero ─────────────────────────────────────────────────────── */
  .connect { max-width: 620px; margin: 0 auto; text-align: center; }
  .connect-title {
    font-size: clamp(2.1rem, 4.6vw, 2.9rem); font-weight: 900; letter-spacing: -0.03em;
    line-height: 1.1; margin: 0 auto 14px;
    background: linear-gradient(180deg, #ffffff, #cfcdc6);
    -webkit-background-clip: text; background-clip: text; color: transparent;
  }
  .connect-sub { color: #9a978f; font-size: 1.02rem; line-height: 1.6; margin: 0 auto 26px; max-width: 54ch; }

  .conn-form {
    display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;
    max-width: 560px; margin: 0 auto;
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
  .conn-btn svg { width: 15px; height: 15px; }
  .conn-btn:hover:not(:disabled) { background: #56d67d; transform: translateY(-2px); }
  .conn-btn:disabled { opacity: 0.55; cursor: default; }

  .conn-status { margin: 16px 0 0; color: #9a978f; font-size: 0.9rem; display: inline-flex; align-items: center; gap: 8px; }
  .sweep-bar { max-width: 320px; margin: 10px auto 0; height: 5px; border-radius: 999px; background: #26252280; overflow: hidden; }
  .sweep-fill { display: block; height: 100%; background: #43c76a; border-radius: 999px; transition: width 0.3s ease; }
  .conn-error { margin: 16px 0 0; color: #f48080; font-size: 0.9rem; }
  .spinner {
    width: 13px; height: 13px; border-radius: 50%;
    border: 2px solid rgba(255,255,255,0.2); border-top-color: #43c76a;
    display: inline-block; animation: spin 0.8s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  .conn-skip {
    display: block; margin: 22px auto 0; background: none; border: none; cursor: pointer;
    color: #6f6c66; font: inherit; font-size: 0.85rem; font-weight: 600;
    transition: color 0.15s;
  }
  .conn-skip:hover { color: #a8a49c; text-decoration: underline; }

  /* ── Diagnosis hero ──────────────────────────────────────────────────── */
  .diag { max-width: 640px; margin: 0 auto; }
  .diag-eyebrow {
    font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
    color: #6f6c66; margin: 0 0 10px;
  }
  .diag-handle { color: #9a978f; text-transform: none; letter-spacing: 0; }
  .diag-title {
    font-size: clamp(1.8rem, 4vw, 2.5rem); font-weight: 900; letter-spacing: -0.03em;
    line-height: 1.12; margin: 0 0 12px; color: #fff;
  }
  .diag-lead { color: #b7b4ac; font-size: 1.02rem; line-height: 1.6; margin: 0 0 24px; max-width: 52ch; }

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

  /* ── Your plan: flat two-row list, not cards — the eyebrow/title/lead
     above already carry the "boxed" visual weight, so this stays plain. ── */
  .plan-head { margin: 0 0 6px; }
  .plan-label {
    font-size: 0.68rem; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #5c5a55;
  }

  .plan-steps {
    list-style: none; margin: 0; padding: 0;
    border-top: 1px solid #211f1c;
  }

  .plan-step {
    width: 100%; display: flex; align-items: center; gap: 14px; text-align: left;
    padding: 13px 2px; cursor: pointer; text-decoration: none;
    font: inherit; color: inherit; background: none;
    border: none; border-bottom: 1px solid #211f1c;
    transition: opacity 0.15s ease;
  }
  .plan-step:hover:not(:disabled) { opacity: 0.8; }
  .plan-step:disabled, .plan-step.muted { cursor: default; }
  .plan-step.muted { opacity: 0.5; }
  .plan-step.done .ps-title { color: #9a978f; }

  /* The bonus/spot-check step — no number, smaller title, so it reads as
     optional rather than a second equal-weight item in the plan. */
  .plan-step.secondary { padding-top: 11px; padding-bottom: 11px; }
  .plan-step.secondary .ps-title { font-size: 0.87rem; }
  .ps-eyebrow {
    display: inline-block; margin-right: 6px;
    font-size: 0.62rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;
    color: #6f6c66;
  }

  .ps-num {
    flex: none; width: 22px; height: 22px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 0.72rem; font-weight: 800; line-height: 1;
    color: var(--acc);
    background: color-mix(in srgb, var(--acc) 16%, transparent);
  }
  .plan-step.done .ps-num {
    --acc: #43c76a; color: #43c76a;
  }

  .ps-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .ps-title { font-size: 0.95rem; font-weight: 800; color: #f2f0ec; letter-spacing: -0.01em; }
  .ps-line { font-size: 0.81rem; color: #8f8c85; line-height: 1.45; }

  .ps-ring {
    flex: none; width: 44px; height: 44px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 0.68rem; font-weight: 800; line-height: 1; text-align: center;
    color: var(--acc);
    background: color-mix(in srgb, var(--acc) 12%, transparent);
    border: 2px solid color-mix(in srgb, var(--acc) 38%, transparent);
  }
  .plan-step.done .ps-ring {
    --acc: #43c76a; color: #43c76a;
    background: rgba(67,199,106,0.14); border-color: rgba(67,199,106,0.45);
  }

  .mastery-track {
    max-width: 280px; height: 4px; border-radius: 999px; background: #26252280; overflow: hidden; margin-top: 5px;
  }
  .mastery-fill {
    display: block; height: 100%; border-radius: 999px; background: var(--acc, #43c76a);
    transition: width 0.45s cubic-bezier(0.2, 0.7, 0.3, 1);
  }

  /* ── Modes grid ──────────────────────────────────────────────────────── */
  .arcade { flex-grow: 1; width: 100%; max-width: 1040px; margin: 0 auto; padding: 22px 0 0; scroll-margin-top: 16px; }
  .arcade-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin: 0 0 14px; }
  .arcade-head-text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .arcade-label {
    font-size: 0.7rem; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: #5c5a55;
  }
  .arcade-sub { font-size: 0.86rem; color: #6f6c66; line-height: 1.45; }
  .arcade-grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 18px; }
  .arcade-grid > :global(*) { flex: 1 1 calc(33.333% - 12px); max-width: calc(33.333% - 12px); }
  @media (max-width: 900px) { .arcade-grid > :global(*) { flex-basis: calc(50% - 9px); max-width: calc(50% - 9px); } }
  @media (max-width: 560px) { .arcade-grid > :global(*) { flex-basis: 100%; max-width: 100%; } }

  .progress-link { font-size: 0.82rem; font-weight: 700; color: #a8a49c; text-decoration: none; }
  .progress-link:hover { color: #e6e3db; }

  .app-footer {
    border-top: 1px solid #1a1917; padding: 26px 4px; margin-top: 44px;
    display: flex; justify-content: space-between; align-items: center;
    color: #4a4843; font-size: 0.8rem; font-weight: 500;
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
</style>
