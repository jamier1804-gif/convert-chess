<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import Navbar from '$lib/components/Navbar.svelte';
  import ForensicFindingCard from '$lib/components/ForensicFindingCard.svelte';
  import { diagnosis } from '$lib/import/diagnosisStore';
  import { startReplaySession } from '$lib/import/replayStore';
  import { asEndgameCategory, CATEGORY_LABEL } from '$lib/endgame/categories';
  import { diagnoseMechanism } from '$lib/import/mechanism';
  import { diagnoseForensicPattern } from '$lib/import/forensic';
  import { diagnosisOutcome } from '$lib/import/diagnosisOutcome';
  import type { ReplayableEndgame } from '$lib/import/types';
  import { isPremium, tierState, loadUserTier } from '$lib/stores/tier';
  import { currentUser } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import {
    repairPlan,
    ensureRepairPlan,
    completedSessionCount,
    currentSessionNumber,
    canAccessRepairSession,
    REPAIR_PLAN_SESSIONS,
    REPAIR_SESSION_DRILLS,
    sessionSpec,
  } from '$lib/training/repairPlan';
  import '$lib/styles/theme.css';

  $: stored = $diagnosis;
  $: category = asEndgameCategory(stored?.diagnosis.weakest);
  $: plan = $repairPlan?.diagnosisAt === stored?.storedAt ? $repairPlan : null;
  $: complete = completedSessionCount(plan);
  $: current = currentSessionNumber(plan);
  $: today = sessionSpec(current, plan);
  $: currentRecord = plan?.sessions[String(current)] ?? null;
  $: planFinished = complete >= REPAIR_PLAN_SESSIONS;
  $: sessionUnlocked = canAccessRepairSession(current, $isPremium);
  $: categoryLabel = category ? CATEGORY_LABEL[category] : 'Endgame';
  $: progressPct = Math.round((complete / REPAIR_PLAN_SESSIONS) * 100);
  $: baselineStat = category
    ? stored?.diagnosis.categories.find((item) => item.category === category) ?? null
    : null;
  $: weakness = category
    ? stored?.diagnosis.weaknesses.find((item) => item.category === category) ?? null
    : null;
  $: completedRecords = Object.values(plan?.sessions ?? {}).filter((item) => !!item.completedAt);
  $: trainingAttempts = completedRecords.reduce((sum, item) => sum + item.attempts, 0);
  $: trainingCorrect = completedRecords.reduce((sum, item) => sum + item.correct, 0);
  $: trainingAccuracy = trainingAttempts ? Math.round((trainingCorrect / trainingAttempts) * 100) : null;
  $: mechanismBreakdown = stored ? diagnoseMechanism(stored.positions, stored.unexplained) : [];
  $: topMechanism = mechanismBreakdown[0] ?? null;
  $: forensicFinding = stored ? diagnoseForensicPattern(stored.positions) : null;
  $: outcome = stored && category
    ? diagnosisOutcome(stored.positions, stored.unexplained, categoryLabel)
    : null;
  let checkoutWelcome = false;
  let activationPending = false;
  let roadmapExpanded = false;

  onMount(() => {
    if (stored && category && outcome?.canPrescribe) {
      ensureRepairPlan({ diagnosisAt: stored.storedAt, username: stored.username, category });
    }
    track('repair_plan_viewed', {
      category,
      has_diagnosis: !!stored,
      forensic_pattern: forensicFinding?.pattern ?? null,
      forensic_evidence: forensicFinding?.count ?? 0,
    });
    checkoutWelcome = $page.url.searchParams.get('welcome') === 'premium';
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (checkoutWelcome && $currentUser?.id) {
      activationPending = !$isPremium;
      track('checkout_returned', { destination: 'plan', category });
      // The funnel's terminal "paid" step — fired client-side (rather than
      // from the LS webhook) so it flows through the same anonymous_id/
      // session pipe as every other funnel event instead of needing a
      // separate server-side identity join.
      let paidTracked = false;
      const trackPaidOnce = () => {
        if (paidTracked || !$isPremium) return;
        paidTracked = true;
        track('checkout_paid', { category });
      };
      trackPaidOnce();
      for (const wait of [0, 1500, 4000, 8000, 15000]) {
        timers.push(setTimeout(async () => {
          if ($isPremium || !$currentUser?.id) { activationPending = false; trackPaidOnce(); return; }
          await loadUserTier($currentUser.id);
          activationPending = !$isPremium;
          trackPaidOnce();
        }, wait));
      }
    }
    return () => timers.forEach(clearTimeout);
  });

  function startToday() {
    if (!stored || !category || !outcome?.canPrescribe || !sessionUnlocked || planFinished) return;
    track('repair_session_started', { category, session: current, focus: today.focus });
    goto(`/train?category=${category}&plan=1&session=${current}`);
  }

  function replayMistakes(positions: ReplayableEndgame[] = stored?.positions ?? []) {
    if (!stored || !category || positions.length === 0) return;
    startReplaySession(positions, {
      username: stored.username,
      source: '/plan',
      focusCategory: category,
    });
    track('repair_plan_replay_clicked', { category, positions: positions.length, forensic: positions !== stored.positions });
    goto('/replay');
  }
</script>

<svelte:head>
  <title>Your Endgame Repair Plan — ConvertChess</title>
  <meta name="description" content="A focused 14-session plan built from the endgames you actually lose." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="page">
  {#if !stored || !category}
    <section class="empty-card">
      <span class="eyebrow">Personal coaching</span>
      <h1>Analyse your games first</h1>
      <p>Your repair plan starts with evidence from your recent Chess.com or Lichess games.</p>
      <a class="primary-link" href="/">Analyse my games →</a>
    </section>
  {:else}
    <header class="plan-header">
      <div>
        <span class="eyebrow">{outcome?.canPrescribe ? (forensicFinding ? 'Your recurring endgame habit' : 'Your endgame repair plan') : 'Your honest diagnosis'}</span>
        <h1>{outcome?.headline ?? categoryLabel}</h1>
        <p>
          {#if outcome}
            {outcome.explanation}
          {:else}
            Built from {stored.gamesPulled} recent {stored.platform === 'chesscom' ? 'Chess.com' : 'Lichess'} games for
            <strong>{stored.username}</strong>. Short prescribed sessions replace random practice.
          {/if}
        </p>
      </div>
      {#if outcome?.canPrescribe}
        <div class="progress-ring" style={`--progress: ${progressPct * 3.6}deg`} aria-label={`${complete} of ${REPAIR_PLAN_SESSIONS} sessions complete`}>
          <div><strong>{complete}</strong><span>of {REPAIR_PLAN_SESSIONS}</span></div>
        </div>
      {:else}
        <span class="no-plan-badge">No plan prescribed</span>
      {/if}
    </header>

    {#if outcome && !outcome.canPrescribe}
      <section class="honest-card">
        <span class="section-label">What the evidence supports</span>
        {#if outcome.kind === 'decided_earlier'}
          <h2>Do not train the wrong problem.</h2>
          <p>
            Reaching a {categoryLabel.toLowerCase()} position does not mean the ending caused the loss.
            Your evaluated games were mostly worse before that phase began, so a fourteen-session
            {categoryLabel.toLowerCase()} programme would be false precision.
          </p>
        {:else if outcome.kind === 'single_turning_point'}
          <h2>Useful evidence, but not a recurring weakness.</h2>
          <p>One position is worth reviewing. It is not enough to justify a complete programme or a confident habit label.</p>
        {:else}
          <h2>Play more games before treating this as a weakness.</h2>
          <p>The category numbers are an early signal, not yet a defensible prescription.</p>
        {/if}

        {#if mechanismBreakdown.length > 0}
          <div class="honest-breakdown">
            {#each mechanismBreakdown as m}
              <div><strong>{m.pct}%</strong><span>{m.label}</span></div>
            {/each}
          </div>
        {/if}

        <div class="honest-actions">
          {#if stored.positions.length === 1}
            <button class="primary-button" on:click={() => replayMistakes()}>Replay the verified moment →</button>
          {/if}
          <a class="secondary-link" href="/">Re-analyse after more games</a>
          <a class="secondary-link" href="/#practice">Practise freely instead</a>
        </div>
      </section>
    {:else}
    {#if checkoutWelcome}
      <aside class="checkout-welcome" class:pending={activationPending && !$isPremium}>
        <strong>{$isPremium ? 'Premium unlocked' : 'Activating Premium…'}</strong>
        <span>
          {$isPremium
            ? `Your complete ${REPAIR_PLAN_SESSIONS}-session plan is ready. Continue with session ${current}.`
            : 'Your payment succeeded. We are waiting for the subscription confirmation.'}
        </span>
      </aside>
    {/if}

    <section class="proof-strip" aria-label="Evidence behind your repair plan">
      <div>
        <strong>{baselineStat?.lost ?? 0} / {baselineStat?.reached ?? 0}</strong>
        <span>{categoryLabel} lost</span>
      </div>
      <div>
        <strong>
          {weakness
            ? `${weakness.liftPct > 0 ? '+' : ''}${weakness.liftPct} pts`
            : `${baselineStat?.lossRate ?? 0}%`}
        </strong>
        <span>{weakness ? 'Difference from your endgame average' : 'Loss rate in this ending'}</span>
      </div>
      <div>
        <strong>{stored.positions.length}</strong>
        <span>Real-game turning points saved</span>
      </div>
      <div>
        <strong>{trainingAccuracy == null ? '—' : `${trainingAccuracy}%`}</strong>
        <span>{trainingAccuracy == null ? 'Training accuracy after session one' : 'Accuracy in completed sessions'}</span>
      </div>
    </section>

    {#if forensicFinding}
      <ForensicFindingCard finding={forensicFinding} />
      <button class="forensic-cta" on:click={() => replayMistakes(forensicFinding!.evidence.map((item) => item.position))}>
        Replay only these {forensicFinding.count} moments →
      </button>
    {/if}

    {#if topMechanism}
      <section class="why-card">
        <span class="section-label">Why, not just how often</span>
        <h2>{topMechanism.label}</h2>
        <p>{topMechanism.insight}</p>
        {#if mechanismBreakdown.length > 1}
          <ul class="mechanism-list">
            {#each mechanismBreakdown as m}
              <li><span class="mechanism-pct">{m.pct}%</span><span>{m.label}</span></li>
            {/each}
          </ul>
        {/if}
      </section>
    {/if}

    {#if complete > 0 && !$currentUser}
      <aside class="save-plan">
        <div>
          <strong>Keep this result</strong>
          <span>Create a free account to sync your diagnosis and completed sessions across devices.</span>
        </div>
        <a
          href="/plan?signin=1"
          on:click={() => track('repair_plan_save_clicked', { completed_sessions: complete })}
        >Save my plan →</a>
      </aside>
    {/if}

    {#if planFinished}
      <section class="today-card complete-card">
        <span class="today-label">Plan complete</span>
        <h2>You finished the repair cycle.</h2>
        <p>Re-analyse your newest games to see whether this weakness still leads your results.</p>
        <a class="primary-link" href="/">Re-analyse my games →</a>
      </section>
    {:else}
      <section class="today-card" class:locked={$tierState.loaded && !sessionUnlocked}>
        <div class="today-top">
          <div>
            <span class="today-label">Session {current} of {REPAIR_PLAN_SESSIONS}</span>
            <h2>{today.label}</h2>
          </div>
          <span class="duration">≈ 10 min</span>
        </div>
        <p class="today-copy">{today.description}</p>
        {#if forensicFinding}
          <p class="habit-cue"><strong>Your cue:</strong> {forensicFinding.prescription}</p>
        {/if}
        <p class="rhythm"><strong>Recommended rhythm:</strong> 3–4 short sessions each week. Consistency matters more than cramming.</p>

        <div class="prescription">
          <div class="rx-item">
            <span class="rx-number">{REPAIR_SESSION_DRILLS}</span>
            <span><strong>Focused positions</strong><small>Selected from {categoryLabel.toLowerCase()}</small></span>
          </div>
          <div class="rx-item">
            <span class="rx-number">{currentRecord?.attempts ?? 0}</span>
            <span><strong>Attempted</strong><small>{currentRecord?.correct ?? 0} correct this session</small></span>
          </div>
        </div>

        {#if !$tierState.loaded}
          <button class="primary-button" disabled>Loading your plan…</button>
        {:else if sessionUnlocked}
          <button class="primary-button" on:click={startToday}>
            {(currentRecord?.attempts ?? 0) > 0 ? 'Continue today’s session →' : 'Start today’s session →'}
          </button>
          {#if current === 1 && !$isPremium}
            <p class="preview-note">Your first prescribed session is free.</p>
          {/if}
        {:else}
          <div class="unlock-box">
            <div>
              <strong>Continue the complete repair plan</strong>
              <span>Unlock the remaining 13 sessions, full loss analysis, and unlimited practice.</span>
            </div>
            <a href="/pricing?from=plan" on:click={() => track('repair_plan_upgrade_clicked', { session: current })}>Start free trial →</a>
          </div>
        {/if}
      </section>
    {/if}

    <div class="lower-grid">
      {#if stored.positions.length > 0}
        <section class="evidence-card">
          <span class="section-label">The evidence</span>
          <h2>Your real-game rematches</h2>
          <p>{stored.positions.length} turning point{stored.positions.length === 1 ? '' : 's'} from your games can be replayed from immediately before the mistake.</p>
          <button class="secondary-button" on:click={() => replayMistakes()}>Replay my mistakes →</button>
        </section>
      {/if}

      <section class="roadmap-card">
        <span class="section-label">The programme</span>
        <h2>What comes next</h2>
        <ol class="roadmap">
          {#each Array.from({ length: roadmapExpanded ? REPAIR_PLAN_SESSIONS : 3 }, (_, i) => sessionSpec(i + 1, plan)) as item}
            <li class:done={!!plan?.sessions[String(item.number)]?.completedAt} class:active={item.number === current}>
              <span class="roadmap-index">{plan?.sessions[String(item.number)]?.completedAt ? '✓' : item.number}</span>
              <span><strong>{item.label}</strong><small>{item.focus === 'baseline' ? 'Assessment' : item.focus}</small></span>
              {#if item.number > 1 && !$isPremium}<span class="lock-mark" aria-label="Premium">◆</span>{/if}
            </li>
          {/each}
        </ol>
        <button class="roadmap-toggle" on:click={() => (roadmapExpanded = !roadmapExpanded)}>
          {roadmapExpanded ? 'Show less ↑' : `See all ${REPAIR_PLAN_SESSIONS} sessions ↓`}
        </button>
      </section>
    </div>
    {/if}
  {/if}
</main>

<style>
  .page {
    width: min(100%, 1020px); margin: 0 auto; padding: 42px 24px 80px;
    color: #f2f0ec; font-family: 'Inter', sans-serif;
  }
  .eyebrow, .section-label, .today-label {
    color: #43c76a; font-size: 0.78rem; font-weight: 900;
    letter-spacing: 0.11em; text-transform: uppercase;
  }
  .plan-header {
    display: flex; align-items: center; justify-content: space-between; gap: 40px;
    margin-bottom: 28px;
  }
  .plan-header h1 { margin: 8px 0 10px; font-size: clamp(2.2rem, 5vw, 3.6rem); letter-spacing: -0.045em; }
  .plan-header p { max-width: 62ch; margin: 0; color: #aaa79f; font-size: 1rem; line-height: 1.65; }
  .plan-header p strong { color: #d8d5ce; }
  .no-plan-badge { flex: 0 0 auto; padding: 8px 12px; color: #93c5fd; background: rgba(96,165,250,0.08); border: 1px solid rgba(96,165,250,0.25); border-radius: 999px; font-size: 0.72rem; font-weight: 900; text-transform: uppercase; letter-spacing: 0.08em; }
  .progress-ring {
    width: 118px; height: 118px; border-radius: 50%; flex: 0 0 118px;
    display: grid; place-items: center;
    background: conic-gradient(#43c76a var(--progress), #24231f 0);
    box-shadow: 0 0 40px rgba(67,199,106,0.1);
  }
  .progress-ring::before { content: ''; position: absolute; width: 94px; height: 94px; border-radius: 50%; background: #0a0a09; }
  .progress-ring div { position: relative; display: flex; flex-direction: column; align-items: center; }
  .progress-ring strong { font-size: 1.9rem; line-height: 1; }
  .progress-ring span { margin-top: 4px; color: #77746d; font-size: 0.75rem; font-weight: 800; }

  .proof-strip {
    display: grid; grid-template-columns: repeat(4, 1fr); overflow: hidden;
    margin: 0 0 20px; background: #10100e; border: 1px solid #292823; border-radius: 16px;
  }
  .proof-strip div { min-width: 0; padding: 16px; border-left: 1px solid #292823; }
  .proof-strip div:first-child { border-left: 0; }
  .proof-strip strong { display: block; color: #e9e6df; font-size: 1.1rem; font-variant-numeric: tabular-nums; }
  .proof-strip span { display: block; margin-top: 4px; color: #77746d; font-size: 0.72rem; line-height: 1.35; }

  .today-card, .evidence-card, .roadmap-card, .empty-card, .why-card {
    background: linear-gradient(150deg, #181813, #11110f);
    border: 1px solid #2c2a25; border-radius: 20px;
  }
  .why-card { padding: 22px 25px; margin: 0 0 20px; }
  .honest-card { padding: clamp(24px, 4vw, 38px); background: radial-gradient(circle at 100% 0%, rgba(96,165,250,0.09), transparent 40%), linear-gradient(150deg, #171815, #10110f); border: 1px solid rgba(96,165,250,0.28); border-radius: 20px; }
  .honest-card .section-label { color: #93c5fd; }
  .honest-card h2 { margin: 8px 0 10px; font-size: clamp(1.45rem, 3vw, 2rem); }
  .honest-card > p { max-width: 70ch; margin: 0; color: #aaa79f; line-height: 1.65; }
  .honest-breakdown { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; margin-top: 24px; }
  .honest-breakdown div { display: flex; gap: 10px; align-items: baseline; padding: 13px 14px; background: rgba(0,0,0,0.2); border: 1px solid #292a26; border-radius: 11px; }
  .honest-breakdown strong { color: #bfdbfe; font-size: 1rem; }
  .honest-breakdown span { color: #918e86; font-size: 0.78rem; line-height: 1.4; }
  .honest-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 25px; }
  .honest-actions .primary-button { width: auto; }
  .secondary-link { color: #b8b5ad; text-decoration: none; font-size: 0.84rem; font-weight: 800; padding: 10px 4px; }
  .secondary-link:hover { color: #fff; }
  :global(.forensic) { margin-bottom: 12px; }
  .forensic-cta { width: 100%; margin: 0 0 20px; padding: 13px 18px; border: 1px solid rgba(67,199,106,0.3); border-radius: 12px; background: rgba(67,199,106,0.09); color: #62db84; font: inherit; font-size: 0.9rem; font-weight: 900; cursor: pointer; }
  .forensic-cta:hover { background: rgba(67,199,106,0.14); }
  .why-card h2 { margin: 7px 0 0; font-size: 1.2rem; letter-spacing: -0.01em; }
  .why-card p { color: #aaa79f; line-height: 1.6; margin: 10px 0 0; }
  .mechanism-list { list-style: none; margin: 16px 0 0; padding: 14px 0 0; border-top: 1px solid #232219; display: flex; flex-direction: column; gap: 8px; }
  .mechanism-list li { display: flex; align-items: baseline; gap: 10px; color: #85827a; font-size: 0.82rem; }
  .mechanism-pct { color: #c8d8a0; font-weight: 800; font-variant-numeric: tabular-nums; min-width: 34px; }
  .save-plan {
    display: flex; align-items: center; justify-content: space-between; gap: 20px;
    margin: -8px 0 20px; padding: 14px 16px;
    background: #141c11; border: 1px solid rgba(67,199,106,0.25); border-radius: 14px;
  }
  .checkout-welcome {
    display: flex; align-items: center; gap: 9px; margin: -8px 0 20px; padding: 13px 16px;
    background: rgba(67,199,106,0.1); border: 1px solid rgba(67,199,106,0.35); border-radius: 14px;
  }
  .checkout-welcome strong { color: #62db84; font-size: 0.9rem; white-space: nowrap; }
  .checkout-welcome span { color: #aaa79f; font-size: 0.8rem; line-height: 1.45; }
  .checkout-welcome.pending { background: rgba(245,197,66,0.07); border-color: rgba(245,197,66,0.3); }
  .checkout-welcome.pending strong { color: #f5c542; }
  .save-plan div { display: flex; flex-direction: column; gap: 3px; }
  .save-plan strong { color: #e9e6df; font-size: 0.9rem; }
  .save-plan span { color: #85827a; font-size: 0.78rem; line-height: 1.45; }
  .save-plan a { color: #43c76a; font-size: 0.86rem; font-weight: 900; text-decoration: none; white-space: nowrap; }
  .today-card {
    padding: 30px; margin-bottom: 20px;
    border-color: rgba(67,199,106,0.32);
    box-shadow: 0 20px 70px rgba(0,0,0,0.24), inset 0 1px rgba(255,255,255,0.025);
  }
  .today-card.locked { border-color: #302e29; }
  .today-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; }
  .today-card h2, .evidence-card h2, .roadmap-card h2 { margin: 7px 0 0; font-size: 1.45rem; letter-spacing: -0.02em; }
  .duration { color: #8b8880; border: 1px solid #34322d; border-radius: 999px; padding: 7px 12px; font-size: 0.78rem; font-weight: 800; white-space: nowrap; }
  .today-copy { color: #aaa79f; font-size: 1rem; line-height: 1.6; margin: 12px 0 22px; }
  .habit-cue { margin: -9px 0 19px; padding: 11px 13px; color: #b9caae; background: rgba(67,199,106,0.07); border-left: 3px solid #43c76a; border-radius: 0 9px 9px 0; font-size: 0.82rem; line-height: 1.5; }
  .habit-cue strong { color: #e4e1da; }
  .rhythm { margin: -10px 0 20px; color: #77746d; font-size: 0.8rem; line-height: 1.5; }
  .rhythm strong { color: #aaa79f; }
  .prescription { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 20px; }
  .rx-item { display: flex; align-items: center; gap: 13px; padding: 14px; background: #0e0e0c; border: 1px solid #25241f; border-radius: 13px; }
  .rx-number { color: #43c76a; font-size: 1.55rem; font-weight: 900; min-width: 28px; text-align: center; }
  .rx-item > span:last-child { display: flex; flex-direction: column; gap: 3px; }
  .rx-item strong { font-size: 0.9rem; }
  .rx-item small { color: #77746d; font-size: 0.76rem; }
  .primary-button, .secondary-button, .primary-link {
    border: none; border-radius: 12px; cursor: pointer; text-decoration: none;
    font: inherit; font-weight: 900; text-align: center;
  }
  .primary-button, .primary-link { background: #43c76a; color: #06140a; }
  .primary-button { width: 100%; padding: 15px 20px; font-size: 1rem; }
  .primary-button:disabled { opacity: 0.55; cursor: wait; }
  .primary-link { display: inline-block; padding: 13px 20px; }
  .preview-note { margin: 9px 0 0; text-align: center; color: #74716a; font-size: 0.78rem; }
  .unlock-box { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 16px; background: rgba(67,199,106,0.07); border: 1px solid rgba(67,199,106,0.22); border-radius: 14px; }
  .unlock-box div { display: flex; flex-direction: column; gap: 4px; }
  .unlock-box strong { font-size: 0.95rem; }
  .unlock-box span { color: #8f8c84; font-size: 0.8rem; line-height: 1.45; }
  .unlock-box a { flex-shrink: 0; color: #43c76a; font-weight: 900; text-decoration: none; }

  .lower-grid { display: grid; grid-template-columns: 0.85fr 1.15fr; gap: 20px; }
  .lower-grid > .roadmap-card:only-child { grid-column: 1 / -1; }
  .evidence-card, .roadmap-card { padding: 25px; }
  .evidence-card p { color: #96938b; line-height: 1.6; margin: 12px 0 20px; }
  .secondary-button { padding: 11px 16px; background: #24221e; border: 1px solid #36332d; color: #ddd9d1; }
  .roadmap { list-style: none; padding: 0; margin: 18px 0 0; display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
  .roadmap li { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 9px 10px; border-radius: 10px; color: #75726b; }
  .roadmap li.active { background: rgba(67,199,106,0.08); color: #d9d6cf; }
  .roadmap li.done { color: #96caa4; }
  .roadmap-index { width: 24px; height: 24px; flex: 0 0 24px; display: grid; place-items: center; border-radius: 50%; background: #25241f; font-size: 0.7rem; font-weight: 900; }
  .roadmap li.active .roadmap-index, .roadmap li.done .roadmap-index { background: #18341f; color: #53d278; }
  .roadmap li > span:nth-child(2) { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .roadmap strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.8rem; }
  .roadmap small { color: #5e5b55; font-size: 0.68rem; text-transform: capitalize; }
  .lock-mark { margin-left: auto; color: #4d5943; font-size: 0.55rem; }
  .roadmap-toggle { margin: 13px 0 0; padding: 4px 0; border: none; background: none; color: #8f8c84; font: inherit; font-size: 0.76rem; font-weight: 800; cursor: pointer; }
  .roadmap-toggle:hover { color: #d4d1ca; }
  .empty-card { max-width: 620px; margin: 8vh auto; padding: 38px; text-align: center; }
  .empty-card h1 { font-size: 2rem; margin: 9px 0 10px; }
  .empty-card p { color: #99968f; line-height: 1.6; margin: 0 0 22px; }
  .complete-card p { color: #aaa79f; line-height: 1.6; }

  @media (max-width: 760px) {
    .page { padding: 28px 16px 60px; overflow-x: hidden; }
    .plan-header { align-items: flex-start; gap: 18px; }
    .progress-ring { width: 82px; height: 82px; flex-basis: 82px; }
    .progress-ring::before { width: 66px; height: 66px; }
    .progress-ring strong { font-size: 1.35rem; }
    .progress-ring span { font-size: 0.62rem; }
    .today-card { padding: 22px 18px; }
    .proof-strip { grid-template-columns: 1fr 1fr; }
    .proof-strip div:nth-child(odd) { border-left: 0; }
    .proof-strip div:nth-child(n + 3) { border-top: 1px solid #292823; }
    .prescription, .lower-grid { grid-template-columns: 1fr; }
    .unlock-box { align-items: flex-start; flex-direction: column; }
    .save-plan { align-items: flex-start; flex-direction: column; gap: 10px; }
    .checkout-welcome { align-items: flex-start; flex-direction: column; gap: 4px; }
  }
  @media (max-width: 430px) {
    .plan-header h1 { font-size: 2rem; }
    .plan-header p { font-size: 0.94rem; }
    .roadmap { grid-template-columns: 1fr; }
  }
</style>
