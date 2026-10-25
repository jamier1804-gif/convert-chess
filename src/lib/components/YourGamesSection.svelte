<script lang="ts">
  // Profile section: link a Lichess or Chess.com account so endgames the
  // player let slip turn up as rounds in Convert It and Hold the Draw.
  // The complete report is free. Free accounts can train three report
  // positions per day; Premium trains everything and rescans more often.
  import { onMount } from 'svelte';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import { isPremium, tierState } from '$lib/stores/tier';
  import { track } from '$lib/analytics';
  import { authedFetch } from '$lib/authedFetch';
  import SpeedIcon from '$lib/components/SpeedIcon.svelte';
  import { PACK_SPEEDS, USERNAME_RE, type PackSpeed } from '$lib/import';
  import { describeAgo, positionState } from '$lib/myGames/build';
  import { disconnectGames, fetchMyGamesState, rescanDue, scanMyGames, ScanError, type ScanStage } from '$lib/myGames/client';
  import { unfinishedScan } from '$lib/myGames/scanCache';
  import { AUTO_RESCAN_DAYS, FREE_RESCAN_DAYS, type MyGames } from '$lib/myGames/types';

  let loaded = false;
  let games: MyGames | null = null;
  let canScan = false;
  let savedReports: Array<{ id: string; username: string; platform: 'lichess' | 'chesscom'; missedWins: number }> = [];

  let platform: 'lichess' | 'chesscom' = 'lichess';
  let username = '';
  let speeds: PackSpeed[] = ['blitz', 'rapid'];
  let formError = '';

  let scanning = false;
  let stage: ScanStage = 'games';
  let scanDone = 0;
  let scanTotal = 0;
  /** What the last scan found, shown once it finishes. */
  let lastScan: { found: number; endgames: number } | null = null;
  let confirmDisconnect = false;
  let cachedAccount: { platform: 'lichess' | 'chesscom'; username: string; speeds: PackSpeed[] } | null = null;

  async function load() {
    const state = await fetchMyGamesState();
    games = state.games;
    canScan = state.canScan;
    const res = await authedFetch('/api/public-scan/save', { cache: 'no-store' }).catch(() => null);
    if (res?.ok) {
      const payload = await res.json();
      savedReports = Array.isArray(payload.reports) ? payload.reports : [];
    }
    loaded = true;
  }

  // Due for the automatic rescan: run it here, in view, rather than in the
  // background (the homepage does that one).
  let autoChecked = false;
  $: if (loaded && !autoChecked && !scanning && games?.account && premium && canScan) {
    autoChecked = true;
    if (rescanDue(games)) void scan(games.account);
  }
  // A visitor who created an account from the public result should not have
  // to press Scan a second time. Reuse the cached engine work and save it.
  let cachedSaveStarted = false;
  $: if (loaded && !cachedSaveStarted && !scanning && !games && canScan && cachedAccount) {
    cachedSaveStarted = true;
    void scan(cachedAccount);
  }
  $: nextScanIn = games
    ? Math.max(0, Math.ceil((Date.parse(games.scannedAt) + (premium ? AUTO_RESCAN_DAYS : FREE_RESCAN_DAYS) * 86_400_000 - Date.now()) / 86_400_000))
    : 0;
  // Whether to show Premium content: guests and free accounts get the pitch.
  $: premium = !!$currentUser && $isPremium;
  $: tierKnown = !$currentUser || $tierState.loaded;

  let loadedFor: string | null = null;
  $: if ($currentUser && loadedFor !== $currentUser.id) {
    loadedFor = $currentUser.id;
    void load();
  }

  onMount(() => {
    // A scan cut short last time: offer the same account again.
    const unfinished = unfinishedScan();
    if (unfinished) {
      platform = unfinished.platform === 'chesscom' ? 'chesscom' : 'lichess';
      username = unfinished.username;
      const saved = PACK_SPEEDS.filter((s) => unfinished.speeds.includes(s));
      if (saved.length) speeds = saved;
      cachedAccount = { platform, username, speeds: saved.length ? saved : speeds };
    }
  });

  $: reportPositions = games?.reportPositions ?? [];
  $: todayIds = new Set(games?.positions.map((position) => position.id) ?? []);
  $: convertCount = reportPositions.filter((p) => p.kind === 'convert').length;
  $: holdCount = reportPositions.filter((p) => p.kind === 'hold').length;
  $: beatenCount = reportPositions.filter((p) => positionState(games?.results[p.id]) === 'beaten').length;
  $: openOf = (kind: 'convert' | 'hold') =>
    reportPositions.filter((p) => p.kind === kind && positionState(games?.results[p.id]) !== 'beaten').length;
  $: countLine = [
    openOf('convert') ? `${openOf('convert')} to win back` : '',
    openOf('hold') ? `${openOf('hold')} to hold` : '',
    beatenCount ? `${beatenCount} beaten` : '',
  ].filter(Boolean).join(' · ');
  $: stageLabel = stage === 'games'
    ? 'Fetching your recent games…'
    : stage === 'scan'
      ? `Checking your endgames… ${scanDone} / ${scanTotal}`
      : 'Saving…';
  $: scanPct = stage === 'scan' && scanTotal ? Math.round((scanDone / scanTotal) * 100) : stage === 'save' ? 100 : 4;

  function titleCase(value: string): string {
    return value ? value[0].toUpperCase() + value.slice(1) : value;
  }

  function toggleSpeed(speed: PackSpeed) {
    speeds = speeds.includes(speed) ? speeds.filter((s) => s !== speed) : [...speeds, speed];
  }

  const ERRORS: Record<ScanError['code'], string> = {
    user_not_found: 'We couldn’t find that account. Check the spelling and the site.',
    rate_limited: 'Too many scans just now. Try again in a few minutes.',
    fetch_failed: 'We couldn’t reach the site to fetch your games. Try again in a moment.',
    save_failed: 'The scan finished but couldn’t be saved. Try again.',
    premium_required: 'Scanning your games is part of Premium.',
  };

  async function scan(account = { platform, username: username.trim(), speeds }) {
    if (!$currentUser) { showSignInModal(); return; }
    if (!USERNAME_RE.test(account.username)) { formError = 'That doesn’t look like a username.'; return; }
    if (!account.speeds.length) { formError = 'Pick at least one time control.'; return; }
    formError = '';
    scanning = true;
    lastScan = null;
    stage = 'games';
    track('my_games_scan_started', { platform: account.platform, rescan: !!games });
    try {
      const result = await scanMyGames(
        { platform: account.platform, username: account.username, speeds: PACK_SPEEDS.filter((s) => account.speeds.includes(s)) },
        games,
        (s, done = 0, total = 0) => { stage = s; scanDone = done; scanTotal = total; },
      );
      lastScan = { found: result.found, endgames: result.endgames };
      track('my_games_scan_finished', { found: result.found, endgames: result.endgames });
      await load();
    } catch (e) {
      formError = e instanceof ScanError ? ERRORS[e.code] : 'Something went wrong during the scan. Try again.';
    } finally {
      scanning = false;
    }
  }

  async function disconnect() {
    confirmDisconnect = false;
    if (await disconnectGames()) {
      track('my_games_disconnected');
      games = null;
      lastScan = null;
    } else {
      formError = 'Couldn’t disconnect just now. Try again.';
    }
  }
</script>

<section class="yg card" id="your-games">
  <div class="yg-head">
    <span class="yg-kicker">Your games · {premium ? 'Premium training' : 'Full report free'}</span>
    <h2>Replay the endgames you let slip</h2>
  </div>

  {#if savedReports.length}
    <div class="yg-saved-scans">
      <strong>Your saved game {savedReports.length === 1 ? 'report' : 'reports'}</strong>
      {#each savedReports as report (report.id)}
        <a href={`/report/${report.id}`}>
          {report.username} · {report.missedWins} verified missed {report.missedWins === 1 ? 'win' : 'wins'} → 
        </a>
      {/each}
    </div>
  {/if}

  {#if !games || scanning || !premium}
    <div class="yg-why">
      <p>Every endgame you threw away is a lesson you already paid for.</p>
      <p>Connect your account and we’ll find the endgames where you were winning, or holding a draw, and let it go.</p>
      <p>Each one comes back as a round in Convert It or Hold the Draw, starting from the moment it went wrong, against an engine that defends like your opponent should have.</p>
      <p>Beat it and it’s gone. Slip again and it comes back the next day.</p>
      <p>{premium ? `We rescan your games every ${AUTO_RESCAN_DAYS} days, so it’s always your latest mistakes.` : `Your full report is free. Train 3 positions a day, or use Premium for unlimited training and automatic rescans.`}</p>
    </div>
  {/if}

  {#if scanning}
    <div class="yg-progress" aria-live="polite">
      <div class="yg-bar"><span style="width: {scanPct}%"></span></div>
      <p>{stageLabel}</p>
      <p class="yg-note">Takes about a minute. If you leave, the scan picks up where it stopped next time.</p>
    </div>
  {:else if !tierKnown || ($currentUser && !loaded)}
    <div class="yg-loading" aria-label="Loading your games"></div>
  {:else if !games && !canScan}
    <a class="yg-submit yg-cta" href="/pricing" on:click={() => track('my_games_upgrade_clicked')}>Start your 7-day free trial →</a>
    <p class="yg-note">Premium unlocks every position and automatic rescans. No payment today; cancel before the trial ends.</p>
  {:else if !games}
      <form class="yg-form" on:submit|preventDefault={() => scan()}>
        <div class="yg-row">
          <div class="yg-seg" role="radiogroup" aria-label="Site">
            <button type="button" class:active={platform === 'lichess'} on:click={() => (platform = 'lichess')}>Lichess</button>
            <button type="button" class:active={platform === 'chesscom'} on:click={() => (platform = 'chesscom')}>Chess.com</button>
          </div>
          <input
            class="yg-input"
            type="text"
            aria-label={`${platform === 'lichess' ? 'Lichess' : 'Chess.com'} username`}
            placeholder="Your username"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            bind:value={username}
          />
        </div>
        <div class="yg-row">
          {#each PACK_SPEEDS as speed}
            <label class="yg-speed">
              <input type="checkbox" checked={speeds.includes(speed)} on:change={() => toggleSpeed(speed)} />
              <span class="speed-checkbox" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="m3.2 8.2 3 3 6.6-6.7" /></svg></span>
              <SpeedIcon {speed} />
              <span>{speed[0].toUpperCase() + speed.slice(1)}</span>
            </label>
          {/each}
          <button class="yg-submit" type="submit">Find my endgames →</button>
        </div>
        <p class="yg-note">Public games only. No password, and nothing is ever posted to your account.</p>
      </form>
  {:else}
    <div class="yg-linked">
      <div class="yg-account">
        <div class="yg-account-main">
          <span class="yg-connected-dot" aria-hidden="true"></span>
          <div>
            <strong>{games.account?.username}</strong>
            <span>
              {games.account?.platform === 'chesscom' ? 'Chess.com' : 'Lichess'}
              {#if games.account?.speeds.length} · {games.account.speeds.map(titleCase).join(' + ')}{/if}
            </span>
          </div>
        </div>
        <div class="yg-scan-times">
          <span>Scanned {describeAgo(games.scannedAt)}</span>
          <span>Next scan {nextScanIn <= 1 ? 'tomorrow' : `in ${nextScanIn} days`}</span>
        </div>
      </div>

      {#if lastScan}
        <p class="yg-result">
          {#if lastScan.found}
            Found {lastScan.found} {lastScan.found === 1 ? 'position' : 'positions'} to win back, from {lastScan.endgames} endgames checked.
          {:else if lastScan.endgames}
            Checked {lastScan.endgames} endgames and found no clear win or verified hold that slipped.
          {:else}
            No endgames in your recent games. Play a few more and rescan.
          {/if}
        </p>
      {/if}

      {#if reportPositions.length}
        {#if !premium && games.positions[0]}
          <a class="yg-submit yg-cta" href={games.positions[0].kind === 'convert' ? '/convert-it' : '/hold-the-draw'} on:click={() => track('my_games_free_training_started', { kind: games?.positions[0]?.kind, remaining: games?.trainingAllowance.remaining })}>Train my next position →</a>
          <p class="yg-note">{games.trainingAllowance.remaining} of {games.trainingAllowance.limit} free training positions left today.</p>
        {:else if !premium}
          <p class="yg-limit"><strong>Today’s training complete.</strong> Your full report stays visible below; 3 more positions unlock tomorrow.</p>
        {/if}
        <div class="yg-summary">
          <strong>{countLine}</strong>
          <span>
            {premium ? 'All available in training' : 'Every position and move comparison is free to review'}
          </span>
        </div>
        <ul class="yg-list">
          {#each reportPositions as p (p.id)}
            {@const state = positionState(games.results[p.id])}
            <li>
                <span class="yg-kind" class:hold={p.kind === 'hold'} title={p.kind === 'hold' && p.meta.verdictSource === 'engine' ? 'Verified by a deeper engine search' : undefined}>{p.kind === 'convert' ? 'Win' : 'Hold'}</span>
              <span class="yg-src">
                <strong>{p.meta.opponent ? `vs ${p.meta.opponent}` : 'Imported game'}</strong>
                <span>
                  {#if p.meta.speed}{titleCase(p.meta.speed)}{/if}
                  {#if p.meta.speed && p.meta.playedAt}<span aria-hidden="true"> · </span>{/if}
                  {#if p.meta.playedAt}{describeAgo(p.meta.playedAt)}{/if}
                  {#if p.meta.gameUrl}
                    <span aria-hidden="true"> · </span><a href={p.meta.gameUrl} target="_blank" rel="noopener noreferrer">View original ↗</a>
                  {/if}
                </span>
                {#if p.meta.playedSan || p.meta.bestSan}
                  <span class="yg-line"><b>You played {p.meta.playedSan ?? '—'}</b><i aria-hidden="true">→</i><b>{p.meta.bestLineSan?.length ? `Better line: ${p.meta.bestLineSan.join(' ')}` : `Better move: ${p.meta.bestSan ?? 'engine recommendation'}`}</b></span>
                {/if}
              </span>
              <span class="yg-state {state}"><i aria-hidden="true"></i>{state === 'beaten' ? 'Beaten' : premium ? (state === 'resting' ? 'Back tomorrow' : 'Ready') : todayIds.has(p.id) ? 'Ready today' : 'Report'}</span>
            </li>
          {/each}
        </ul>
        {#if !premium}
          <div class="yg-upgrade">
            <strong>Your report is free. Premium is the training upgrade.</strong>
            <p>Train every position now and automatically check your latest games every {AUTO_RESCAN_DAYS} days.</p>
            <a href="/pricing?from=game_report" on:click={() => track('my_games_upgrade_clicked', { source: 'game_report', report_count: reportPositions.length })}>Train my full report — try 7 days free →</a>
            <small>No payment today. Cancel anytime before the trial ends.</small>
          </div>
        {/if}
      {:else if !lastScan}
        <p class="yg-summary">Nothing to replay right now. Rescan after you’ve played some more games.</p>
      {/if}

      <div class="yg-actions">
        {#if premium || canScan}<button class="yg-secondary" on:click={() => games?.account && scan(games.account)}>Scan again</button>{/if}
        {#if confirmDisconnect}
          <span class="yg-confirm">
            Remove the account and its positions?
            <button class="yg-link danger" on:click={disconnect}>Remove</button>
            <button class="yg-link" on:click={() => (confirmDisconnect = false)}>Keep</button>
          </span>
        {:else}
          <button class="yg-link" on:click={() => (confirmDisconnect = true)}>Disconnect account</button>
        {/if}
      </div>
    </div>
  {/if}

  {#if formError}<p class="yg-error">{formError}</p>{/if}
</section>

<style>
  .yg {
    background: #0d0d0c;
    border: 1px solid #1e1e1c;
    border-radius: 20px;
    padding: 32px;
  }
  .yg-kicker {
    display: block;
    margin-bottom: 4px;
    color: #65f58c;
    font-size: 0.66rem;
    font-weight: 900;
    letter-spacing: 0.13em;
    text-transform: uppercase;
  }
  .yg-head h2 { margin: 0; color: #fff; font-size: 1.4rem; font-weight: 900; letter-spacing: -0.4px; }
  .yg-why { margin-top: 14px; max-width: 640px; }
  .yg-why p { margin: 0 0 8px; color: #c9c5bc; font-size: 0.92rem; line-height: 1.5; }

  .yg-saved-scans { display: grid; gap: 8px; margin-top: 18px; padding: 14px; background: #152118; border: 1px solid #315a39; border-radius: 12px; color: #e3f6e7; font-size: .9rem; }
  .yg-saved-scans a { color: #72f495; text-decoration: underline; text-underline-offset: 3px; }
  .yg-form { margin-top: 18px; }
  .yg-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; }
  .yg-row + .yg-row { margin-top: 12px; }
  .yg-seg { display: inline-flex; background: #1a1917; border: 1px solid #2a2928; border-radius: 10px; padding: 3px; }
  .yg-seg button {
    border: none; background: none; color: #9a978f; font: inherit; font-size: 0.85rem; font-weight: 800;
    padding: 7px 12px; border-radius: 8px; cursor: pointer;
  }
  .yg-seg button.active { background: #2c2a26; color: #f2f0ec; }
  .yg-input {
    flex: 1 1 180px; min-width: 0; padding: 10px 12px; border-radius: 10px; border: 1px solid #2a2928;
    background: #1a1917; color: #f2f0ec; font: inherit; font-size: 0.95rem;
  }
  .yg-input:focus { outline: none; border-color: #44cc44; }
  .yg-speed { display: flex; align-items: center; gap: 7px; color: #d8d5cd; font-size: 0.9rem; cursor: pointer; }
  .yg-speed input {
    position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden;
    clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; border: 0;
  }
  .speed-checkbox {
    width: 17px; height: 17px; flex: 0 0 17px; display: grid; place-items: center;
    border: 1px solid #4a4842; border-radius: 5px; background: #11110f;
    transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
  }
  .speed-checkbox svg {
    width: 13px; height: 13px; fill: none; stroke: #72f495; stroke-width: 2.2; stroke-linecap: round;
    stroke-linejoin: round; opacity: 0; transform: scale(0.65); transition: opacity 0.15s ease, transform 0.15s ease;
  }
  .yg-speed input:checked + .speed-checkbox {
    border-color: #65f58c; background: rgba(68, 204, 68, 0.1);
    box-shadow: inset 0 0 7px rgba(68, 204, 68, 0.1), 0 0 7px rgba(68, 204, 68, 0.48);
  }
  .yg-speed input:checked + .speed-checkbox svg { opacity: 1; transform: scale(1); }
  .yg-speed input:focus-visible + .speed-checkbox { outline: 2px solid #65f58c; outline-offset: 2px; }

  .yg-submit {
    margin-left: auto; padding: 10px 16px; border: 1px solid #65f58c; border-radius: 10px; background: #57e07c;
    color: #071009; font: inherit; font-size: 0.9rem; font-weight: 850; cursor: pointer;
  }
  .yg > .yg-submit { margin: 18px 0 0; }
  .yg-cta { display: inline-block; text-decoration: none; }
  .yg-submit:hover { background: #72f495; }
  .yg-note { margin: 12px 0 0; color: #77746d; font-size: 0.78rem; line-height: 1.4; }
  .yg-error { margin: 12px 0 0; color: #f87171; font-size: 0.85rem; }

  .yg-progress { margin-top: 18px; }
  .yg-progress p { margin: 10px 0 0; color: #d8d5cd; font-size: 0.88rem; }
  .yg-bar { height: 8px; border-radius: 999px; background: #1f1e1b; overflow: hidden; }
  .yg-bar span { display: block; height: 100%; background: #57e07c; transition: width 0.3s ease; }
  .yg-loading { margin-top: 18px; height: 60px; border-radius: 12px; background: #161513; }

  .yg-linked { margin-top: 18px; }
  .yg-account {
    display: flex; justify-content: space-between; align-items: center; gap: 20px;
    padding: 13px 14px; border: 1px solid #24231f; border-radius: 12px; background: #121210;
  }
  .yg-account-main { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .yg-account-main div { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; min-width: 0; }
  .yg-account-main strong { color: #f2f0ec; font-size: 0.9rem; }
  .yg-account-main span:not(.yg-connected-dot) { color: #817e77; font-size: 0.76rem; }
  .yg-connected-dot {
    width: 8px; height: 8px; flex: 0 0 8px; border-radius: 50%; background: #65f58c;
    box-shadow: 0 0 0 3px rgba(101, 245, 140, 0.1);
  }
  .yg-scan-times { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; flex: 0 0 auto; color: #77746d; font-size: 0.72rem; }
  .yg-result { margin: 12px 0 0; color: #72f495; font-size: 0.9rem; font-weight: 700; }
  .yg-summary {
    display: flex; justify-content: space-between; align-items: baseline; gap: 16px;
    margin: 18px 2px 0; color: #c9c5bc; font-size: 0.82rem; line-height: 1.4;
  }
  .yg-summary strong { color: #f2f0ec; font-size: 0.92rem; }
  .yg-summary > span { color: #77746d; }
  .yg-list { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .yg-list li {
    display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px;
    padding: 11px 12px; border-radius: 11px; background: #151412; border: 1px solid #22211e;
  }
  .yg-kind {
    flex: 0 0 auto; padding: 3px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 900;
    text-transform: uppercase; letter-spacing: 0.08em; color: #72f495; background: rgba(68, 204, 68, 0.1);
  }
  .yg-kind.hold { color: #7cc4ff; background: rgba(80, 160, 255, 0.1); }
  .yg-src { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .yg-src strong { overflow: hidden; color: #dedbd4; font-size: 0.84rem; font-weight: 750; text-overflow: ellipsis; white-space: nowrap; }
  .yg-src > span { color: #77746d; font-size: 0.73rem; }
  .yg-src > .yg-line { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 5px; color: #aaa69e; font-size: .76rem; }
  .yg-line b { color: #d8d5cd; font-weight: 750; }
  .yg-line b:last-child { color: #72f495; }
  .yg-line i { color: #69665f; font-style: normal; }
  .yg-src a { color: #9a978f; text-decoration: none; }
  .yg-src a:hover { color: #d8d5cd; text-decoration: underline; }
  .yg-state { display: inline-flex; align-items: center; gap: 6px; color: #9a978f; font-size: 0.73rem; font-weight: 750; }
  .yg-state i { width: 6px; height: 6px; border-radius: 50%; background: #65f58c; }
  .yg-state.resting i { background: #d4a84e; }
  .yg-state.beaten { color: #72f495; }
  .yg-state.beaten i { background: #65f58c; }
  .yg-limit { margin: 14px 0 0; padding: 12px 14px; border: 1px solid #3b3525; border-radius: 10px; background: #1b1810; color: #b8b2a5; font-size: .84rem; line-height: 1.5; }
  .yg-limit strong { color: #f0ca61; }

  .yg-actions {
    display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px;
    margin-top: 16px; padding-top: 16px; border-top: 1px solid #1d1c19;
  }
  .yg-upgrade { margin-top: 16px; padding: 16px; border: 1px solid #315a39; border-radius: 12px; background: #111a12; }
  .yg-upgrade strong { color: #f2f0ec; }
  .yg-upgrade p { margin: 5px 0 10px; color: #99958d; font-size: .85rem; }
  .yg-upgrade a { color: #72f495; font-weight: 850; text-decoration: none; }
  .yg-upgrade small { display: block; margin-top: 7px; color: #77746d; }
  .yg-secondary {
    padding: 9px 14px; border-radius: 10px; border: 1px solid #2f2e2a; background: #1a1917; color: #f2f0ec;
    font: inherit; font-size: 0.86rem; font-weight: 800; cursor: pointer; text-decoration: none;
  }
  .yg-secondary:hover { border-color: #44cc44; }
  .yg-link { border: none; background: none; padding: 0; color: #8f8c85; font: inherit; font-size: 0.84rem; cursor: pointer; text-decoration: underline; }
  .yg-link.danger { color: #f87171; }
  .yg-confirm { display: inline-flex; flex-wrap: wrap; gap: 10px; align-items: center; color: #c9c5bc; font-size: 0.84rem; }

  @media (max-width: 640px) {
    .yg { padding: 20px; }
    .yg-submit { margin-left: 0; width: 100%; }
    .yg-account { align-items: flex-start; flex-direction: column; gap: 10px; }
    .yg-scan-times { align-items: flex-start; }
    .yg-summary { align-items: flex-start; flex-direction: column; gap: 3px; }
    .yg-list li { grid-template-columns: auto minmax(0, 1fr); }
    .yg-state { grid-column: 2; }
  }
</style>
