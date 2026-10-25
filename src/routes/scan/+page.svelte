<script lang="ts">
  // "Find the wins you threw away": the free scan of a public Lichess or
  // Chess.com account. The report it opens is free; replaying its positions
  // against the engine is Premium.
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
  import GameScanCard from '$lib/components/GameScanCard.svelte';
  import { track } from '$lib/analytics';
  import { countStepOnce } from '$lib/funnelCount';

  onMount(() => {
    countStepOnce('scan_page_viewed');
    track('scan_page_viewed', {});
  });
</script>

<svelte:head>
  <title>Find the endgames you threw away — ConvertChess</title>
  <meta name="description" content="Free: scan your public Lichess or Chess.com games for winning endgames you didn't win. Every win is checked against the tablebase, so nothing is guessed." />
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="scan-page">
  <p class="eyebrow">Free game scan</p>
  <h1>How many won endgames did you throw away?</h1>
  <p class="sub">Enter your Lichess or Chess.com username. We check your recent games for endgames you had won and didn't win, and show you where they slipped.</p>

  <section class="card">
    <GameScanCard from="scan_page" />
  </section>

  <ul class="facts">
    <li><strong>Proven, not guessed.</strong> A win only counts if the tablebase proves it, so the number is a minimum.</li>
    <li><strong>Public games only.</strong> No password, and nothing is posted to your account.</li>
    <li><strong>No account needed</strong> to see your report.</li>
  </ul>

  <p class="alt">No online account? <a href="/rating-test" on:click={() => track('rating_test_cta_clicked', { from: 'scan_page', retake: false })}>Take the 10-position endgame rating test instead →</a></p>
</main>
<Footer />

<style>
  .scan-page { box-sizing: border-box; max-width: 560px; margin: 0 auto; padding: 44px 20px 56px; color: #eeeae3; font-family: Inter, sans-serif; text-align: center; }
  .eyebrow { margin: 0; color: #62db84; font-size: .72rem; font-weight: 900; letter-spacing: .12em; text-transform: uppercase; }
  h1 { margin: 10px 0 12px; font-size: clamp(2rem, 6vw, 2.9rem); line-height: 1.06; letter-spacing: -.04em; }
  .sub { margin: 0 auto 24px; color: #aaa69e; line-height: 1.55; }
  .card { padding: 18px; border: 1px solid #302f2a; border-radius: 16px; background: #141310; text-align: left; }
  .facts { display: grid; gap: 10px; margin: 24px 0 0; padding: 0; list-style: none; text-align: left; }
  .facts li { color: #aaa69e; font-size: .92rem; line-height: 1.5; }
  .facts strong { color: #eeeae3; }
  .alt { margin: 26px 0 0; color: #8f8b84; font-size: .9rem; }
  .alt a { color: #72e992; font-weight: 800; text-decoration: none; }
  @media (max-width: 560px) { .scan-page { padding-top: 28px; } }
</style>
