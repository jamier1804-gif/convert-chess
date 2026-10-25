<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { CATEGORY_LABEL } from '$lib/endgame/categories';
  import { TRAINING_BY_CATEGORY } from '$lib/publicScan/catalog';
  import { SITE_URL } from '$lib/siteUrl';
  import { track } from '$lib/analytics';
  import type { PublicScanReport } from '$lib/publicScan/types';
  import { placementFor } from '$lib/exam';
  import { levelById } from '$lib/levels';
  import { onMount } from 'svelte';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { isPremium } from '$lib/stores/tier';
  import { countStep, countStepOnce } from '$lib/funnelCount';

  export let data: { report: PublicScanReport };

  // Placement: the scan only suggests where to start. Only an exam awards a level.
  $: placement = placementFor(data.report.breakdown, data.report.rating?.rating ?? null);
  $: suggested = levelById(placement.level ?? 0);
  $: ratingText = data.report.rating
    ? `${data.report.rating.rating}${data.report.rating.speed ? ` ${data.report.rating.speed}` : ''}`
    : null;
  const report = data.report;
  const reportUrl = `${SITE_URL}/report/${report.id}`;
  const shareText = `At least ${report.missedWins} verified missed ${report.missedWins === 1 ? 'win' : 'wins'} in my recent games — ConvertChess`;
  const wins = report.missedWins;
  // Only where wins actually slipped: "at least 0 not won" rows are noise.
  const slipped = report.breakdown.filter((row) => row.missed > 0);
  const winsLabel = `${wins} missed ${wins === 1 ? 'win' : 'wins'}`;
  const premiumHref = `/pricing?from=report&wins=${wins}`;
  const signupHref = `/onboarding?source=scan&report=${report.id}&platform=${report.platform}&username=${encodeURIComponent(report.username)}`;
  onMount(() => {
    countStepOnce('report_viewed');
    track('report_viewed', { wins, games: report.gamesScanned });
  });
  function premiumClicked() {
    countStep('report_premium_clicked');
    track('report_premium_clicked', { wins });
  }
  let copied = false;
  let shareFeedback = '';
  let showManualCopy = false;

  // Clipboard access may be absent on desktop, HTTP previews or restricted
  // browsers. The old selection-based copy path works in many of those cases.
  function legacyCopy(text: string): boolean {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    let success = false;
    try { success = document.execCommand('copy'); } catch { /* blocked */ }
    field.remove();
    return success;
  }

  async function copyLink(): Promise<boolean> {
    let success = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(reportUrl);
        success = true;
      }
    } catch { /* use the fallback */ }
    if (!success) success = legacyCopy(reportUrl);
    if (success) {
      copied = true;
      showManualCopy = false;
      shareFeedback = 'Report link copied. Paste it into a message or post.';
      track('report_shared', { method: 'copy_link' });
      setTimeout(() => { copied = false; }, 2200);
    } else {
      showManualCopy = true;
      shareFeedback = 'Automatic copying is blocked. Select the link below to copy it.';
    }
    return success;
  }

  async function share() {
    // Mobile browsers may offer a native share sheet; most desktop browsers
    // don't. Never leave the click silently doing nothing.
    if (typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare({ url: reportUrl }))) {
      try {
        await navigator.share({ title: shareText, text: shareText, url: reportUrl });
        shareFeedback = 'Report shared.';
        track('report_shared', { method: 'native' });
        return;
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') {
          shareFeedback = 'Share cancelled. Use Copy link if you prefer.';
          return;
        }
        // Unsupported or blocked share sheet -> reliably copy the URL.
      }
    }
    await copyLink();
  }
</script>

<svelte:head>
  <title>{report.username}'s missed endgames — ConvertChess</title>
  <meta name="description" content={`A verified scan of ${report.gamesScanned} recent public games for ${report.username}.`} />
  <meta property="og:title" content={shareText} />
  <meta property="og:description" content={`Verified from ${report.gamesScanned} recent public games. No estimates.`} />
  <meta property="og:image" content={`${SITE_URL}/report/${report.id}/og.png`} />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content={`ConvertChess verified endgame scan of ${report.username}: ${report.missedWins} missed wins in ${report.gamesScanned} recent games`} />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={shareText} />
  <meta name="twitter:description" content={`Verified from ${report.gamesScanned} recent public games.`} />
  <meta name="twitter:image" content={`${SITE_URL}/report/${report.id}/og.png`} />
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="report">
  <header>
    <p class="eyebrow">Verified public-game scan</p>
    <h1>{report.username}'s endgame report</h1>
    <p>We scanned {report.gamesScanned} recent {report.platform === 'chesscom' ? 'Chess.com' : 'Lichess'} games. Only exact tablebase-confirmed wins are counted. This is a conservative lower bound, not a full engine review of every position.</p>
    <div class="share"><button type="button" on:click={copyLink}>{copied ? 'Copied ✓' : 'Copy link'}</button><button type="button" on:click={share}>{copied ? 'Link copied ✓' : 'Share report'}</button></div>
    {#if shareFeedback}<p class="share-feedback" role="status" aria-live="polite">{shareFeedback}</p>{/if}
    <a class="own-scan" href="/scan" on:click={() => track('report_own_scan_clicked', {})}>Scan your own games, free →</a>
    {#if showManualCopy}<input class="manual-copy" type="text" readonly value={reportUrl} aria-label="Select and copy report URL" on:focus={(e) => e.currentTarget.select()} />{/if}
  </header>

  <section class="summary" aria-label="Scan summary">
    <article><strong>{report.winningEndgames}</strong><span>games where a win was mathematically proven</span></article>
    <article class:danger={report.missedWins > 0}><strong>{report.missedWins}</strong><span>of those games weren't won</span></article>
  </section>
  <p class="scan-method">How we know: a chess tablebase gives the exact win/draw/loss result when 7 or fewer pieces remain. We could verify {report.exactEndgamesChecked} such endgames from {report.gamesScanned} recent public games. Unverified positions aren't counted, so these are minimum figures.</p>

  {#if report.winningEndgames === 0}
    <section class="plain"><h2>Not enough verified data yet</h2><p>We couldn't verify a winning endgame from the positions checked. That doesn't mean you had none — some games and positions may be unverified. We won't guess.</p></section>
  {:else if slipped.length}
    <section class="breakdown"><h2>Where the wins slipped</h2>
      {#each slipped as row}
        <article>
          <div><h3>{CATEGORY_LABEL[row.category]}</h3><p>At least {row.missed} not won out of {row.winning} verified winning {row.winning === 1 ? 'endgame' : 'endgames'} checked.</p></div>
          <nav aria-label={`Training for ${CATEGORY_LABEL[row.category]}`}>
            {#each TRAINING_BY_CATEGORY[row.category] as link}<a href={link.href}>{link.label} →</a>{/each}
          </nav>
        </article>
      {/each}
    </section>
  {/if}

  {#if report.worst}
    <section class="worst">
      <div class="board">
        <MiniBoard fen={report.worst.fen} orientation={report.worst.playerColor} size={320} />
        <p class="board-caption"><strong>{report.worst.fen.split(' ')[1] === 'b' ? 'Black' : 'White'} to move</strong> · {report.worst.playerColor === 'white' ? 'playing White' : 'playing Black'}</p>
      </div>
      <div><p class="eyebrow">A verified turning point</p><h2>{report.worst.blunderSan} threw away the win</h2>
        <p>The position went from a tablebase win to a {report.worst.droppedTo}. {report.worst.bestMoveSan ? `${report.worst.bestMoveSan} kept the win.` : ''}</p>
        <a href={report.worst.sourceUrl} rel="noopener noreferrer" target="_blank">Open the original game →</a>
      </div>
    </section>
  {:else if report.example}
    <section class="worst">
      <div class="board">
        <MiniBoard fen={report.example.fen} orientation={report.example.playerColor} size={320} />
        <p class="board-caption"><strong>{report.example.fen.split(' ')[1] === 'b' ? 'Black' : 'White'} to move</strong> · {report.example.playerColor === 'white' ? 'playing White' : 'playing Black'}</p>
      </div>
      <div><p class="eyebrow">Verified winning position</p><h2>This was winning. The game wasn't.</h2>
        <p>A tablebase proves this position was winning, but we couldn't isolate one decisive mistake. It may have slipped away over several moves — we won't invent a blunder.</p>
        <a href={report.example.sourceUrl} rel="noopener noreferrer" target="_blank">Open the original game →</a>
      </div>
    </section>
  {:else if report.missedWins > 0}
    <section class="plain">
      <h2>No single losing move confirmed</h2>
      <p>We verified missed wins, but couldn't prove one particular move was responsible. This earlier report doesn't include a position preview. Run a fresh scan for a verified example board.</p>
      <a class="inline-scan-link" href="/profile">Scan my games again →</a>
    </section>
  {/if}

  <section class="placement" aria-label="Suggested starting level">
      <p class="eyebrow">Your suggested starting level</p>
      {#if suggested && placement.reason === 'pattern'}
        <h2>{suggested.label} Elo: {suggested.name}</h2>
        <p>You let {placement.missed} {CATEGORY_LABEL[placement.category ?? 'other'].toLowerCase()} slip in these games{ratingText ? `, even though you're rated ${ratingText}` : ''}. That's a pattern worth checking.</p>
      {:else if suggested}
        <h2>{suggested.label} Elo: {suggested.name}</h2>
        <p>That's the level that matches your {ratingText ? `${ratingText} rating` : 'rating'}.{#if placement.category} You let {placement.missed} {CATEGORY_LABEL[placement.category].toLowerCase()} slip, which is worth a look too.{/if}</p>
      {:else}
        <h2>Find your endgame level</h2>
        <p>There isn't a clear pattern in these games, so take the rating test and see where you stand.</p>
      {/if}
      <p class="small-note">This is only a starting point. The Endgame Rating Test measures where you stand.{#if data.report.skippedScrambles} We left out {data.report.skippedScrambles} bullet or time-scramble {data.report.skippedScrambles === 1 ? 'game' : 'games'}: running out of clock isn't a technique problem.{/if}</p>
      <a class="placement-link" href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'report', suggested: suggested?.id ?? null })}>Find your endgame Elo: take the rating test →</a>
  </section>
  <!-- One offer: replaying the wins that slipped is what Premium sells. -->
  {#if $authLoading}
    <section class="cta cta-placeholder" aria-hidden="true"></section>
  {:else if $isPremium}
    <section class="cta"><h2>Win them back.</h2><p>Your missed endgames are waiting as Convert It and Hold the Draw rounds.</p><a href="/profile#your-games">Replay my endgames →</a></section>
  {:else if wins > 0}
    <section class="cta">
      <p class="eyebrow">Premium</p>
      <h2>Win back your {winsLabel}.</h2>
      <p>Play {wins === 1 ? 'that position' : 'each of these positions'} again against an engine that fights back, until you convert it. Learn the technique behind {wins === 1 ? 'it' : 'them'}, then we rescan your games every 3 days so you can see whether you've stopped throwing them away.</p>
      <a href={premiumHref} on:click={premiumClicked}>Replay my {winsLabel} · 7 days free →</a>
      {#if !$currentUser}
        <p class="cta-alt">Not ready? <a href={signupHref} on:click={() => { countStep('report_signup_clicked'); track('report_signup_clicked', {}); }}>Create a free account</a> and replay one endgame you let slip, free.</p>
      {:else}
        <p class="cta-alt">Your free account includes one endgame you let slip: <a href="/profile#your-games">play it on your profile</a>.</p>
      {/if}
    </section>
  {:else if !$currentUser}
    <section class="cta"><h2>Save this report.</h2><p>Create a free account to keep it and track your endgames. No card required.</p><a href={signupHref} on:click={() => { countStep('report_signup_clicked'); track('report_signup_clicked', {}); }}>Create a free account →</a></section>
  {/if}
</main>
<Footer />

<style>
  .report{max-width:980px;margin:auto;padding:48px 20px 20px;color:#eeeae3;font-family:Inter,sans-serif}header{text-align:center;max-width:720px;margin:auto}.eyebrow{color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}h1{font-size:clamp(2.2rem,7vw,4.4rem);line-height:1;margin:8px 0 15px;letter-spacing:-.05em}header>p:not(.eyebrow),.plain p,.worst p,.cta p{color:#aaa69e;line-height:1.55}.share{display:flex;justify-content:center;gap:8px;margin-top:20px}.share button{border:1px solid #3b443c;border-radius:9px;padding:10px 15px;background:#171a17;color:#dce3dc;font:inherit;font-weight:800;cursor:pointer}.summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:34px 0 12px}.summary article,.plain,.breakdown article,.worst,.cta{border:1px solid #302f2a;border-radius:15px;background:#141310}.summary article{padding:20px;text-align:center}.summary strong{display:block;font-size:2.5rem}.summary span{color:#9d9991;font-size:.82rem;line-height:1.35}.summary .danger strong{color:#ff8c8c}.scan-method{max-width:740px;margin:0 auto 25px;color:#a6a9a0;font-size:.85rem;line-height:1.6;text-align:center}.share-feedback{color:#b6e8c0!important;font-size:.82rem;margin:10px 0!important}.manual-copy{width:min(100%,620px);padding:10px;color:#e9f5eb;background:#101711;border:1px solid #62db84;border-radius:8px;box-sizing:border-box}.board-caption{text-align:center;color:#c4dec8!important;font-size:.86rem;margin:10px 0 0!important}.inline-scan-link{color:#72e992}.plain,.cta{padding:25px;text-align:center}.breakdown{margin-top:38px}.breakdown>h2{font-size:1.5rem}.breakdown article{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:18px;margin:10px 0}.breakdown h3{margin:0}.breakdown p{margin:5px 0 0;color:#949087}.breakdown nav{display:flex;flex-direction:column;align-items:flex-end;gap:7px}.breakdown a,.worst a{color:#72e992;font-weight:800;text-decoration:none;white-space:nowrap}.worst{display:grid;grid-template-columns:minmax(240px,320px) 1fr;gap:28px;align-items:center;margin-top:38px;padding:24px}.board{width:100%;overflow:hidden}.board :global(.mini-board){width:100%!important;height:auto!important;aspect-ratio:1}.worst h2{font-size:clamp(1.6rem,4vw,2.5rem);margin:6px 0}.cta{margin-top:38px}.cta a{display:inline-block;margin-top:8px;padding:13px 18px;border-radius:10px;background:#62db84;color:#07140a;font-weight:900;text-decoration:none}.placement{margin-top:38px;padding:25px;border:1px solid #326a40;border-radius:15px;background:#111a13;text-align:center}.placement h2{margin:6px 0}.placement p{color:#aaa69e;line-height:1.55}.placement .small-note{font-size:.85rem}.placement-link{display:inline-block;margin-top:6px;color:#72e992;font-weight:800;text-decoration:none}.own-scan{display:inline-block;margin-top:12px;color:#72e992;font-size:.88rem;font-weight:800;text-decoration:none}.cta .eyebrow{margin:0}.cta h2{margin:6px 0 8px;font-size:clamp(1.5rem,4vw,2.1rem)}.cta-alt{margin:12px 0 0;font-size:.86rem}.cta-alt a{display:inline;margin:0;padding:0;background:none;color:#72e992;font-weight:800}.cta-placeholder{min-height:180px;border-color:transparent;background:none}@media(max-width:680px){.report{padding-top:30px}.summary{grid-template-columns:1fr}.breakdown article,.worst{grid-template-columns:1fr;display:grid}.breakdown nav{align-items:flex-start}.board{max-width:360px;margin:auto}}
</style>
