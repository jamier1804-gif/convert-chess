<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
</script>

<svelte:head>
  <title>About ConvertChess — Chess Endgame Training</title>
  <meta name="description" content="ConvertChess finds the won endgames you threw away in your own games, teaches the technique behind them, and makes you prove it against an engine that fights back." />
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="about">
  <p class="eyebrow">About ConvertChess</p>
  <h1>Stop throwing away won games.</h1>
  <p>Most players don't lose endgames because they've never heard of the Lucena or the Philidor. They lose them because they can't play them under pressure. ConvertChess is built to fix that.</p>

  <h2>How it works</h2>
  <ol>
    <li><strong>Find your gaps.</strong> Take the 10-position Endgame Rating Test, or <a href="/scan">scan your public Lichess or Chess.com games</a> for wins that slipped.</li>
    <li><strong>Learn the technique.</strong> Short, move-by-move lessons, from basic checkmates to 2000+ rook endings.</li>
    <li><strong>Prove it.</strong> Mastery Tests on fresh positions, against an engine that fights back, until the technique is yours.</li>
  </ol>

  <h2>Nothing is guessed</h2>
  <p>Every position you're graded on, and every missed win a scan reports, is checked against an endgame tablebase: a complete database of perfect play. If we can't prove a position is won or drawn, we don't count it.</p>

  <h2>What's free</h2>
  <p>The rating test, the game scan report, the first lessons in every Elo tier and a few plays a day of every Mastery Test and Arcade game, with no card. Premium lets you replay every endgame you threw away in your own games, opens every lesson and removes the daily limits.</p>

  <h2>Your games, your privacy</h2>
  <p>We only read public games. We never ask for your chess-site password and never post anything to your account.</p>

  <p class="contact">Questions or feedback? Email <a href="mailto:support@convertchess.com">support@convertchess.com</a>.</p>
  <div class="ctas">
    <a class="cta" href="/rating-test">Find my endgame Elo →</a>
    <a class="cta secondary" href="/pricing">See Premium</a>
  </div>
</main>
<Footer />

<style>
  .about { box-sizing: border-box; max-width: 720px; min-height: 55vh; margin: 0 auto; padding: 45px 22px; color: #eeeae3; font-family: 'Inter', sans-serif; }
  .eyebrow { color: #62db84; font-size: .75rem; font-weight: 800; text-transform: uppercase; letter-spacing: .1em; }
  h1 { font-size: clamp(2.2rem, 6vw, 3.7rem); line-height: 1.05; letter-spacing: -.04em; }
  h2 { margin: 32px 0 8px; font-size: 1.2rem; }
  p, li { line-height: 1.65; color: #c4c0b7; }
  ol { padding-left: 20px; }
  li { margin-bottom: 6px; }
  strong { color: #eeeae3; }
  a { color: #72e992; }
  .contact { margin-top: 32px; }
  .ctas { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
  .cta { display: inline-block; padding: 13px 17px; background: #62db84; border-radius: 10px; color: #07140a; font-weight: 850; text-decoration: none; }
  .cta.secondary { background: #1d1c19; border: 1px solid #39362f; color: #d1cdc5; }
</style>
