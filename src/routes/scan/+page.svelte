<script lang="ts">
  // "How many won endgames did you throw away?": the free scan of a public
  // Lichess or Chess.com account. It runs in the visitor's own browser with
  // the same scanner Premium uses, so the count here is exactly what Premium
  // turns into replay rounds. Progress is cached, so signing up and
  // saving on the profile reuses this work automatically.
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { track } from '$lib/analytics';
  import { countStep, countStepOnce } from '$lib/funnelCount';
  import { currentUser, setAuthReturnPath, showSignInModal } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import { USERNAME_RE, type PackSpeed } from '$lib/import';
  import { findSlips, ScanError, type FoundSlips, type ScanStage } from '$lib/myGames/client';
  import { savedScanIncomplete, unfinishedScan } from '$lib/myGames/scanCache';
  import { CATEGORY_LABEL, type EndgameCategory } from '$lib/endgame/categories';

  // The same time controls the profile scan uses, so its cached progress
  // carries over when they sign up.
  const SPEEDS: PackSpeed[] = ['blitz', 'rapid'];
  // A visitor won't wait minutes: check what fits in a minute and say so.
  // Whatever is left stays cached for the profile / Premium scan to finish.
  const FREE_SCAN_BUDGET_MS = 60_000;
  const ERRORS: Record<ScanError['code'], string> = {
    user_not_found: 'We couldn’t find that account. Check the spelling and the site.',
    rate_limited: 'Too many scans from here just now. Try again in a few minutes.',
    fetch_failed: 'We couldn’t reach the site to fetch your games. Try again in a moment.',
    save_failed: 'Something went wrong. Try again.',
    premium_required: 'Something went wrong. Try again.',
  };

  let platform: 'lichess' | 'chesscom' = 'lichess';
  let username = '';
  let scanning = false;
  let stage: ScanStage = 'games';
  let done = 0;
  let total = 0;
  let foundSoFar = 0;
  let error = '';
  let result: (FoundSlips & { username: string; platform: 'lichess' | 'chesscom' }) | null = null;

  $: pct = stage === 'scan' && total ? Math.round((done / total) * 100) : 4;
  $: stageLabel = stage === 'games' ? 'Fetching your recent games…' : `Checking your endgames… ${done} / ${total}`;
  $: slips = result?.found.length ?? 0;
  $: slipsLabel = `${slips} ${slips === 1 ? 'position' : 'positions'}`;
  $: worst = result?.found[0] ?? null;
  $: categories = result ? countCategories(result.found.map((slip) => slip.meta.category)) : [];
  $: gamesLabel = result?.gamesPulled ? `your last ${result.gamesPulled} blitz and rapid games` : 'your recent blitz and rapid games';
  $: premiumHref = `/pricing?from=scan&wins=${slips}`;
  $: partial = !!result && result.checked < result.endgames;
  $: checkedLabel = result ? (partial ? `the ${result.checked} of your ${result.endgames} endgames we had time to check` : `your ${result.endgames} ${result.endgames === 1 ? 'endgame' : 'endgames'}`) : '';

  function countCategories(list: EndgameCategory[]): { label: string; count: number }[] {
    const counts = new Map<EndgameCategory, number>();
    for (const category of list) counts.set(category, (counts.get(category) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([category, count]) => ({ label: CATEGORY_LABEL[category], count }));
  }

  /** A scan that was left part-way: its progress is saved, so offer to finish it. */
  let resumable: string | null = null;

  onMount(() => {
    const params = new URLSearchParams(location.search);
    const requestedUsername = params.get('username')?.trim();
    const requestedPlatform = params.get('platform');
    const pending = unfinishedScan();
    if (!requestedUsername && pending && savedScanIncomplete() && SPEEDS.every((speed) => pending.speeds.includes(speed)) && pending.speeds.length === SPEEDS.length) {
      platform = pending.platform === 'chesscom' ? 'chesscom' : 'lichess';
      username = pending.username;
      resumable = pending.username;
    }
    if (requestedUsername) username = requestedUsername;
    if (requestedPlatform === 'lichess' || requestedPlatform === 'chesscom') platform = requestedPlatform;
    countStepOnce('scan_page_viewed');
    track('scan_page_viewed', {});
  });

  async function scan() {
    const name = username.trim();
    if (!USERNAME_RE.test(name)) { error = 'That doesn’t look like a username.'; return; }
    error = '';
    scanning = true;
    stage = 'games';
    foundSoFar = 0;
    track('game_scan_started', { from: 'scan_page', platform });
    try {
      const found = await findSlips(
        { platform, username: name, speeds: SPEEDS },
        (s, d = 0, t = 0) => { stage = s; done = d; total = t; },
        { timeBudgetMs: FREE_SCAN_BUDGET_MS, onFound: (count) => { foundSoFar = count; } },
      );
      result = { ...found, username: name, platform };
      countStep('scan_completed');
      track('game_scan_completed', { from: 'scan_page', platform, slips: found.found.length, endgames: found.endgames, checked: found.checked, games: found.gamesPulled });
    } catch (e) {
      error = e instanceof ScanError ? ERRORS[e.code] : 'The scan didn’t work. Check your connection and try again.';
    } finally {
      scanning = false;
    }
  }

  function premiumClicked() {
    countStep('scan_premium_clicked');
    track('scan_premium_clicked', { slips });
  }

  function freeAccount() {
    countStep('scan_signup_clicked');
    track('scan_signup_clicked', { slips });
    setAuthReturnPath('/profile#your-games');
    showSignInModal('free-sample');
  }

  function again() {
    result = null;
    track('scan_again_clicked', {});
  }

  const sideToMove = (fen: string) => (fen.split(' ')[1] === 'b' ? 'black' : 'white');
</script>

<svelte:head>
  <title>Find the endgames you threw away — ConvertChess</title>
  <meta name="description" content="Free: scan your Lichess or Chess.com games for winning and drawable endgames that slipped. See the move you played next to the move that kept the result." />
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="scan-page">
  {#if !result}
    <p class="eyebrow">Free game scan</p>
    <h1>How many endgames did you throw away?</h1>
    <p class="sub">Enter your Lichess or Chess.com username. We check your recent blitz and rapid games for winning or drawable positions that slipped — even in games you recovered and won.</p>

    <section class="card">
      {#if scanning}
        <div class="progress" aria-live="polite">
          <div class="bar"><span style="width: {pct}%"></span></div>
          <p>{stageLabel}</p>
          {#if stage === 'scan'}<p class="so-far" class:hit={foundSoFar > 0}>Mistakes found so far: <b>{foundSoFar}</b></p>{/if}
          <p class="note">About a minute. If you leave, it picks up where it stopped when you come back.</p>
        </div>
      {:else}
        <form on:submit|preventDefault={scan}>
          <div class="sites" role="radiogroup" aria-label="Chess site">
            <button type="button" role="radio" aria-checked={platform === 'lichess'} class:on={platform === 'lichess'} on:click={() => (platform = 'lichess')}>Lichess</button>
            <button type="button" role="radio" aria-checked={platform === 'chesscom'} class:on={platform === 'chesscom'} on:click={() => (platform = 'chesscom')}>Chess.com</button>
          </div>
          <input bind:value={username} placeholder="Your username" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your username" />
          <button class="go" type="submit" disabled={!username.trim()}>{resumable && username.trim().toLowerCase() === resumable.toLowerCase() ? 'Finish my scan →' : 'Scan my games →'}</button>
          {#if resumable && username.trim().toLowerCase() === resumable.toLowerCase()}<p class="note">Your scan of {resumable} stopped part-way. It carries on from there.</p>{/if}
          {#if error}<p class="error" role="alert">{error}</p>{/if}
          <p class="note">Free · only public games are read · no password</p>
        </form>
      {/if}
    </section>

    <ul class="facts">
      <li><strong>Your own mistakes.</strong> Every one is a position you reached in a real game.</li>
      <li><strong>Public games only.</strong> No password, and nothing is posted to your account.</li>
      <li><strong>No account needed</strong> to see what it finds.</li>
    </ul>

    <p class="alt">No online account? <a href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'scan_page', retake: false })}>Take the 10-position endgame rating test instead →</a></p>
  {:else if slips > 0}
    <p class="eyebrow">{result.username} · {result.platform === 'chesscom' ? 'Chess.com' : 'Lichess'}</p>
    <h1>We found {slipsLabel} to win back.</h1>
    <p class="sub">From {checkedLabel} in {gamesLabel}: positions where a clear win or verified hold slipped away.{partial ? ' There may be more.' : ''}</p>

    {#if categories.length}
      <ul class="cats" aria-label="Where they slipped">
        {#each categories as cat (cat.label)}<li>{cat.label} <b>×{cat.count}</b></li>{/each}
      </ul>
    {/if}

    {#if worst}
      <section class="worst">
        <div class="board">
          <MiniBoard fen={worst.fen} orientation={sideToMove(worst.fen)} size={300} />
          <p class="caption"><strong>{sideToMove(worst.fen) === 'white' ? 'White' : 'Black'} to move</strong>{worst.meta.opponent ? ` · vs ${worst.meta.opponent}` : ''}</p>
        </div>
        <div class="worst-copy">
          <p class="eyebrow">The one that cost you most</p>
          {#if worst.meta.playedSan}
            <h2>{worst.meta.playedSan} let it go</h2>
            <p>{worst.kind === 'hold' ? (worst.meta.verdictSource === 'engine' ? 'A deeper engine check found this holdable' : 'This was a tablebase-proven draw') : 'You were winning here'}{worst.meta.originalResult === 'loss' ? ' and went on to lose' : worst.meta.originalResult === 'win' ? ', then recovered and won' : ''}.{worst.meta.bestLineSan?.length ? ` The better line starts ${worst.meta.bestLineSan.join(' ')}.` : worst.meta.bestSan ? ` ${worst.meta.bestSan} kept it.` : ''}</p>
          {:else}
            <h2>{worst.kind === 'hold' ? 'This was drawable' : 'This was winning'}</h2>
            <p>{worst.kind === 'hold' ? (worst.meta.verdictSource === 'engine' ? 'A deeper engine check found this position holdable' : 'The tablebase proves this position was a draw') : 'You were winning here'}{worst.meta.originalResult === 'loss' ? ' and went on to lose' : worst.meta.originalResult === 'win' ? ', then recovered and won' : ''}.</p>
          {/if}
          {#if worst.meta.gameUrl}<a href={worst.meta.gameUrl} rel="noopener noreferrer" target="_blank">Open the game →</a>{/if}
        </div>
      </section>
    {/if}

    <!-- Show the no-card account ask at peak intent; Premium remains the
         training offer, not the only way forward. -->
    <section class="offer">
      {#if $currentUser && $isPremium}
        <h2>Win them back.</h2>
        <p>Add them to your training and each one comes back as a round against the engine.</p>
        <a class="primary" href="/profile#your-games">Add them to my training →</a>
      {:else if !$currentUser}
        <p class="eyebrow">Free account · no card</p>
        <h2>Save what the scan found.</h2>
        <p>Keep the full report and train 3 positions from your own games each day. Your Elo and progress follow you across devices.</p>
        <button type="button" class="primary" on:click={freeAccount}>Save my scan free →</button>
        <p class="alt-line"><a href={premiumHref} on:click={premiumClicked}>Or train every position with Premium · 7 days free →</a></p>
      {:else}
        <p class="eyebrow">Premium</p>
        <h2>Win {slips === 1 ? 'it' : 'them'} back.</h2>
        <p>Replay {slips === 1 ? 'it' : 'each one'} from the moment it went wrong, against an engine that fights back, until you convert it. Then we rescan your games every 3 days so you can see whether you've stopped throwing them away.</p>
        <a class="primary" href={premiumHref} on:click={premiumClicked}>Win {slips === 1 ? 'it' : 'them'} back · 7 days free →</a>
        <p class="alt-line">Your free account keeps the full report and includes 3 training positions a day: <a href="/profile#your-games">open my report</a>.</p>
      {/if}
    </section>
    <button type="button" class="again" on:click={again}>Scan another account</button>
  {:else}
    <p class="eyebrow">{result.username} · {result.platform === 'chesscom' ? 'Chess.com' : 'Lichess'}</p>
    <h1>{result.endgames ? 'No clear endgame slips. Nice.' : 'Not enough endgames to check.'}</h1>
    <p class="sub">{result.endgames
      ? `We checked ${checkedLabel} from ${gamesLabel} and found no clear win or verified hold that slipped.`
      : `We didn't find endgames to check in ${gamesLabel}.`} The rating test shows which techniques you'd struggle with.</p>
    <a class="primary" href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'scan_none', retake: false })}>Find my endgame Elo →</a>
    <button type="button" class="again" on:click={again}>Scan another account</button>
  {/if}
</main>
<Footer />

<style>
  .scan-page { box-sizing: border-box; max-width: 620px; margin: 0 auto; padding: 44px 20px 56px; color: #eeeae3; font-family: Inter, sans-serif; text-align: center; }
  .eyebrow { margin: 0; color: #62db84; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h1 { margin: 10px 0 12px; font-size: clamp(2rem, 6vw, 2.9rem); line-height: 1.06; letter-spacing: -.04em; }
  h2 { margin: 6px 0 8px; font-size: clamp(1.4rem, 4vw, 1.9rem); letter-spacing: -.02em; }
  .sub { margin: 0 auto 24px; color: #aaa69e; line-height: 1.55; }
  .card { padding: 18px; border: 1px solid #302f2a; border-radius: 16px; background: #141310; text-align: left; }
  form { display: flex; flex-direction: column; gap: 8px; }
  .sites { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border: 1px solid #34322e; border-radius: 12px; background: #1d1c19; }
  .sites button { padding: 8px 10px; border: 0; border-radius: 8px; background: none; color: #918e87; font: inherit; font-size: .86rem; font-weight: 850; cursor: pointer; }
  .sites button.on { background: #62db84; color: #07150a; }
  input { box-sizing: border-box; width: 100%; padding: 12px 14px; border: 1px solid #39362f; border-radius: 11px; background: #11100d; color: #eeeae3; font: inherit; font-size: 1rem; }
  input:focus { outline: 2px solid #62db84; outline-offset: 1px; }
  .go, .primary { box-sizing: border-box; display: block; width: 100%; padding: 14px 16px; border: 0; border-radius: 12px; background: #62db84; color: #07150a; font: inherit; font-weight: 900; text-align: center; text-decoration: none; cursor: pointer; box-shadow: 0 4px 0 #2b7a45; }
  .go:disabled { opacity: .6; cursor: default; }
  .error { margin: 0; color: #ff8a8a; font-size: .86rem; }
  .note { margin: 0; color: #8f8b84; font-size: .8rem; text-align: center; }
  .progress { display: grid; gap: 10px; text-align: center; }
  .progress p { margin: 0; color: #d1cdc5; font-weight: 700; }
  .bar { height: 8px; overflow: hidden; border-radius: 999px; background: #24221e; }
  .bar span { display: block; height: 100%; background: #62db84; transition: width .3s ease; }
  .so-far { color: #aaa69e !important; font-weight: 700; }
  .so-far b { color: #eeeae3; }
  .so-far.hit b { color: #ff9a8a; }
  .facts { display: grid; gap: 10px; margin: 24px 0 0; padding: 0; list-style: none; text-align: left; }
  .facts li { color: #aaa69e; font-size: .92rem; line-height: 1.5; }
  .facts strong { color: #eeeae3; }
  .alt { margin: 26px 0 0; color: #8f8b84; font-size: .9rem; }
  .alt a { color: #72e992; font-weight: 800; text-decoration: none; }
  .cats { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 0 0 22px; padding: 0; list-style: none; }
  .cats li { padding: 6px 12px; border: 1px solid #34322e; border-radius: 999px; background: #171612; color: #d1cdc5; font-size: .85rem; font-weight: 700; }
  .cats b { color: #ff9a8a; }
  .worst { display: grid; grid-template-columns: minmax(200px, 300px) 1fr; gap: 22px; align-items: center; padding: 20px; border: 1px solid #302f2a; border-radius: 16px; background: #141310; text-align: left; }
  .board :global(.mini-board) { width: 100% !important; height: auto !important; aspect-ratio: 1; }
  .caption { margin: 8px 0 0; color: #c4dec8; font-size: .84rem; text-align: center; }
  .worst-copy p { color: #aaa69e; line-height: 1.55; }
  .worst-copy a { color: #72e992; font-weight: 800; text-decoration: none; }
  .offer { margin-top: 22px; padding: 22px; border: 1px solid #326a40; border-radius: 16px; background: #111a13; }
  .offer p { color: #aaa69e; line-height: 1.55; }
  .alt-line { margin: 12px 0 0; font-size: .86rem; }
  .alt-line a { padding: 0; border: 0; background: none; color: #72e992; font: inherit; font-weight: 800; text-decoration: none; cursor: pointer; }
  .again { margin-top: 18px; padding: 6px 10px; border: 0; background: none; color: #8f8b84; font: inherit; font-size: .86rem; font-weight: 700; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
  @media (max-width: 600px) {
    .scan-page { padding-top: 28px; }
    .worst { grid-template-columns: 1fr; }
    .board { max-width: 320px; margin: 0 auto; }
  }
</style>
