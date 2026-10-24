<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
</script>

<svelte:head>
  <title>About ConvertChess — Chess Endgame Training</title>
  <meta name="description" content="ConvertChess helps chess players stop throwing away winning endgames by learning from their own public games and practising the techniques that matter." />
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="about">
  <p class="eyebrow">About ConvertChess</p>
  <h1>Stop throwing away won games.</h1>
  <p>ConvertChess is a practical chess endgame trainer. Premium members can scan their public Lichess or Chess.com games to see exactly verifiable endgames they could have won, and discover the decisions that made the difference.</p>
  <p>Then train with interactive endgame lessons and the five Arcade games: Safe or Blunder, Mate Rush, Convert It, Hold the Draw and Endgame Puzzle Rush.</p>
  <p>You can try the Arcade without a credit card. Premium unlocks every lesson, unlimited runs, and scanning your own public games for the endgames you let slip.</p>
  <a class="cta" href="/pricing">See Premium →</a>
</main>
<Footer />

<style>
  .about { box-sizing: border-box; max-width: 720px; min-height: 55vh; margin: 0 auto; padding: 45px 22px; color: #eeeae3; font-family: 'Inter', sans-serif; }
  .eyebrow { color: #62db84; font-size: .75rem; font-weight: 800; text-transform: uppercase; letter-spacing: .1em; }
  h1 { font-size: clamp(2.2rem, 6vw, 3.7rem); line-height: 1.05; letter-spacing: -.04em; }
  p { line-height: 1.65; color: #c4c0b7; }
  .cta { display: inline-block; padding: 13px 17px; margin-top: 12px; background: #62db84; border-radius: 10px; color: #07140a; font-weight: 850; text-decoration: none; }
</style>
