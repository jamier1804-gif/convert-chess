<script lang="ts">
  import Navbar from '$lib/components/Navbar.svelte';
  import Footer from '$lib/components/Footer.svelte';
</script>

<svelte:head>
  <title>About ConvertChess — Chess Endgame Training</title>
  <meta name="description" content="ConvertChess teaches practical chess endgames move by move, then makes you prove the technique against Maia, a human-like chess AI that fights back." />
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="about">
  <p class="eyebrow">About ConvertChess</p>
  <h1>Stop throwing away won games.</h1>
  <p>Hi, I'm Jamie.</p>
  <p>I built ConvertChess because endgames were where my games went to die. I'd outplay someone for forty moves, reach a winning ending, and then shuffle my king around until it was a draw. Or worse.</p>
  <p>The usual advice is to watch videos or read an endgame book. I tried. I'd nod along to the Lucena position, feel like I understood it, and then a week later have no idea what to do with it on the board.</p>
  <p>Watching someone else play an endgame isn't the same as playing it yourself. So I made the thing I wanted: you learn a technique move by move, then you have to actually win it against an opponent that fights back like a real player.</p>
  <p class="signoff">— Jamie</p>

  <h2>How it works</h2>
  <ol>
    <li><strong>Find your gaps.</strong> Take the 10-position Endgame Rating Test to see which techniques need work.</li>
    <li><strong>Learn the technique.</strong> Short, move-by-move lessons, from basic checkmates to 2000+ rook endings.</li>
    <li><strong>Prove it.</strong> Mastery Tests on fresh positions, against Maia, a human-like AI that fights back, until the technique is yours.</li>
  </ol>

  <h2>Nothing is guessed</h2>
  <p>Every position you're graded on is checked against an endgame tablebase: a complete database of perfect play. If I can't prove a position is won or drawn, it doesn't count.</p>

  <h2>Who you're playing</h2>
  <p>Your opponent is Maia, not a normal chess engine. Maia is a neural network from the <a href="https://www.maiachess.com" target="_blank" rel="noopener">Maia Chess</a> project, trained on millions of human games to play the moves a person at your rating would play.</p>
  <p>An engine like Stockfish defends with moves no human would find. Maia defends like the people you actually meet over the board.</p>
  <p>It still never hands you a free win. Every move it considers is checked against the tablebase first (or Stockfish, in bigger positions), so it only ever picks from moves that keep its result. Stockfish is only used to check moves and to show analysis after a game.</p>

  <h2>What's free</h2>
  <p>The rating test, the first lessons in every Elo tier and a few plays a day of every Mastery Test and Arcade game, with no card.</p>

  <p class="contact">Questions, feedback or an endgame that drove you mad? Email me at <a href="mailto:support@convertchess.com">support@convertchess.com</a>.</p>
  <div class="ctas">
    <a class="cta" href="/rating-test">Find my endgame Elo →</a>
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
  .signoff { color: #eeeae3; font-weight: 700; }
  .contact { margin-top: 32px; }
  .ctas { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
  .cta { display: inline-block; padding: 13px 17px; background: #62db84; border-radius: 10px; color: #07140a; font-weight: 850; text-decoration: none; }
  .cta.secondary { background: #1d1c19; border: 1px solid #39362f; color: #d1cdc5; }
</style>
