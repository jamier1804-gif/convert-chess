<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { CATEGORY_LABEL } from '$lib/endgame/categories';
  import { TRAINING_BY_CATEGORY } from '$lib/publicScan/catalog';
  import { SITE_URL } from '$lib/siteUrl';
  import { track } from '$lib/analytics';
  import type { PublicScanReport } from '$lib/publicScan/types';

  export let data: { report: PublicScanReport };
  const report = data.report;
  const reportUrl = `${SITE_URL}/report/${report.id}`;
  const shareText = `At least ${report.missedWins} verified missed ${report.missedWins === 1 ? 'win' : 'wins'} in my recent games — ConvertChess`;
  let copied = false;

  async function copyLink() {
    await navigator.clipboard.writeText(reportUrl);
    copied = true;
    track('report_shared', { method: 'copy_link' });
    setTimeout(() => copied = false, 1800);
  }
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: shareText, text: shareText, url: reportUrl });
        track('report_shared', { method: 'native' });
      } catch {
        // Cancelled share sheet: no report was actually shared.
      }
    } else await copyLink();
  }
</script>

<svelte:head>
  <title>{report.username}'s missed endgames — ConvertChess</title>
  <meta name="description" content={`A verified scan of ${report.gamesScanned} recent public games for ${report.username}.`} />
  <meta property="og:title" content={shareText} />
  <meta property="og:description" content={`Verified from ${report.gamesScanned} recent public games. No estimates.`} />
  <meta property="og:image" content={`${SITE_URL}/report/${report.id}/og.svg`} />
  <meta property="og:url" content={reportUrl} />
  <meta property="og:type" content="website" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={shareText} />
  <meta name="twitter:description" content={`Verified from ${report.gamesScanned} recent public games.`} />
  <meta name="twitter:image" content={`${SITE_URL}/report/${report.id}/og.svg`} />
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="report">
  <header>
    <p class="eyebrow">Verified public-game scan</p>
    <h1>{report.username}'s endgame report</h1>
    <p>We scanned {report.gamesScanned} recent {report.platform === 'chesscom' ? 'Chess.com' : 'Lichess'} games. Only exact tablebase-confirmed wins are counted. This is a conservative lower bound, not a full engine review of every position.</p>
    <div class="share"><button on:click={copyLink}>{copied ? 'Copied' : 'Copy link'}</button><button on:click={share}>Share report</button></div>
  </header>

  <section class="summary" aria-label="Scan summary">
    <article><strong>{report.winningEndgames}</strong><span>at least this many games reached a verified winning endgame</span></article>
    <article class:danger={report.missedWins > 0}><strong>{report.missedWins}</strong><span>verified winning endgames that were not won (minimum)</span></article>
    <article><strong>{report.exactEndgamesChecked}</strong><span>endgames with a successful exact tablebase check</span></article>
  </section>

  {#if report.winningEndgames === 0}
    <section class="plain"><h2>Not enough verified data yet</h2><p>We couldn't verify a winning endgame from the positions checked. That doesn't mean you had none — some games and positions may be unverified. We won't guess.</p></section>
  {:else}
    <section class="breakdown"><h2>Where the wins slipped</h2>
      {#each report.breakdown as row}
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
    <section class="worst"><div class="board"><MiniBoard fen={report.worst.fen} orientation={report.worst.playerColor} size={320} /></div>
      <div><p class="eyebrow">Biggest verified swing</p><h2>{report.worst.blunderSan} threw away the win</h2>
        <p>The position went from a tablebase win to a {report.worst.droppedTo}. {report.worst.bestMoveSan ? `${report.worst.bestMoveSan} kept the win.` : ''}</p>
        <a href={report.worst.sourceUrl} rel="noreferrer">Open the original game →</a>
      </div>
    </section>
  {/if}

  <section class="cta"><h2>Save this report and replay your positions.</h2><p>Create a free account after seeing the evidence. No card required.</p><a href={`/onboarding?source=scan&report=${report.id}&platform=${report.platform}&username=${encodeURIComponent(report.username)}`}>Create a free account →</a></section>
</main>
<Footer />

<style>
  .report{max-width:980px;margin:auto;padding:48px 20px 20px;color:#eeeae3;font-family:Inter,sans-serif}header{text-align:center;max-width:720px;margin:auto}.eyebrow{color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}h1{font-size:clamp(2.2rem,7vw,4.4rem);line-height:1;margin:8px 0 15px;letter-spacing:-.05em}header>p:not(.eyebrow),.plain p,.worst p,.cta p{color:#aaa69e;line-height:1.55}.share{display:flex;justify-content:center;gap:8px;margin-top:20px}.share button{border:1px solid #3b443c;border-radius:9px;padding:10px 15px;background:#171a17;color:#dce3dc;font:inherit;font-weight:800;cursor:pointer}.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:34px 0}.summary article,.plain,.breakdown article,.worst,.cta{border:1px solid #302f2a;border-radius:15px;background:#141310}.summary article{padding:20px;text-align:center}.summary strong{display:block;font-size:2.5rem}.summary span{color:#9d9991;font-size:.82rem;line-height:1.35}.summary .danger strong{color:#ff8c8c}.plain,.cta{padding:25px;text-align:center}.breakdown{margin-top:38px}.breakdown>h2{font-size:1.5rem}.breakdown article{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:18px;margin:10px 0}.breakdown h3{margin:0}.breakdown p{margin:5px 0 0;color:#949087}.breakdown nav{display:flex;flex-direction:column;align-items:flex-end;gap:7px}.breakdown a,.worst a{color:#72e992;font-weight:800;text-decoration:none;white-space:nowrap}.worst{display:grid;grid-template-columns:minmax(240px,320px) 1fr;gap:28px;align-items:center;margin-top:38px;padding:24px}.board{width:100%;overflow:hidden}.board :global(.mini-board){width:100%!important;height:auto!important;aspect-ratio:1}.worst h2{font-size:clamp(1.6rem,4vw,2.5rem);margin:6px 0}.cta{margin-top:38px}.cta a{display:inline-block;margin-top:8px;padding:13px 18px;border-radius:10px;background:#62db84;color:#07140a;font-weight:900;text-decoration:none}@media(max-width:680px){.report{padding-top:30px}.summary{grid-template-columns:1fr}.breakdown article,.worst{grid-template-columns:1fr;display:grid}.breakdown nav{align-items:flex-start}.board{max-width:360px;margin:auto}}
</style>
